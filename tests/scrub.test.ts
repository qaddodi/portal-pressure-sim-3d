// Controls review C3 (2 Dec 2026): one press-and-drag for every track (useScrub in surface/gesture.ts). Before it the Chart's plot read a cancelled touch (iOS taking the gesture
// back) as a tap and pinned a day or zoomed; the plot and the strip followed any finger, so a second finger's let-go ended the first one's drag; and only the Tests
// divider heard a lost capture. The rule held here: a track ends each pointer it took exactly once, a cancel or a lost capture is never a let-go, it holds no more
// pointers than it says, and its keys are the gesture table's.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrub, type ScrubHands } from '../src/ui/surface/gesture.ts';

type Ev = Record<string, unknown>;
function track() {
  const on = new Map<string, ((e: Ev) => void)[]>(), captured: number[] = [];
  const el = {
    addEventListener: (t: string, f: (e: Ev) => void) => on.set(t, [...(on.get(t) ?? []), f]),
    removeEventListener: (t: string, f: (e: Ev) => void) => on.set(t, (on.get(t) ?? []).filter((g) => g !== f)),
    setPointerCapture: (id: number) => captured.push(id),
  };
  const fire = (t: string, e: Ev) => { for (const f of on.get(t) ?? []) f(e); };
  const ptr = (id: number, type = 'touch', button = 0) => ({ pointerId: id, pointerType: type, button });
  return { el: el as unknown as HTMLElement, fire, ptr, captured, listeners: () => [...on.values()].reduce((n, l) => n + l.length, 0) };
}
function log(extra: Partial<ScrubHands> = {}) {
  const got: string[] = [];
  const hands: ScrubHands = {
    down: (e) => { got.push(`down ${e.pointerId}`); },
    move: (e) => got.push(`move ${e.pointerId}`),
    up: (e, done) => got.push(`${done ? 'up' : 'cancel'} ${e.pointerId}`),
    hover: (e) => got.push(`hover ${e.pointerId}`),
    ...extra,
  };
  return { got, hands };
}

test('a let-go ends the press once; the lost capture that follows it is not a second end', () => {
  const t = track(), { got, hands } = log(), off = scrub(t.el, () => hands);
  t.fire('pointerdown', t.ptr(1)); t.fire('pointermove', t.ptr(1)); t.fire('pointerup', t.ptr(1)); t.fire('lostpointercapture', t.ptr(1));
  assert.deepEqual(got, ['down 1', 'move 1', 'up 1']);
  assert.deepEqual(t.captured, [1], 'the track captures the pointer it took');
  off(); assert.equal(t.listeners(), 0, 'the remover takes every listener away');
});

test('a cancel or a lost capture lets go without counting as a let-go (never a tap, never a commit)', () => {
  for (const how of ['pointercancel', 'lostpointercapture']) {
    const t = track(), { got, hands } = log();
    scrub(t.el, () => hands);
    t.fire('pointerdown', t.ptr(1)); t.fire(how, t.ptr(1)); t.fire('pointerup', t.ptr(1));
    assert.deepEqual(got, ['down 1', 'cancel 1'], how);
  }
});

test('one finger: a second finger is not the track\'s, and its let-go does not end the first one\'s drag', () => {
  const t = track(), { got, hands } = log();
  scrub(t.el, () => hands);
  t.fire('pointerdown', t.ptr(1)); t.fire('pointerdown', t.ptr(2)); t.fire('pointermove', t.ptr(2)); t.fire('pointerup', t.ptr(2)); t.fire('pointermove', t.ptr(1));
  assert.deepEqual(got, ['down 1', 'move 1']);
});

test('two fingers where the track pinches; a third is not taken', () => {
  const t = track(), { got, hands } = log();
  scrub(t.el, () => hands, { fingers: 2 });
  t.fire('pointerdown', t.ptr(1)); t.fire('pointerdown', t.ptr(2)); t.fire('pointerdown', t.ptr(3)); t.fire('pointerup', t.ptr(2)); t.fire('pointerup', t.ptr(1));
  assert.deepEqual(got, ['down 1', 'down 2', 'up 2', 'up 1']);
});

test('a mouse\'s other buttons are not a press; a track can leave a press alone; a pointer over it with nothing held hovers', () => {
  const t = track(), { got, hands } = log({ down: (e) => (e.pointerId === 9 ? false : undefined) });
  scrub(t.el, () => hands);
  t.fire('pointerdown', t.ptr(1, 'mouse', 2)); t.fire('pointermove', t.ptr(1, 'mouse'));
  t.fire('pointerdown', t.ptr(9)); t.fire('pointerup', t.ptr(9));
  assert.deepEqual(got, ['hover 1'], 'a press the track left alone has no let-go either');
  assert.deepEqual(t.captured, []);
});

test('keys: the track gets the gesture table\'s track key, and the page\'s own use of a key is held back only when the track used it', () => {
  const t = track(), seen: unknown[] = [];
  scrub(t.el, () => ({ down: () => {}, key: (e, k) => { seen.push(k); return (e as unknown as { key: string }).key !== 'x'; } }));
  let held = 0;
  const key = (k: string, shiftKey = false) => t.fire('keydown', { key: k, shiftKey, preventDefault: () => { held++; } });
  key('End'); key('ArrowLeft', true); key('x');
  assert.deepEqual(seen, [{ kind: 'end', by: 1 }, { kind: 'grow', by: -1 }, null]);
  assert.equal(held, 2);
});
