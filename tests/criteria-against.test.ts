// A list of reasons against never ticks green (capture 94f3447 S17, TIPS candidacy: "MELD 22 meets it ✓" gave no cut-off, and a green tick on a reason against an elective TIPS reads as good).
// The tool says `against`; its rows then read "counts against it" with no tick, and the MELD row names its cut-off from the facts table. Judged over every criteria card of every deck. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import { criteriaRow, criteriaRows, noteMark, cutParts } from '../src/ui/charts/criteria/rows.ts';
import { factText } from '../src/clinical/facts.ts';

test('a row that is met reads with a tick in a list of what counts for, and without one in a list of reasons against', () => {
  const r = criteriaRow({ text: 'A high **MELD score**', note: 'MELD 22', met: true })!;
  assert.deepEqual(noteMark(r, false), { cls: 'y', text: 'meets it ✓' });
  assert.deepEqual(noteMark(r, true), { cls: 'a', text: 'counts against it' });
  assert.equal(noteMark(criteriaRow({ text: 'x', note: 'none', met: false })!, true)!.text, 'not present');
  assert.equal(noteMark(criteriaRow({ text: 'x', note: 'none' })!, true), null);
});

test('every criteria card whose lead lists what makes a result worse says so with `against`, and no such card ticks', async () => {
  let cards = 0;
  const bad: string[] = [];
  for (const { id } of UI.decks as readonly { id: string }[]) {
    await loadBuiltin(id);
    for (const s of copiedOf(id)?.slides ?? []) {
      const t = s.tool as { kind?: string; lead?: string; against?: boolean; rows?: unknown } | undefined;
      if (t?.kind !== 'criteria') continue;
      cards++;
      if (/poor result more likely|more likely a poor|makes? .* worse/i.test(t.lead ?? '') && !t.against) bad.push(`${id}/${s.id}: a list of reasons against with ticks`);
    }
  }
  assert.ok(cards > 20, `criteria cards read (${cards})`);
  assert.deepEqual(bad, []);
});

test('the elective TIPS card shows the MELD cut-off from the facts table, beside the patient\'s MELD', async () => {
  await loadBuiltin('tips-candidacy');
  const s = copiedOf('tips-candidacy')!.slides.find((x) => x.id === 'meld')!;
  const t = s.tool as { against?: boolean; rows?: unknown };
  assert.equal(t.against, true);
  const row = criteriaRows(t)[0]!;
  assert.equal(row.cut, factText('tips.elective.meld'));
  assert.deepEqual(cutParts(row.cut), { sign: '≥', num: '18', unit: '' });
  assert.equal(row.note, 'MELD 22');
});
