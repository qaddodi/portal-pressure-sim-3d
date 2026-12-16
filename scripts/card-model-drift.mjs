#!/usr/bin/env node
// The gap between the words card model (src/ui/cards/words-model.ts) and the page, card by card: reads what scripts/card-drift-probe.mjs recorded, builds each teaching card's height from
// its slide alone (the words; the rows that are not words taken from the record) and prints how far the model stands from the card the page drew, at full type (cards the old fit zoomed or
// stepped are counted apart: their page height is not full type).
//   node scripts/card-model-drift.mjs <file.jsonl> [...] [--show N] [--json out.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { wordsHeight, wordsSheet } from '../src/ui/cards/words-model.ts';
import { wordsInOf } from './card-model-lib.mjs';

const args = process.argv.slice(2);
const files = args.filter((a) => a.endsWith('.jsonl'));
const show = args.includes('--show') ? Number(args[args.indexOf('--show') + 1]) : 15;
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const VP = { iphone: [402, 874], 'iphone-short': [440, 736], mac: [1440, 900], 'ipad-portrait': [820, 1180], ipad: [1180, 820] };
const WORD_BLOCKS = new Set(['pz-tabname', 'pz-sitetab', 'dk-tabgap', 'pz-h', 'pz-line', 'pz-vars', 'pz-caveat', 'pz-cite']);

const decks = new Map();
const deckOf = async (id) => { if (!decks.has(id)) decks.set(id, await loadBuiltin(id)); return decks.get(id); };

let n = 0, ok = 0, skipped = 0;
const rows = [];
for (const f of files) for (const line of readFileSync(f, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  for (const c of r.cards ?? []) {
    if (c.slot !== 'words' || c.id !== 'teach') continue;
    const zoomed = (c.texts ?? []).some((t) => Math.abs((t.ez ?? 1) - 1) > 1e-3) || (c.vars?.['--pz-tk'] && Number(c.vars['--pz-tk']) < 0.999 && c.vars['--pz-tk'] !== '');
    if (zoomed) { skipped++; continue; }
    const deck = await deckOf(r.deck), slide = deck?.slides.find((s) => s.id === r.slide);
    if (!slide) { skipped++; continue; }
    const [w, h] = VP[r.size] ?? r.vp;
    const vp = { w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
    // (the rows that are not words, as the page drew them, with their margins)
    const other = c.blocks.filter((b) => !WORD_BLOCKS.has(b.cls.split(' ')[0])).map((b) => b.h + b.mt + b.mb);
    const inp = { ...(await wordsInOf(deck, slide)), rows: other, tab: c.blocks.some((b) => b.cls.startsWith('dk-tabgap')), keyRise: Math.max(0, c.pad[2] - wordsSheet(vp).padB) };
    const m = wordsHeight(inp, vp, wordsSheet(vp));
    n++;
    const gap = m.h - c.h;
    if (Math.abs(gap) <= 2) ok++;
    rows.push({ at: `${r.size} ${r.deck}/${r.slide}`, page: +c.h.toFixed(1), model: +m.h.toFixed(1), gap: +gap.toFixed(1), blocks: m.blocks.map((b) => `${b.kind}:${b.h.toFixed(1)}`).join(' '), pageBlocks: c.blocks.map((b) => `${b.cls.split(' ')[0]}:${b.h.toFixed(1)}`).join(' ') });
  }
}
console.log(`${n} teaching cards at full type: ${ok} within 2 px (${(100 * ok / Math.max(1, n)).toFixed(1)}%); ${skipped} left out (zoomed or stepped by the old fit, or no slide)`);
for (const x of rows.filter((x) => Math.abs(x.gap) > 2).sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, show)) console.log(JSON.stringify(x));
if (jsonOut) writeFileSync(jsonOut, JSON.stringify(rows, null, 1));
