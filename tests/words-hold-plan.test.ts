// A words card whose fit is at its floor and still stands taller than what the instrument leaves it takes a few px of the figure's floor, never the pill's room
// (capture 3c89c597, an iPhone at 440 x 736: Ascites 21 and Carvedilol 5 stood 9 and 10 px short and the pill covered their last line). Node only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planLayout, WORDS_SPARE, FIG_GIVE, type Need } from '../src/ui/layout/plan.ts';
import { figFloorOf } from '../src/ui/layout/card-rules.ts';
import type { Viewport } from '../src/ui/layout/device.ts';

const vp = (w: number, h: number, top = 0, bottom = 0): Viewport => ({ w, h, safe: { top, right: 0, bottom, left: 0 } });
const plan = (v: Viewport, wh: number, dh: number, hold: boolean, want = dh) => {
  const needs: Need[] = [{ id: 'teach', slot: 'words', h: wh, hold }, { id: 'ladder', slot: 'data', h: dh, want }];
  return planLayout(v, needs, 'words', 0, false, 1, 0, null);
};
const rectOf = (p: ReturnType<typeof plan>, slot: string) => p.cards.find((c) => c.slot === slot)!.rect;

test('Carvedilol 5 at 440 x 736: 338 px of words over a 214 px instrument were held to 328; with the hold the words stand whole', () => {
  const v = vp(440, 736), off = plan(v, 338, 214, false), on = plan(v, 338, 214, true);
  assert.equal(rectOf(off, 'words').h, 328);
  assert.deepEqual(off.overflow, ['teach']);
  assert.equal(rectOf(on, 'words').h, 338);
  assert.deepEqual(on.overflow, []);
  assert.equal(rectOf(on, 'data').h, rectOf(off, 'data').h, 'the instrument keeps its height');
  assert.equal(rectOf(on, 'words').y + rectOf(on, 'words').h, rectOf(off, 'words').y + rectOf(off, 'words').h, 'the words card keeps its foot (the pill stays where it stood)');
  assert.ok(on.free.h >= off.free.h - 10 - 1, 'the figure gave up the words\' shortfall and no more');
});

test('the hold never takes more than the larger of WORDS_SPARE and what is left of FIG_GIVE, never changes a card that fits, and never moves the instrument', () => {
  for (const [w, h] of [[390, 844], [402, 874], [440, 956], [440, 736], [430, 932]] as const) {
    const v = vp(w, h, h > 800 ? 59 : 0, h > 800 ? 34 : 0);
    for (const wh of [150, 200, 260, 300, 340, 400]) for (const dh of [160, 214, 260, 319]) {
      const off = plan(v, wh, dh, false), on = plan(v, wh, dh, true);
      const gain = rectOf(on, 'words').h - rectOf(off, 'words').h, at = `${w}x${h} words ${wh} data ${dh}`;
      assert.ok(gain >= 0 && gain <= Math.max(WORDS_SPARE, Math.round(FIG_GIVE * figFloorOf(h))), `${at}: ${gain}`);
      assert.equal(rectOf(on, 'data').h, rectOf(off, 'data').h, at);
      assert.equal(rectOf(on, 'data').y, rectOf(off, 'data').y, at);
      if (!off.overflow.includes('teach')) assert.deepEqual(on.cards, off.cards, `${at}: a card that fits is untouched`);
      assert.equal(rectOf(on, 'words').y + rectOf(on, 'words').h, rectOf(off, 'words').y + rectOf(off, 'words').h, `${at}: same foot`);
      assert.ok(rectOf(on, 'words').y >= rectOf(on, 'data').y + rectOf(on, 'data').h, `${at}: the cards never overlap`);
    }
  }
});

// Pregnancy 5 (words 4 px short, buttons under the credit and the pill) and NCPH 11 (words 6.5 px short) at 440 x 736, reviewer on ff00674d;
// measured b057eeac: the instrument stood 313 and 350 px and the words got the 24 px WORDS_SPARE and no more. The words are whole now, the figure keeps at least FIG_GIVE's share of its floor, and a card that fits is untouched.
test('a held words card 28 and 30 px short of what the instrument leaves it stands whole, the figure giving up no more than FIG_GIVE of its floor in all', () => {
  const v = vp(440, 736);
  for (const [wh, dh] of [[257, 313], [248, 350]] as const) {
    const off = plan(v, wh, dh, false), on = plan(v, wh, dh, true);
    assert.equal(rectOf(on, 'words').h, wh, `words ${wh} data ${dh}: whole`);
    assert.deepEqual(on.overflow.filter((x) => x === 'teach'), [], 'the words are not called overflowing');
    assert.ok(off.free.h - on.free.h >= 0);
    assert.ok(on.free.h >= (1 - FIG_GIVE) * figFloorOf(736) - 1, `the figure keeps its share: ${on.free.h}`);
  }
});
