// Mohammad, 6 Dec 2026, slide 13 of Sites and causes on an iPhone: the units row of the table's heads read "MM MM MM MM MMH MMH G/D G/D" and the group name "ASCITES" ran off the table's right edge.
// ROOT CAUSE (the shared table head, TableCard + css3d-over-2d.css, so every table in every deck): (1) each unit stood in its own column, 24 px on a phone, though "mmHg" at 12 px needs ~30, and the next
// column's filled cell painted over it; (2) the units inherited the heads' capitals (`text-transform: uppercase`), turning "mmHg" into "MMHG" and "g/dL" into "G/D"; (3) a group name was only ever as wide as
// the columns it stands over, and nothing measured it. The rule (table-heads.ts "The bands"): a unit is written as it is; one shared by neighbouring columns of a group is written once across them;
// what is still wider than its columns makes them wider (the name gives way); else a group name stands wider than its columns, never cut and never smaller.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import { tableModel } from '../src/ui/talk/table-model.ts';
import { unitRuns, bandNeeds, bandFits } from '../src/ui/cards/table-heads.ts';
import type { Slide } from '../src/decks/schema.ts';
import { ensureChartsBaked } from './baked-decks.ts';
import { parseCss } from './css-parse.ts';

ensureChartsBaked();
const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));
const css = readFileSync('src/ui/css3d-over-2d.css', 'utf8'), tsx = readFileSync('src/ui/cards/TableCard.tsx', 'utf8');

test('a unit shared by neighbouring columns of one group is written once across them', () => {
  assert.deepEqual(unitRuns(['mmHg', 'mmHg', 'mmHg', 'g/dL', 'g/dL'], ['Pressures', 'Pressures', 'Pressures', 'Ascites', 'Ascites']),
    [{ unit: 'mmHg', span: 3, from: 0 }, { unit: 'g/dL', span: 2, from: 3 }]);
  assert.deepEqual(unitRuns(['mmHg', 'mmHg'], ['Pressures', 'Ascites']).map((r) => r.span), [1, 1], 'never across two groups');
  assert.deepEqual(unitRuns(['mmHg', 'mm', 'mmHg'], ['', '', '']).map((r) => r.span), [1, 1, 1], 'a run is consecutive columns only');
});

test('a band asks each column it stands over for its share of the text, and the most any band over or under it asks', () => {
  assert.deepEqual(bandNeeds([{ px: 70, span: 2, from: 6 }, { px: 30, span: 1, from: 7 }], 8), [0, 0, 0, 0, 0, 0, 35, 35]);
  assert.deepEqual(bandNeeds([{ px: 36, span: 6, from: 0 }], 8), [6, 6, 6, 6, 6, 6, 0, 0]);
  assert.equal(bandFits(50.4, 50), true, 'a pixel is rounding');
  assert.equal(bandFits(64, 50), false);
});

test('every table in every deck: its unit runs cover each column once and never cross a group', () => {
  let withUnits = 0;
  for (const t of tables) {
    const cols = tableModel(t.s.table!, pendingRows(t.d, t.s)).cols;
    const runs = unitRuns(cols.map((c) => c.unit), cols.map((c) => c.group));
    assert.equal(runs.reduce((a, r) => a + r.span, 0), cols.length, t.name);
    for (const r of runs) {
      const part = cols.slice(r.from, r.from + r.span);
      assert.ok(part.every((c) => c.unit === r.unit && c.group === part[0]!.group), `${t.name}: a run shares one unit and one group`);
    }
    if (cols.some((c) => c.unit)) withUnits++;
  }
  assert.ok(withUnits >= 1, 'some tables print units');
});

test('Sites and causes 13: six pressures share "mmHg" and the ascites pair shares "g/dL"', () => {
  const t = tables.find((x) => x.d.id === 'sites' && x.s.id === 'summary') ?? tables.find((x) => x.s.id === 'summary' && x.s.table!.asc)!;
  const cols = tableModel(t.s.table!, pendingRows(t.d, t.s)).cols;
  const runs = unitRuns(cols.map((c) => c.unit), cols.map((c) => c.group)).filter((r) => r.unit);
  assert.deepEqual(runs.map((r) => [r.unit, r.span]), [['mmHg', 6], ['g/dL', 2]]);
});

const rules = parseCss('src/ui/css3d-over-2d.css', css);
const decl = (sel: string, prop: string): string | undefined => rules.find((r) => r.sel === sel && r.decls.some((d) => d.prop === prop))?.decls.find((d) => d.prop === prop)?.value;

test('the units row is not set in capitals, one unit stands across its run, and the group names are never cut or shrunk', () => {
  assert.equal(decl('.pz .pz-table.dk-pztable thead tr.th-unit > th', 'text-transform'), 'none', 'a unit is written as it is (mmHg, g/dL)');
  assert.equal(decl('.pz-table.dk-pztable thead tr.th-unit th.u', 'grid-column'), 'span var(--us, 1)');
  // the last resort keeps the size and the group's name whole: wider than its columns, the last group's ending at the table's edge
  const gt = rules.filter((r) => r.sel.includes('.dk-gt'));
  assert.ok(gt.length >= 3, 'the last resort is written');
  assert.equal(gt.find((r) => r.sel.endsWith('th.num.g:last-child'))?.decls.find((d) => d.prop === 'justify-content')?.value, 'flex-end');
  for (const r of gt) for (const d of r.decls) {
    assert.ok(!['font-size', 'letter-spacing', 'transform', 'scale', 'zoom'].includes(d.prop), `text never shrinks to fit (${r.sel} sets ${d.prop})`);
    assert.ok(!(d.prop === 'overflow' && d.value !== 'visible'), `${r.sel}: a group name is never cut`);
    assert.ok(!(d.prop === 'display' && d.value === 'none'), `${r.sel}: nothing pops out`);
  }
});

test('the fit pass judges the bands before the table is measured for its edge, in every way the heads stand', () => {
  const fit = /const fit = \(\) => \{([\s\S]*?)\n    \};/.exec(tsx)?.[1] ?? '';
  const at = (t: string): number => fit.indexOf(t);
  assert.ok(at('bandsFit(plainNames)') > at('setHeads(tr, box, next)'), 'one judgement for every mode, after the heads are written');
  assert.ok(at('bandsFit(plainNames)') < at("if (next === 'slant') slant()"), 'the slant reads the columns as the bands left them');
  assert.ok(at('bandsFit(plainNames)') < at('const over = past()'), 'a column made wider for a band is part of the edge check');
  const from = tsx.indexOf('const bandsFit = '), room = tsx.indexOf('bandNeeds(', from), then = tsx.indexOf('roomFits(', room), last = tsx.indexOf("classList.add('dk-gt')", then);
  assert.ok(from > 0 && room > from && then > room && last > then, 'order: room for the columns (the name giving way), then the group name stands wider');
});

test('a unit the name column cannot make room for stands whole under dk-gt, like a group name: visible, centred, above the next cell (capture 6466cbe6, every table that reaches dk-gt)', () => {
  assert.match(tsx, /bandCells\(\)[\s\S]*th\.u/, 'the fit judges the units with the group names, so every table with units reaches dk-gt');
  assert.match(tsx, /classList\.add\('dk-gt'\)/);
  const rule = css.split('\n').find((l) => l.includes('.dk-gt thead tr.th-unit th.u'));
  assert.ok(rule, 'a dk-gt rule for the unit cells exists');
  for (const want of ['display: flex', 'justify-content: center', 'overflow: visible', 'z-index: 1']) assert.ok(rule!.includes(want), `unit rule has ${want}`);
  assert.ok(tables.length > 20, 'tables are loaded');
  for (const { name, s, d } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    for (const c of m.cols) assert.ok(!/[A-Z]{4,}/.test(c.unit), `${name}: unit ${c.unit} is written as it is`);
  }
});
