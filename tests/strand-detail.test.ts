// The strands re-painted for the zoom (strand-detail.ts; Mohammad, 2 Dec 2026, the Reticulin in fibrosis: "low quality?"). ROOT CAUSE: the strands were painted once into a fixed PLATE_PX canvas,
// whatever the camera did, so every septum was a 2.5 to 3 times upscaled picture at a station's zoom. The rules pinned here are general: they hold for every stain and every zoom, because the strands
// are one layer shared by all of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DETAIL_MAX_S, DETAIL_MIN_MAG, DETAIL_PX, detailUniform, stepDetailFade, wantWindow, windowServes, windowUv, type UvRect } from '../src/scene/lobule/strand-detail.ts';
import { LOBULE_PLATE_FS, PLATE_BOX, PLATE_PX, PLATE_S, plateShape } from '../src/scene/lobule/plate.ts';
import { STRAND_FRONT_H, STRAND_T_MAX, paintStrands } from '../src/scene/lobule/strands.ts';
import { Vector2 } from 'three';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { DISC_R } from '../src/scene/lobule/widths.ts';
import { RET_LUMEN_NV, RET_LUMEN_S, TRI_COVER } from '../src/scene/lobule/trichrome.ts';
import { BEHIND_FRONT_H, BEHIND_T_MAX, MICRO_FS, MICRO_INK_FS, microMaterials, retUniforms } from '../src/scene/micro3d/cel3d.ts';

const FIT: UvRect = { u0: 0.05, u1: 0.95, v0: 0.1, v1: 0.9 };
const DEV = 2510;   // the device px across the screen in Mohammad's capture
// the triad's zoom (TRIAD_ZOOM 3.5): a few tenths of the plate across the screen, so the plate's own picture is shown about 2.5 times larger than it was painted
const ZOOMED: UvRect = { u0: 0.2, u1: 0.2 + DEV / (2.6 * PLATE_PX), v0: 0.4, v1: 0.4 + 1800 / (2.6 * PLATE_PX) };

test('no window at the fit, where the plate\'s own picture is sharp; one at a station\'s zoom', () => {
  assert.equal(wantWindow(FIT, DEV), null, 'the fit needs no window');
  const w = wantWindow(ZOOMED, DEV);
  assert.ok(w, 'the triad\'s zoom is served by a window');
  assert.ok(w.s <= DETAIL_MAX_S && w.s > 0);
  // it covers what the screen shows, inside the plate
  assert.ok(w.u <= ZOOMED.u0 + 1e-9 && w.u + w.s >= ZOOMED.u1 - 1e-9 && w.v <= ZOOMED.v0 + 1e-9 && w.v + w.s >= ZOOMED.v1 - 1e-9, 'covers the view');
  assert.ok(w.u >= 0 && w.v >= 0 && w.u + w.s <= 1 && w.v + w.s <= 1, 'inside the plate');
  // the window is sharper than the plate by about the zoom: its px per plate px
  const k = DETAIL_PX / (w.s * PLATE_PX);
  assert.ok(k > DETAIL_MIN_MAG, `the window paints ${k.toFixed(2)}x the plate's resolution`);
  // the screen shows no more than about one device px per window px (the tests' own measure of "sharp")
  const devPerWindowPx = (DEV * w.s) / ((ZOOMED.u1 - ZOOMED.u0) * DETAIL_PX);
  assert.ok(devPerWindowPx < 1.3, `${devPerWindowPx.toFixed(2)} device px per window px`);
});

test('every zoom has its window: the sharper the zoom the narrower, never wider than the plate allows, and once served it stays served over a small pan', () => {
  let last = Infinity;
  for (const frac of [0.5, 0.4, 0.3, 0.2, 0.12, 0.06]) {
    const r: UvRect = { u0: 0.3, u1: 0.3 + frac, v0: 0.3, v1: 0.3 + frac * 0.72 };
    const w = wantWindow(r, DEV);
    assert.ok(w, `zoom ${frac}`);
    assert.ok(w.s <= last + 1e-9, 'a window never grows as the zoom deepens'); last = w.s;
    assert.ok(windowServes(w, r, DEV), 'a window serves the view it was made for');
    const pan = { ...r, u0: r.u0 + 0.01 * w.s, u1: r.u1 + 0.01 * w.s };
    assert.ok(windowServes(w, pan, DEV), 'and a small pan');
    const far = { ...r, u0: r.u0 + w.s, u1: r.u1 + w.s };
    assert.equal(windowServes(w, far, DEV), false, 'not a view that has left it');
  }
  // zoomed back out past what a window can serve, none is wanted (and one still held is let go)
  assert.equal(wantWindow({ u0: 0, u1: 1, v0: 0, v1: 1 }, DEV), null);
});

test('the window\'s uv is the shader\'s: its corners land on the texture\'s corners (v up, as a flipped bitmap is read)', () => {
  const w = { u: 0.25, v: 0.35, s: 0.3 }, d = detailUniform(w, 1);
  assert.deepEqual(d, [0.25, 0.35, 0.3, 1]);
  const near = (a: readonly number[], b: readonly number[]): void => a.forEach((x, i) => assert.ok(Math.abs(x - b[i]!) < 1e-9, `${a} vs ${b}`));
  near(windowUv([0.25, 1 - 0.35], d), [0, 1]);          // the window's top left (v from the top 0.35 is uv.y 0.65): texture (0, 1)
  near(windowUv([0.55, 1 - 0.65], d), [1, 0]);          // its bottom right
  near(windowUv([0.4, 1 - 0.5], d), [0.5, 0.5]);
  assert.deepEqual(detailUniform(null, 1), [0, 0, 1, 0], 'no window: nothing shows');
  // the shader reads exactly these numbers
  assert.ok(LOBULE_PLATE_FS.includes('(uvC.x - uDet.x) / uDet.z') && LOBULE_PLATE_FS.includes('1.0 - ((1.0 - uvC.y) - uDet.y) / uDet.z'));
});

test('the plate shader lays the window over the strands: read before any discard, gated by the plate\'s own times, shown only with the half it holds', () => {
  const fs = LOBULE_PLATE_FS, at = fs.indexOf('texture2D(uStrD');
  assert.ok(at > 0, 'the window is sampled');
  assert.ok(at < fs.indexOf('if (fadedOut()) discard;'), 'every texture read comes before the dissolve\'s discard (tests/no-derivative-after-discard.test.ts)');
  assert.ok(fs.includes('mix(mix(mix(sn, st, uTri), sd0, kd0), sd, kd) * vis') && fs.indexOf('texture2D(uStrD0') < fs.indexOf('if (fadedOut()) discard;'), 'the sharper picture replaces the plate\'s, and the arrival times still gate it');
  assert.ok(fs.includes('mix(1.0 - uTri, uTri, uDetHalf)'), 'a window of the stain\'s half shows with the stain, the look\'s with the look');
  assert.ok(fs.includes('uniform sampler2D uStrD;') && fs.includes('uniform vec4 uDet;'));
});

test('the fade eases a window in and out on the clock, and never jumps', () => {
  let k = 0; const seen: number[] = [];
  for (let i = 0; i < 30 && k < 1; i++) { k = stepDetailFade(k, 1, 16); seen.push(k); }
  assert.equal(k, 1); assert.ok(seen.length > 5, 'in over several frames');
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i]! - seen[i - 1]! < 0.1, 'no big step');
  for (let i = 0; i < 40; i++) k = stepDetailFade(k, 0, 16);
  assert.equal(k, 0);
});

test('one half alone is painted at the canvas origin, so the window\'s transform places it (the full plate shifts the stain\'s half by n)', () => {
  const shifts: number[] = [], B = PLATE_BOX * PLATE_S, n = 256;
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (t, p: string) => (p === 'translate' ? (x: number) => { shifts.push(x); } : p in t ? t[p] : () => undefined),
    set: (t, p: string, v) => { t[p] = v; return true; },
  });
  const shape = plateShape(buildLobule());
  paintStrands(ctx as never, n, n / (2 * B), B, shape, DISC_R.cv * PLATE_S, true, 'reticulin');
  assert.deepEqual(shifts, [0, n], 'both halves: the look\'s at 0, the stain\'s n to the right');
  shifts.length = 0;
  paintStrands(ctx as never, n, n / (2 * B), B, shape, DISC_R.cv * PLATE_S, true, 'reticulin', 'stain');
  assert.deepEqual(shifts, [0], 'the stain\'s half alone, at the origin');
  shifts.length = 0;
  paintStrands(ctx as never, n, n / (2 * B), B, shape, DISC_R.cv * PLATE_S, true, 'trichrome', 'look');
  assert.deepEqual(shifts, [0], 'the look\'s half alone, at the origin');
});

test('the Reticulin line is measured in the facing\'s sine, which is linear across a round tube, not in the facing, whose slope the pixel quad reads differently on every facet', () => {
  assert.ok(Math.abs(RET_LUMEN_S - Math.sqrt(1 - RET_LUMEN_NV ** 2)) < 1e-12);
  assert.ok(RET_LUMEN_S > 0.54 && RET_LUMEN_S < 0.56, 'the lumen is the middle 55% of the tube (docs/approved/reticulin.md)');
  assert.ok(MICRO_FS.includes('sinG = length(vec2(dFdx(sinR), dFdy(sinR)))'), 'the sine\'s one slope');
  assert.ok(MICRO_FS.includes('/ max(sinG, 1e-5);'), 'the line\'s distance in device px from the sine');
  assert.ok(MICRO_FS.includes('lineCover(abs(dl), uRetW)'), 'measured by the one line rule, in CSS px');
  assert.ok(!MICRO_FS.includes('(nvR - 0.835)'), 'not from the facing');
  // the geometry: a tube's 10-sided ring, seen from above. The sine (the in-screen part of the normal) is exactly the screen offset over the radius at every point of a facet; the facing is not.
  const seg = 10, vx = (k: number): number => Math.sin((k / seg) * Math.PI * 2);   // a vertex's screen offset over the radius = its sine
  let worstSine = 0, worstFacing = 0;
  for (let k = 0; k < seg; k++) {
    const a0 = (k / seg) * Math.PI * 2, a1 = ((k + 1) / seg) * Math.PI * 2;
    if (Math.cos(a0) < 0 && Math.cos(a1) < 0) continue;   // the far side
    for (let t = 0; t <= 1; t += 0.05) {
      const x = vx(k) + (vx(k + 1) - vx(k)) * t;          // the screen offset over the radius, linear across the facet
      const sine = Math.abs(vx(k)) + (Math.abs(vx(k + 1)) - Math.abs(vx(k))) * t * (Math.sign(vx(k)) === Math.sign(vx(k + 1)) ? 1 : 0);
      const facing = Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * t;   // what the facing's interpolation gives
      if (Math.sign(vx(k)) === Math.sign(vx(k + 1))) worstSine = Math.max(worstSine, Math.abs(sine - Math.abs(x)));
      worstFacing = Math.max(worstFacing, Math.abs(facing - Math.sqrt(Math.max(0, 1 - x * x))));
    }
  }
  assert.ok(worstSine < 1e-9, 'the sine is the screen offset exactly across a facet');
  assert.ok(worstFacing > 0.003, 'the facing is not: its interpolated value is off the true one');
});

test('under any stain the cells are covered from the first trace of collagen (no ghost nuclei through a septum\'s soft edge)', () => {
  assert.ok(TRI_COVER[0] <= 0.02 && TRI_COVER[1] <= 0.15, `cells fully covered by coverage ${TRI_COVER[1]}`);
  assert.ok(LOBULE_PLATE_FS.includes('smoothstep(${TRI_COVER[0].toFixed(3)}') === false, 'the shader is built from the constant, not a copy');
});

test('the tissue plate is repeated in the window by the painter\'s own scale and corner: a world point lands where the plate\'s picture, shifted and scaled, puts it', () => {
  const B = PLATE_BOX * PLATE_S, sc = PLATE_PX / (2 * B), w = { u: 0.31, v: 0.22, s: 0.27 }, k = DETAIL_PX / (w.s * PLATE_PX);
  // what the worker hands paintPlateWorld (strand-detail-worker.ts)
  const sc2 = sc * k, bx2 = -B + (w.u * PLATE_PX) / sc, by2 = -B + (w.v * PLATE_PX) / sc;
  for (const [x, y] of [[0, 0], [-180, 95], [210, -140], [-B, B]]) {
    const baseX = (x + B) * sc, baseY = (y + B) * sc;
    assert.ok(Math.abs((x - bx2) * sc2 - (baseX - w.u * PLATE_PX) * k) < 1e-6, `x of ${x}`);
    assert.ok(Math.abs((y - by2) * sc2 - (baseY - w.v * PLATE_PX) * k) < 1e-6, `y of ${y}`);
  }
  // the shader reads the tissue window with the same mapping and the same bias, inside plateAt (every caller of the plate's picture, edge and blur included, gets it)
  const at = LOBULE_PLATE_FS.indexOf('vec4 plateAt('), end = LOBULE_PLATE_FS.indexOf('vec4 plateTex(');
  const body = LOBULE_PLATE_FS.slice(at, end);
  assert.ok(body.includes('texture2D(mapD, clamp(q, 0.0, 1.0), bias)') && body.includes('(uv.x - uDet.x) / uDet.z') && body.includes('uDetT > 0.5'));
});

test('what lies behind a channel under a stain is the plate\'s strands over the cords\' pink, in the toon and in the hull, read before any discard, from the uniforms the plate writes', () => {
  assert.equal(BEHIND_T_MAX, STRAND_T_MAX, 'the arrival times\' scale is the painter\'s');
  assert.equal(BEHIND_FRONT_H, STRAND_FRONT_H, 'the strands\' reveal front is the painter\'s');
  for (const [name, fs, call] of [['toon', MICRO_FS, 'retBehind(vP.xy, uRetCyto)'], ['hull', MICRO_INK_FS, 'retBehind(vXY, uRetHull)']] as const) {
    const at = fs.indexOf(call);
    assert.ok(at > 0, `${name} reads what is behind it`);
    assert.ok(at < fs.indexOf('if (fadedOut()) discard;'), `${name}: before the dissolve's discard (implicit levels)`);
  }
  assert.ok(!/r = mix\(uRetCyto, uRetLumen/.test(MICRO_FS) && MICRO_FS.includes('r = mix(behindC, uRetLumen'), 'the outer share is not a fixed pink');
  assert.ok(MICRO_FS.includes('r = behindC;'), 'nor is a cord\'s canal');
  // one set of uniform objects: the plate writes them, the vessels read them
  const u = retUniforms(), res = { value: new Vector2(100, 100) }, fade = { value: 1 };
  const m = microMaterials(res, fade, { ret: { u, mode: 'channel' }, inkR: true });
  for (const k of ['uStr', 'uStrT', 'uStrD', 'uSG', 'uTG', 'uVG', 'uDet', 'uDetHalf', 'uBehindSide'] as const) {
    assert.equal(m.toon.uniforms[k], u.behind[k], `toon ${k}`);
    assert.equal(m.ink!.uniforms[k], u.behind[k], `hull ${k}`);
  }
  assert.equal(m.ink!.uniforms.uRetBehindK!.value, 1, 'a channel\'s hull wears what is behind it');
  assert.equal(microMaterials(res, fade, { ret: { u, mode: 'wall' }, inkR: true }).ink!.uniforms.uRetBehindK!.value, 0, 'a wall\'s hull is the black framework, whatever is behind');
});
