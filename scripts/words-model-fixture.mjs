#!/usr/bin/env node
// Writes tests/fixtures/words-model-sample.json, the page record the words card model's node test (tests/words-model.test.ts) is judged against: a sample of the paragraphs and
// teaching cards that scripts/card-drift-probe.mjs recorded, with every reading the model asked the baked chart file for, so the test needs neither a browser nor public/baked.
//   node scripts/words-model-fixture.mjs <file.jsonl> [...] [--paragraphs N] [--cards N]
import { readFileSync, writeFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { wordsSheet, wordsHeight, wordsInOf as base, lapseSeen } from './text/words-model.ts';
import { readingsFor, statesOf } from './card-model-lib.mjs';
import { widthOf, linesOf } from './card-drift-lib.mjs';
import { copiedOf } from '../src/decks/hp/copied-of.ts';
import { screenClassAt, screenCutsAt } from '../src/decks/screen-cuts.ts';

const args = process.argv.slice(2);
const files = args.filter((a) => a.endsWith('.jsonl'));
const opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const P = opt('--paragraphs', 240), C = opt('--cards', 120);
const VP = { iphone: [402, 874], 'iphone-short': [440, 736], mac: [1440, 900], 'ipad-portrait': [820, 1180], ipad: [1180, 820] };
const WORD_BLOCKS = new Set(['pz-tabname', 'pz-sitetab', 'dk-tabgap', 'pz-h', 'pz-line', 'pz-vars', 'pz-caveat', 'pz-cite']);
const decks = new Map();
const deckOf = async (id) => { if (!decks.has(id)) decks.set(id, await loadBuiltin(id)); return decks.get(id); };
// (every k-th of a list, so the sample spreads over every deck and size the walk reached)
const spread = (xs, n) => (xs.length <= n ? xs : Array.from({ length: n }, (_, i) => xs[Math.floor((i * xs.length) / n)]));

const paras = [], cards = [];
for (const f of files) for (const line of readFileSync(f, 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const r = JSON.parse(line);
  for (const c of r.cards ?? []) {
    const zoomed = (c.texts ?? []).some((t) => Math.abs((t.ez ?? 1) - 1) > 1e-3);
    for (const t of c.texts ?? []) {
      if (!t.runs?.length || !t.cw || zoomed) continue;
      const lh = parseFloat(t.lh) || t.fs * 1.4;
      paras.push({ at: `${r.size} ${r.deck}/${r.slide} ${t.cls.split(' ')[0]}`, cw: widthOf(t), lines: linesOf(t), lh, runs: t.runs.map(({ t: x, fw, fs, ff, ls, tnum, nw, box, boxPad, boxMr, boxMin, roll, layer }) => ({ t: x, fw, fs, ff, ls, tnum, nw, box, boxPad, boxMr, boxMin, roll, layer })) });
    }
    if (c.slot !== 'words' || c.id !== 'teach' || zoomed || (c.vars?.['--pz-tk'] && Number(c.vars['--pz-tk']) < 0.999)) continue;
    // (a slide this screen cuts again shows other words than the deck's slide, which is what the test builds from)
    const cut = screenCutsAt(screenClassAt(.../** @type {[number, number]} */ (VP[r.size])));
    if (cut[`${r.deck}/${r.slide}`] || cut[`${r.deck}/${r.slide.replace(/-\d+$/, '')}`]) continue;
    cards.push({ r, c });
  }
}

const outCards = [];
for (const { r, c } of spread(cards, C)) {
  const deck = await deckOf(r.deck), slide = deck?.slides.find((s) => s.id === r.slide);
  if (!slide) continue;
  const [w, h] = VP[r.size] ?? r.vp;
  const vp = { w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  // (the readings the model asks for, kept as it got them)
  const reads = {}, seens = {};
  const read0 = await readingsFor(deck, slide);
  const copied = copiedOf(deck.id)?.slides ?? deck.slides, i = copied.findIndex((s) => s.id === slide.id);
  const st = statesOf(deck.id);
  const seen0 = i >= 0 ? lapseSeen(slide, st?.[i], i > 0 ? st?.[i - 1] : undefined, copied[i]?.tool?.lines) : undefined;
  const read = (k, at) => (reads[`${k}|${at ?? ''}`] = read0(k, at));
  const seen = seen0 && ((k, whole) => (seens[`${k}|${whole ? 1 : 0}`] = seen0(k, whole)));
  const inp = { ...base(deck, slide, read, seen), rows: c.blocks.filter((b) => !WORD_BLOCKS.has(b.cls.split(' ')[0])).map((b) => b.h + b.mt + b.mb), tab: c.blocks.some((b) => b.cls.startsWith('dk-tabgap')), keyRise: Math.max(0, c.pad[2] - wordsSheet(vp).padB) };
  wordsHeight(inp, vp, wordsSheet(vp));
  outCards.push({ size: r.size, deck: r.deck, slide: r.slide, h: +c.h.toFixed(2), rows: inp.rows.map((x) => +x.toFixed(2)), tab: inp.tab, keyRise: +inp.keyRise.toFixed(2), reads, ...(seen ? { seens } : {}) });
}
const out = { made: 'node scripts/words-model-fixture.mjs (from scripts/card-drift-probe.mjs records, headless Chromium, no GPU)', vp: VP, paragraphs: spread(paras, P), cards: outCards };
writeFileSync(new URL('../tests/fixtures/words-model-sample.json', import.meta.url), JSON.stringify(out));
console.log(`${out.paragraphs.length} paragraphs, ${outCards.length} cards`);
