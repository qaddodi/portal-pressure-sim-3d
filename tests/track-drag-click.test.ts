// 07 interactions I-18 (3 Dec 2026, still open 16 Dec): an enlarged card closed on a tap that was not on its empty part. Roots, pinned here:
//  1. a drag of a slider, a strip or a divider lets go with a click that the browser sends to the common ancestor of where the press began and where it ended, often the card's own body, and the card read
//     it as a tap on its empty part (useCardDrag swallowed the click of its own drags only). `scrub()`, the one press-and-drag of a track, now marks the lift of a drag, and the card gate (`emptyOnly`) drops it.
//  2. a control that drew itself again between the press and the click was no longer in the card, so the walk up from it ended outside the card and found no control: "an empty part". It is not one now.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrub, clickAfterTrackDrag, capturePointer, uncapturePointer, CLICK_SWALLOW_MS } from '../src/shared/gesture.ts';
import { emptyOnly, emptyTap } from '../src/ui/cards/card-zoom.ts';

type Fn = (e: Record<string, unknown>) => void;
function track() {
  const on = new Map<string, Fn[]>(), caught: number[] = [];
  const el = {
    addEventListener: (t: string, f: Fn) => { on.set(t, [...(on.get(t) ?? []), f]); },
    removeEventListener: (t: string, f: Fn) => { on.set(t, (on.get(t) ?? []).filter((x) => x !== f)); },
    setPointerCapture: (id: number) => { caught.push(id); },
    fire: (t: string, e: Record<string, unknown>) => { for (const f of on.get(t) ?? []) f({ preventDefault() {}, ...e }); },
    caught,
  };
  return el;
}
const ptr = (x: number, y: number, timeStamp: number, pointerType = 'touch') => ({ pointerId: 1, pointerType, button: 0, clientX: x, clientY: y, timeStamp });

test('a track\'s drag marks its lift, a tap on it does not, and the mark runs out', () => {
  const t = track();
  const off = scrub(t as unknown as HTMLElement, () => ({ down: () => true }));
  t.fire('pointerdown', ptr(10, 10, 1000)); t.fire('pointerup', ptr(11, 10, 1050));
  assert.equal(clickAfterTrackDrag(1060), false, 'a tap (inside the slop) leaves no mark');
  t.fire('pointerdown', ptr(10, 10, 2000)); t.fire('pointermove', ptr(60, 10, 2040)); t.fire('pointerup', ptr(60, 10, 2050));
  assert.equal(clickAfterTrackDrag(2060), true, 'the click right after a drag is the drag\'s');
  assert.equal(clickAfterTrackDrag(2050 + CLICK_SWALLOW_MS + 1), false, 'a later click is a tap');
  t.fire('pointerdown', ptr(10, 10, 5000)); t.fire('pointercancel', ptr(90, 10, 5040));
  assert.equal(clickAfterTrackDrag(5050), true, 'a cancelled drag has moved too: its click is not a tap either');
  off();
});

type Fake = { parentElement: Fake | null; nodeType: number; matches(sel: string): boolean; contains(n: unknown): boolean; kids: Fake[] };
const node = (parent: Fake | null, control = false): Fake => {
  const n: Fake = { parentElement: parent, nodeType: 1, matches: () => control, contains: (x) => { for (let c = x as Fake | null; c; c = c.parentElement) if (c === n) return true; return false; }, kids: [] };
  parent?.kids.push(n);
  return n;
};

test('the card gate drops the click a track\'s drag let go with, and a tap that follows is still a tap', () => {
  const card = node(null), body = node(card), t = track();
  const off = scrub(t as unknown as HTMLElement, () => ({ down: () => true }));
  let taps = 0;
  const gate = emptyOnly((_e: { target: EventTarget | null; currentTarget: EventTarget & Element; timeStamp?: number }) => { taps++; });
  const click = (timeStamp: number) => gate({ target: body as unknown as EventTarget, currentTarget: card as unknown as EventTarget & Element, timeStamp });
  t.fire('pointerdown', ptr(0, 0, 100)); t.fire('pointermove', ptr(80, 0, 130)); t.fire('pointerup', ptr(80, 0, 140));
  click(150);
  assert.equal(taps, 0, 'a slider dragged off its dot and let go on the card does not close or zoom the card');
  click(150 + CLICK_SWALLOW_MS + 50);
  assert.equal(taps, 1, 'a real tap on the empty part still does');
  off();
});

test('a target the page took out of the card since the press is not an empty part', () => {
  const card = node(null), body = node(card), button = node(body, true), gone = node(null, true);
  assert.equal(emptyTap(body as unknown as EventTarget, card as unknown as Element), true);
  assert.equal(emptyTap(button as unknown as EventTarget, card as unknown as Element), false);
  assert.equal(emptyTap(gone as unknown as EventTarget, card as unknown as Element), false, 'not in the card any more: it cannot say what it was, so the card leaves it alone');
});

test('the one capture helper: a pointer that is gone is no error, and nothing else is called', () => {
  const calls: string[] = [];
  const el = { setPointerCapture: (id: number) => { calls.push(`set ${id}`); }, releasePointerCapture: (id: number) => { calls.push(`release ${id}`); } };
  capturePointer(el, 4); uncapturePointer(el, 4);
  assert.deepEqual(calls, ['set 4', 'release 4']);
  const gone = { setPointerCapture() { throw new Error('NotFoundError'); }, releasePointerCapture() { throw new Error('NotFoundError'); } };
  assert.doesNotThrow(() => { capturePointer(gone, 9); uncapturePointer(gone, 9); capturePointer(null, 1); capturePointer({}, 1); uncapturePointer(undefined, 1); });
});
