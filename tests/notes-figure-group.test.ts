// The figure group of the Lecture notes (owner, 14 Dec 2026: timelines, sliders and buttons print several figures as one lettered panel): the keys, the panel tag, the grid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIG_MAX, LABEL_MAX, colsOf, figKey, gridOf, legendOf, lensesOf, panelLetter, panelsOf, readPanel, svgAspect, tagPanel } from '../src/ui/deck/figures/group.ts';

const svg = (w = 340, h = 280): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="x"><image href="data:,"/></svg>`;

test('a block\'s figures keep their keys in print order: the id, then id#2, id#3', () => {
  assert.equal(figKey('a1', 1), 'a1');
  assert.equal(figKey('a1', 2), 'a1#2');
  assert.equal(figKey('a1', 6), 'a1#6');
  const m = new Map([['a1', svg()], ['a1#2', svg()], ['a1#3', svg()], ['a1#5', svg()]]);
  assert.equal(panelsOf(m, 'a1').length, 3, 'a gap ends the group');
  assert.equal(panelsOf(m, 'zz').length, 0);
  assert.equal(panelsOf(undefined, 'a1').length, 0);
  assert.equal(panelsOf(new Map([['a1', '<p>no</p>']]), 'a1').length, 0);
  const many = new Map(Array.from({ length: 9 }, (_, i) => [figKey('b', i + 1), svg()] as const));
  assert.equal(panelsOf(many, 'b').length, FIG_MAX);
});

test('a panel tag survives the round trip and keeps the picture whole', () => {
  const t = tagPanel(svg(), { label: 'Albumin "2.5" & more', lens: 'pressure' });
  assert.ok(t.startsWith('<svg '), 'still an svg');
  assert.ok(t.endsWith('</svg>') && t.includes('<image href="data:,"/>'));
  assert.deepEqual(readPanel(t), { label: 'Albumin "2.5" & more', lens: 'pressure' });
  assert.deepEqual(readPanel(svg()), { label: '', lens: null });
  const again = tagPanel(t, { label: 'Day 90' });
  assert.deepEqual(readPanel(again), { label: 'Day 90', lens: null }, 'a second tag replaces the first');
  assert.equal((again.match(/data-panel=/g) ?? []).length, 1);
  assert.ok(readPanel(tagPanel(svg(), { label: 'x'.repeat(100) })).label.length <= LABEL_MAX);
  assert.equal(tagPanel('<p>not an svg</p>', { label: 'a' }), '<p>not an svg</p>');
});

test('the grid: two and three in a row, four two by two, five and six two rows of three; the group scales as one picture', () => {
  assert.deepEqual([2, 3, 4, 5, 6].map(colsOf), [2, 3, 2, 3, 3]);
  const a = 340 / 280;
  for (let n = 2; n <= FIG_MAX; n++) {
    const g = gridOf(n, a);
    assert.equal(g.rows, Math.ceil(n / g.cols));
    assert.ok(g.pw > 0.2 && g.pw * g.cols + g.gap * g.cols <= 1.0001, `${n}: the row fits`);
    assert.ok(g.aspect > 0.8 && g.aspect < 6, `${n}: aspect ${g.aspect}`);
  }
  assert.ok(gridOf(2, a).aspect > gridOf(4, a).aspect, 'more rows, taller group');
});

test('the shared caption: letters with labels, and each lens once with the panels it colours', () => {
  assert.equal(panelLetter(0), 'a'); assert.equal(panelLetter(2), 'c');
  assert.deepEqual(legendOf(['Day 0', '', 'Day 90']), ['a Day 0', 'b', 'c Day 90']);
  assert.deepEqual(lensesOf(['p', 'p', null]), [{ lens: 'p', letters: ['a', 'b'] }]);
  assert.deepEqual(lensesOf(['p', 'q', 'p']), [{ lens: 'p', letters: ['a', 'c'] }, { lens: 'q', letters: ['b'] }]);
  assert.deepEqual(lensesOf([null, null]), []);
  assert.equal(svgAspect(svg(340, 400)), 0.85);
  assert.equal(svgAspect('<svg>'), 0);
});
