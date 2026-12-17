import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flexesToRoom, keepsSize, stepsKeeping } from '../src/ui/cards/keeps-size.ts';
import { planLayout } from '../src/ui/layout/plan.ts';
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


// (17 Dec, "plot flexes, text stays full size": a drawing that follows its room gives the words what they lack, never under the height it was measured to go no smaller than)
test('a drawing that follows its room gives the words their full height, down to its floor', () => {
  assert.ok(flexesToRoom({ kind: 'path' }) && flexesToRoom({ kind: 'stent' }) && !flexesToRoom({ kind: 'fluid' }) && !flexesToRoom({ kind: 'trial' }));
  const vp = { w: 402, h: 736, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const pair = (extra: object) => planLayout(vp, [{ id: 'teach', slot: 'words', h: 330 }, { id: 'ladder', slot: 'data', h: 330, keeps: true, hold: true, ...extra }]);
  const kept = pair({}), flex = pair({ flexes: true }), floored = pair({ flexes: true, floor: 300 });
  assert.ok(kept.overflow.includes('teach'), 'beside a card that keeps its drawing the words lack room');
  assert.ok(!flex.overflow.includes('teach') && flex.maxH.data < 330, 'beside a drawing that flexes they stand whole and the card is given less');
  assert.ok(floored.maxH.data >= 300 && floored.maxH.words < flex.maxH.words, 'never less than the height the drawing went no smaller than');
});
