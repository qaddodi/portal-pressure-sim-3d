// On paper every Baveno algorithm prints whole (owner, 1 Dec 2026: "for algorithms from Baveno, we should be able to include the FULL algorithm not abbreviated one in the notes.
// do it right"). The printed notes lay a chart out at 330 px, under the 420 px a score card needs and the 104 px a leaf a tree needs on screen, so the first-visit tree and the score,
// grid and ladder cards printed as the small map. On paper (opts.paper) the path is laid out whole, at paperWidthOf, and drawn at the print width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, WORST, pathLayout, paperWidthOf, isCardKind } from '../src/ui/charts/path/model.ts';
import { pathFrame, PAPER_FLOW_W } from '../src/ui/charts/path/frame.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { chartType } from '../src/ui/charts/type.ts';
// (notes-charts.ts PRINT_CHART_W; that module loads the cards, which plain node cannot)
const PRINT_CHART_W = 420;
import { PAPER, MARGINS, GAP } from '../src/ui/deck/notes-pages.ts';

// (the narrowest printed column, mm: Letter less its margins and the gap, halved; at 96 px an inch a pt is 4/3 px)
const COL_MM = (PAPER.w - 2 * MARGINS[1] - GAP) / 2, COL_PX = (COL_MM * 96) / 25.4;

test('every algorithm prints its whole chart, never the small map, its smallest word 7 pt as printed in the narrowest column', () => {
  const ctx = { w: PRINT_CHART_W, pal: paletteOf('light'), type: chartType('desktop'), look: 'light', fit: 1, still: true } as never;
  for (const of of Object.keys(PATHS)) {
    const patient = (WORST as Record<string, unknown>)[of];
    const W = Math.max(PAPER_FLOW_W, paperWidthOf(of));
    const L = pathLayout(of, patient, W, { whole: true });
    assert.equal(L.compact, false, `${of}: whole on paper`);
    if (!isCardKind((PATHS as Record<string, { kind?: string }>)[of]!.kind)) assert.ok(L.tree, `${of}: the branching tree`);
    const f = pathFrame({ of, patient, opts: { paper: true } }, ctx);
    // (laid out at PAPER_FLOW_W, or at its own width where it needs more and then set across both columns at its natural size: svg.ts data-wide)
    assert.equal(Math.round(f.w), W, `${of}: drawn at ${W}`);
    assert.equal(!!f.wide, paperWidthOf(of) > PAPER_FLOW_W, `${of}: wide only where a column cannot hold it`);
    const words = f.shapes.filter((s) => s.k === 'text') as { size: number; s: string }[];
    // (a wide one is set at its natural size across the Letter text width, smaller only where it is wider than that)
    const BAND_PX = ((PAPER.w - 2 * MARGINS[1]) * 96) / 25.4;
    const small = Math.min(...words.map((s) => s.size)) * (f.wide ? Math.min(1, BAND_PX / f.w) : COL_PX / f.w) * 0.75;
    assert.ok(small >= (f.wide ? 7.5 : 8), `${of}: smallest word ${small.toFixed(1)} pt as printed (a flowchart's words are 8 pt and more)`);
    // (every node of the tree prints its words: none of the small map's short labels in their place)
    const all = words.map((w) => w.s).join(' '), flat = all.replace(/- /g, '-');
    const big = pathFrame({ of, patient, opts: { whole: true } }, { ...(ctx as object), w: W } as never);
    // (its source, the foot's "Fig. 2" and "Baveno VIII", leaves the chart on paper for the block's source line: carried as the frame's cite)
    assert.ok(f.cite && !/Fig\. \d/.test(all), `${of}: the source goes to the block's source line (${f.cite})`);
    // (a word the screen's narrow stage column hyphenates ("decompensa-" and "tion") prints whole in the paper's table rows)
    const said = (t: string): boolean => all.includes(t) || flat.includes(t) || (t.endsWith('-') && (all.includes(t.slice(0, -1)) || flat.includes(t.slice(0, -1))));
    // (the screen's chips line is the one thing that stays off the paper: tests/notes-path-no-chips.test.ts)
    const chipsBottom = L.chipsH;
    for (const s of big.shapes) if (s.k === 'text' && (s as { y: number }).y > chipsBottom && !f.cite.includes((s as { s: string }).s)) assert.ok(said((s as { s: string }).s), `${of}: "${(s as { s: string }).s}" prints`);
  }
});

test('the print width here is the notes\' own', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('src/ui/deck/chart-widths.ts', 'utf8'), new RegExp(`export const PRINT_CHART_W = ${PRINT_CHART_W};`));
});
