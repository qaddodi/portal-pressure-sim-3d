// The scene's frame counts motion by the ONE stall rule (4 Dec UI review M-09): the clock's f.motionDt (MOTION_HITCH_MS at most), never a clamp of its own. Before, the
// scene held dt to 100 ms on its own, so a stalled frame moved the figure twice what every card and glide on the page moved in the same frame. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { framePart } from '../src/scene/parts/frame.ts';
import { MOTION_HITCH_MS } from '../src/clock/frame.ts';

/** The frame part on a stand-in scene with one system that records the dt it was given. */
function scene() {
  const seen: number[] = [];
  const s = {
    lastNow: -1, eases: [], ambientIds: new Set<string>(), moverIds: [] as string[], systemMs: new Map(), moving: false, ambientOnly: false,
    shared: { time: { value: 0 } },
    disease: { bleed: { loopOnly: false } },
    systems: [{ id: 'probe', step: ({ dt }: { dt: number }) => { seen.push(dt); return false; } }],
  };
  const update = (framePart as unknown as { update(this: typeof s, now: number, motionDt?: number): boolean }).update;
  return { seen, step: (now: number, motionDt?: number) => update.call(s, now, motionDt) };
}

test('the clock\'s motionDt is what the scene\'s systems step by', () => {
  const { seen, step } = scene();
  step(1000, 16); step(1300, 37);
  assert.deepEqual(seen, [16, 37]);
});

test('without it (a twin, a hand-turned update) a stall counts MOTION_HITCH_MS at most, never 100 ms, and time never runs back', () => {
  const { seen, step } = scene();
  step(1000); step(1016); step(1316); step(1300);
  assert.deepEqual(seen, [16, 16, MOTION_HITCH_MS, 0]);
});
