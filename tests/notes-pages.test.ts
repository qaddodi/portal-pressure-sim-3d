// The full notes as sheets of two columns (src/ui/deck/notes-pages.ts). Safari prints CSS columns as one column (WebKit bugs 122214, 156300, 187610), so the two columns the owner
// picked (1 Dec 2026, "Two columns, recs 2 to 6"; docs/approved/notes-pdf-layout.md) were one column on his Mac ("i don't think it worked 2 columns"). The notes tab now fills two
// fixed columns a sheet itself and prints one sheet a page. pack() is the filling rule; it is held here over columns whose units have known heights.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack, SHEET, type Columns } from '../src/ui/deck/notes-pages.ts';
import { CSS } from '../src/ui/deck/handout.ts';

interface U { id: string; h: number; breaks?: number[] }

/** Columns of a given height (the first `short` of them under a band), each a list of [unit id, height]. */
function columns(H: number, opts: { short?: { n: number; h: number }; split?: boolean } = {}) {
  const cols: [string, number][][] = [[]];
  const cap = () => (opts.short && cols.length <= opts.short.n ? opts.short.h : H);
  const sum = () => cols.at(-1)!.reduce((a, [, h]) => a + h, 0);
  const c: Columns<U> = {
    put: (u) => { cols.at(-1)!.push([u.id, u.h]); },
    undo: () => { cols.at(-1)!.pop(); },
    over: () => sum() > cap(),
    empty: () => cols.at(-1)!.length === 0,
    next: () => { cols.push([]); },
    whole: () => !(opts.short && cols.length <= opts.short.n),
  };
  if (opts.split) c.split = (u) => {
    // (a paragraph breaks only between its sentences: the longest run of whole sentences that fits stays)
    const parts = u.breaks ?? [];
    let k = parts.length - 1;
    while (k > 0 && sum() + parts.slice(0, k).reduce((a, b) => a + b, 0) > cap()) k--;
    if (k <= 0) return null;
    c.put({ id: `${u.id}a`, h: parts.slice(0, k).reduce((a, b) => a + b, 0) });
    const rest = parts.slice(k);
    return { id: `${u.id}b`, h: rest.reduce((a, b) => a + b, 0), breaks: rest };
  };
  return { c, cols };
}

test('units fill each column in order and a unit that does not fit starts the next column whole', () => {
  const { c, cols } = columns(100);
  pack([{ id: 'a', h: 60 }, { id: 'b', h: 30 }, { id: 'c', h: 20 }, { id: 'd', h: 70 }, { id: 'e', h: 40 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [['a', 'b'], ['c', 'd'], ['e']]);
  for (const k of cols) assert.ok(k.reduce((a, [, h]) => a + h, 0) <= 100, 'no column runs over');
});

test('a paragraph of background breaks between sentences: its head ends the column, the rest starts the next', () => {
  const { c, cols } = columns(100, { split: true });
  pack([{ id: 'top', h: 70 }, { id: 'bg', h: 60, breaks: [12, 12, 12, 12, 12] }, { id: 'ask', h: 10 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [['top', 'bga'], ['bgb', 'ask']]);
  assert.equal(cols[0]!.reduce((a, [, h]) => a + h, 0), 94, 'two sentences fit, the third does not');
});

test('a unit too tall for a column under the cover band tries a whole column, and one taller than a whole column stands alone without looping', () => {
  const { c, cols } = columns(100, { short: { n: 2, h: 40 } });
  pack([{ id: 'top1', h: 60 }, { id: 'p', h: 10 }], c);
  assert.deepEqual(cols.map((k) => k.map(([id]) => id)), [[], [], ['top1', 'p']], 'never clipped under the band: it waits for a whole column');
  const t = columns(100);
  pack([{ id: 'x', h: 30 }, { id: 'giant', h: 140 }, { id: 'y', h: 10 }], t.c);
  assert.deepEqual(t.cols.map((k) => k.map(([id]) => id)), [['x'], ['giant'], ['y']]);
});

test('the sheet fits inside the page margins of both Letter and A4, and the sheets never ask the browser for columns', () => {
  const m = CSS.match(/@page \{ margin: ([\d.]+)mm ([\d.]+)mm ([\d.]+)mm; \}/);
  assert.ok(m, 'the full notes page sets its margins');
  const [top, side, foot] = [+m![1]!, +m![2]!, +m![3]!];
  for (const [name, w, h] of [['Letter', 215.9, 279.4], ['A4', 210, 297]] as const) {
    assert.ok(SHEET.w <= w - 2 * side, `${name}: the sheet is ${SHEET.w} mm wide, the page holds ${w - 2 * side}`);
    assert.ok(SHEET.h <= h - top - foot - 2, `${name}: the sheet is ${SHEET.h} mm tall, the page holds ${(h - top - foot).toFixed(1)} (2 mm spare)`);
  }
  assert.ok((SHEET.w - SHEET.gap) / 2 >= 82, 'a column is at least as wide as a printed chart (82 mm)');
  const sheets = CSS.slice(CSS.indexOf('.full.paged .sheet {'));
  assert.doesNotMatch(sheets, /columns: 2/, 'sheets are laid out by the notes tab, not by CSS columns (Safari prints those as one column)');
  assert.match(CSS, /\.full\.paged \.cols \{[^}]*grid-template-rows: minmax\(0, 1fr\)/, 'a column is the sheet\'s height, so running over is seen');
  assert.match(CSS, /\.full\.paged \.col \{[^}]*overflow: hidden/);
  assert.match(CSS, /\.full\.paged \.sheet \{ break-after: page/);
});
