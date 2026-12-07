// The turn by hand on the split orbit (owner, 7 Dec, mock D: "Yes B title and D rotation"): after the arrival turn the pair drifts very slowly, a touch stops the drift, a drag turns the
// pair (together, or the one grabbed when the switch says separately), and after a still spell the figures ease home and drift again. A talk's figure is otherwise held (owner, 4 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGestures, type GestureEnv, type GestureHost, type PairTurn } from '../src/scene/gesture/controller.ts';
import { dragYaw, driftYaws, DRIFT_DEG, SWEEP_DEG, splitTurnBegin, splitTurnMove, splitTurnEnd, splitTurnDebug, splitSetTogether, splitEnterNow, splitGoTo, splitTwinScene, bindSplit, leaveSplit, useSplitUi } from '../src/scene/twin/split.ts';
import { CelScene } from '../src/scene/scene.ts';

const DEG = Math.PI / 180;

test('a drag turns the figure the way the finger goes, a drag back returns it, and nothing is turned past the angle the figures were framed for', () => {
  assert.equal(dragYaw(0.1, 0), 0.1, 'no travel, no turn');
  assert.ok(dragYaw(0, 50) < 0 && dragYaw(0, -50) > 0, 'the front face follows the pointer: yaw goes down as the pointer goes right');
  assert.ok(Math.abs(dragYaw(dragYaw(0, 80), -80)) < 1e-9, 'a drag back to where it began is home');
  for (const dx of [200, 1000, 1e6, -1e6]) assert.ok(Math.abs(dragYaw(0, dx)) <= SWEEP_DEG * DEG + 1e-9, `${dx}: never past ${SWEEP_DEG} degrees`);
  assert.ok(Math.abs(dragYaw(0, 40)) > Math.abs(dragYaw(0, 20)), 'monotone inside the limit');
});

test('the drift swings slowly, end to end, and stays well inside the arrival turn', () => {
  const y = driftYaws(4);
  assert.deepEqual(y.map((v) => Math.sign(v)), [1, -1, 1, -1], 'end to end');
  assert.ok(y.every((v) => Math.abs(Math.abs(v) - DRIFT_DEG * DEG) < 1e-12));
  assert.ok(DRIFT_DEG * 2 < SWEEP_DEG, 'a gentle reach, far under the arrival turn');
});

// ---- the gesture: the talk holds the figure, except that a drag turns the pair ----
type Fn = (e: never) => void;
class Target {
  l = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn) { (this.l.get(t) ?? this.l.set(t, new Set()).get(t)!).add(f); }
  removeEventListener(t: string, f: Fn) { this.l.get(t)?.delete(f); }
  emit(t: string, e: object) { for (const f of [...(this.l.get(t) ?? [])]) f({ preventDefault() {}, isTrusted: true, ctrlKey: false, metaKey: false, shiftKey: false, button: 0, ...e } as never); }
}
function harness(withPair: boolean) {
  const log: string[] = [], taps: number[] = [];
  let t = 1000, id = 0, hand = { k: 1, x: 0, y: 0 };
  const timers = new Map<number, { at: number; fn: () => void }>();
  const pair: PairTurn = { begin: (x) => log.push(`begin ${x}`), move: (dx) => log.push(`move ${dx}`), end: () => log.push('end') };
  const env: GestureEnv = {
    now: () => t, ask: () => ++id, cancel: () => {}, timer: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; }, clearTimer: (i) => { timers.delete(i); },
    reduceMotion: () => false, viewport: () => ({ w: 800, h: 600 }), locked: () => true, guided: () => true, ...(withPair ? { turnPair: () => pair } : {}),
  };
  const host: GestureHost = {
    hand: () => hand, setHand: (v) => { hand = { ...v }; }, holdHand: () => {}, centre: () => ({ x: 400, y: 300 }), fitRect: () => ({ x0: 100, y0: 50, x1: 700, y1: 550 }),
    orbit: () => 0, setOrbit: () => false, tap: (x) => { taps.push(x); }, picked: () => null, setPicked: () => {}, context: () => {},
  };
  const el = new Target(), win = new Target();
  createGestures(el, host, env, win);
  const ptr = (type: string, pointerId: number, x: number, y: number, pointerType = 'mouse') => { const e = { type, pointerId, pointerType, isPrimary: pointerId === 1, clientX: x, clientY: y }; win.emit(type, e); el.emit(type, e); };
  return { log, taps, ptr, get hand() { return hand; } };
}

test('in a talk with the pair up, a drag turns the pair from the press, ends on lift and never lands as a tap; a plain tap still lands and turns nothing', () => {
  for (const kind of ['mouse', 'touch']) {
    const h = harness(true);
    h.ptr('pointerdown', 1, 300, 300, kind); h.ptr('pointermove', 1, 360, 300, kind); h.ptr('pointermove', 1, 420, 300, kind); h.ptr('pointerup', 1, 420, 300, kind);
    assert.deepEqual(h.log, ['begin 300', 'move 60', 'move 120', 'end'], `${kind}: begins at the press, moves by the travel since it, ends on lift`);
    assert.deepEqual(h.taps, [], `${kind}: a drag is not a tap`);
    assert.deepEqual(h.hand, { k: 1, x: 0, y: 0 }, `${kind}: the talk still holds zoom and pan`);
    const t = harness(true);
    t.ptr('pointerdown', 1, 300, 300, kind); t.ptr('pointerup', 1, 300, 300, kind);
    assert.deepEqual(t.log, [], `${kind}: a tap turns nothing`);
    assert.equal(t.taps.length, 1, `${kind}: and lands`);
  }
});

test('two fingers (a pinch) never turn the pair, and with no pair up a talk\'s drag moves nothing, as before', () => {
  const p = harness(true);
  p.ptr('pointerdown', 1, 300, 300, 'touch'); p.ptr('pointerdown', 2, 400, 300, 'touch'); p.ptr('pointermove', 2, 520, 300, 'touch'); p.ptr('pointermove', 1, 200, 300, 'touch');
  p.ptr('pointerup', 2, 520, 300, 'touch'); p.ptr('pointerup', 1, 200, 300, 'touch');
  assert.deepEqual(p.log, [], 'a pinch');
  const n = harness(false);
  n.ptr('pointerdown', 1, 300, 300); n.ptr('pointermove', 1, 420, 300); n.ptr('pointerup', 1, 420, 300);
  assert.deepEqual(n.log, []); assert.deepEqual(n.taps, [], 'a drag is not a tap, and moves nothing');
});

// ---- the pair of scenes ----
test('a hand turns both figures together, one at a time with the switch off, and lets go of everything when the slide is left', () => {
  const page = new CelScene();
  try {
    bindSplit({ scene: page, stage: () => ({ w: 1200, h: 800 }), look: () => 'light', phone: () => false });
    const z = new Array(400).fill(0), room = { x: 300, y: 0, w: 600, h: 800 };
    splitGoTo('play', room, 0);
    splitEnterNow({ P: z, Q: z, D: z.map(() => 1) }, { left: 'Healthy', right: 'Patient', leftNote: 'Normal flow', rightNote: 'After the shunt' });
    const ui = useSplitUi.getState();
    assert.equal(ui.together, true, 'turning together is the start');
    assert.equal(ui.leftNote, 'Normal flow');
    assert.ok(ui.cx === 600 && ui.cy > 0 && ui.cy + 44 <= room.y + room.h, 'the switch stands under the cut, inside the room');
    // together: a grab on either side turns both
    splitTurnBegin(450);
    assert.equal(splitTurnDebug().grabbed, true);
    splitTurnMove(-100);
    page.rig.update(2000); splitTwinScene()!.rig.update(2000);
    let y = splitTurnDebug().yaws;
    assert.ok(Math.abs(y[0] - dragYaw(0, -100)) < 1e-6 && Math.abs(y[1] - dragYaw(0, -100)) < 1e-6, `both turned as one (${y})`);
    splitTurnEnd();
    assert.equal(splitTurnDebug().grabbed, false);
    assert.equal(splitTurnDebug().timer, true, 'the figures are waiting to come home');
    // separately: the grabbed figure only
    splitSetTogether(false);
    assert.equal(useSplitUi.getState().together, false);
    splitTurnBegin(450);
    const before = splitTurnDebug().yaws;
    splitTurnMove(80);
    page.rig.update(3000); splitTwinScene()!.rig.update(3000);
    y = splitTurnDebug().yaws;
    assert.ok(Math.abs(y[0] - dragYaw(before[0], 80)) < 1e-6, 'the grabbed (left) figure turned');
    assert.ok(Math.abs(y[1] - before[1]) < 1e-6, 'the other did not');
    splitTurnEnd();
  } finally {
    leaveSplit(); bindSplit(null);
  }
  const d = splitTurnDebug();
  assert.deepEqual([d.grabbed, d.timer], [false, false], 'leaving the slide cancels the drift and the wait');
  assert.equal(useSplitUi.getState().together, true, 'and the switch goes back to together for the next slide');
});
