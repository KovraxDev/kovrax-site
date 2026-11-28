import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { excludeGlobs } from '../../config/site.ts';
import { classify, countFiles, declaredTests, isTestPath, lineCount } from '../../scripts/lib/count.ts';
import { globToRegExp, makeExcluder } from '../../scripts/lib/glob.ts';
import { parsePax, readTar, stripRoot } from '../../scripts/lib/tar.ts';
import { makeTar } from '../fixtures/tar.ts';

const enc = new TextEncoder();
const file = (path: string, body: string | Uint8Array) => ({ path, data: typeof body === 'string' ? enc.encode(body) : body });

describe('glob', () => {
  it('handles ** at any depth, including none', () => {
    const r = globToRegExp('**/node_modules/**');
    assert.ok(r.test('node_modules/a.js'));
    assert.ok(r.test('web/ui/node_modules/x/y.js'));
    assert.ok(!r.test('src/node_modulesx/a.js'));
  });
  it('anchors root patterns and keeps * inside one segment', () => {
    const r = globToRegExp('tests/apps/snapshots/**');
    assert.ok(r.test('tests/apps/snapshots/a/b.json'));
    assert.ok(!r.test('x/tests/apps/snapshots/a.json'));
    assert.ok(!globToRegExp('*.md').test('docs/a.md'));
  });
  it('expands braces and ignores case', () => {
    const r = globToRegExp('**/*.{png,woff2}');
    assert.ok(r.test('a/B.PNG'));
    assert.ok(r.test('f.woff2'));
    assert.ok(!r.test('f.woff'));
  });
  it('escapes regex characters', () => {
    assert.ok(globToRegExp('.claude/skills/**').test('.claude/skills/x/SKILL.md'));
    assert.ok(!globToRegExp('.claude/skills/**').test('xclaude/skills/a'));
  });
  it('the site exclusion list drops vendored, generated, lock and binary files', () => {
    const ex = makeExcluder(excludeGlobs);
    for (const p of ['.claude/skills/a/SKILL.md', 'package-lock.json', 'uv.lock', 'gradlew', 'gradle/wrapper/gradle-wrapper.properties', 'web/openapi.json', 'tests/apps/snapshots/x.json', 'assets/skin.png', 'app/node_modules/a.js'])
      assert.ok(ex(p), p);
    for (const p of ['src/main.py', 'README.md', 'core/src/Main.kt', 'tests/test_x.py', 'package.json']) assert.ok(!ex(p), p);
  });
});

describe('lines', () => {
  it('counts every line, blank ones included', () => {
    assert.equal(lineCount(''), 0);
    assert.equal(lineCount('a'), 1);
    assert.equal(lineCount('a\n'), 1);
    assert.equal(lineCount('a\n\nb'), 3);
    assert.equal(lineCount('a\r\n\r\n'), 2);
    assert.equal(lineCount('\n\n\n'), 3);
  });
});

describe('classify', () => {
  it('splits code, tests, docs and other', () => {
    assert.deepEqual(classify('src/stride/app.py'), { kind: 'code', lang: 'Python' });
    assert.deepEqual(classify('tests/test_app.py'), { kind: 'test', lang: 'Python' });
    assert.deepEqual(classify('core/src/test/kotlin/RangeTest.kt'), { kind: 'test', lang: 'Kotlin' });
    assert.deepEqual(classify('web/src/chart.test.tsx'), { kind: 'test', lang: 'TypeScript/JS' });
    assert.deepEqual(classify('docs/BRAIN.md'), { kind: 'docs', lang: null });
    assert.deepEqual(classify('pyproject.toml'), { kind: 'other', lang: null });
    assert.deepEqual(classify('Makefile'), { kind: 'other', lang: null });
  });
  it('recognises test paths', () => {
    assert.ok(isTestPath('src/test/java/a/B.java'));
    assert.ok(isTestPath('pkg/x_test.py'));
    assert.ok(isTestPath('e2e/home.spec.ts'));
    assert.ok(!isTestPath('src/contest/main.py'));
    assert.ok(!isTestPath('src/attest.py'));
  });
});

describe('declared tests', () => {
  it('counts def test_ (sync and async), not other defs', () => {
    const py = 'def test_a():\n    pass\nasync def test_b():\n    pass\ndef helper_test_c():\n    pass\n  def test_nested(self):\n';
    assert.deepEqual(declaredTests('tests/test_x.py', py), { 'def test_': 3 });
  });
  it('counts @Test but not @TestFactory or @ParameterizedTest', () => {
    const kt = '@Test fun a() {}\n@Test\nfun b() {}\n@TestFactory fun c() {}\n@ParameterizedTest fun d() {}\n';
    assert.deepEqual(declaredTests('src/test/kotlin/XTest.kt', kt), { '@Test': 2 });
  });
  it('counts test( and it( only in JS/TS test files', () => {
    const ts = "test('a', () => {});\n  it('b', () => {});\ntest.skip('c', () => {});\nconst it2 = 1;\n";
    assert.deepEqual(declaredTests('e2e/home.spec.ts', ts), { 'test(/it(': 3 });
    assert.deepEqual(declaredTests('src/app.ts', ts), {});
  });
});

describe('tar', () => {
  it('reads ustar, pax and GNU long-name entries and skips the global header', () => {
    const long = 'root/' + 'deep/'.repeat(30) + 'file.py';
    const tar = makeTar([
      { path: 'root/a.py', body: 'x\ny\n' },
      { path: long, body: 'z\n', long: 'pax' },
      { path: long.replace('file', 'gnu'), body: 'w\n', long: 'gnu' },
    ]);
    const entries = [...readTar(tar)];
    assert.deepEqual(entries.map((e) => e.path), ['root/a.py', long, long.replace('file', 'gnu')]);
    assert.equal(new TextDecoder().decode(entries[0]!.data), 'x\ny\n');
    assert.equal(stripRoot('root-abc123/src/a.py'), 'src/a.py');
  });
  it('parses pax records', () => {
    assert.deepEqual(parsePax(enc.encode('18 path=a/b/c.txt\n19 comment=abc1234\n')), { path: 'a/b/c.txt', comment: 'abc1234' });
  });
});

describe('countFiles', () => {
  it('totals a tree with exclusions and binary detection', () => {
    const ex = makeExcluder(excludeGlobs);
    const c = countFiles(
      [
        file('src/app.py', 'import x\n\ndef main():\n    pass\n'), // 4 code
        file('tests/test_app.py', 'def test_a():\n    pass\n\ndef test_b():\n    pass\n'), // 5 tests, 2 declared
        file('core/src/test/kotlin/ATest.kt', '@Test fun a() {}\n'), // 1 test, 1 declared
        file('README.md', '# hi\n\ntext\n'), // 3 docs
        file('pyproject.toml', '[x]\n'), // 1 other
        file('web/openapi.json', '{}\n'.repeat(500)), // excluded
        file('.claude/skills/x/SKILL.md', 'a\n'), // excluded
        file('assets/data.bin', new Uint8Array([1, 0, 2, 10])), // binary
      ],
      ex,
    );
    assert.equal(c.code, 4);
    assert.equal(c.tests, 6);
    assert.equal(c.docs, 3);
    assert.equal(c.other, 1);
    assert.deepEqual(c.byLanguage, { Python: 9, Kotlin: 1 });
    assert.equal(c.testsDeclared, 3);
    assert.deepEqual(c.testsByRule, { 'def test_': 2, '@Test': 1 });
    assert.equal(c.files, 5);
    assert.equal(c.excludedFiles, 3);
  });
});
