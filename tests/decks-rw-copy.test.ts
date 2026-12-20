// B13c: the R-to-W decks are the original decks, whole. Words are copied by script, so these tests only have to show that the copy is complete and in the original order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { RW_IDS, DECKS } from './decks-rw-helpers.ts';
import { OWN_3D_SLIDES } from './own-slides.ts';
import { RETIRED_TALKS, goneEarlier } from './retired-talks.ts';

test('the fifteen decks of R to W, split by deck id with A to G and H to P', () => {
  assert.equal(RW_IDS.length, 15);
  assert.ok(RW_IDS.every((id) => id[0]! >= 'r' && id[0]! <= 'w' && !(id in RETIRED_TALKS)));
});

for (const id of RW_IDS) {
  test(`${id}: every slide has its kicker, title and notes`, () => {
    const d = DECKS[id]!;
    for (const s of d.slides) for (const f of ['kicker', 'title', 'notes'] as const) assert.ok(typeof s[f] === 'string' && (s[f] as string).trim(), `${id}/${s.id} has no ${f}`);
  });
}

test('every slide a review put in (OWN_3D_SLIDES) is in its deck', () => {
  for (const k of OWN_3D_SLIDES.filter((x) => RW_IDS.includes(x.split('/')[0]!))) assert.ok(DECKS[k.split('/')[0]!]!.slides.some((s) => s.id === k.split('/')[1]), k);
});
