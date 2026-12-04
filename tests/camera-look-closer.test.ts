// Camera audit F4 (owner, 3 Dec 2026; reviews/2026-12-03-camera/RECS.md item 23), and the talk's hold (owner, 4 Dec 2026).
// A talk's screen is the slide's (owner, 4 Dec: "when I double tap I'm able to zoom in slides", then "No control of screen in slides"; it replaces F3 of 3 Dec, which let
// a talk look closer): pinch, the wheel, the trackpad, a double tap or double click, a drag and the zoom keys move nothing, exactly as a held camera (a dive waiting,
// the chase, the split orbit); a tap still lands and a held finger still asks for the figure's menu. Free play keeps every gesture. The slide's next move and the 0 key
// still bring a hand's view home (a view moved before the talk began).
// F4, tap a name to frame it (free play): a double tap or double click on a named vessel or organ frames it by the slides' rules (its placed box, the stations that
// name it kept, the room solver's 92% and 40 px); on nothing it stays the ×2 zoom; Shift's double click still zooms out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGestures, type GestureEnv, type GestureHost } from '../src/scene/gesture/controller.ts';
import { ORBIT_LIMIT, SHOTS } from '../src/scene/camera/shots.ts';
// (a glide's time comes from the one timing table now (C-12): 950 ms is longer than any hand move, so the drives below still run past the landing)
const SHOT_MS = 950;
import { CameraRig } from '../src/scene/camera/rig.ts';
import { KEEP_PX, effectiveDistance, fitDistance, fullRoom } from '../src/scene/camera/room.ts';
import type { View } from '../src/scene/gesture/ease.ts';
import { clickerKey, type ClickCtx } from '../src/ui/deck/clicker.ts';
import { namingStations, structureShot } from '../src/ui/action/tap-select.ts';
import { stationDot } from '../src/decks/hp/cams.ts';
import { boxOfNames } from '../src/scene/anatomy/source.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { HOLD_MS } from '../src/ui/surface/gesture.ts';

type Fn = (e: never) => void;
class Target {
  l = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn) { (this.l.get(t) ?? this.l.set(t, new Set()).get(t)!).add(f); }
  removeEventListener(t: string, f: Fn) { this.l.get(t)?.delete(f); }
  emit(t: string, e: object) { for (const f of [...(this.l.get(t) ?? [])]) f({ preventDefault() {}, isTrusted: true, ctrlKey: false, metaKey: false, shiftKey: false, button: 0, ...e } as never); }
}

/** The controller on a fake host. `mode`: 'free' (free play), 'talk' (guided), 'held' (locked: a dive waiting, the chase, the split). */
function harness(mode: 'free' | 'talk' | 'held', over: Partial<GestureHost> = {}) {
  let t = 1000, id = 0, hand: View = { k: 1, x: 0, y: 0 }, orbit = 0;
  const asks = new Map<number, (n: number) => void>(), timers = new Map<number, { at: number; fn: () => void }>();
  const taps: [number, number][] = [], menus: [number, number][] = [];
  const env: GestureEnv = {
    now: () => t,
    ask: (cb) => { asks.set(++id, cb); return id; },
    cancel: (i) => { asks.delete(i); },
    timer: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; },
    clearTimer: (i) => { timers.delete(i); },
    reduceMotion: () => false,
    viewport: () => ({ w: 800, h: 600 }),
    locked: () => mode === 'held',
    guided: () => mode === 'talk',
  };
  const host: GestureHost = {
    hand: () => hand,
    setHand: (v) => { hand = { ...v }; },
    holdHand: () => {},
    centre: () => ({ x: 400, y: 300 }),
    fitRect: () => ({ x0: 100, y0: 50, x1: 700, y1: 550 }),
    orbit: () => orbit,
    setOrbit: (r) => { const n = Math.max(-ORBIT_LIMIT, Math.min(ORBIT_LIMIT, r)); const ch = n !== orbit; orbit = n; return ch; },
    tap: (x, y) => { taps.push([x, y]); },
    picked: () => null,
    setPicked: () => {},
    context: (x, y) => { menus.push([x, y]); },
    ...over,
  };
  const el = new Target(), win = new Target();
  const g = createGestures(el, host, env, win);
  const frame = (ms = 16) => { t += ms; const q = [...asks]; asks.clear(); for (const [, cb] of q) cb(t); for (const [i, x] of [...timers]) if (x.at <= t) { timers.delete(i); x.fn(); } };
  const run = (ms: number) => { for (let e = t + ms; t < e;) frame(); };
  const ptr = (type: string, pointerId: number, x: number, y: number, extra: object = {}) => {
    const e = { type, pointerId, pointerType: 'mouse', isPrimary: pointerId === 1, clientX: x, clientY: y, ...extra };
    win.emit(type, e); el.emit(type, e);
  };
  const twice = (x: number, y: number, extra: object = {}) => { ptr('pointerdown', 1, x, y, extra); ptr('pointerup', 1, x, y, extra); t += 100; ptr('pointerdown', 1, x, y, extra); ptr('pointerup', 1, x, y, extra); };
  return { g, el, run, ptr, twice, taps, menus, get hand() { return hand; }, get orbit() { return orbit; }, advance: (ms: number) => { t += ms; } };
}
const T = { pointerType: 'touch' };
const HOME = { k: 1, x: 0, y: 0 };

test('a talk moves nothing: a pinch (iPhone, iPad), the wheel and a trackpad pinch (Mac) zoom in free play and leave a talk\'s figure where the slide put it', () => {
  for (const mode of ['free', 'talk'] as const) {
    const moves = mode === 'free';
    const p = harness(mode);
    p.ptr('pointerdown', 1, 350, 300, T); p.ptr('pointerdown', 2, 450, 300, T); p.ptr('pointermove', 2, 550, 300, T);
    if (moves) assert.ok(Math.abs(p.hand.k - 2) < 1e-9, `free: a pinch zooms (k ${p.hand.k})`); else assert.deepEqual(p.hand, HOME, 'talk: a pinch zooms nothing');
    assert.equal(p.orbit, 0, `${mode}: a pinch never turns`);
    const w = harness(mode);
    w.el.emit('wheel', { deltaMode: 0, deltaX: 0, deltaY: -100, wheelDeltaY: 120, clientX: 400, clientY: 300 }); w.run(400);
    if (moves) assert.ok(w.hand.k > 1, 'free: the mouse wheel zooms'); else assert.deepEqual(w.hand, HOME, 'talk: the wheel zooms nothing');
    const c = harness(mode);
    c.el.emit('wheel', { deltaMode: 0, deltaX: 0, deltaY: -40, ctrlKey: true, clientX: 400, clientY: 300 }); c.run(400);
    if (moves) assert.ok(c.hand.k > 1, 'free: a trackpad pinch zooms'); else assert.deepEqual(c.hand, HOME, 'talk: a trackpad pinch zooms nothing');
    const k = harness(mode);
    assert.equal(k.g.zoomStep(2), moves, `${mode}: the zoom keys`); k.run(1500);
    if (!moves) assert.deepEqual(k.hand, HOME, 'talk: the zoom keys move nothing');
  }
});

test('a talk moves nothing: a double click (Mac), a double tap (iPhone, iPad) and the double tap\'s hold-and-slide zoom nothing and frame nothing; the taps land', () => {
  let asked = 0;
  const m = harness('talk', { frame: () => { asked++; return true; } });
  m.twice(300, 300); m.run(1500);
  assert.deepEqual(m.hand, HOME, 'a double click zooms nothing');
  const t = harness('talk', { frame: () => { asked++; return true; } });
  t.twice(300, 300, T); t.run(1500);
  assert.deepEqual(t.hand, HOME, 'a double tap zooms nothing');
  assert.equal(t.taps.length, 2, 'both taps land, each at once (no double-tap wait)');
  const s = harness('talk');
  s.ptr('pointerdown', 1, 300, 300, T); s.ptr('pointerup', 1, 300, 300, T); s.advance(100);
  s.ptr('pointerdown', 1, 300, 300, T); s.ptr('pointermove', 1, 300, 340, T); s.advance(16); s.ptr('pointermove', 1, 300, 420, T); s.ptr('pointerup', 1, 300, 420, T); s.run(800);
  assert.deepEqual(s.hand, HOME, 'the double tap\'s hold-and-slide zooms nothing');
  assert.equal(asked, 0, 'a talk\'s frame is the slide\'s');
  // (the same gestures in free play zoom: the gate is the talk, not a broken gesture)
  const f = harness('free'); f.twice(500, 300, T); f.run(1500);
  assert.ok(Math.abs(f.hand.k - 2) < 1e-6, 'free play: a double tap still zooms ×2');
});

test('a talk: a mouse drag, a Shift drag or a finger drag turns and pans nothing, a quick tap still lands, a held finger asks for the menu', () => {
  const r = harness('talk');
  r.ptr('pointerdown', 1, 400, 300); r.ptr('pointermove', 1, 440, 300); r.advance(16); r.ptr('pointermove', 1, 600, 320); r.ptr('pointerup', 1, 600, 320); r.run(500);
  assert.equal(r.orbit, 0, 'no turn'); assert.deepEqual(r.hand, HOME, 'no pan');
  r.ptr('pointerdown', 1, 400, 300, T); r.ptr('pointermove', 1, 460, 340, T); r.ptr('pointerup', 1, 460, 340, T); r.run(500);
  assert.equal(r.orbit, 0); assert.deepEqual(r.hand, HOME, 'a finger does not pan');
  r.ptr('pointerdown', 1, 400, 300, { shiftKey: true }); r.ptr('pointermove', 1, 480, 340, { shiftKey: true }); r.ptr('pointerup', 1, 480, 340, { shiftKey: true }); r.run(500);
  assert.deepEqual(r.hand, HOME, 'Shift does not pan either'); r.advance(1000);
  r.ptr('pointerdown', 1, 300, 200, T); r.ptr('pointerup', 1, 300, 200, T); r.run(400);
  assert.deepEqual(r.taps.slice(-1), [[300, 200]], 'a tap lands (the sinusoid\'s explain)');
  r.ptr('pointerdown', 1, 320, 220, T); r.run(HOLD_MS + 40); r.ptr('pointerup', 1, 320, 220, T); r.run(400);
  assert.deepEqual(r.menus, [[320, 220]], 'held still and lifted: the figure\'s menu');
});

test('a held camera (a dive waiting, the chase, the split orbit) still moves by nothing: pinch, wheel and double tap do nothing', () => {
  const r = harness('held');
  r.ptr('pointerdown', 1, 350, 300, T); r.ptr('pointerdown', 2, 450, 300, T); r.ptr('pointermove', 2, 600, 300, T); r.ptr('pointerup', 2, 600, 300, T); r.ptr('pointerup', 1, 350, 300, T);
  r.el.emit('wheel', { deltaMode: 0, deltaX: 0, deltaY: -200, clientX: 400, clientY: 300 }); r.run(400);
  r.advance(1000); r.twice(300, 300); r.run(1500);
  assert.deepEqual(r.hand, HOME);
});

test('the 0 key brings the hand home (refit) when no slide number is begun; after a digit it is a digit', () => {
  const c: ClickCtx = { digits: '', jumpOpen: false, wallet: false, controlOwnsEnter: false, controlOwnsArrows: false, inField: false, stops: 30 };
  assert.deepEqual(clickerKey({ key: '0' }, c), { type: 'fit' });
  assert.deepEqual(clickerKey({ key: '0' }, { ...c, digits: '1' }), { type: 'digit', digit: '0' }, '"10" still types slide 10');
  assert.deepEqual(clickerKey({ key: '1' }, c), { type: 'digit', digit: '1' });
  // the refit the 0 key asks for glides the hand home
  const r = harness('free');
  r.ptr('pointerdown', 1, 350, 300, T); r.ptr('pointerdown', 2, 450, 300, T); r.ptr('pointermove', 2, 550, 300, T); r.ptr('pointerup', 2, 550, 300, T); r.ptr('pointerup', 1, 350, 300, T);
  r.run(600);
  assert.ok(r.hand.k > 1);
  r.g.refit(); r.run(2000);
  assert.deepEqual({ ...r.hand }, HOME);
});

test('Next or Back brings the hand home in the slide\'s own move, whether the next slide changes the shot or keeps it; a card moving keeps the hand', () => {
  const room = { x: 0, y: 0, w: 500, h: 600 };
  const drive = (rig: CameraRig, t0: number, t1: number) => { for (let t = t0 + 10; t < t1 + 5; t += 10) rig.update(t); };
  const zoomed = () => {
    const rig = new CameraRig('free'); rig.resize(800, 600);
    rig.goTo('free', fullRoom(800, 600), 0, 0); rig.update(0);
    rig.holdHand(); rig.setHand({ k: 2.5, x: 40, y: -30 });
    return rig;
  };
  const a = zoomed();
  a.setRoom(room, 100);
  a.update(100); drive(a, 100, 2000);
  assert.deepEqual({ ...a.handView }, { k: 2.5, x: 40, y: -30 }, 'a card moving: the hand stays');
  a.setRoom(room, 3000, undefined, true, true);
  a.update(3000); drive(a, 3000, 3000 + SHOT_MS / 2);
  assert.ok(a.handView.k > 1 && a.handView.k < 2.5, `the same shot: on its way home with the move (k ${a.handView.k})`);
  drive(a, 3000 + SHOT_MS / 2, 3000 + SHOT_MS + 40);
  assert.deepEqual({ ...a.handView }, HOME, 'home when the move lands');
  const b = zoomed();
  b.goTo('wedge', room, 100); b.update(100); drive(b, 100, 100 + SHOT_MS + 40);
  assert.deepEqual({ ...b.handView }, HOME, 'a new shot: home with its move');
});

test('F4: a double click (Mac) or double tap (iPhone, iPad) on a named structure frames it instead of the ×2 zoom; on nothing it zooms ×2; Shift zooms out', () => {
  const asked: [number, number, boolean][] = [];
  const named = (x: number) => x < 400;
  const mk = () => harness('free', { frame: (x, y, touch) => { asked.push([x, y, touch]); return named(x); } });
  const m = mk(); m.twice(300, 300); m.run(1500);
  assert.deepEqual(m.hand, HOME, 'framed by the host: no ×2 zoom about the point');
  const t = mk(); t.twice(300, 300, T); t.run(1500);
  assert.deepEqual(t.hand, HOME); assert.equal(t.taps.length, 0, 'and a double tap still picks nothing');
  assert.deepEqual(asked, [[300, 300, false], [300, 300, true]]);
  const e = mk(); e.twice(500, 300); e.run(1500);
  assert.ok(Math.abs(e.hand.k - 2) < 1e-6, 'empty space: the ×2 zoom');
  const et = mk(); et.twice(500, 300, T); et.run(1500);
  assert.ok(Math.abs(et.hand.k - 2) < 1e-6, 'empty space by finger: the ×2 zoom');
  const s = mk(); asked.length = 0;
  s.ptr('pointerdown', 1, 300, 300); s.ptr('pointerup', 1, 300, 300); s.advance(100);
  s.ptr('pointerdown', 1, 300, 300, { shiftKey: true }); s.ptr('pointerup', 1, 300, 300, { shiftKey: true }); s.run(1500);
  assert.deepEqual(asked, [], 'Shift\'s double click zooms out and never frames');
});

const ROOMS = { 'iPhone 18 Pro': { w: 402, h: 520, vh: 874 }, 'iPad': { w: 1024, h: 600, vh: 1366 }, 'Mac': { w: 1100, h: 700, vh: 900 } };
test('F4: the frame is a slide\'s: the subject\'s placed box (never smaller), the stations that name it kept, fitted at 92% with 40 px for each label on every device', () => {
  const hits = [{ type: 'edge', id: 'PV_TRUNK' }, { type: 'edge', id: 'V_SPL_1' }, { type: 'organ', id: 'spleen' }, { type: 'organ', id: 'liver', lobe: 'R' }, { type: 'organ', id: 'heart' }] as const;
  for (const hit of hits) {
    const shot = structureShot(hit)!;
    assert.ok(shot, `${hit.id} has a frame`);
    // (the placement's box, or for a vessel the placement keys otherwise (V_SPL_1, a stretch's piece) the network's own course)
    const v = NETWORK.find((n) => n.id === hit.id);
    const box = boxOfNames([hit.id]).box ?? [
      Math.min(...v!.pts.map((p) => p[0])), Math.min(...v!.pts.map((p) => p[1])), 0, Math.max(...v!.pts.map((p) => p[0])), Math.max(...v!.pts.map((p) => p[1])), 0,
    ];
    // subject first: the whole placed box lies inside the shot's extents
    assert.ok(shot.target[0] - shot.half[0] <= box[0] + 1e-9 && shot.target[0] + shot.half[0] >= box[3] - 1e-9, `${hit.id}: its width is framed`);
    assert.ok(shot.target[1] - shot.half[1] <= box[1] + 1e-9 && shot.target[1] + shot.half[1] >= box[4] - 1e-9, `${hit.id}: its height is framed`);
    const names = namingStations(hit);
    assert.ok(names.length > 0, `${hit.id} has a label`);
    for (const n of names) assert.ok(shot.keep?.some((p) => { const d = stationDot(n)!; return p[0] === d[0] && p[1] === d[1]; }), `${hit.id}: ${n}'s dot is kept`);
    for (const [dev, r] of Object.entries(ROOMS)) {
      const d = effectiveDistance(shot, r, r.vh, r.w);
      assert.ok(d >= fitDistance(shot.half, r, r.vh) - 1e-9, `${hit.id} on ${dev}: 92% fill`);
      // each kept dot stands KEEP_PX or more inside the room at that distance (face-on: offset · px-per-unit / d)
      const perPx = r.vh / (2 * Math.tan((14 * Math.PI) / 360));
      for (const p of shot.keep ?? []) {
        assert.ok(Math.abs(p[0] - shot.target[0]) * perPx / d <= r.w / 2 - KEEP_PX + 0.5, `${hit.id} on ${dev}: label room across`);
        assert.ok(Math.abs(p[1] - shot.target[1]) * perPx / d <= r.h / 2 - KEEP_PX + 0.5, `${hit.id} on ${dev}: label room up and down`);
      }
    }
    assert.ok(shot.half[0] < SHOTS.play.half[0], `${hit.id}: closer than the whole figure`);
  }
  // every vessel a tap can land on has a frame (root cause of a fall back to the ×2 zoom: a vessel keyed differently in the placement)
  const without = NETWORK.filter((n) => n.kind !== 'feeder' && !structureShot({ type: 'edge', id: n.id })).map((n) => n.id);
  assert.deepEqual(without, []);
  assert.equal(structureShot({ type: 'organ', id: 'abdomen' }), null, 'the belly\'s fluid has no box: the ×2 zoom');
  assert.equal(structureShot({ type: 'edge', id: 'no-such-vessel' }), null);
  assert.equal(structureShot(null), null, 'empty space: the ×2 zoom');
});
