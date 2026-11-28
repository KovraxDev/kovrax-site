// Dry run of the live pull against the real API, restricted to the repos the token can see. Writes nothing.
//   node --env-file=.env scripts/dry-run.ts
import { excludeGlobs, knownRepos, site, skipRepos } from '../config/site.ts';
import { makeExcluder } from './lib/glob.ts';
import { makeClient } from './lib/github.ts';
import { collectLive } from './lib/live.ts';
import { projectHistory } from './lib/history.ts';

const token = process.env.GITHUB_TOKEN?.trim();
if (!token) throw new Error('no GITHUB_TOKEN');
const gh = makeClient({ token });
const visible = (await gh.all<{ name: string }>('/user/repos?affiliation=owner&per_page=100')).map((r) => r.name.toLowerCase());
const known = knownRepos.filter((k) => visible.includes(k.repo.toLowerCase()));
console.log(`visible known repos: ${known.map((k) => k.repo).join(', ')}; missing: ${knownRepos.filter((k) => !known.includes(k)).map((k) => k.repo).join(', ') || 'none'}`);
const r = await collectLive(gh, { owner: site.github, known, skip: skipRepos, exclude: makeExcluder(excludeGlobs), cache: {}, log: (m) => console.log(`  ${m}`) });
for (const p of r.projects) {
  const h = projectHistory(p.commits);
  console.log(`${p.slug}: ${h.commits} commits (${h.merges} merges), +${h.linesAdded}/−${h.linesRemoved}, code ${p.code.code} tests ${p.code.tests} declared ${p.code.testsDeclared}, releases ${p.releases.length}`);
}
console.log(`calendar: ${r.calendar ? `${r.calendar.days.length} days, ${r.calendar.total} contributions` : 'unavailable'}`);
