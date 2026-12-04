// One structure, one name (3 Dec): the keyboard walk's organ stops say the word the figure writes for that organ, and the vessels' walk names the heart the same (UI review 4 Dec, B-23:
// "Right heart" in one walk, "Right atrium" in the other).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WALK_ORGANS } from '../src/ui/action/walk-organs.ts';
import { stationById } from '../src/scene/labels/stations.ts';
import { stationsOf } from '../src/scene/labels/walk.ts';

test('every organ stop of the walk says its figure name', () => {
  for (const o of WALK_ORGANS) assert.equal(o.name, stationById(o.id)?.name, o.id);
});
test('the vessels\' walk and the organs\' walk name the heart alike', () => {
  const heart = stationsOf(['organ:heart']).find((s) => s.item === 'organ:heart');
  assert.equal(heart?.name, WALK_ORGANS.find((o) => o.id === 'organ:heart')!.name);
});
