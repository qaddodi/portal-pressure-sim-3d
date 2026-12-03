// 07 interactions I-05 (3 Dec 2026): on an iPhone a slider moved only by its 28 px thumb; the 2D app's "follow a finger anywhere on the track" (util.js enhanceRanges) was never
// ported, against docs/approved/sliders.md ("the whole 44 px row height to press"). Root cause: the row left a finger to the native range. Now the row's track takes a finger or a pen
// through the one press-and-drag of a track (surface/gesture.ts scrub, controls/SliderRow.tsx fingerHands). Every slider in the app is this row (tests/slider-always-wrapped.test.ts),
// so the rule is checked here once, for every range shape and both thumb sizes, and holds on every card, slide, editor and Settings row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrub, valueAtX, dotAtValue, grabOffset, gripReach, type Range } from '../src/ui/surface/gesture.ts';

const ranges: Range[] = [{ min: 0, max: 100, step: 1 }, { min: 0, max: 10, step: 0.1 }, { min: 6, max: 12, step: 0.5 }, { min: -5, max: 5, step: 1 }];
const LEFT = 30, WIDTH = 140;

test('a finger anywhere on the track maps to the value whose dot is drawn there, on a step, inside the range', () => {
  for (const r of ranges) for (const thumb of [28, 32]) {
    for (let k = 0; k <= 20; k++) {
      const v = r.min + ((r.max - r.min) * k) / 20;
      const want = valueAtX(dotAtValue(v, LEFT, WIDTH, thumb, r), LEFT, WIDTH, thumb, r);
      assert.ok(Math.abs(want - v) <= r.step / 2 + 1e-9, `${JSON.stringify(r)} thumb ${thumb}: ${v} round trips (${want})`);
    }
    assert.equal(valueAtX(LEFT - 50, LEFT, WIDTH, thumb, r), r.min, 'past the start is the start');
    assert.equal(valueAtX(LEFT + WIDTH + 50, LEFT, WIDTH, thumb, r), r.max, 'past the end is the end');
  }
});

test('a finger that lands on the dot takes it where it is; one that lands away jumps it to the finger', () => {
  const reach = gripReach('touch');
  assert.equal(grabOffset(100, 95, reach), 5, 'within reach: no jump by the 5 px missed');
  assert.equal(grabOffset(100, 100 - reach, reach), reach);
  assert.equal(grabOffset(100, 100 - reach - 1, reach), 0, 'further: the dot comes to the finger');
});

/** A stand-in track: an event target that takes pointer capture. */
class Track extends EventTarget { captured = new Set<number>(); setPointerCapture(id: number) { this.captured.add(id); } }
const ev = (type: string, o: Record<string, unknown>) => Object.assign(new Event(type), { button: 0, pointerId: 1, pointerType: 'touch', clientX: 0, clientY: 0, ...o });

test('the row follows a finger and a pen from press to let-go, one gesture, and leaves a mouse to the browser and the track to − and + when they are open', async () => {
  const { fingerHands } = await import('../src/ui/controls/finger-track.ts');
  for (const r of ranges) for (const pointerType of ['touch', 'pen']) {
    let v = r.min, starts = 0, ends = 0, steps = false;
    const seen: number[] = [];
    const hands = fingerHands({
      box: () => ({ left: LEFT, width: WIDTH, thumb: 28 }), range: () => r, value: () => v, off: () => steps,
      start: () => { starts++; }, move: (x) => { v = x; seen.push(x); }, end: () => { ends++; },
    });
    const el = new Track();
    const off = scrub(el as unknown as HTMLElement, () => hands);
    // a press at the far quarter of the track, away from the dot at the start: the value jumps there and the pointer is held
    el.dispatchEvent(ev('pointerdown', { pointerType, clientX: LEFT + WIDTH * 0.75 }));
    assert.equal(starts, 1); assert.ok(el.captured.has(1), 'the finger is captured: it is followed off the track');
    assert.ok(v > r.min + (r.max - r.min) * 0.6 && v < r.max, `${pointerType}: the press set the value from where it landed (${v})`);
    el.dispatchEvent(ev('pointermove', { pointerType, clientX: LEFT + 5 }));
    assert.equal(v, r.min, 'followed to the start');
    el.dispatchEvent(ev('pointermove', { pointerType, clientX: LEFT + WIDTH + 80 }));
    assert.equal(v, r.max, 'followed off the far end: the end');
    el.dispatchEvent(ev('pointerup', { pointerType }));
    assert.equal(ends, 1, 'one let-go');
    el.dispatchEvent(ev('pointermove', { pointerType, clientX: LEFT }));
    assert.equal(v, r.max, 'nothing moves it after the let-go');
    // a press on the dot itself does not jump it
    const n = seen.length;
    el.dispatchEvent(ev('pointerdown', { pointerType, pointerId: 2, clientX: dotAtValue(v, LEFT, WIDTH, 28, r) - 6 }));
    assert.equal(seen.length, n, 'a press on the dot moves nothing until the finger does');
    el.dispatchEvent(ev('pointercancel', { pointerType, pointerId: 2 }));
    assert.equal(ends, 2, 'a cancelled touch ends the gesture too');
    // a mouse is the browser's own range; − and + over the track take the touch
    el.dispatchEvent(ev('pointerdown', { pointerType: 'mouse', pointerId: 3, clientX: LEFT }));
    assert.equal(starts, 2, 'a mouse press is left to the range');
    steps = true;
    el.dispatchEvent(ev('pointerdown', { pointerType, pointerId: 4, clientX: LEFT }));
    assert.equal(starts, 2, '− and + are open: the track is not the slider\'s');
    off();
  }
});
