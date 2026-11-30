// An end that carries on into a mate on the Circuit's map is joined by the taper alone, never sunk and narrowed (Mohammad, 30 Nov, Varices node: a thick end stopped square against the thin esophageal route).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { COURSES } from '../src/scene/circuit/course.ts';
import { CIRCUIT_MATES } from '../src/scene/circuit/mates.ts';
import { sewnEnds, mapHostsOf } from '../src/scene/circuit/map-sewn.ts';

test('no end with a map mate is sunk, in any case', () => {
  let checked = 0;
  for (const v of NETWORK) {
    if (!COURSES.has(v.id)) continue;
    const m = CIRCUIT_MATES.get(v.id), s = sewnEnds(v), h = mapHostsOf(v);
    for (const e of [0, 1] as const) {
      if (!m?.[e]) continue;
      checked++;
      assert.equal(s?.ends[e] ?? null, null, `${v.id} end ${e} carries on into ${m[e]!.id} and must not be sunk`);
      assert.equal(h[e], null, `${v.id} end ${e} has no host on the map`);
    }
  }
  assert.ok(checked > 10);
});
