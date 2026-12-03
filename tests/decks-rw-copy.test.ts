// B13c: the R-to-W decks are the 2D app's decks, whole. Words are copied by script, so these tests only have to show that the copy is complete and in the 2D order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { RW_IDS, DECKS, inventory } from './decks-rw-helpers.ts';
import { OWN_3D_SLIDES } from '../src/parity/own-slides.ts';
import { RETIRED_TALKS, goneFrom2D } from '../src/decks/retired.ts';

/** The slides the 3D talks hold that the 2D deck does not: the ones the 2D inventory has no row for (a review of the owner's put them in). */
const added = (id: string): string[] => DECKS[id]!.slides.map((s) => s.id).filter((x) => !inventory.rows.some((r) => r.id === `slide:${id}/${x}`));

test('the fifteen decks of R to W are the ones the 2D inventory lists (but the retired TIPS and shunts), split by deck id with A to G and H to P', () => {
  const ids = inventory.decks.map((d) => d.id);
  const letter = (id: string) => id[0]!;
  const mine = ids.filter((id) => letter(id) >= 'r' && letter(id) <= 'w' && !(id in RETIRED_TALKS));
  assert.deepEqual([...RW_IDS].sort(), mine.sort());
  assert.equal(RW_IDS.length, 15);
});

for (const id of RW_IDS) {
  test(`${id}: every slide of the 2D deck is here, in the 2D order, with its checks and objectives`, () => {
    const inv = inventory.decks.find((d) => d.id === id)!;
    const d = DECKS[id]!;
    const extra = added(id);
    assert.deepEqual(d.slides.map((s) => s.id).filter((x) => !extra.includes(x)), inv.slides.map((s) => s.id).filter((x) => !goneFrom2D(`${id}/${x}`)), 'the 2D slides, in the 2D order (but those the 2 Dec review took out)');
    assert.deepEqual(d.slides.map((s) => s.id).filter((x) => extra.includes(x)), extra, 'and the slides a review put in, each where its patch puts it');
    const moreChecks = d.checks.length - inv.checks;   // (a question a review put in after the 2D ones)
    assert.equal(d.checks.length, inv.checks + moreChecks);
    const moreObjectives = d.objectives.length - inv.objectives;   // (an objective a review put in after the 2D ones)
    assert.equal(d.objectives.length, inv.objectives + moreObjectives);
    for (const s of d.slides) for (const f of ['kicker', 'title', 'notes'] as const) assert.ok(typeof s[f] === 'string' && (s[f] as string).trim(), `${id}/${s.id} has no ${f}`);
  });
}

test('every slide row the inventory has for these decks has a slide here (no row left behind)', () => {
  const have = new Set(RW_IDS.flatMap((id) => DECKS[id]!.slides.map((s) => `slide:${id}/${s.id}`)));
  const rows = inventory.rows.filter((r) => r.area === 'slide' && RW_IDS.includes(r.id.slice(6).split('/')[0]!) && !goneFrom2D(r.id.slice(6)));
  assert.equal(rows.length + RW_IDS.reduce((n, id) => n + added(id).length, 0), have.size);
  for (const r of rows) assert.ok(have.has(r.id), r.id);
});


test('the slides a review put in are the ones the parity tracker knows are ours (they have no 2D row to claim)', () => {
  assert.deepEqual(RW_IDS.flatMap((id) => added(id).map((s) => `${id}/${s}`)).sort(), OWN_3D_SLIDES.filter((k) => RW_IDS.includes(k.split('/')[0]!)).sort());
});
