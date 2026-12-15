// A figure group's panels cut to the box that holds every panel's drawing and names, as one stage (design lead's ruling, 15 Dec 2026, "Page": air inside a figure box counts as waste;
// src/ui/deck/figures/group-crop.ts, called by handout.ts groupHTML before it shapes the grid).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cropGroup, panelFacts } from '../src/ui/deck/figures/group-crop.ts';
import { extentOf } from '../src/ui/deck/notes-wrap.ts';
import { groupHTML } from '../src/ui/deck/handout.ts';
import { ROWS } from '../src/ui/deck/figures/wrap.ts';

/** A panel 800 by 800 whose drawing fills rows [a, b) of its outline between x0 and x1 (shares of its width), a name at (nx, ny). */
function panel(a: number, b: number, x0: number, x1: number, nx: number, ny: number, extra = ''): string {
  const r = Array.from({ length: ROWS }, (_, i) => (i >= a && i < b ? x1 : 0)).join(','), l = Array.from({ length: ROWS }, (_, i) => (i >= a && i < b ? 1 - x0 : 0)).join(',');
  return `<svg${extra} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800" role="img" aria-label="p" data-wrap="${r}" data-wrap-l="${l}">`
    + `<image x="0" y="0" width="800" height="800"/><g data-name="${nx} ${ny - 6} 40 12 11"><text x="${nx}" y="${ny}">PV 12</text></g></svg>`;
}
const vbOf = (svg: string): number[] => panelFacts(svg)!.vb;

test('the panels of a group are cut to one box that holds every panel\'s drawing and names, and each panel keeps the same view', () => {
  const ps = [panel(16, 40, 0.3, 0.6, 300, 450), panel(20, 44, 0.35, 0.7, 330, 500)];
  const cut = cropGroup(ps), [v0, v1] = cut.map(vbOf);
  assert.deepEqual(v0, v1, 'one stage: every panel keeps the same view');
  assert.ok(v0![2]! * v0![3]! < 0.7 * 800 * 800, `the group's empty paper is cut off (${v0})`);
  // (each panel's drawing and names lie inside the cut view)
  for (const p of ps) {
    const e = extentOf(panelFacts(p)!), [x, y, w, h] = v0!;
    assert.ok(e.x0 * 800 >= x - 0.5 && e.x1 * 800 <= x + w + 0.5, 'its drawing\'s width inside the view');
    assert.ok((e.a / ROWS) * 800 >= y - 0.5 && (e.b / ROWS) * 800 <= y + h + 0.5, 'its drawing\'s height inside the view');
  }
  // (the outline is read again from the cut edges: no row reaches past the box)
  for (const c of cut) for (const v of panelFacts(c)!.r) assert.ok(v <= 1);
});

test('a group whose panels fill their frame, are plates, or stand on different stages is left as it came', () => {
  const full = [panel(0, ROWS, 0, 1, 300, 400), panel(10, 30, 0.3, 0.6, 300, 400)];
  assert.deepEqual(cropGroup(full), full, 'one panel to its frame: nothing is cut from any');
  const plates = [panel(16, 40, 0.3, 0.6, 300, 450, ' data-plate=""'), panel(16, 40, 0.3, 0.6, 300, 450, ' data-plate=""')];
  assert.deepEqual(cropGroup(plates), plates);
  const other = [panel(16, 40, 0.3, 0.6, 300, 450), panel(16, 40, 0.3, 0.6, 300, 450).replace('viewBox="0 0 800 800"', 'viewBox="0 0 800 600"')];
  assert.deepEqual(cropGroup(other), other);
});

test('the group\'s shape is read from the cut panels', () => {
  const ps = [panel(16, 32, 0.1, 0.9, 300, 450), panel(16, 32, 0.1, 0.9, 330, 500)];
  const aspect = (html: string): number => Number(/data-aspect="([\d.]+)"/.exec(html)![1]);
  assert.ok(aspect(groupHTML(ps)) > 1.5 * aspect(groupHTML(ps.map((p) => p.replace(/data-wrap(-l)?="[^"]*"/g, '')))), 'a wide drawing makes a wider group');
});
