#!/usr/bin/env node
// The gap between the node text measure and the page (review 16 Dec, lane 23, step 0): reads what scripts/card-drift-probe.mjs recorded and, for every paragraph of every words card,
// sets the page's own runs (its words, faces and boxes) with scripts/text/measure.ts at the page's width, and compares the line count and the height with the page's.
//   node scripts/card-drift.mjs <file.jsonl> [...] [--show N] [--cards]
// --cards also judges whole words cards against scripts/text/words-model.ts (the card's height from the slide alone).
import { readFileSync } from 'node:fs';
import { breakLines } from './text/measure.ts';

const args = process.argv.slice(2);
const files = args.filter((a) => a.endsWith('.jsonl'));
const show = args.includes('--show') ? Number(args[args.indexOf('--show') + 1]) : 12;

import { runsFromPage, widthOf, linesOf } from './card-drift-lib.mjs';

const rows = [];
for (const f of files) for (const line of readFileSync(f, 'utf8').split('\n')) { if (line.trim()) rows.push(JSON.parse(line)); }
let n = 0, sameLines = 0, within2 = 0, zoomed = 0;
const bad = [];
for (const r of rows) for (const c of r.cards ?? []) for (const t of c.texts ?? []) {
  if (!t.runs?.length || !t.cw) continue;
  // (a card the old fit zoomed is set by the zoom's own rounding: not the full type the model is for; counted apart)
  if (Math.abs((t.ez ?? 1) - 1) > 1e-3) { zoomed++; continue; }
  const runs = runsFromPage(t.runs);
  const lh = parseFloat(t.lh) || t.fs * 1.4;
  const got = breakLines(runs, widthOf(t)), pl = linesOf(t);
  n++;
  const h = got.lines * lh + t.pt + t.pb;
  // (a button's words stand in one grid cell with the others, so each is as tall as the tallest: judge its lines only; heights at full type, before the fit's zoom: offsetHeight)
  const ph = t.off || t.cls.includes('pz-line') && t.h > (pl + 0.5) * lh * (t.ez ?? 1) ? pl * lh + t.pt + t.pb : (t.oh ?? t.h);
  if (got.lines === pl) sameLines++;
  if (Math.abs(h - ph) <= 2) within2++;
  else bad.push({ at: `${r.size} ${r.deck}/${r.slide} ${t.cls}`, page: pl, model: got.lines, ph: +ph.toFixed(1), mh: +h.toFixed(1), cw: +t.cw.toFixed(1), text: t.text.slice(0, 90) });
}
console.log(`${zoomed} zoomed paragraphs left out; ${n} paragraphs: ${sameLines} same line count (${(100 * sameLines / Math.max(1, n)).toFixed(1)}%), ${within2} within 2 px (${(100 * within2 / Math.max(1, n)).toFixed(1)}%)`);
for (const b of bad.slice(0, show)) console.log(JSON.stringify(b));
