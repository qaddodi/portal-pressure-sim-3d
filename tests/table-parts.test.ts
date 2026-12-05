// A summary table cut into slides (decks/overlay.ts SPLIT_PAGES) shows on every slide the rows its arrows read against (root-cause audit, 5 Dec 2026): Gastric varices'
// coils and splenectomy said "vs splenic vein thrombosis" with that row two slides back, and a table read against its first row lost that row on every later slide.
// One rule for every table in every deck: a part shows its own rows and the rows they read against (partRowsOf), the cut keeps the tallest part shortest (tableCuts),
// and no part shows more rows than the even share its slide count was measured at.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { SPLIT_PAGES, partRowsOf, rowRefs, tableCuts } from '../src/decks/overlay.ts';
import { tableModel, shownRows } from '../src/ui/talk/table-model.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import type { Slide } from '../src/decks/schema.ts';
import { lcFirst } from '../src/engine/hales/portal/lc-first.js';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));
const parts = tables.filter(({ s }) => s.table!.window);

test('the cut: a part shows the rows its own read against, and the tallest part is as short as it can be', () => {
  // (a table read against its first row: the first row heads every part)
  const first = [null, 0, 0, 0, 0, 0];
  assert.deepEqual(tableCuts(first, 2), [[0, 3], [3, 6]]);
  assert.deepEqual(partRowsOf(first, [3, 6]), [0, 3, 4, 5]);
  // (pairs that read against their own reference row: the cut falls between pairs, so nothing repeats)
  const pairs = [null, 0, null, 2, null, 4, null, 6];
  assert.deepEqual(tableCuts(pairs, 2), [[0, 4], [4, 8]]);
  assert.deepEqual(partRowsOf(pairs, [4, 8]), [4, 5, 6, 7]);
  // (a row read against a row that reads against the first: both stand above it)
  assert.deepEqual(partRowsOf([null, 0, 1], [2, 3]), [0, 1, 2]);
  // (rows that read against nothing: an even share, earlier parts taking the extra one)
  assert.deepEqual(tableCuts([null, null, null, null, null], 2), [[0, 3], [3, 5]]);
});

test('the rows a table reads against are the ones its own model names', () => {
  assert.ok(tables.length >= 30, `${tables.length} tables`);
  const wrong: string[] = [];
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows), refs = rowRefs(s.table!.of, s.table!.vs);
    m.rows.forEach((r, n) => {
      const j = refs[n];
      // (a row whose model names the row it reads against: the same row; one read against a slide the table does not list names no row of it)
      if (r.vs && j != null && r.vs !== `vs ${lcFirst(rows[j]!.title)}`) wrong.push(`${name} row ${n + 1}: the model says "${r.vs}", the cut reads it against "${rows[j]!.title}"`);
      // (a table that reads every row against its first: each row's reference is that first row)
      if (m.rel && !r.ref && n > 0 && j == null && !rows[n]!.spec.vs) wrong.push(`${name} row ${n + 1}: read against the first row, and the cut does not know it`);
      if (r.ref && j != null) wrong.push(`${name} row ${n + 1}: a reference row, and the cut reads it against row ${j + 1}`);
    });
  }
  assert.deepEqual(wrong, []);
});

test('every part of a split table shows the row each of its rows reads against, and at least one row of its own', () => {
  assert.ok(parts.length >= 10, `${parts.length} parts`);
  const wrong: string[] = [];
  for (const { d, s, name } of parts) {
    const t = s.table!, rows = pendingRows(d, s), m = tableModel(t, rows), refs = rowRefs(t.of, t.vs);
    const shown = new Set(shownRows(t, m.rows).map(({ n }) => n));
    const [from, to] = t.window!;
    if (to <= from) wrong.push(`${name}: no row of its own`);
    for (const n of shown) {
      const j = refs[n];
      if (j != null && !shown.has(j)) wrong.push(`${name}: "${rows[n]!.title}" reads against "${rows[j]!.title}", which is not on this slide`);
    }
  }
  assert.deepEqual(wrong, []);
});

test('every part shows fewer rows than the whole table (a cut that repeats every row splits nothing)', () => {
  // (whether a part fits its card is the no-GPU walk's to say, npm run layout-check: node has no row heights. Gastric varices takes four slides, not three,
  // because three would leave a part of four rows with its references, one more than the three the walk saw fit)
  const wrong: string[] = [];
  for (const { s, name } of parts) {
    assert.ok(SPLIT_PAGES[name.replace(/-\d+$/, '')], `${name}: a part of a slide the split table does not list`);
    const len = s.table!.of.length, shown = shownRows(s.table!, s.table!.of).length;
    if (shown >= len) wrong.push(`${name}: shows ${shown} of ${len} rows`);
  }
  assert.deepEqual(wrong, []);
});
