import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepsSize, stepsKeeping } from '../src/ui/cards/keeps-size.ts';
import { pairSteps } from '../src/ui/cards/pair-ladder.ts';

// Mohammad, 9 Dec 2026, iPhone, Ascites 6 and 7: "There is still a big discrepancy in size!!! I like the bigger one please."
test('the fluid balance card keeps its size: no block step and no fit for it, so every slide draws it the same', () => {
  assert.ok(keepsSize({ kind: 'fluid' }));
  // (16 Dec, text never shrinks: every instrument's card keeps its size, its plot flexes to the room)
  assert.ok(keepsSize({ kind: 'trial' }) && keepsSize({ kind: 'path' }));
  assert.ok(!keepsSize(null) && !keepsSize(undefined) && !keepsSize({}));
  const steps = pairSteps({ titlePx: 26, bodyPx: 15, labelPx: 18 });
  assert.ok(steps.some((s) => s.dk < 1), 'the pair ladder has block steps for other cards');
  const kept = stepsKeeping(steps, true);
  assert.ok(kept.length === 1 && kept[0]!.dk === 1 && kept[0]!.tk === 1, 'a card that keeps its size takes no step: the title keeps its size too, the slide is cut instead');
  assert.deepEqual(stepsKeeping(steps, false), steps);
});

