// The owner's Pregnancy ruling (capture review 94f3447 S3, 4 Dec 2026), made the rule for every table (root-cause audit, 5 Dec 2026): a summary whose rows
// start from a patient (its first row is not a healthy liver) reads every row against that first row, so no arrow is read against a normal liver behind its back.
// Meso-Rex, Budd-Chiari, Carvedilol and Same gradient read against a normal liver while their first row was the patient; this walks every table in every deck.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { tableModel } from '../src/ui/talk/table-model.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import type { Slide } from '../src/decks/schema.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));
const healthy = (t: string) => /^(healthy|normal)\b/i.test(t.trim());

test('every table whose first row is a patient (not a healthy liver) reads its arrows against that row, and names it in the legend', () => {
  assert.ok(tables.length >= 30, `${tables.length} tables`);
  const wrong: string[] = [];
  for (const { d, s, name } of tables) {
    const rows = pendingRows(d, s), m = tableModel(s.table!, rows), first = rows[0];
    if (!first || healthy(first.title) || !m.rows.some((r) => r.cells.some((c) => c.kind === 'dir'))) continue;
    if (!m.rel) { wrong.push(`${name}: its first row is "${first.title}", yet the arrows read against a normal liver`); continue; }
    if (!rows.some((r) => r.spec.vs) && !m.legend.toLowerCase().includes(first.title.toLowerCase())) wrong.push(`${name}: the legend does not name "${first.title}"`);
  }
  assert.deepEqual(wrong, []);
});
