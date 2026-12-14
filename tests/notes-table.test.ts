// A talk's summary table prints in the notes (owner, 14 Dec 2026: "Print the tables"): the card's own cells (talk/table-model.ts), across both columns, numbered "Table N", with its legend;
// a table whose numbers are not all known prints nothing, and a table of trials keeps its own form (notes-trials.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { summaryTableHTML, TABLE_W } from '../src/ui/deck/notes-table.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import type { Fp } from '../src/ui/talk/table-model.ts';
import type { Fp as StateFp } from '../src/ui/talk/slide-states.ts';

const healthy: Fp & StateFp = { pv: 9.5, whvp: 8.3, fhvp: 6, ivc: 4, ra: 3.5, hvpg: 2.3, ppg: 4.1, asc: 0, saag: 0, tp: 0 };
const sick = (pv: number, hvpg: number): Fp & StateFp => ({ ...healthy, pv, whvp: 6 + hvpg, hvpg, ppg: pv - 4, asc: 2, saag: 1.5, tp: 1.2 });

test('the Sites summary prints as a table across both columns: every patient, the reference row\'s numbers, an arrow and its number on the others, the legend under it', async () => {
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const fps: Record<string, Fp> = { pvt: sick(21, 2), presin: sick(23, 3.2), sin: sick(25, 16.6), postsin: sick(18, 11), post: sick(24, 2), cardiac: sick(21, 0.9) };
  const html = summaryTableHTML(d, [s], (id) => fps[id] ?? null, 1, () => healthy);
  assert.match(html, new RegExp(`^<figure class="pic wide tbl" style="--wide:${TABLE_W}"><table class="labs tsum">`), 'a wide figure: the page lays it across both columns');
  for (const t of ['Healthy', 'Portal vein thrombosis', 'Schistosomiasis', 'Cirrhosis', 'Sinusoidal obstruction syndrome', 'Budd–Chiari syndrome', 'Right heart failure']) assert.ok(html.includes(t), t);
  assert.match(html, /<tr class="ref">/, 'the reference row is marked');
  assert.match(html, /<span class="ta">↑/, 'the other rows carry arrows');
  // (owner, 14 Dec 9:54 AM ET: "arrows only in tables no numbers"): a patient's cell is its arrow alone; the numbers are the reference row's and the normal ranges'
  const cells = [...html.matchAll(/<tr>(?:(?!<\/tr>)[\s\S])*<\/tr>/g)].map((m) => m[0]).filter((r) => !r.includes('th-site') || true).flatMap((r) => [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]!));
  assert.ok(cells.length > 0, 'the patients\' rows have cells');
  for (const c of cells) assert.doesNotMatch(c.replace(/<span class="ls">[^<]*<\/span>/, ''), /\d/, `a patient's cell prints no number: ${c}`);
  assert.match(html, /<tr class="ref">[\s\S]*?<span class="n">\d/, 'the reference row carries its numbers');
  assert.match(html, /<b class="tk-no">Table 1<\/b><span class="fk-name"> [^<]*[a-z][^<]*\.<\/span>/, 'numbered, with the legend as its caption');
  assert.doesNotMatch(html, /fk-no/, 'never in the figures\' sequence (notes-pages.ts renumber makes every fk-no a Fig.)');
  assert.equal(summaryTableHTML(d, [s], (id) => (id === 'sin' ? null : fps[id] ?? null), 1, () => healthy), '', 'a number not known: no table, never a stand-in');
});

test('every talk\'s notes print each summary table that has its numbers, once, numbered in order; a talk with none prints no table', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  let withTable = 0;
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    // (every slide's numbers known: a stand-in patient for each, so each table that is not a table of trials prints)
    const fps = d.slides.map(() => sick(20, 12));
    const html = handoutHTML(d, fps);
    const nos = [...html.matchAll(/<b class="tk-no">Table (\d+)<\/b>/g)].map((m) => Number(m[1]));
    assert.deepEqual(nos, nos.map((_, k) => k + 1), `${id}: one sequence`);
    // (whether a table prints is read with a stand-in for its own patients too, so the count never hangs on whether this machine holds the baked files (public/baked): with none,
    // a table of a patient no slide shows printed nothing, and the count fell to 19 on a thread with no bake, 14 Dec)
    const s = d.slides.find((x) => x.table?.of.length);
    if (s && summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy)) withTable++;
  }
  assert.ok(withTable >= 20, `most talks end on a table (${withTable})`);
});

test('each unit stands under its own column heading, set like it, a unit shared by neighbours repeated under each (review item 33, 14 Dec)', async () => {
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const html = summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy);
  const rows = [...html.matchAll(/<tr( class="[^"]*")?>([\s\S]*?)<\/tr>/g)];
  const heads = rows[0]![2]!, units = rows.find((r) => r[1] === ' class="tu"')?.[2] ?? '';
  assert.ok(units, 'a unit row');
  const cells = (t: string) => [...t.matchAll(/<th([^>]*)>/g)].map((m) => m[1]!);
  assert.equal(cells(units).length, cells(heads).length, 'one unit cell under each heading');
  assert.doesNotMatch(units, /colspan/, 'never one unit across columns');
  cells(units).slice(1).forEach((a, i) => assert.match(a, /class="tr"/, `the unit of column ${i + 1} is aligned as its heading is`));
});

test('no rule of the notes\' stylesheet reaches into the summary table unless it is the table\'s own: a class it shares with another part of the page restyles it', async () => {
  // (the table was first classed "labs sum", and the cover's summary rule (.sum: a 150 mm measure, the lede's font) set it a fifth short of the page's measure: Sites 10, 14 Dec)
  const d = (await loadBuiltin('sites'))!;
  const html = handoutHTML(d, d.slides.map(() => sick(20, 12)));
  // (the table built with a stand-in for its own healthy row, so it prints on a machine with no baked files)
  const s = d.slides.find((x) => x.table?.of.length)!;
  const tbl = /<table class="labs tsum">[\s\S]*?<\/table>/.exec(summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy))?.[0] ?? '';
  assert.ok(tbl, 'Sites prints its table');
  // (the number class is shared on purpose: tabular figures wherever a number stands)
  const shared = new Set(['labs', 'n']);
  const cls = new Set([...tbl.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1]!.split(/\s+/)).filter((c) => !shared.has(c)));
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const sels = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()));
  for (const c of cls) {
    const hit = new RegExp(`\\.${c}(?![\\w-])`);
    const stray = sels.filter((s) => hit.test(s) && !/\.(?:tsum|labs)(?![\w-])|figure\.tbl/.test(s));
    assert.deepEqual(stray, [], `.${c} is styled outside the table`);
  }
});

test('the table opens on the normal ranges, one row, each a sourced fact (owner, 14 Dec: "normal ranges ... first line", "Ranges", "one row"; his pick: dash WHVP/FHVP)', async () => {
  const { normalCell } = await import('../src/ui/deck/notes-table.ts');
  const { FACTS } = await import('../src/clinical/facts.ts');
  assert.deepEqual(['pv', 'whvp', 'fhvp', 'ra', 'hvpg', 'ppg'].map(normalCell), ['5–10', '', '', '0–8', '1–5', '≤5']);
  for (const k of ['pv.normal', 'ra.normal'] as const) assert.ok(FACTS[k].source.doc && FACTS[k].source.ref, `${k}: sourced`);
  const d = (await loadBuiltin('sites'))!;
  const s = d.slides.find((x) => x.table?.of.length)!;
  const html = summaryTableHTML(d, [s], () => sick(20, 12), 1, () => healthy);
  const rows = [...html.matchAll(/<tr( class="[^"]*")?>/g)].map((m) => m[1] ?? '');
  const firstBody = html.split('<tbody>')[1]!;
  assert.match(firstBody, /^<tr class="nr"><th scope="row">Normal range<\/th>/, 'the first row of the body');
  const nr = /<tr class="nr">([\s\S]*?)<\/tr>/.exec(html)![1]!;
  assert.equal((nr.match(/<td/g) ?? []).length, (/<tr class="ref">([\s\S]*?)<\/tr>/.exec(html)![1]!.match(/<td/g) ?? []).length, 'as many cells as a patient\'s row');
  assert.ok(nr.includes('–</td>'), 'a column with no range prints a dash');
  assert.equal(rows.filter((r) => r.includes('nr')).length, 1, 'one row');
});
