#!/usr/bin/env node
// Whether the per-screen split table works on the page (src/decks/screen-cuts.ts): from a walk the probe made with the table laid on (scripts/card-drift-probe.mjs <size>, working tree),
// every slide the table cuts for that screen's class is checked: each part is there, no card on it was shrunk (no title step, block step or zoom), and a part before the last of a
// words-first cut shows no data card. The probe's log is read for page errors.
//   node scripts/split-verify.mjs <walk.jsonl> [probe.log]
import { readFileSync, existsSync } from 'node:fs';
import { screenClassAt } from '../src/decks/screen-cuts.ts';
import { CUTS } from '../src/decks/screen-cuts.generated.ts';

const [file, log] = process.argv.slice(2);
const rows = readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
if (!rows.length) throw new Error(`${file} has no stops`);
const [w, h] = rows[0].vp, cls = screenClassAt(w, h), cuts = (cls && CUTS[cls]) || {};
const num = (v) => (v === '' || v == null ? 1 : Number(v));
const walked = new Set(rows.map((r) => r.deck));
const bad = [];
let parts = 0;
for (const [key, c] of Object.entries(cuts)) {
  const [deck, slide] = key.split('/');
  if (!walked.has(deck)) continue;
  for (let i = 0; i < c.n; i++) {
    const id = i === 0 ? slide : `${slide}-${i + 1}`, at = rows.filter((r) => r.deck === deck && r.slide === id);
    if (!at.length) { bad.push(`${deck}/${id}: part ${i + 1} of ${c.n} not on the page`); continue; }
    parts++;
    for (const r of at) {
      const shrunk = (r.cards ?? []).flatMap((x) => ['--pz-tk', '--pz-dk', '--pz-fit', '--pz-wfit'].filter((k) => num(x.vars?.[k]) < 0.999).map((k) => `${x.id} ${k} ${(+x.vars[k]).toFixed(2)}`));
      if (shrunk.length) bad.push(`${deck}/${id}: shrunk (${shrunk.join(', ')})`);
      if (c.cardLast && i < c.n - 1 && r.cards?.some((x) => x.slot === 'data')) bad.push(`${deck}/${id}: a words-first part shows a data card`);
      if (c.cardLast && i === c.n - 1 && !r.cards?.some((x) => x.slot === 'data')) bad.push(`${deck}/${id}: the last part has no data card`);
    }
  }
}
const errors = log && existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter((l) => /console\.error|pageerror|Uncaught|failed/.test(l)) : [];
console.log(`${cls} (${w} x ${h}): ${parts} parts of ${Object.keys(cuts).filter((k) => walked.has(k.split('/')[0])).length} cut slides checked, ${bad.length} problems, ${errors.length} page errors`);
for (const b of bad) console.log(`  ${b}`);
for (const e of [...new Set(errors)].slice(0, 20)) console.log(`  page: ${e.slice(0, 300)}`);
process.exit(bad.length || errors.length ? 1 : 0);
