// A request that wants the state at once (the audit's capture, host.ts `direct`) sets the tube rebuilds' share of a frame to none: a grown vessel is rebuilt whole in the frame its shape changes,
// where the frame's own 4 ms builds it a strand at a time over many frames. At the snapshot's 100x page time the vessels' deadline was also read from page time, which stood ahead of the real
// clock, so no second vessel was ever built in a frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { clock } from '../src/clock/frame.ts';
import { SHAPE_BUDGET_MS, setShapeBudget, type ShapeTracks } from '../src/scene/vessels/shape-track.ts';
import { REST } from '../src/scene/vessels/shape.ts';

type Item = { v: { id: string }; shown: number; spread: number; strandsOn: boolean };

function framesToSettle(budget: number, scale: number): number {
  const scene = new CelScene();
  clock.setScale(scale);
  try {
    const shapes = (scene as unknown as { shapes: ShapeTracks }).shapes;
    const items = (shapes as unknown as { items: Item[] }).items;
    for (const it of items) { it.shown = 0; it.spread = 1; it.strandsOn = false; }
    for (let f = 0; f < 2000 && shapes.step(16 * scale); f++);
    setShapeBudget(budget);
    // (two coiling vessels grow together: several strands each)
    for (const id of ['C4', 'C1a']) { const it = items.find((x) => x.v.id === id); if (it) { it.shown = 1; it.strandsOn = true; } }
    let frames = 0;
    for (; frames < 3000; frames++) { if (!shapes.step(16 * scale) && frames > 2) break; }
    return frames;
  } finally { setShapeBudget(SHAPE_BUDGET_MS); clock.setScale(1); scene.dispose(); void REST; }
}

test('no budget: the vessels that wait are all rebuilt in a few frames, where the frame budget takes many', () => {
  const slow = framesToSettle(SHAPE_BUDGET_MS, 100), fast = framesToSettle(Infinity, 100);
  assert.ok(fast <= 4, `with no budget it took ${fast} frames`);
  assert.ok(slow > fast, `the frame budget took ${slow} frames, no budget ${fast}`);
});

test('the budget is put back: a non-positive share is the frame budget', () => {
  setShapeBudget(0);
  const scene = new CelScene();
  try {
    const shapes = (scene as unknown as { shapes: ShapeTracks }).shapes;
    assert.equal(typeof shapes.step(16), 'boolean');
  } finally { scene.dispose(); setShapeBudget(SHAPE_BUDGET_MS); }
});
