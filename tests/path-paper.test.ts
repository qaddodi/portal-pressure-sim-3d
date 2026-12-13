// On paper every Baveno algorithm prints whole (owner, 1 Dec 2026: "for algorithms from Baveno, we should be able to include the FULL algorithm not abbreviated one in the notes.
// do it right"). The printed notes lay a chart out at 330 px, under the 420 px a score card needs and the 104 px a leaf a tree needs on screen, so the first-visit tree and the score,
// grid and ladder cards printed as the small map. On paper (opts.paper) the path is laid out whole, at paperWidthOf, and drawn at the print width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, WORST, pathLayout, paperWidthOf, isCardKind } from '../src/ui/charts/path/model.ts';
import { pathFrame } from '../src/ui/charts/path/frame.ts';
import { PAPER_TEXT_PT, journalFrame } from '../src/ui/charts/svg.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { chartType } from '../src/ui/charts/type.ts';
// (notes-charts.ts PRINT_CHART_W; that module loads the cards, which plain node cannot)
const PRINT_CHART_W = 330;
import { PAPERS, MARGINS, GAP } from '../src/ui/deck/notes-pages.ts';

// (the narrowest printed column, mm: A4 less its margins and the gap, halved; at 96 px an inch a pt is 4/3 px)
const COL_MM = (PAPERS.a4.w - 2 * MARGINS[1] - GAP) / 2, COL_PX = (COL_MM * 96) / 25.4;

test('every algorithm prints its whole chart, never the small map, its words 6.1 to 6.5 pt as printed in the narrowest column', () => {
  const ctx = { w: PRINT_CHART_W, pal: paletteOf('light'), type: chartType('desktop'), look: 'light', fit: 1, still: true } as never;
  for (const of of Object.keys(PATHS)) {
    const patient = (WORST as Record<string, unknown>)[of];
    const W = Math.max(PRINT_CHART_W, paperWidthOf(of));
    const L = pathLayout(of, patient, W, { whole: true });
    assert.equal(L.compact, false, `${of}: whole on paper`);
    if (!isCardKind((PATHS as Record<string, { kind?: string }>)[of]!.kind)) assert.ok(L.tree, `${of}: the branching tree`);
    const f = pathFrame({ of, patient, opts: { paper: true } }, ctx);
    assert.equal(Math.round(f.w), PRINT_CHART_W, `${of}: drawn at the print width`);
    const words = f.shapes.filter((s) => s.k === 'text') as { size: number; s: string }[];
    const small = Math.min(...words.map((s) => s.size)) * (COL_PX / PRINT_CHART_W) * 0.75;
    assert.ok(small >= 7, `${of}: smallest word ${small.toFixed(1)} pt, before it is set as a journal figure`);
    // (as printed, set as a journal figure, svg.ts journalFrame: every word 6.1 to 6.5 pt in the narrowest column, notes critique 13 Dec, rec 5, his "Do it")
    const printed = (journalFrame(f).shapes.filter((s) => s.k === 'text') as { size: number }[]).map((s) => s.size * (COL_PX / PRINT_CHART_W) * 0.75);
    assert.ok(Math.min(...printed) >= PAPER_TEXT_PT.small - 0.05 && Math.max(...printed) <= PAPER_TEXT_PT.large * 1.05, `${of}: printed ${Math.min(...printed).toFixed(2)} to ${Math.max(...printed).toFixed(2)} pt`);
    // (every node of the tree prints its words: none of the small map's short labels in their place)
    const all = words.map((w) => w.s).join(' ');
    const big = pathFrame({ of, patient, opts: { whole: true } }, { ...(ctx as object), w: W } as never);
    // (its source, the foot's "Fig. 2" and "Baveno VIII", leaves the chart on paper for the block's source line: carried as the frame's cite)
    assert.ok(f.cite && !/Fig\. \d/.test(all), `${of}: the source goes to the block's source line (${f.cite})`);
    for (const s of big.shapes) if (s.k === 'text' && !f.cite.includes((s as { s: string }).s)) assert.ok(all.includes((s as { s: string }).s), `${of}: "${(s as { s: string }).s}" prints`);
  }
});

test('the print width here is the notes\' own', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('src/ui/deck/notes-charts.ts', 'utf8'), new RegExp(`export const PRINT_CHART_W = ${PRINT_CHART_W};`));
});
