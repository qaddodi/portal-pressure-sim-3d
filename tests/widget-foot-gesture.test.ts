// The phone card sheet's swipe replayed with a finger's own events (owner, 1 Dec 5:51 PM: "I feel resistance, and then the card doesn't swipe ... I hold my finger and then the new card
// loads"). Short flicks, slow drags and holds: the cards follow 1:1 from the claim, a flick commits, a hold never blocks, a short slow drag comes home. src/ui/widgets/foot-swipe.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { attachCardSwipe, MOVE } from '../src/ui/widgets/foot-swipe.ts';

class El {
  l = new Map<string, ((e: unknown) => void)[]>();
  style: { translate?: string } = {}; offsetWidth = 378; dataset: Record<string, string> = {};
  closest() { return null; } setPointerCapture() {}
  addEventListener(t: string, f: (e: unknown) => void) { this.l.set(t, [...(this.l.get(t) ?? []), f]); }
  removeEventListener(t: string, f: (e: unknown) => void) { this.l.set(t, (this.l.get(t) ?? []).filter((x) => x !== f)); }
  fire(t: string, e: object) { const ev = { type: t, cancelable: true, preventDefault() {}, stopPropagation() {}, target: this, ...e }; for (const f of this.l.get(t) ?? []) f(ev); }
}
// (the target is an Element-like for `instanceof Element` in node: none, so the swipe reads it as a plain target and only `closest` matters)
(globalThis as { Element?: unknown }).Element ??= El;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const tx = (c: El) => Number(/^(-?[\d.]+)px/.exec(c.style.translate ?? '')?.[1] ?? 0);

function rig() {
  const sheet = new El(), cards = [new El(), new El(), new El()], steps: number[] = [];
  const off = attachCardSwipe(sheet as unknown as HTMLElement, {
    enabled: () => true, cards: () => cards as unknown as HTMLElement[], card: () => cards[1] as unknown as HTMLElement, step: (d) => { steps.push(d); },
  });
  const p = (t: string, x: number) => sheet.fire(t, { pointerType: 'touch', isPrimary: true, pointerId: 4, button: 0, buttons: 1, clientX: x, clientY: 300 });
  return { sheet, cards, steps, off, p };
}

test('the cards follow the finger 1:1 from the claim, with no hold-back, whichever way', async () => {
  for (const sign of [-1, 1]) {
    const r = rig();
    r.p('pointerdown', 200);
    for (const d of [MOVE + 1, 20, 45, 90, 140]) {
      r.p('pointermove', 200 + sign * d);
      await wait(40);
      for (const c of r.cards) assert.equal(tx(c), sign * d, `at ${d} px every card stands at the finger (${c.style.translate})`);
    }
    r.p('pointerup', 200 + sign * 140); r.off();
    assert.deepEqual(r.steps, [sign < 0 ? 1 : -1]);
  }
});

test('a short quick flick commits at once; a slow drag past a quarter commits; a long hold never blocks the step', async () => {
  // flick: 36 px in about 60 ms
  let r = rig();
  r.p('pointerdown', 200);
  for (let i = 1; i <= 4; i++) { r.p('pointermove', 200 - 9 * i); await wait(15); }
  r.p('pointerup', 164);
  assert.deepEqual(r.steps, [1], 'the flick steps to the next card'); r.off();
  // slow drag: 110 px over about 600 ms
  r = rig();
  r.p('pointerdown', 200);
  for (let i = 1; i <= 11; i++) { r.p('pointermove', 200 + 10 * i); await wait(55); }
  r.p('pointerup', 310);
  assert.deepEqual(r.steps, [-1], 'past a quarter of the card it steps back'); r.off();
  // hold: 100 px, then the finger rests 700 ms before it lifts
  r = rig();
  r.p('pointerdown', 200);
  for (let i = 1; i <= 5; i++) { r.p('pointermove', 200 - 20 * i); await wait(16); }
  await wait(700);
  for (const c of r.cards) assert.equal(tx(c), -100, 'held, the cards stay at the finger');
  r.p('pointerup', 100);
  assert.deepEqual(r.steps, [1], 'a hold past the step still steps when the finger lifts'); r.off();
});

test('a short slow drag eases home, and a tap is not a swipe', async () => {
  const r = rig();
  r.p('pointerdown', 200);
  for (let i = 1; i <= 4; i++) { r.p('pointermove', 200 - 6 * i); await wait(80); }
  r.p('pointerup', 176);
  assert.deepEqual(r.steps, []);
  await wait(400);
  for (const c of r.cards) assert.equal(tx(c), 0, 'home');
  r.p('pointerdown', 200); r.p('pointermove', 202); r.p('pointerup', 202);
  assert.deepEqual(r.steps, [], 'a tap');
  r.off();
});
