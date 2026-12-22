// The iPhone's bottom card (Mohammad, 20 Nov): it reaches down to the screen's corner with the screen's own radius less its inset, the pill stands in its lower right corner,
// and a swipe that starts on a quick-check question (a button that fills the card) still moves the talk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planLayout, barOf, credRow, footReserve, footRadius, screenRadius, CARD_INSET, phonePillW, BAR_H_PHONE, PILL_CORNER, type Need } from '../src/ui/layout/plan.ts';

const S = (w: number, h: number, safe: [number, number, number, number]) => ({ vp: { w, h, safe: { top: safe[0], right: safe[1], bottom: safe[2], left: safe[3] } } });
const SCREENS = { 'iphone-portrait': S(393, 852, [59, 0, 34, 0]), 'ipad-portrait': S(820, 1180, [24, 0, 20, 0]), mac: S(1440, 900, [0, 0, 0, 0]) };
const needs: Need[] = [{ id: 'teach', slot: 'words', h: 230 }, { id: 'ladder', slot: 'data', h: 150 }];

test('an iPhone with a home bar: the words card ends CARD_INSET from the screen edge, its bottom corners are the screen\'s less that inset', () => {
  const { vp } = SCREENS['iphone-portrait'];
  assert.ok(vp.safe.bottom > 0);
  assert.equal(footReserve(vp), CARD_INSET);
  assert.equal(footRadius(vp), screenRadius(vp) - CARD_INSET);
  const w = planLayout(vp, needs).cards.find((c) => c.slot === 'words')!.rect;
  assert.equal(w.y + w.h, vp.h - CARD_INSET);
  const b = barOf(vp).rect;
  assert.equal(b.x + b.w, w.x + w.w - PILL_CORNER, 'the pill in the card\'s lower right corner');
  assert.equal(b.w, phonePillW(vp)); assert.equal(b.h, BAR_H_PHONE);
  assert.equal(b.y + b.h, w.y + w.h - PILL_CORNER - credRow(vp), 'the same inset below it, and the credit row under it'); assert.ok(b.y >= w.y, 'inside the card');
});

test('the card at the foot runs parallel to the screen\'s own corner: 62 pt on an iPhone 18 Pro and a Pro Max (Mohammad, 22 Dec: 55 there left the gap wide at the corner)', () => {
  for (const [w, h, r] of [[402, 874, 62], [440, 956, 62], [420, 912, 62], [393, 852, 55], [430, 932, 55], [390, 844, 47]] as const) {
    const { vp } = S(w, h, [62, 0, 34, 0]);
    assert.equal(screenRadius(vp), r, `${w}x${h}`); assert.equal(footRadius(vp), r - CARD_INSET);
  }
});

test('screens with no rounded bottom keep their margin and radius', () => {
  const ipad = SCREENS['ipad-portrait'].vp;
  assert.equal(footRadius(ipad), null);
  assert.equal(footReserve(ipad), Math.max(ipad.safe.bottom, 0) + 8);
  assert.equal(footRadius(SCREENS.mac.vp), null);
});

test('a press on a button can still become a swipe (the quick check\'s questions are buttons); a slider, a link and the strain button are their own', async () => {
  const src = readFileSync(new URL('../src/ui/cards/useCardDrag.ts', import.meta.url), 'utf8');
  assert.match(src, /ownsTouch\(t\)/, 'a touch is judged by the one list of what stays a control\'s own');
  // (since 2 Dec the list is the gesture table's, surface/gesture.ts: read by behaviour, the strain button marked data-own)
  const { ownsTouch } = await import('../src/ui/cards/swipe-own.ts');
  const at = (own: string) => ({ closest: (s: string) => (s.split(',').map((x) => x.trim()).includes(own) ? {} : null) }) as unknown as Element;
  assert.equal(ownsTouch(at('button')), false, 'a button is a place a swipe may start');
  for (const own of ['[data-own]', 'textarea', '[role="slider"]', '[role="dialog"]', 'a']) assert.equal(ownsTouch(at(own)), true, own);
  assert.match(readFileSync(new URL('../src/ui/cards/SlideControls.tsx', import.meta.url), 'utf8'), /pz-strain" role="group"[^>]*data-own=""/);
});
