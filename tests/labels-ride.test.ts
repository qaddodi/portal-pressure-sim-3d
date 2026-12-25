// Mohammad, 20 Nov: "why does panning in the circuit or lobule view make the labels hide, but not in anatomy?" Root cause: the Circuit's and the Lobule's captions each had their own copy of "come in
// once the picture is still, go the moment anything moves", while the Anatomy's labels ride the camera. One rule now (labels/ride.ts), used by every view's captions (labels/ride.ts CaptionRide).
// Mohammad, 30 Nov: "especially when i zoom in they don't adjust". Root cause: at rest the ride kept any carry whose boxes still stood in the view, and a zoom in keeps them there: the names were
// never placed again for the zoom. Now every rest after the picture moved places them again at once, each one keeping its place unless a better one is worth STAY, with no fade of the layer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FADE } from '../src/scene/labels/alpha.ts';
import { FOLLOW_JUMP, Ride, RoomFade, type Pt } from '../src/scene/labels/ride.ts';

/** A picture: a map point at the origin `at`, scaled by `k`; two reference points 100 units apart on it. */
function rig(opts: { layout?: () => string } = {}) {
  const r = new Ride();
  let t = 1000, at = { x: 300, y: 200 }, k = 1, moving = false, layoutNow = 'a';
  const layout = opts.layout ?? (() => layoutNow);
  const step = (ms = 16) => {
    let out = r.step({ now: t, dt: 16, on: true, moving, a: { x: at.x, y: at.y }, b: { x: at.x + 100 * k, y: at.y }, layout });
    for (let i = 16; i < ms; i += 16) { t += 16; out = r.step({ now: t, dt: 16, on: true, moving, a: { x: at.x, y: at.y }, b: { x: at.x + 100 * k, y: at.y }, layout }); }
    t += 16;
    return out;
  };
  return { r, step, set: (o: { at?: { x: number; y: number }; k?: number; moving?: boolean; layout?: string }) => { if (o.at) at = o.at; if (o.k) k = o.k; if (o.moving !== undefined) moving = o.moving; if (o.layout) layoutNow = o.layout; } };
}
/** Bring the captions in: placed once the picture is still, fully faded in. */
function standing(g: ReturnType<typeof rig>) { let solves = 0; for (let i = 0; i < 80; i++) { if (g.step().solve) solves++; } assert.equal(solves, 1, 'placed once'); assert.equal(g.r.alpha, 1); }

test('the captions come in once the picture is still, and are placed once', () => {
  const g = rig();
  const first = g.step();
  assert.equal(first.alpha, 0, 'nothing is shown before the picture has been still');
  standing(g);
});

test('a pan carries the captions: they stay shown the whole way and their dots follow the picture', () => {
  const g = rig(); standing(g);
  g.set({ moving: true });
  const p: Pt = { x: 0, y: 0 };
  for (let i = 1; i <= 30; i++) {
    g.set({ at: { x: 300 + i * 6, y: 200 - i * 2 } });
    const out = g.step();
    assert.equal(out.alpha, 1, `frame ${i}: never hidden while the camera pans`);
    assert.equal(out.solve, false, 'and never placed again mid-pan');
    g.r.ride(320, 230, p);
    assert.ok(Math.abs(p.x - (320 + i * 6)) < 1e-9 && Math.abs(p.y - (230 - i * 2)) < 1e-9, 'the dot rides the picture');
  }
});

test('a zoom carries the dots with the scale, about the picture (a dot twice as far from the reference is twice as far)', () => {
  const g = rig(); standing(g);
  g.set({ moving: true, k: 2, at: { x: 300, y: 200 } });
  g.step();
  const p: Pt = { x: 0, y: 0 };
  g.r.ride(350, 200, p);   // 50 px right of the reference point, now twice as far
  assert.ok(Math.abs(p.x - 400) < 1e-9 && Math.abs(p.y - 200) < 1e-9, `x ${p.x} y ${p.y}`);
});

test('a pan or a zoom that comes to rest places the words again at once, the layer staying shown: each name crosses over by itself (ride.ts CaptionRide), none waits for a fade', () => {
  for (const move of [{ at: { x: 340, y: 220 } }, { k: 2.5 }, { k: 0.6 }]) {
    const g = rig(); standing(g);
    g.set({ moving: true, ...move }); for (let i = 0; i < 5; i++) g.step();
    g.set({ moving: false });
    let solves = 0, cross = 0, minAlpha = 1, at = -1;
    for (let i = 0; i < 60; i++) { const o = g.step(); if (o.solve) { solves++; at = i; } if (o.cross) cross++; minAlpha = Math.min(minAlpha, o.alpha); }
    assert.equal(solves, 1, `${JSON.stringify(move)}: placed again once`);
    assert.equal(cross, 1, 'with the words shown');
    assert.equal(minAlpha, 1, 'the layer never fades');
    assert.ok(at * 16 <= FADE.followMs + 32, `as soon as the picture has been still FADE.followMs (${at * 16} ms)`);
    assert.equal(g.r.why, 'moved');
  }
});

test('a zoom in that keeps every box in the view is placed again: the old rule kept it (30 Nov, Lobule: "when i zoom in they don\'t adjust")', () => {
  const g = rig(); standing(g);
  g.set({ moving: true });
  for (let k = 1; k <= 2.5; k += 0.1) { g.set({ k }); g.step(); }
  g.set({ moving: false });
  let solves = 0;
  for (let i = 0; i < 120; i++) if (g.step().solve) solves++;
  assert.equal(solves, 1);
});

test('a new layout (a card, the level, the words) is placed again at once with the words shown, and never twice', () => {
  const g = rig(); standing(g);
  g.set({ layout: 'b' });
  let solves = 0, cross = 0, minAlpha = 1;
  for (let i = 0; i < 80; i++) { const o = g.step(); if (o.solve) solves++; if (o.cross) cross++; minAlpha = Math.min(minAlpha, o.alpha); }
  assert.equal(solves, 1); assert.equal(cross, 1); assert.equal(minAlpha, 1);
});

test('the carry hook sees the old placement\'s dots carried to the picture as it stands, the moment before the references move to it', () => {
  const r = new Ride(); let t = 1000;
  const pts = (x: number, k: number) => ({ a: { x, y: 100 }, b: { x: x + 100 * k, y: 100 } });
  let carried = null as Pt | null;
  const run = (x: number, k: number, n: number, moving: boolean) => { for (let i = 0; i < n; i++) { t += 16; r.step({ now: t, dt: 16, on: true, moving, ...pts(x, k), layout: () => 'L', carry: (ride) => { carried = ride(150, 100); } }); } };
  run(50, 1, 60, false);
  assert.equal(carried, null, 'a first placement carries nothing');
  run(50, 2, 3, true); run(50, 2, 40, false);
  const c = carried as Pt | null;
  assert.ok(c && Math.abs(c.x - 250) < 1e-9, `the dot 100 px right of the reference is 200 px right of it after the zoom: ${JSON.stringify(carried)}`);
  const p = r.ride(250, 100);
  assert.ok(Math.abs(p.x - 250) < 1e-9, 'and after the placement the ride starts again from the picture as it stands');
});

test('a dot that jumps (a cut) is not carried: the words fade out, never in one frame, and come back placed again once the picture is still', () => {
  const g = rig(); standing(g);
  g.set({ at: { x: 300 + FOLLOW_JUMP + 40, y: 200 } });
  const o = g.step();
  assert.ok(o.alpha > 0 && o.alpha < 1, `easing out, not gone: ${o.alpha}`);
  const alphas = [o.alpha]; let solves = 0;
  for (let i = 0; i < 90; i++) { const q = g.step(); alphas.push(q.alpha); if (q.solve) solves++; }
  assert.equal(solves, 1, 'placed again');
  assert.equal(alphas[alphas.length - 1], 1);
  for (let i = 1; i < alphas.length; i++) assert.ok(Math.abs(alphas[i]! - alphas[i - 1]!) <= 16 / Math.min(FADE.inMs, FADE.outMs) + 1e-9);
});

test('another view (or this one on its way): the words fade out and are placed again when it stands', () => {
  const r = new Ride();
  const frame = (on: boolean, t: number) => r.step({ now: t, dt: 16, on, moving: false, a: { x: 0, y: 0 }, b: { x: 100, y: 0 }, layout: () => 'a' });
  let t = 0, solves = 0;
  for (let i = 0; i < 60; i++) { if (frame(true, t += 16).solve) solves++; }
  assert.equal(r.alpha, 1);
  frame(false, t += 16);
  assert.ok(r.alpha > 0 && r.alpha < 1, 'out by easing');
  for (let i = 0; i < 60; i++) frame(false, t += 16);
  assert.equal(r.alpha, 0);
  for (let i = 0; i < 60; i++) { if (frame(true, t += 16).solve) solves++; }
  assert.equal(solves, 2); assert.equal(r.alpha, 1);
});

test('a solve that placed nothing is placed again when the picture comes to rest somewhere else (cold ?slide= start: the closer boot view, then the real framing)', () => {
  const r = new Ride(); let t = 1000;
  const pts = (x: number) => ({ a: { x, y: 100 }, b: { x: x + 100, y: 100 }, c: { x: x + 100, y: 200 }, d: { x, y: 200 } });
  const run = (x: number, ms: number, moving: boolean) => { let out = r.step({ now: t, dt: 16, on: true, moving, ...pts(x), layout: () => 'L' }); for (let k = 0; k < ms / 16; k++) { t += 16; out = r.step({ now: t, dt: 16, on: true, moving, ...pts(x), layout: () => 'L' }); if (out.solve) return true; } return false; };
  assert.equal(run(50, 2000, false), true, 'solved once at rest');
  assert.equal(run(50, 1000, false), false, 'and not again while nothing changes');
  run(80, 300, true);
  assert.equal(run(80, 2000, false), true, 'the picture moved and came to rest: nothing was placed to keep, so it is placed again');
});

test('a caption carried under a card or past the edge fades out whole over FADE.roomMs and back once it stands clear (RoomFade, one rule for every view)', () => {
  const f = new RoomFade(), view = { x0: 0, y0: 0, x1: 500, y1: 500 }, card = { x0: 100, y0: 100, x1: 200, y1: 200 };
  const box = { x0: 150, y0: 150, x1: 190, y1: 164 }, clear = { x0: 300, y0: 300, x1: 340, y1: 314 };
  assert.equal(f.of('a', clear, view, [card], 16), 1, 'first drawn as it stands');
  const a1 = f.of('a', box, view, [card], 16);
  assert.ok(a1 > 0 && a1 < 1, 'easing out, not gone in a frame');
  for (let i = 0; i < 20; i++) f.of('a', box, view, [card], 16);
  assert.equal(f.of('a', box, view, [card], 16), 0);
  for (let i = 0; i < 20; i++) f.of('a', clear, view, [card], 16);
  assert.equal(f.of('a', clear, view, [card], 16), 1);
});

test('a name the camera\'s own flight carries out of its room stays out until the names are placed where it lands, then comes in there with no picture left behind (motion review fault 7, 25 Dec)', () => {
  const f = new RoomFade(), view = { x0: 0, y0: 0, x1: 500, y1: 500 }, card = { x0: 100, y0: 100, x1: 200, y1: 200 };
  const under = { x0: 150, y0: 150, x1: 190, y1: 164 }, clear = { x0: 300, y0: 300, x1: 340, y1: 314 };
  let now = 0;
  const run = (box: typeof under, ms: number, flying: boolean, placed: boolean): number => {
    let a = 0;
    for (let t = 0; t < ms; t += 16) { now += 16; f.flight(now, flying, placed); a = f.of('a', box, view, [card], 16); }
    return a;
  };
  assert.equal(run(clear, 100, true, false), 1, 'one that stays clear is up for the whole flight');
  assert.equal(run(under, 300, true, false), 0);
  assert.equal(run(clear, 300, true, false), 0, 'a clear patch on the way does not bring it back');
  assert.equal(run(clear, 200, false, false), 0, 'landed, the names not placed yet');
  assert.equal(run(clear, 300, false, true), 1, 'placed: it comes in');
  assert.equal(f.ghosts('a', true), false, 'crossing from where nothing showed: no picture left there');
  assert.equal(f.ghosts('a', false), false); assert.equal(f.ghosts('a', true), true, 'its next crossing is an ordinary one');
  run(under, 300, true, false);
  assert.equal(run(clear, 2000, false, false), 1, 'a picture that never rests does not keep it out for good');
  run(under, 300, false, true);
  assert.equal(run(clear, 300, false, false), 1, 'a hand brings it back at once');
});

test('every view\'s captions (the Circuit\'s, the Lobule\'s, the Sinusoid\'s) use the one rule, and keep no hide-while-moving or fits-check of their own', () => {
  for (const f of ['src/scene/circuit/CircuitCaptions.tsx', 'src/scene/lobule/LobuleCaptions.tsx', 'src/scene/sinusoid/SinusoidCaptions.tsx']) {
    const src = readFileSync(f, 'utf8');
    assert.match(src, /useCaptionLayer\(/, f);
    assert.ok(!/new Ride\(|new RoomFade\(|boxesFit|fits:/.test(src), `${f} keeps its own ride, room fade or fits check`);
    assert.ok(!/lastMove|SETTLE_MS|FADE_MS/.test(src), `${f} has its own copy of the hide-while-moving rule`);
  }
  assert.match(readFileSync('src/scene/labels/controller.ts', 'utf8'), /FOLLOW_MS = FADE\.followMs/, 'the Anatomy\'s names rest as long as every caption layer does');
  assert.ok(!/private roomOf|room = new Map/.test(readFileSync('src/scene/labels/controller.ts', 'utf8')), 'the controller uses RoomFade, not a copy');
});

// Mohammad 20 Nov ("random labels"): the Lobule's tract names stood in the empty field right of the lobule, their dots far off the vessels they name. Root cause: the dots were carried by a similarity
// read from two points, which cannot follow a tilted plate (or a dolly over one), and at rest a carry whose boxes still fit was kept as the new truth, so the error stayed. Four references now give the
// plate's own perspective map: exact for every dot on the plate, under any camera.
test('with four references a dot rides a tilted plate exactly: every carried dot stays on the plate point it names, after a zoom out and a tilt', () => {
  /** A pinhole camera at height dist over the plate's point (cx, cy), tilted by `tilt` about the screen's x axis: plate (x, y, 0) to screen px. */
  const cam = (dist: number, tilt: number, cx: number, cy: number) => (x: number, y: number): Pt => {
    const px = x - cx, py = y - cy, c = Math.cos(tilt), s = Math.sin(tilt);
    const yy = py * c, zz = dist + py * s, f = 900;
    return { x: 640 + f * px / zz, y: 400 + f * yy / zz };
  };
  const plate: [number, number][] = [[0, 0], [0.9, 0.05], [-0.7, 0.6], [0.95, -0.4], [0.3, 0.85], [-0.9, -0.5]];
  const r = new Ride();
  let t = 1000;
  const feed = (P: (x: number, y: number) => Pt, moving: boolean) => r.step({ now: (t += 16), dt: 16, on: true, moving, a: P(0, 0), b: P(1, 0), c: P(1, 1), d: P(0, 1), layout: () => 'a' });
  const before = cam(2.2, 0, 0.1, 0);
  for (let i = 0; i < 80; i++) feed(before, false);
  assert.equal(r.alpha, 1);
  const solved = plate.map(([x, y]) => before(x, y));
  // zoom out and tilt 25 degrees, a frame at a time, then rest
  let after = before;
  for (let i = 1; i <= 40; i++) { after = cam(2.2 + 1.3 * i / 40, (25 * Math.PI / 180) * i / 40, 0.1 - 0.2 * i / 40, 0); feed(after, true); }   // (checked while carried: at rest the names are placed again on the new picture)
  const p: Pt = { x: 0, y: 0 };
  plate.forEach(([x, y], i) => {
    r.ride(solved[i]!.x, solved[i]!.y, p);
    const want = after(x, y);
    assert.ok(Math.hypot(p.x - want.x, p.y - want.y) < 0.01, `plate point ${x},${y}: carried to ${p.x.toFixed(1)},${p.y.toFixed(1)}, drawn at ${want.x.toFixed(1)},${want.y.toFixed(1)}`);
  });
  // (the two-point similarity it replaces misses by many px on the same move)
  const two = new Ride();
  t = 1000;
  for (let i = 0; i < 80; i++) two.step({ now: (t += 16), dt: 16, on: true, moving: false, a: before(0, 0), b: before(1, 0), layout: () => 'a' });
  two.step({ now: (t += 16), dt: 16, on: true, moving: true, a: after(0, 0), b: after(1, 0), layout: () => 'a' });
  two.ride(solved[2]!.x, solved[2]!.y, p);
  assert.ok(Math.hypot(p.x - after(-0.7, 0.6).x, p.y - after(-0.7, 0.6).y) > 5, 'a similarity cannot carry a tilted plate');
});

test('every view\'s captions give the ride four corners on their plate', () => {
  for (const f of ['src/scene/circuit/CircuitCaptions.tsx', 'src/scene/lobule/LobuleCaptions.tsx']) assert.match(readFileSync(f, 'utf8'), /a: pa, b: pb, c: pc, d: pd/, f);
  assert.match(readFileSync('src/scene/sinusoid/SinusoidCaptions.tsx', 'utf8'), /a: corners\[0\]!, b: corners\[1\]!, c: corners\[2\]!, d: corners\[3\]!/);
});

// Cold ?slide= start (Mohammad, 22 Nov): the lobule's names were placed while the dive was still held for its parts (the view says lobule, the camera is still on the body), against a plate that projects somewhere tiny,
// so nothing stood; the empty answer was kept. Root cause: the names' `on` did not know the camera had not flown yet. One rule for the lobule's and the sinusoid's names.
test('names wait for the held dive: neither the lobule\'s nor the sinusoid\'s are placed while the camera has not flown to the view', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('src/scene/lobule/LobuleCaptions.tsx', 'utf8'), /const on = cel\.view === 'lobule' && cel\.lobule\.group\.visible && !cel\.diveHeld && cel\.fieldLock\(\) < 0\.5;/);
  assert.match(readFileSync('src/scene/sinusoid/SinusoidCaptions.tsx', 'utf8'), /namesOn\(cel\.view, cel\.sinus\.group\.visible, cel\.diveHeld\)/);
  const { namesOn } = await import('../src/scene/sinusoid/captions.ts');
  assert.equal(namesOn('sinusoid', true), true);
  assert.equal(namesOn('sinusoid', true, true), false, 'a held dive');
  assert.equal(namesOn('lobule', true), false);
});
