// Recognisers that share a finger (07 interactions, 3 Dec 2026, feature 6: I-09, I-17, I-30, I-31). Root causes: each recogniser judged a finger alone, with its own axis ratio and
// its own numbers. In a talk on a phone the figure's double-tap-hold-slide zoom also moved the data card (nobody told the dock the figure had the finger); a drag between about
// 40° and 45° on a phone panel with tabs was dropped by both the sheet pull (sideways past 45°) and the tab swipe (vertical under 1.2:1); and a dozen gesture numbers were typed
// outside the gesture table. Rules pinned here, across every recogniser: one claim per finger, one axis rule, every number from the table, and every track a screen reader
// hears has its range.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as G from '../src/ui/surface/gesture.ts';
import { createGestures, FIGURE_CLAIM, type GestureEnv, type GestureHost } from '../src/scene/gesture/controller.ts';
import { commitOf } from '../src/ui/cards/rail.ts';
import { swipeMove } from '../src/ui/deck/presenter-machine.ts';
import { isTap, isSwapSwipe } from '../src/ui/wallet/wallet-machine.ts';
import { axisOf, axisStart } from '../src/ui/cards/swipe-own.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('one axis rule: every angle a finger can move at is exactly one of the sideways job (tabs, slide) and the vertical job (sheet pull, dock), with no gap and no overlap', () => {
  for (let deg = 0; deg <= 360; deg += 0.25) {
    const a = (deg * Math.PI) / 180, dx = 20 * Math.cos(a), dy = 20 * Math.sin(a);
    const ax = G.axisFrom(dx, dy);
    assert.ok(ax === 'x' || ax === 'y', `${deg}°: decided`);
    axisStart(7);
    assert.equal(axisOf(7, dx, dy), ax, `${deg}°: the slide surface reads the same rule`);
  }
  for (const deg of [40, 42, 44, 44.9]) {
    const a = (deg * Math.PI) / 180;
    assert.equal(G.axisFrom(20 * Math.cos(a), 20 * Math.sin(a)), 'x', `${deg}° (the angle nobody took) is the tabs'`);
  }
  assert.equal(G.axisFrom(G.AXIS_AT - 1, 0), null, 'undecided until it has moved AXIS_AT');
  // the recognisers ask the rule and type no ratio of their own
  for (const f of ['src/ui/surface/sheet-pull.ts', 'src/ui/surface/tab-swipe.ts', 'src/ui/cards/swipe-own.ts']) {
    const s = src(f);
    assert.match(s, /axisFrom\(/, `${f} asks the one axis rule`);
    assert.doesNotMatch(s, /Math\.abs\(dx\)\s*[<>]=?\s*Math\.abs\(dy\)(\s*\*\s*[\d.]+)?\s*\)\s*\{/, `${f} has no axis test of its own`);
  }
  for (const f of ['src/ui/cards/useDockSwipe.ts', 'src/ui/cards/useCardDrag.ts']) assert.match(src(f), /axisOf\(/, `${f} reads the slide surface's one axis`);
});

// ── one claim per finger ──
type Fn = (e: never) => void;
class Target {
  l = new Map<string, Set<Fn>>();
  addEventListener(t: string, f: Fn) { (this.l.get(t) ?? this.l.set(t, new Set()).get(t)!).add(f); }
  removeEventListener(t: string, f: Fn) { this.l.get(t)?.delete(f); }
  emit(t: string, e: object) { for (const f of [...(this.l.get(t) ?? [])]) f({ preventDefault() {}, isTrusted: true, ctrlKey: false, metaKey: false, shiftKey: false, button: 0, ...e } as never); }
}
function rig(guided: boolean) {
  let t = 1000, id = 0, hand = { k: 1, x: 0, y: 0 }, orbit = 0;
  const timers = new Map<number, { at: number; fn: () => void }>(), asks = new Map<number, (n: number) => void>();
  const env: GestureEnv = { now: () => t, ask: (cb) => { asks.set(++id, cb); return id; }, cancel: (i) => { asks.delete(i); }, timer: (fn, ms) => { timers.set(++id, { at: t + ms, fn }); return id; },
    clearTimer: (i) => { timers.delete(i); }, reduceMotion: () => false, viewport: () => ({ w: 800, h: 600 }), guided: () => guided };
  const host: GestureHost = {
    hand: () => hand, setHand: (v) => { hand = { ...v }; }, holdHand: () => {}, centre: () => ({ x: 400, y: 300 }), fitRect: () => ({ x0: 100, y0: 50, x1: 700, y1: 550 }),
    orbit: () => orbit, setOrbit: (r) => { const c = r !== orbit; orbit = r; return c; }, tap: () => {}, picked: () => null, setPicked: () => {}, context: () => {},
  };
  const el = new Target(), win = new Target();
  createGestures(el, host, env, win);
  const advance = (ms: number) => { t += ms; const q = [...asks]; asks.clear(); for (const [, cb] of q) cb(t); for (const [i, x] of [...timers]) if (x.at <= t) { timers.delete(i); x.fn(); } };
  const ptr = (type: string, x: number, y: number, pointerId = 1, isPrimary = true) => { const e = { type, pointerId, pointerType: 'touch', isPrimary, clientX: x, clientY: y }; win.emit(type, e); el.emit(type, e); };
  return { ptr, advance, get hand() { return hand; } };
}

test('the figure claims the finger it zooms with (the double tap\'s hold-and-slide, a pinch) in free play, and lets it go on the lift; a plain pan claims nothing', () => {
  for (const guided of [false]) {
    const r = rig(guided);
    r.ptr('pointerdown', 300, 200, 11); r.advance(40); r.ptr('pointerup', 300, 200, 11); r.advance(60);
    assert.equal(G.claimedBy(11), undefined, 'a tap claims nothing');
    r.ptr('pointerdown', 302, 201, 12);
    assert.equal(G.claimedBy(12), FIGURE_CLAIM, `${guided ? 'a talk' : 'free'}: the double tap's second touch is the figure's before it moves`);
    r.ptr('pointermove', 302, 240, 12); r.advance(16); r.ptr('pointermove', 302, 280, 12);
    assert.ok(r.hand.k !== 1, 'it zooms');
    r.ptr('pointerup', 302, 280, 12);
    assert.equal(G.claimedBy(12), undefined, 'let go on the lift');
    r.advance(1000);
    // a pinch claims both fingers
    r.ptr('pointerdown', 300, 200, 21); r.ptr('pointerdown', 400, 200, 22, false);
    assert.equal(G.claimedBy(21), FIGURE_CLAIM); assert.equal(G.claimedBy(22), FIGURE_CLAIM);
    r.ptr('pointerup', 400, 200, 22); r.ptr('pointerup', 300, 200, 21);
    assert.equal(G.claimedBy(21), undefined); assert.equal(G.claimedBy(22), undefined);
    r.advance(1000);
    r.ptr('pointerdown', 300, 200, 31); r.ptr('pointermove', 300, 260, 31);
    assert.equal(G.claimedBy(31), undefined, 'one finger that pans or turns is still free for the slide\'s swipes');
    r.ptr('pointerup', 300, 260, 31); r.advance(1000);
  }
});

test('in a talk the figure zooms nothing (owner, 4 Dec: "No control of screen in slides"), so it claims no finger: the slide\'s swipes keep every one', () => {
  const r = rig(true);
  r.ptr('pointerdown', 300, 200, 41); r.advance(40); r.ptr('pointerup', 300, 200, 41); r.advance(60);
  r.ptr('pointerdown', 302, 201, 42);
  assert.equal(G.claimedBy(42), undefined, 'a double tap\'s second touch is not the figure\'s');
  r.ptr('pointermove', 302, 280, 42); r.ptr('pointerup', 302, 280, 42);
  r.ptr('pointerdown', 300, 200, 51); r.ptr('pointerdown', 400, 200, 52, false);
  assert.equal(G.claimedBy(51), undefined); assert.equal(G.claimedBy(52), undefined);
  r.ptr('pointermove', 500, 200, 52); r.ptr('pointerup', 500, 200, 52); r.ptr('pointerup', 300, 200, 51);
  assert.deepEqual(r.hand, { k: 1, x: 0, y: 0 }, 'and nothing moved');
});

test('the dock and the slide swipe leave a claimed finger alone, before they decide its axis', () => {
  for (const f of ['src/ui/cards/useDockSwipe.ts', 'src/ui/cards/useCardDrag.ts']) {
    const s = src(f), claim = s.indexOf('claimedBy(g.id)'), axis = s.indexOf('axisOf(g.id');
    assert.ok(claim > 0 && claim < axis, `${f}: the claim is asked first`);
  }
});

// ── every number from the table ──
test('each recogniser\'s commit reads the table\'s numbers', () => {
  assert.equal(commitOf(G.COMMIT_MIN_PX - 1, 0, -5), null, 'under the least travel');
  assert.equal(commitOf(-G.COMMIT_REST_PX - 1, 0, 0), 'next');
  assert.equal(commitOf(-(G.COMMIT_REST_PX - 1), 0, 0), null, 'short of the rest');
  assert.equal(commitOf(-40, 40 / G.COMMIT_AXIS_RATIO + 1, -1), null, 'too steep');
  assert.equal(swipeMove(-G.MOUSE_SWIPE_FAR_PX, 0, 1000), 'next'); assert.equal(swipeMove(-(G.MOUSE_SWIPE_FAR_PX - 1), 0, 1000), null);
  assert.equal(swipeMove(-G.MOUSE_SWIPE_FAR_PX, G.MOUSE_SWIPE_FAR_PX / G.MOUSE_SWIPE_AXIS_RATIO + 1, 1000), null);
  assert.equal(isTap({ dx: G.TAP_SLOP_TOUCH - 1, dy: 0, ms: G.TAP_MAX_MS - 1 }), true, 'the wallet\'s tap is the table\'s tap');
  assert.equal(isTap({ dx: G.TAP_SLOP_TOUCH, dy: 0, ms: 10 }), false); assert.equal(isTap({ dx: 0, dy: 0, ms: G.TAP_MAX_MS }), false);
  assert.equal(isSwapSwipe({ dx: 0, dy: G.SWAP_MIN_PX, ms: 1000 }), true); assert.equal(isSwapSwipe({ dx: G.SWAP_MIN_PX, dy: G.SWAP_MIN_PX, ms: 1000 }), false);
});

test('no recogniser types a gesture number: no number compared with a finger\'s travel outside the table', () => {
  const files = ['src/ui/shell/Toast.tsx', 'src/ui/wallet/wallet-machine.ts', 'src/ui/surface/tab-swipe.ts', 'src/ui/surface/sheet-pull.ts', 'src/ui/surface/page-push.ts',
    'src/ui/cards/rail.ts', 'src/ui/deck/presenter-machine.ts', 'src/ui/deck/wheel-swipe.ts', 'src/ui/cards/swipe-own.ts', 'src/ui/cards/useDockSwipe.ts', 'src/ui/cards/useCardDrag.ts'];
  // a finger's travel: dx, dy, ax, ay, a hypot of them, or a clientX/Y difference, against a bare number (or a bare number times one of them)
  const travel = String.raw`(?:Math\.abs\((?:g\.)?d[xy]\)|Math\.hypot\(dx, ?dy\)|\b(?:ax|ay)\b|e\.client[XY] - d\.[xy])`;
  const hit = new RegExp(String.raw`${travel}\s*[<>]=?\s*(?:[\d.]+\s*\*\s*)?\d|\d+(?:\.\d+)?\s*\*\s*${travel}|[<>]=?\s*${travel}\s*\*\s*\d`);
  for (const f of files) {
    const lines = src(f).split('\n').map((l) => l.replace(/\/\/.*$/, ''));
    const bad = lines.map((l, i) => [i + 1, l] as const).filter(([, l]) => hit.test(l));
    assert.deepEqual(bad.map(([n, l]) => `${f}:${n} ${l.trim()}`), [], `${f} reads its gesture numbers from the table`);
  }
});

test('every track a screen reader hears says its range: the Tests divider, the Chart, the case bar', () => {
  const tracks = ['src/ui/tests/TestsLayer.tsx', 'src/ui/bigtime/TimelineCard.tsx', 'src/ui/case/CaseBar.tsx'];
  let n = 0;
  for (const f of tracks) {
    const s = src(f);
    for (const m of s.matchAll(/<div[^>]*role="(?:slider|separator)"[\s\S]*?\/?>/g)) {
      n++;
      assert.match(m[0], /aria-valuemin=/, `${f}: ${m[0].slice(0, 80)} has its least`);
      assert.match(m[0], /aria-valuemax=/, `${f}: has its most`);
      assert.match(m[0], /aria-valuenow=/, `${f}: has its value`);
    }
  }
  assert.ok(n >= 4, 'the divider, the plot, the strip and the case bar');
});
