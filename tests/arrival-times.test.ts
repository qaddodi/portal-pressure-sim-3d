// One place names every give-up time of a slide's arrival (cards/arrival.ts); no other file in the card layer or the landing arms its own. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { NET_MS, HARD_MS, PANE_MS, LANDING_MS } from '../src/ui/cards/arrival.ts';
import { GIVE_UP_MS as LAND } from '../src/ui/deck/landing-core.ts';
import { GIVE_UP_MS as INPUTS } from '../src/ui/cards/inputs-in.ts';

test('the times are ordered: the net is under the landing... and the pane, under the hard cap', () => {
  assert.ok(LANDING_MS < NET_MS && NET_MS < PANE_MS && PANE_MS < HARD_MS);
  assert.equal(LAND, LANDING_MS);
  assert.equal(INPUTS, NET_MS);
});

test('no card file arms a timer with a number of its own: every wait is giveUpAfter with a named time', () => {
  for (const f of readdirSync('src/ui/cards').filter((x) => /\.(ts|tsx)$/.test(x) && x !== 'arrival.ts')) {
    const src = readFileSync(`src/ui/cards/${f}`, 'utf8').replace(/\/\/.*/g, '');
    assert.doesNotMatch(src, /afterReal\([^)]*\b\d{4,}\b/, `${f} has a raw give-up time`);
    assert.doesNotMatch(src, /GIVE_UP_(CARDS|HARD)_MS|PANE_GIVE_UP_MS/, `${f} has an old give-up name`);
  }
  const layer = readFileSync('src/ui/cards/CardLayer.tsx', 'utf8');
  for (const t of ['NET_MS', 'HARD_MS', 'PANE_MS']) assert.match(layer, new RegExp(`giveUpAfter\\([^)]*${t}\\)`));
});

test('the cards of a slide are let in together: only when every wanted card has its place, or the net has passed (iPhone, Presinusoidal 9: the words came in at 314 px, then 290, the instrument still waiting)', () => {
  const layer = readFileSync('src/ui/cards/CardLayer.tsx', 'utf8');
  assert.match(layer, /const placed = \[\[wordsWanted, wordsShown\], \[dataWanted, dataShown\]\]\.every/);
  assert.match(layer, /&& \(placed \|\| late === pagesKey\);/);
});
