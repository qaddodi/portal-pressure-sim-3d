// The figure group of the Lecture notes (owner, 14 Dec 2026: timelines, sliders and buttons print several figures as one lettered panel): the keys, the panel tag, the grid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIG_MAX, LABEL_MAX, colsOf, figKey, gridOf, legendOf, lensesOf, panelLetter, panelsOf, readPanel, svgAspect, tagPanel } from '../src/ui/deck/figures/group.ts';
import { sideFives } from '../src/ui/deck/notes-side.ts';
import { sheetBox } from '../src/ui/deck/notes-pages.ts';
import { Doc, type El } from './notes-wrap-dom.ts';

const svg = (w = 340, h = 280): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="x"><image href="data:,"/></svg>`;

test('a block\'s figures keep their keys in print order: the id, then id#2, id#3', () => {
  assert.equal(figKey('a1', 1), 'a1');
  assert.equal(figKey('a1', 2), 'a1#2');
  assert.equal(figKey('a1', 6), 'a1#6');
  const m = new Map([['a1', svg()], ['a1#2', svg()], ['a1#3', svg()], ['a1#5', svg()]]);
  assert.equal(panelsOf(m, 'a1').length, 3, 'a gap ends the group');
  assert.equal(panelsOf(m, 'zz').length, 0);
  // (a state that came out as another's picture is a bare svg marked data-same: kept, never printed, the panels close up)
  const same = new Map([['s', svg()], ['s#2', '<svg xmlns="http://www.w3.org/2000/svg" data-same="s" width="0" height="0"/>'], ['s#3', svg()]]);
  assert.equal(panelsOf(same, 's').length, 2);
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

import { loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { groupHTML, handoutHTML } from '../src/ui/deck/handout.ts';

const panel = (id: string, label: string, lens: string | null): string => tagPanel(figureSvg({
  stage: { x: 0, y: 0, w: 340, h: 280 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'figure',
  wrap: { id, mask: 'data:image/png;base64,AA', rows: Array.from({ length: 48 }, () => 0.8) },
}), { label, lens });

test('a group prints as one figure: lettered panels, one caption, each lens once, ids that do not clash', () => {
  const html = groupHTML([panel('p', 'Day 0', 'pressure'), panel('p', 'Day 90', 'pressure'), panel('p', 'Day 180', 'flow')], 3);
  assert.equal((html.match(/class="fig-pic gp"/g) ?? []).length, 3);
  assert.ok(html.includes('<b class="gp-no">a</b>') && html.includes('<b class="gp-no">c</b>'));
  assert.equal((html.match(/<b class="fk-no">Fig\. 3<\/b>/g) ?? []).length, 1, 'one number for the group');
  assert.ok(html.includes('<b>a</b> Day 0') && html.includes('<b>c</b> Day 180'));
  // (two lenses: each key says which panels it colours)
  assert.equal((html.match(/class="gp-for"/g) ?? []).length, 2);
  assert.ok(html.includes('<b class="gp-for">a, b</b>') && html.includes('<b class="gp-for">c</b>'));
  assert.ok(html.includes('data-cap-keys="3"'));
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]!);
  assert.equal(new Set(ids).size, ids.length, `ids are unique: ${ids.join(' ')}`);
  for (const m of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]!), `${m[1]} is defined`);
  assert.ok(/data-aspect="[\d.]+"/.test(html) && /data-cap-chars="\d+"/.test(html));
  // (one lens for all: one key, no letters)
  const one = groupHTML([panel('q', 'a', 'pressure'), panel('q', 'b', 'pressure')], 1);
  assert.ok(!one.includes('gp-for'));
});

test('a talk block with several figures in the map prints one group, numbered once; one figure prints as before', async () => {
  const d = (await loadBuiltin('circulation'))!, asks = figureAsks(d);
  assert.ok(asks.length >= 3);
  const m = new Map<string, string>();
  asks.forEach((a, i) => {
    const n = i === 0 ? 3 : 1;
    for (let k = 1; k <= n; k++) m.set(figKey(a.block, k), panel(`${a.block}-${k}`, `Step ${k}`, a.lens));
  });
  const html = handoutHTML(d, [], '', undefined, m);
  assert.equal((html.match(/<figure class="fig group"/g) ?? []).length, 1);
  assert.equal((html.match(/<figure class="fig"/g) ?? []).length, asks.length - 1);
  assert.ok(html.includes('<b class="fk-no">Fig. 1</b>') && html.includes('<b class="fk-no">Fig. 2</b>'));
  assert.equal((html.match(/<b class="fk-no">Fig\. 1<\/b>/g) ?? []).length, 1);
});

test('panels named for their lens keys are said once: no legend row when the keys carry the letters', () => {
  const same = groupHTML([panel('r', 'Oxygen', 'oxygen'), panel('r', 'Pressure', 'pressure')], 2);
  assert.ok(!same.includes('gp-legend-row'), 'the keys say a Oxygen and b Pressure');
  assert.ok(same.includes('<b class="gp-for">a</b>') && same.includes('<b class="gp-for">b</b>'));
  const other = groupHTML([panel('s', 'Healthy', 'pressure'), panel('s', 'Cirrhosis', 'pressure')], 2);
  assert.ok(other.includes('gp-legend-row'), 'labels that name something else keep their line');
});

test('steps of which some share the monitor before stand with no empty slot: the pictures in their grid, the monitors there are in a row under them, each by its letter', () => {
  const mon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 150"><path d="M0 0h300"/></svg>';
  const ps = [0, 1, 2, 3].map((i) => panel('m', `Step ${i + 1}`, 'pressure'));
  const some = groupHTML(ps, 6, null, [mon, '', '', mon]);
  // (no picture cell carries a monitor slot: the pictures keep their own shape, and two monitors follow after a break, lettered a and d)
  assert.doesNotMatch(some, /class="fig-pic gp mon"/);
  const tail = some.slice(some.indexOf('gp-br'));
  assert.deepEqual([...tail.matchAll(/class="fig-pic gp gp-m"[^>]*><b class="gp-no">(\w)</g)].map((m) => m[1]), ['a', 'd']);
  // (the group's shape counts two rows of pictures and one row of monitors, not two rows of picture and monitor)
  const all = groupHTML(ps, 6, null, [mon, mon, mon, mon]);
  const asp = (h: string): number => Number(/data-aspect="([\d.]+)"/.exec(h)![1]);
  assert.ok(asp(some) > asp(all) * 1.15, `${asp(some)} vs ${asp(all)}`);
  assert.match(all, /class="fig-pic gp mon"/);
});

test('five panels go two to a row where the sheet holds them larger, and stay three to a row where it does not (owner, 25 Dec)', () => {
  const px = (mm: number): number => (mm * 96) / 25.4, widthPx = px(186);
  const lay = (room: number) => {
    const doc = new Doc(), box = (cls: string, ...kids: El[]): El => { const e = doc.createElement('div'); e.className = cls; e.append(...kids); return e; };
    const size = (e: El, k: string, v: () => number): void => { Object.defineProperty(e, k, { get: v }); };
    const cap = box('fig-key gp-cap'), slot = box('gp-side'), grid = box('gp-grid', slot), fig = box('fig group', grid, cap), body = box('plate-body', fig), sheet = box('sheet', box('band plate-band', box('plate at-c', body)));
    fig.setAttribute('data-pw', '0.3033'); grid.setAttribute('data-cols', '3');
    const tall = (): number => (grid.getAttribute('data-cols') === '2' ? px(Number.parseFloat(body.style.getPropertyValue('--fw'))) * 1.3 : 400);
    size(body, 'clientWidth', () => widthPx); size(fig, 'offsetWidth', () => widthPx); size(fig, 'offsetHeight', tall);
    size(sheet, 'scrollHeight', () => tall() + 100); size(sheet, 'clientHeight', () => room);
    const widened = sideFives(box('full', sheet, box('sheet')) as unknown as HTMLElement, sheetBox());
    return { grid, fig, cap, body, slot, widened };
  };
  const roomy = lay(2000);
  assert.equal(roomy.grid.getAttribute('data-cols'), '2');
  assert.equal(roomy.cap.parentElement?.className, 'gp-side', 'the caption stands in the sixth place');
  assert.equal(roomy.cap.parentElement?.parentElement, roomy.grid);
  assert.equal(roomy.widened.size, 1, 'its sheet is judged by the blank it had before');
  const full = lay(600);
  assert.equal(full.grid.getAttribute('data-cols'), '3');
  assert.equal(full.cap.parentElement, full.fig, 'the caption is back under the panels');
  assert.deepEqual([full.slot.parentElement === full.grid, full.slot.children.length], [true, 0], 'the sixth place stays, empty');
  assert.equal(full.body.getAttribute('style'), null, 'and the plate as it was laid');
  assert.equal(full.widened.size, 0);
});
