// Owner's ruling L6 (27 Nov 2026, review 3531bdfa A-D15), pinned as rules over EVERY deck's tables (the baked readings, node only):
//   1. A gradient (HVPG, PPG) that moved less than 10% of its baseline reads "unchanged" (the level dash), so 16.4 to 15.2 (07.11) is not a "better"; a move of 10% or more keeps its arrow.
//   2. (reversed by the owner, 27 Nov 2026) A compared cell is its arrow and nothing else; only the reference row (Healthy, or a baseline row) prints numbers. Its number stays in the hover and for a screen reader.
//   3. The legend names the baseline the arrows are against, and the 10% rule it uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import { tableModel, dirAgainst, printedFp, UNCHANGED_UNDER } from '../src/ui/talk/table-model.ts';
import { colChars, printsValue, VALUE_CH } from '../src/ui/cards/table-words.ts';
import { STEP_REL, atShown, fpv } from '../src/ui/deck/kit/table-marks.js';
import type { Slide } from '../src/decks/schema.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));

test('a gradient or liver flow under 10% of its baseline is level, 10% or more keeps its arrow; the other columns keep the original steps', () => {
  assert.equal(UNCHANGED_UNDER, 0.1, 'one band for every column (14 Dec, review F1)');
  // (liver blood flow, his pick 4 Dec, Landmark trials summary: a covered TIPS moved it 71 to 71 in one row and 65 to 70 in the next, and only the second wore a green arrow)
  assert.equal(dirAgainst('liver', { liver: 69.8 }, { liver: 64.6 }), 0, '8% is level');
  assert.equal(dirAgainst('liver', { liver: 70.6 }, { liver: 71 }), 0);
  assert.equal(dirAgainst('liver', { liver: 81.6 }, { liver: 96.5 }), -1, '15% down is a fall');
  assert.equal(dirAgainst('hvpg', { hvpg: 15.2 }, { hvpg: 16.4 }), 0, '07.11: 16.4 to 15.2 is a drift');
  assert.equal(dirAgainst('hvpg', { hvpg: 17.6 }, { hvpg: 16.4 }), 0, 'and 16.4 to 17.6 (7%) is too');
  assert.equal(dirAgainst('ppg', { ppg: 16 }, { ppg: 17.3 }), 0);
  assert.equal(dirAgainst('hvpg', { hvpg: 14.7 }, { hvpg: 16.4 }), -1, '10.4% down is a fall');
  assert.equal(dirAgainst('hvpg', { hvpg: 18.1 }, { hvpg: 16.4 }), 1, '10.4% up is a rise');
  assert.equal(dirAgainst('hvpg', { hvpg: 8 }, { hvpg: 16.4 }), -2, 'a halving keeps its double arrow');
  assert.equal(dirAgainst('hvpg', { hvpg: 1 }, { hvpg: 0 }), 2, 'from nothing every change shows');
  assert.equal(dirAgainst('hr', { hr: 74 }, { hr: 70 }), 0, 'a heart rate 6% off is level too (one band for every column)');
  assert.equal(dirAgainst('hr', { hr: 80 }, { hr: 70 }), 1, 'and 14% keeps its arrow');
});

/** The row a row's arrows are against, as the model finds it. */
const baseOf = (rows: ReturnType<typeof pendingRows>, n: number) => {
  const r = rows[n]!, vs = r.spec.vs;
  return vs ? rows.find((x) => x.spec.key === vs || (x.spec.id && x.spec.id === vs)) ?? null : rows[0]!;
};

test('every table in every deck: a HVPG or PPG cell is level exactly when it moved under 10% of its baseline (recomputed from the slide\'s own readings)', () => {
  assert.ok(tables.length >= 30, `${tables.length} tables`);
  let seen = 0, level = 0;
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows);
    if (!m.rel) continue;
    m.rows.forEach((r, n) => {
      if (r.ref) return;
      const base = baseOf(rows, n);
      r.cells.forEach((c) => {
        if (c.kind !== 'dir' || !rows[n]!.f || !base?.f) return;
        const a = atShown(c.k, fpv(c.k, printedFp(c.k, rows[n]!.f))), b = atShown(c.k, fpv(c.k, printedFp(c.k, base.f)));
        if (a == null || b == null || (c.k === 'hvpg' && Number.isFinite(rows[n]!.f!.tipsFlow))) return;
        const under = Math.abs(a - b) < UNCHANGED_UNDER * Math.max(Math.abs(b), 1e-6);
        seen++;
        if (under) { assert.equal(c.arrow, 0, `${name} "${r.title}" ${c.k}: ${b} to ${a} is under 10%, so it is level`); level++; }
        else if (Math.abs(fpv(c.k, printedFp(c.k, rows[n]!.f!)) - fpv(c.k, printedFp(c.k, base.f))) >= STEP_REL[c.k as 'hvpg']) assert.notEqual(c.arrow, 0, `${name} "${r.title}" ${c.k}: ${b} to ${a} is 10% or more (and past the column's own step on the real change), so it keeps its arrow`);
      });
    });
  }
  assert.ok(seen >= 10, `${seen} gradient cells checked`);
  assert.ok(level >= 1, `${level} level cells (07.11's 15.3 among them)`);
});

test('07.11: the EVL row, 10 months on EVL alone, is level against the bleed, not a green "better" against the words ("the HVPG stays high")', () => {
  const t = tables.find((x) => x.name === 'next-bleed/summary')!;
  const rows = pendingRows(t.d, t.s), m = tableModel(t.s.table!, rows);
  // the row is found by its title and its numbers are the slide's own readings, never typed here (16.4 to 15.2, 15.3, 15.5 as the engine moved on)
  const at = m.rows.findIndex((r) => /^EVL, 10 months later/.test(r.title));
  assert.ok(at > 0, 'the EVL row is still in the table');
  const base = baseOf(rows, at)!;
  assert.equal(base, rows[0], 'the EVL row is compared with the bleed it follows');
  const a = atShown('hvpg', fpv('hvpg', rows[at]!.f!))!, b = atShown('hvpg', fpv('hvpg', base.f!))!;
  const hv = m.rows.map((r) => r.cells.find((c) => c.k === 'hvpg')!);
  assert.equal(hv[0]!.kind, 'ref', 'the bleed is the reference row');
  const moved = Math.abs(a - b) / b;
  assert.ok(moved < UNCHANGED_UNDER, `EVL alone leaves the portal pressure where it was, yet the model reads ${b} to ${a} mmHg (${(moved * 100).toFixed(1)}%)`);
  assert.equal(hv[at]!.arrow, 0);
  assert.equal(hv[at]!.eff, null, 'no green "better" on a drift');
});

test('arrows only (owner, 27 Nov 2026): a compared cell prints no number in any table of any deck; the reference row keeps its numbers; the number stays in the hover and for a screen reader', () => {
  let dirs = 0, refs = 0;
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    m.rows.forEach((r) => r.cells.forEach((c) => {
      if (c.kind === 'dir') {
        assert.equal(printsValue(c), false, `${name} "${r.title}" ${c.k}: a cell that compares prints its arrow only`);
        assert.ok(c.text && c.sr.includes(c.text), `${name} "${r.title}" ${c.k}: but its number is still its hover and its screen-reader words`);
        dirs++;
      } else if (c.kind === 'ref') { assert.equal(printsValue(c), true, `${name} "${r.title}" ${c.k}: the reference row keeps its number`); refs++; }
      else assert.equal(printsValue(c), false);
    }));
    // (so a column is as wide as its reference number needs, or an arrow's room: an arrow-only column never asks for a value's width)
    m.cols.forEach((col, j) => {
      const cells = m.rows.map((r) => r.cells[j]);
      const ref = Math.max(0, ...cells.map((c) => (c?.kind === 'ref' ? Math.max(...c.text.split(/\s+/).map((w) => w.length)) : 0)));
      const small = cells.every((c) => !c || c.kind === 'dir' || c.kind === 'wave' || c.kind === 'pend' || c.kind === 'blank');
      if (small) assert.equal(colChars(cells), VALUE_CH, `${name} ${col.k}: no reference number, so the column is the arrows' room`);
      else if (ref) assert.ok(colChars(cells) >= ref, `${name} ${col.k}: the reference number fits`);
    });
  }
  assert.ok(dirs > 100 && refs > 30, `${dirs} compared cells, ${refs} reference cells`);
  const tsx = readFileSync(new URL('../src/ui/cards/TableCard.tsx', import.meta.url), 'utf8');
  const dir = tsx.slice(tsx.indexOf('default: {'), tsx.indexOf('export function headOver'));
  assert.match(dir, /<Arrow n=\{c\.arrow\} \/><span className="sr-only">/, 'the card draws the arrow');
  assert.doesNotMatch(dir, /dk-cv|bpBreaks|\{c\.text\}</, 'and no number beside it (only the hover title says it)');
});

test('the legend still reads right with arrows only: the arrow key is as it was, and the units line (the reference row\'s numbers) stays only where a reference row prints numbers', () => {
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows);
    // (the units stand under the heads since 5 Dec 2026, his pick "Both"; the legend has no "Units:" sentence)
    assert.ok(!m.legend.includes('Units:'), `${name}: the units are under the heads`);
    if (!m.rows.some((r) => r.ref)) assert.ok(m.cols.every((c) => !c.unit), `${name}: no row prints a number, so there are no units to give`);
    assert.doesNotMatch(m.legend, /value in|each cell prints/i, `${name}: the legend promises no number in a cell`);
  }
  const t = tables.find((x) => /^The HVPG rises only with sinusoidal/.test(x.s.title ?? ''));
  assert.ok(t, 'the Sites and causes summary table (the one Mohammad captured)');
  const sites = tableModel(t.s.table!, pendingRows(t.d, t.s));
  assert.match(sites.legend, /^↑ above normal, ↓ below(; a red ↑ is past the red cut-off)?; • within normal(\. ○ [^.]+)?\.$/, 'single arrows only since d8cbed254, 16 Dec');
  assert.deepEqual(sites.cols.map((c) => c.unit), [...sites.cols.filter((c) => !/^(saag|tp)$/.test(c.k)).map(() => 'mmHg'), ...sites.cols.filter((c) => /^(saag|tp)$/.test(c.k)).map(() => 'g/dL')], 'its pressures say mmHg, the SAAG and protein g/dL, under their heads');
});

test('every table\'s legend names its baseline and, where a gradient is shown, the 10% rule', () => {
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows), gradient = true;
    if (m.rel) {
      assert.match(m.legend, / (than|from) \S/, `${name}: names what the arrows are against`);
      if (gradient && /• unchanged/.test(m.legend)) assert.match(m.legend, /unchanged( from [^;.]+)? \(a change under 10%, or too small to read\)/, `${name}: says what level means`);
    } else assert.match(m.legend, /above normal|below|past the red cut-off|within normal/, `${name}: the marks it prints are against normal`);
  }
});
