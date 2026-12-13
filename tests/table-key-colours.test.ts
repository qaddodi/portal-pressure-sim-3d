// Review of 13 Dec (capture e97a66f2, Day 8 "What changes the portal pressure over a day"): the table's key said "Green better, red worse" over arrows none of which was green, and the portal-flow
// arrows (neutral ink: a meal feeds the gut, neither better nor worse) were explained nowhere. The key now names the colours the table's own arrows wear, read from its cells, on every table of every talk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { pendingRows } from '../src/ui/talk/table-rows.ts';
import { tableModel } from '../src/ui/talk/table-model.ts';
import type { Slide } from '../src/decks/schema.ts';
import { ensureChartsBaked } from './baked-decks.ts';
ensureChartsBaked();

const decks = await Promise.all(UI.decks.map(async ({ id }) => (await loadBuiltin(id))!));
const tables = decks.flatMap((d) => d.slides.filter((s: Slide) => s.table).map((s: Slide) => ({ d, s, name: `${d.id}/${s.id}` })));

test('every comparison table: its key names green only where an arrow is green, red only where one is red, and plain ink where an arrow wears none', () => {
  assert.ok(tables.length >= 30, `${tables.length} tables`);
  let rel = 0, noGreen = 0, plain = 0;
  for (const { d, s, name } of tables) {
    const m = tableModel(s.table!, pendingRows(d, s));
    if (!m.rel) continue;
    const cells = m.rows.flatMap((r) => r.cells);
    if (cells.some((c) => c.kind === 'pend')) continue;   // (waiting for numbers: the key names everything a column can wear)
    rel++;
    const dirs = cells.filter((c) => c.kind === 'dir' && c.arrow !== 0);
    const good = dirs.some((c) => c.eff === 'good'), bad = dirs.some((c) => c.eff === 'bad'), neutral = dirs.some((c) => !c.eff);
    assert.equal(/[Gg]reen better/.test(m.legend), good, `${name}: green is named exactly when an arrow is green`);
    assert.equal(/[Rr]ed worse/.test(m.legend), bad, `${name}: red is named exactly when an arrow is red`);
    assert.equal(/plain ink neither better nor worse/.test(m.legend), neutral && (good || bad), `${name}: a plain arrow is explained beside the colours`);
    if (!good && bad) noGreen++;
    if (neutral && (good || bad)) plain++;
  }
  assert.ok(rel >= 10, `${rel} comparison tables read`);
  assert.ok(noGreen > 0 && plain > 0, `the rule is only worth pinning if some table has red without green (${noGreen}) and a plain arrow beside colours (${plain})`);
});

test('Day 8: no green arrow, so no green in the key; the flow arrows are named', () => {
  const hit = tables.find((t) => t.d.id === 'day' && /changes the portal pressure over a day/i.test(String(t.s.title ?? '')));
  assert.ok(hit, 'the Day table is there');
  const m = tableModel(hit!.s.table!, pendingRows(hit!.d, hit!.s));
  assert.doesNotMatch(m.legend, /[Gg]reen/);
  assert.match(m.legend, /[Rr]ed worse, plain ink neither better nor worse/);
});
