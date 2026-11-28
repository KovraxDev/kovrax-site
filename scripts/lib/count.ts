// Counting a repo tree: raw lines by kind and language, and declared tests. Pure: takes paths and bytes.
// Rules (printed as footnotes on the page): blank lines count; tests are declared, not executed; excluded globs and
// binary files are skipped entirely.
import type { CodeCount } from '../../src/lib/stats-schema.ts';

export const LANGS: Record<string, string> = {
  py: 'Python',
  ts: 'TypeScript/JS',
  tsx: 'TypeScript/JS',
  js: 'TypeScript/JS',
  jsx: 'TypeScript/JS',
  mjs: 'TypeScript/JS',
  cjs: 'TypeScript/JS',
  kt: 'Kotlin',
  kts: 'Kotlin',
  java: 'Java',
  css: 'CSS',
  sql: 'SQL',
  glsl: 'GLSL',
  vert: 'GLSL',
  frag: 'GLSL',
  fsh: 'GLSL',
  vsh: 'GLSL',
  sh: 'Shell',
  ps1: 'Shell',
  html: 'HTML',
  astro: 'Astro',
};
const DOCS = new Set(['md', 'mdx', 'txt', 'rst']);

export type Kind = 'code' | 'test' | 'docs' | 'other';

const ext = (path: string) => {
  const base = path.slice(path.lastIndexOf('/') + 1);
  const dot = base.lastIndexOf('.');
  return dot <= 0 ? '' : base.slice(dot + 1).toLowerCase();
};

export function isTestPath(path: string): boolean {
  const p = path.toLowerCase();
  const base = p.slice(p.lastIndexOf('/') + 1);
  return (
    /(^|\/)(tests?|__tests__|e2e|testfixtures)\//.test(p) ||
    /^test_.*\.py$/.test(base) ||
    /_test\.py$/.test(base) ||
    /\.(test|spec)\.[a-z]+$/.test(base) ||
    /tests?\.(kt|java)$/.test(base)
  );
}

export function classify(path: string): { kind: Kind; lang: string | null } {
  const e = ext(path);
  const lang = LANGS[e] ?? null;
  if (lang) return { kind: isTestPath(path) ? 'test' : 'code', lang };
  if (DOCS.has(e)) return { kind: 'docs', lang: null };
  return { kind: 'other', lang: null };
}

/** Raw line count: every line, blank ones included; a final line without a newline still counts. */
export function lineCount(text: string): number {
  if (text.length === 0) return 0;
  let n = 0;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return text.endsWith('\n') ? n : n + 1;
}

export function isBinary(data: Uint8Array): boolean {
  return data.subarray(0, 8000).includes(0);
}

export const TEST_RULES = {
  'def test_': /^[ \t]*(?:async[ \t]+)?def[ \t]+test_/gm,
  '@Test': /@Test\b/g,
  'test(/it(': /^[ \t]*(?:test|it)(?:\.(?:only|skip|each\([^)]*\)))?[ \t]*\(/gm,
} as const;

/** Declared test functions in one file. Python and JVM rules apply anywhere; the JS rule only in test files. */
export function declaredTests(path: string, text: string): Record<string, number> {
  const { kind, lang } = classify(path);
  const out: Record<string, number> = {};
  const hits = (re: RegExp) => text.match(re)?.length ?? 0;
  if (lang === 'Python') out['def test_'] = hits(TEST_RULES['def test_']);
  if (lang === 'Kotlin' || lang === 'Java') out['@Test'] = hits(TEST_RULES['@Test']);
  if (lang === 'TypeScript/JS' && kind === 'test') out['test(/it('] = hits(TEST_RULES['test(/it(']);
  return out;
}

export function emptyCount(): CodeCount {
  return { code: 0, tests: 0, docs: 0, other: 0, byLanguage: {}, testsDeclared: 0, testsByRule: {}, files: 0, excludedFiles: 0 };
}

const dec = new TextDecoder();

/** Count a whole tree. `exclude` is the predicate from glob.ts. */
export function countFiles(files: Iterable<{ path: string; data: Uint8Array }>, exclude: (p: string) => boolean): CodeCount {
  const c = emptyCount();
  for (const f of files) {
    if (!f.path || f.path.endsWith('/')) continue;
    if (exclude(f.path) || isBinary(f.data)) {
      c.excludedFiles++;
      continue;
    }
    const text = dec.decode(f.data);
    const n = lineCount(text);
    const { kind, lang } = classify(f.path);
    c.files++;
    if (kind === 'code') c.code += n;
    else if (kind === 'test') c.tests += n;
    else if (kind === 'docs') c.docs += n;
    else c.other += n;
    if (lang) c.byLanguage[lang] = (c.byLanguage[lang] ?? 0) + n;
    for (const [rule, k] of Object.entries(declaredTests(f.path, text))) {
      if (!k) continue;
      c.testsByRule[rule] = (c.testsByRule[rule] ?? 0) + k;
      c.testsDeclared += k;
    }
  }
  return c;
}
