#!/usr/bin/env node
// What each slide needs on each screen at full type (review 16 Dec, lane 23, step 1): from a walk scripts/card-drift-probe.mjs recorded, every stop whose cards the old fit shrank
// (a title step, a block step, a zoom) is judged again at full type: the words card's height from scripts/text/words-model.ts, the data card's at full size (its recorded height back out of
// its zoom), the pair laid out by the planner (layout/plan.ts). It says whether the pair fits at full type, and if not, into how many slides the words would have to be cut (their
// sentences shared out, as decks/overlay.ts amendSplitPages does) for every part to fit, or that the data card alone is past its room (a split of the words cannot help it).
//   node scripts/split-plan.mjs <walk.jsonl> [...] [--all]
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
import { sentences, pageOf } from '../src/decks/overlay.ts';
import { wordsHeight, wordsSheet } from './text/words-model.ts';
import { wordsInOf } from './card-model-lib.mjs';

const args = process.argv.slice(2), files = args.filter((a) => a.endsWith('.jsonl')), all = args.includes('--all');
const VP = { iphone: [402, 874], 'iphone-short': [440, 736], mac: [1440, 900], 'ipad-portrait': [820, 1180], ipad: [1180, 820] };
const WORD_BLOCKS = new Set(['pz-tabname', 'pz-sitetab', 'dk-tabgap', 'pz-h', 'pz-line', 'pz-vars', 'pz-caveat', 'pz-cite']);
const num = (v) => (v === '' || v == null ? 1 : Number(v));
const decks = new Map();
const deckOf = async (id) => { if (!decks.has(id)) decks.set(id, await loadBuiltin(id)); return decks.get(id); };

for (const f of files) {
  const rows = [];
  for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    const w = r.cards?.find((c) => c.slot === 'words' && c.id === 'teach'), d = r.cards?.find((c) => c.slot === 'data');
    if (!w) continue;
    const shrunk = (r.cards ?? []).some((c) => ['--pz-tk', '--pz-dk', '--pz-fit', '--pz-wfit'].some((k) => num(c.vars?.[k]) < 0.999));
    if (!shrunk && !all) continue;
    const deck = await deckOf(r.deck), slide = deck?.slides.find((s) => s.id === r.slide);
    if (!slide) continue;
    const [vw, vh] = VP[r.size] ?? r.vp, vp = { w: vw, h: vh, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, sheet = wordsSheet(vp);
    // (the rows that are not words, at full size: the words card's own zoom taken back out)
    const wz = num(w.vars?.['--pz-fit']);
    const base = { ...(await wordsInOf(deck, slide)), rows: w.blocks.filter((b) => !WORD_BLOCKS.has(b.cls.split(' ')[0])).map((b) => (b.h + b.mt + b.mb) / wz), tab: w.blocks.some((b) => b.cls.startsWith('dk-tabgap')), keyRise: Math.max(0, w.pad[2] - sheet.padB) };
    const dk = d ? num(d.vars?.['--pz-dk']) : 1, dz = d ? num(d.vars?.['--pz-fit']) : 1;
    // (a data card the block steps made smaller cannot be read back to full size from its height: named, judged at what it drew)
    const dataH = d ? d.h / dz : 0;
    const fits = (wordsH) => { const p = planLayout(vp, [{ id: 'teach', slot: 'words', h: wordsH }, ...(d ? [{ id: d.id, slot: 'data', h: dataH }] : [])]); return { ok: p.overflow.length === 0 && !p.short, p }; };
    const full = wordsHeight(base, vp, sheet).h, now = fits(full);
    let need = 1, why = 'fits at full type';
    if (!now.ok) {
      if (d && now.p.overflow.includes(d.id) && fits(0).p.overflow.includes(d.id)) { need = 0; why = `the data card alone (${Math.round(dataH)} px) is past its room (${Math.round(now.p.maxH.data)} px)`; }
      else {
        const lines = base.lines.map((l) => sentences(l));
        for (let n = 2; n <= 5; n++) {
          const parts = Array.from({ length: n }, (_, i) => wordsHeight({ ...base, lines: lines.map((s) => pageOf(s, n, i).join(' ')), caveat: i === n - 1 ? base.caveat : undefined, cite: i === n - 1 ? base.cite : undefined }, vp, sheet).h);
          if (parts.every((h) => fits(h).ok)) { need = n; why = `${n} slides: words ${parts.map((h) => Math.round(h)).join(' / ')} px in ${Math.round(now.p.maxH.words)}`; break; }
        }
        if (need === 1) { need = -1; why = `words ${Math.round(full)} px in ${Math.round(now.p.maxH.words)}: no cut of its sentences fits`; }
      }
    }
    rows.push({ at: `${r.deck}/${r.slide}`, need, why, dk, shrunk });
  }
  const by = (n) => rows.filter((x) => x.need === n);
  console.log(`== ${f}: ${rows.length} stops judged; fit at full ${by(1).length}, need a split ${rows.filter((x) => x.need > 1).length}, data alone too tall ${by(0).length}, no cut fits ${by(-1).length}`);
  for (const x of rows.filter((x) => x.need !== 1)) console.log(`${x.at} | ${x.why}${x.dk < 1 ? ` (data drawn at block step ${x.dk})` : ''}`);
}
