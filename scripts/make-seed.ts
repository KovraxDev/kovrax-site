// Regenerate data/seed/stats.json (the committed last-resort fallback) from LOCAL git clones, with the same counting
// and derivation code as the live script. No network. Paths are passed on the command line and never written out.
//   node scripts/make-seed.ts stride=C:/path/to/stride ModUpdater=D:/modupdater java-injection-poc=... kovtils=...
// Differences from live, stated in sourceNote: releases are counted from local tags, the calendar comes from commits,
// stars and followers are unknown (null).
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { excludeGlobs, knownRepos, thresholds } from '../config/site.ts';
import { assemble, type RawProject } from './lib/assemble.ts';
import { countFiles } from './lib/count.ts';
import { makeExcluder } from './lib/glob.ts';
import { parseNumstatLog } from './lib/history.ts';
import { readTar, stripRoot } from './lib/tar.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split(/=(.*)/s).slice(0, 2) as [string, string]));
const exclude = makeExcluder(excludeGlobs);

const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-C', cwd, ...a], { maxBuffer: 1 << 30 });

function defaultRef(cwd: string): string {
  try {
    return git(cwd, 'rev-parse', '--abbrev-ref', 'origin/HEAD').toString().trim();
  } catch {
    return 'HEAD';
  }
}

const projects: RawProject[] = knownRepos.map((k) => {
  const cwd = args[k.repo];
  if (!cwd) throw new Error(`pass ${k.repo}=<path to local clone>`);
  const ref = defaultRef(cwd);
  const commits = parseNumstatLog(git(cwd, 'log', ref, '--no-renames', '--format=%x1e%aI %P', '--numstat').toString(), k.slug, exclude);
  const tar = git(cwd, 'archive', '--format=tar', '--prefix=root/', ref);
  const files = [...readTar(tar)].map((e) => ({ path: stripRoot(e.path), data: e.data }));
  const tags = git(cwd, 'tag', '--list', '--sort=-creatordate', '--format=%(refname:short) %(creatordate:iso-strict)')
    .toString()
    .split('\n')
    .filter(Boolean)
    .map((l) => {
      const [tag = '', at = ''] = l.split(' ');
      return { tag, draft: false, publishedAt: at };
    });
  let hasPortfolio = true;
  try {
    execFileSync('git', ['-C', cwd, 'cat-file', '-e', `${ref}:PORTFOLIO.md`], { stdio: 'ignore' });
  } catch {
    hasPortfolio = false;
  }
  console.log(`[seed] ${k.repo}: ${commits.length} commits at ${ref}, ${files.length} files, ${tags.length} tags`);
  return { slug: k.slug, repo: k.repo, title: k.title, visibility: k.visibility, hasPortfolio, commits, releases: tags, githubLanguages: {}, code: countFiles(files, exclude) };
});

const stats = assemble({
  projects,
  generatedAt: new Date().toISOString(),
  source: 'seed',
  sourceNote: 'Computed from local git clones by scripts/make-seed.ts. Releases are local tags; calendar from commits.',
  calendar: null,
  social: { stars: null, followers: null },
  thresholds,
  exclusions: excludeGlobs,
});
writeFileSync(join(root, 'data', 'seed', 'stats.json'), JSON.stringify(stats, null, 1) + '\n');
console.log(`[seed] ${stats.totals.commits} commits, ${stats.window.days} days, ${stats.totals.testsDeclared} tests, +${stats.totals.linesAdded}/−${stats.totals.linesRemoved}`);
