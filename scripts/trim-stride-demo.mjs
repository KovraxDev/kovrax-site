// Trim the raw Stride demo export (synthetic athlete only) into data/stride-demo.json for the exhibit.
// Usage: node scripts/trim-stride-demo.mjs <raw_dir>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/trim-stride-demo.mjs <raw_dir>');
const files = readdirSync(dir);
const read = (prefix) => {
  const f = files.find((n) => n.startsWith(prefix));
  if (!f) throw new Error(`missing ${prefix}* in ${dir}`);
  return JSON.parse(readFileSync(join(dir, f), 'utf8'));
};
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);
const prov = (p) => ({
  method: p.method,
  inputs: p.inputs,
  sourceFields: p.source_fields,
  dateRange: p.date_range,
  n: p.n_samples,
  evidence: p.evidence,
  notes: p.notes,
});

const load = read('api_v1_load__from');
const dist = read('api_v1_distribution');
const pred = read('api_v1_performance_predictions');
const brief = read('overview_personal_api_only').brief;
const inj = read('injection_activity');

if (!load._meta?.demo) throw new Error('refusing: export is not from demo mode');

const out = {
  source: 'Stride synthetic demo athlete (stride.demo.synth) via the dashboard API in --demo mode. No real Garmin data.',
  today: load._meta.today,
  pmc: load.pmc.map((d) => ({ d: d.local_date, load: r1(d.load), ctl: r1(d.ctl), atl: r1(d.atl), tsb: r1(d.tsb) })),
  pmcProvenance: prov(load.provenance[0]),
  pmcSummary: load.summary,
  asks: [
    {
      id: 'easy',
      question: 'Are my easy days actually easy? Look at the last 8 weeks.',
      tool: 'stride_intensity_distribution',
      answer: dist.summary,
      zones: dist.time_based.zones.map((z) => ({ zone: z.zone, label: z.label, pct: r1(z.pct) })),
      provenance: prov(dist.provenance[0]),
      unavailable: dist.unavailable,
      warnings: dist.warnings,
    },
    {
      id: 'ready',
      question: 'How ready am I today?',
      tool: 'stride_daily_brief',
      answer: brief.summary,
      provenance: prov(brief.provenance[0]),
      unavailable: brief.unavailable,
      warnings: brief.warnings,
    },
    {
      id: 'marathon',
      question: 'What could I run a marathon in?',
      tool: 'stride_race_predictor',
      answer: pred.summary,
      provenance: prov(pred.provenance[0]),
      unavailable: pred.unavailable,
      warnings: pred.warnings,
    },
  ],
  injection: { date: inj.activity.local_date, name: inj.activity.name, summary: inj.summary },
};
writeFileSync('data/stride-demo.json', JSON.stringify(out, null, 1) + '\n');
console.log('pmc days', out.pmc.length, 'bytes', JSON.stringify(out).length);
