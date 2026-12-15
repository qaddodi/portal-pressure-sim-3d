// Every lone figure of the printed notes is cut to what it draws and names, wherever it prints (15 Dec 2026, Mohammad: "every figure's size and crop", "figures should grow to fill gaps").
// The plate path cut its figure as it read it (notes-wrap.ts figureOf calls trimEmpty), so a figure that printed in a column, or in a piece of a block that goes on, kept the stage's
// empty bands: HVPG Fig 4 on Letter printed 13 mm of paper above and below the lobule, Variceal bleed Fig 8 15 mm over its drawing. notes-pages.ts trimFigures cuts every lone figure
// before the sheets are laid; a group's panels are cut together where the group is made (figures/group-crop.ts) and are left as they are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRIM_ROWS } from '../src/ui/deck/notes-wrap.ts';
import { paginate, sheetBox, trimFigures } from '../src/ui/deck/notes-pages.ts';
import { Doc, El, all, block, el } from './notes-wrap-dom.ts';

const asEl = (e: El): HTMLElement => e as unknown as HTMLElement;
/** An outline of 48 rows with `top` empty rows over the drawing and `foot` under it. */
const banded = (top: number, foot: number): string => [...Array(top).fill(0), ...Array(48 - top - foot).fill(0.6), ...Array(foot).fill(0)].join(',');
/** The empty rows at the top and at the foot of a figure's outline. */
function bands(svg: El): [number, number] {
  const r = (svg.getAttribute('data-wrap') ?? '').split(',').map(Number);
  const a = r.findIndex((v) => v > 0.01), b = [...r].reverse().findIndex((v) => v > 0.01);
  return [a, b];
}
const lone = (root: El): El[] => all(root).filter((e) => e.classList.contains('fig-pic') && !e.classList.contains('gp')).map((e) => e.children[0]!).filter((s) => s?.tagName === 'svg');

test('trimFigures cuts every lone figure, in a block\'s top or in a piece that goes on, and leaves a group\'s panels and a trimmed figure as they are', () => {
  const d = new Doc();
  const mk = (cls: string): El => {
    const svg = el(d, 'svg', '');
    svg.setAttribute('viewBox', '0 0 818 792'); svg.setAttribute('height', '792'); svg.setAttribute('data-wrap', banded(7, 7));
    return el(d, 'div', cls, 0, svg);
  };
  const top = el(d, 'div', 'top', 0, el(d, 'figure', 'fig', 0, mk('fig-pic')));
  const cont = el(d, 'div', 'top cont', 0, el(d, 'figure', 'fig', 0, mk('fig-pic')));
  const panel = mk('fig-pic gp');
  const root = el(d, 'section', 'layout full', 0, el(d, 'section', 'slide', 0, top), el(d, 'section', 'slide', 0, cont), el(d, 'figure', 'fig group', 0, el(d, 'div', 'gp-grid', 0, panel)));
  trimFigures(asEl(root) as unknown as Element);
  for (const svg of lone(root)) {
    const [a, b] = bands(svg);
    assert.ok(a < TRIM_ROWS && b < TRIM_ROWS, `a lone figure keeps under ${TRIM_ROWS} empty rows at its top and foot (${a}, ${b}): ${svg.getAttribute('viewBox')}`);
  }
  assert.equal(panel.children[0]!.getAttribute('viewBox'), '0 0 818 792', 'a group\'s panel is left to the group\'s own cut');
  const once = lone(root).map((s) => s.getAttribute('viewBox'));
  trimFigures(asEl(root) as unknown as Element);
  assert.deepEqual(lone(root).map((s) => s.getAttribute('viewBox')), once, 'a figure already cut is left as it is');
});

test('every lone figure prints without the stage\'s empty bands on Letter, A4 and the iPhone dialog, whether it is laid as a plate or set in a column', () => {
  for (const box of [sheetBox('letter', false), sheetBox('a4', false), sheetBox('letter', true)]) {
    const d = new Doc();
    // (short and long blocks, so some figures are plates and some go in the columns: a block that comes late on a sheet is set in a column, its figure a column wide)
    const says = [2, 30, 3, 60, 4, 2, 45, 3];
    const blocks = says.map((n, i) => block(d, { say: n, fig: { rows: banded(5 + (i % 3), 6 + (i % 2)) } }));
    const cover = el(d, 'header', 'cover', 160);
    const full = el(d, 'section', 'layout full', 0, cover, ...blocks, el(d, 'p', 'foot', 20));
    d.body.append(el(d, 'main', '', 0, full));
    paginate(d as unknown as Document, asEl(full), { box, head: 'Talk', label: 'Lecture notes' });
    const figs = lone(full);
    assert.equal(figs.length, says.length, 'each figure prints once');
    for (const svg of figs) {
      const [a, b] = bands(svg);
      assert.ok(a < TRIM_ROWS && b < TRIM_ROWS, `no band of ${TRIM_ROWS} empty rows or more at a figure's top or foot (${a}, ${b}), wherever it prints`);
    }
  }
});
