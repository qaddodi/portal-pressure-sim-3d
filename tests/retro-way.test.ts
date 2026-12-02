// The retroflexed scope's geometry (owner, 2 Dec 2026: Tests > Endoscopy > Stomach, the scope on the figure turns back on itself in the stomach and looks up at the cardia). Held against the PLACED stomach mesh, not the 2D outline:
// the placement moved the stomach, and the two differ by up to 35 figure units. Every sample of the scope's axis (the shaft down the descent, the bending section at every angulation, the rigid tip's end) stays inside the
// mesh's silhouette by more than the tube's own half width, the depth is the stomach's middle between its faces, the way to the cardia is the echoendoscope's own (so the switch continues the scope, never re-enters it), the
// shaft has no kink, and at full angulation the lens looks within 20 degrees of the cardia from at least 70 units away.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { organsReady, setOrganData, ORGAN_MESHES } from '../src/scene/organs/meshes.ts';
import { ORGAN_Z } from '../src/scene/organs/z.ts';
import { scopeWay, retroScopeWay, scopeZ, wayShift, workD, BEND_LEN } from '../src/scene/devices/probes/scope.ts';
import { RETRO_STRAIGHT, EUS_RIGID, RETRO } from '../src/scene/devices/probes/copied/eus-scope.copied.js';
import { RETRO_DEG, RAMP, plateauTurn, retroPose, tightestRadius } from '../src/scene/devices/probes/retro.ts';
import { x3, y3, UNITS_PER_SCENE as U } from '../src/scene/frame2d.ts';

const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

/** The least clearance (scene units) from the scope's axis to the mesh's silhouette: the tube is 0.014 wide on each side (8.4 units across, its cover 12 % wider), and this much more must remain. */
const MIN_CLEAR = 0.028;
const CELL = 0.01;
const mask = async () => {
  await organsReady;
  const geo = ORGAN_MESHES.stomach!().translate(0, 0, ORGAN_Z.stomach ?? 0), pos = geo.getAttribute('position').array as Float32Array, idx = geo.index!.array;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, zmin = Infinity, zmax = -Infinity;
  for (let i = 0; i < pos.length; i += 3) { x0 = Math.min(x0, pos[i]!); x1 = Math.max(x1, pos[i]!); y0 = Math.min(y0, pos[i + 1]!); y1 = Math.max(y1, pos[i + 1]!); zmin = Math.min(zmin, pos[i + 2]!); zmax = Math.max(zmax, pos[i + 2]!); }
  const w = Math.ceil((x1 - x0) / CELL) + 2, h = Math.ceil((y1 - y0) / CELL) + 2, on = new Uint8Array(w * h);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t]! * 3, b = idx[t + 1]! * 3, c = idx[t + 2]! * 3, ax = pos[a]!, ay = pos[a + 1]!, bx = pos[b]!, by = pos[b + 1]!, cx = pos[c]!, cy = pos[c + 1]!, den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-14) continue;
    for (let gy = Math.max(0, Math.floor((Math.min(ay, by, cy) - y0) / CELL)); gy <= Math.min(h - 1, Math.ceil((Math.max(ay, by, cy) - y0) / CELL)); gy++) {
      for (let gx = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / CELL)); gx <= Math.min(w - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / CELL)); gx++) {
        const px = x0 + gx * CELL, py = y0 + gy * CELL, l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den, l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
        if (l1 >= -1e-6 && l2 >= -1e-6 && 1 - l1 - l2 >= -1e-6) on[gy * w + gx] = 1;
      }
    }
  }
  const covered = (x: number, y: number): boolean => { const gx = Math.round((x - x0) / CELL), gy = Math.round((y - y0) / CELL); return gx >= 0 && gy >= 0 && gx < w && gy < h && on[gy * w + gx] === 1; };
  /** How far (scene units) from (x, y) to the nearest point outside the silhouette, searched out to 0.12. */
  const clearance = (x: number, y: number): number => {
    if (!covered(x, y)) return 0;
    for (let r = CELL; r <= 0.12; r += CELL) { const n = Math.max(8, Math.round((r / CELL) * 8)); for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; if (!covered(x + Math.cos(a) * r, y + Math.sin(a) * r)) return r; } }
    return 0.12;
  };
  return { clearance, zmin, zmax };
};
/** A point of the scope's own plane (2D units) on the placed figure, as scope.ts lays it. */
const onFigure = (p: readonly number[]): [number, number] => { const y = y3(p[1]!); return [x3(p[0]!) + wayShift(y), y]; };

test('the way to the cardia is the echoendoscope\'s own, so the switch continues the scope and never re-enters it', async () => {
  await organsReady;
  const e = scopeWay(), r = retroScopeWay(), upTo = e.cardiaD - 30;
  // (the two ways are resampled over their own lengths, so their rings are not at the same lengths: the way at a length is what must agree, to a fifth of a unit, far under a pixel)
  let n = 0, worst = 0;
  for (let d = 0; d <= upTo; d += 1, n++) { const a = e.at(e, d), b = r.at(r, d); worst = Math.max(worst, Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])); }
  assert.ok(worst < 0.2, `the two ways are one path to the cardia (they differ by ${worst.toFixed(3)} units at most)`);
  assert.ok(n > 300, 'compared along the whole esophagus');
  // the hold (the plain scope's stop in the esophagus) is far enough above the cardia to lie inside that shared stretch
  assert.ok(workD('scope', 'pv', e) < upTo - 30);
  assert.ok(Math.abs(workD('scope', 'pv', r) - workD('scope', 'pv', e)) < 2, 'and the two ways agree on it to within two units');
  assert.equal(RETRO_STRAIGHT, BEND_LEN + (EUS_RIGID as number), 'the way ends straight for the whole bending section and the rigid tip');
});

test('the shaft on the retroflexed way has no kink (the way, not the bending section: the tightest radius the owner set for the whole of the other ways)', async () => {
  await organsReady;
  const w = retroScopeWay(), P = w.pts.map((p) => { const [x, y] = onFigure(p); return [x, y, scopeZ(x, y)] as const; });
  let worstTurn = 0, minR = Infinity;
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1]!, b = P[i]!, c = P[i + 1]!, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const turn = Math.acos(Math.min(1, (u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!) / (lu * lv)));
    worstTurn = Math.max(worstTurn, (turn * 180) / Math.PI); if (turn > 1e-9) minR = Math.min(minR, (0.5 * (lu + lv)) / turn);
  }
  assert.ok(worstTurn < 3, `no step of the way turns more than 3 degrees (${worstTurn.toFixed(2)})`);
  assert.ok(minR > 0.09, `the shaft's tightest radius is over 0.09 scene units (${minR.toFixed(3)})`);
});

test('at every angulation the scope stays inside the placed stomach: the shaft, the whole bending section and the tip\'s end clear its silhouette, at its middle between its faces', async () => {
  const { clearance, zmin, zmax } = await mask();
  const w = retroScopeWay(), xs: number[] = [], ys: number[] = [];
  let worst = Infinity, at = '';
  for (let k = 0; k <= 10; k++) {
    const r = k / 10, ps = retroPose(w, w.total, r, BEND_LEN, EUS_RIGID as number, 32, undefined, xs, ys);
    const axis: [number, number][] = [];
    for (let d = w.cardiaD; d <= ps.shaftEnd; d += 2) axis.push(w.at(w, d).p);
    for (let i = 0; i < xs.length; i++) axis.push([xs[i]!, ys[i]!]);
    axis.push(ps.end);
    for (const q of axis) {
      const [x, y] = onFigure(q), c = clearance(x, y), z = scopeZ(x, y);
      if (c < worst) { worst = c; at = `retro ${r}, at 2D (${q[0].toFixed(0)}, ${q[1].toFixed(0)})`; }
      assert.ok(z >= zmin && z <= zmax, `depth between the stomach's faces (${z.toFixed(3)})`);
    }
  }
  assert.ok(worst >= MIN_CLEAR, `the scope's axis is at least ${MIN_CLEAR} (${(MIN_CLEAR * U).toFixed(1)} units) inside the silhouette; the least is ${worst.toFixed(3)} at ${at}`);
});

test('the bending section turns on a steady curve: no tighter than a real gastroscope\'s, and the turn comes in smoothly with the angulation', () => {
  const w = retroScopeWay(), xs: number[] = [], ys: number[] = [];
  // at 180 degrees the cover of 63 units turns on radius 17 at its tightest (a real gastroscope's up-angulation: owner's ruling, 2 Dec, "real tighter")
  assert.ok(Math.abs(tightestRadius(BEND_LEN, RETRO_DEG) - 17) < 0.2);
  retroPose(w, w.total, 1, BEND_LEN, EUS_RIGID as number, 90, undefined, xs, ys);
  let minR = Infinity, turned = 0;
  for (let i = 1; i < xs.length - 1; i++) {
    const a = Math.atan2(ys[i]! - ys[i - 1]!, xs[i]! - xs[i - 1]!), b = Math.atan2(ys[i + 1]! - ys[i]!, xs[i + 1]! - xs[i]!);
    let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    turned += d; if (Math.abs(d) > 1e-9) minR = Math.min(minR, Math.hypot(xs[i + 1]! - xs[i]!, ys[i + 1]! - ys[i]!) / Math.abs(d));
  }
  assert.ok(minR > 15 && minR < 20, `the tightest radius of the walked cover is about 17 (${minR.toFixed(1)})`);
  assert.ok(Math.abs((-turned * 180) / Math.PI - RETRO_DEG) < 4, `the cover turns ${RETRO_DEG} degrees (${((-turned * 180) / Math.PI).toFixed(1)})`);
  // the share of the turn is 0 at the start and 1 at the end, rising steadily, and flat only inside the ramps
  assert.equal(plateauTurn(0), 0); assert.ok(Math.abs(plateauTurn(1) - 1) < 1e-9);
  let prev = 0; for (let i = 1; i <= 100; i++) { const t = plateauTurn(i / 100); assert.ok(t >= prev); prev = t; }
  assert.ok(RAMP > 0 && RAMP < 0.3);
  // the tip moves a little at a time as the angulation grows
  let last: [number, number] | null = null, worst = 0;
  for (let k = 0; k <= 50; k++) { const ps = retroPose(w, w.total, k / 50, BEND_LEN, EUS_RIGID as number, 32, undefined, xs, ys); if (last) worst = Math.max(worst, Math.hypot(ps.end[0] - last[0], ps.end[1] - last[1])); last = [ps.end[0], ps.end[1]]; }
  assert.ok(worst < 14, `the tip moves less than 14 units a fiftieth of the angulation (${worst.toFixed(1)})`);
});

test('turned fully back, the lens looks at the cardia from well clear of it', () => {
  const w = retroScopeWay(), ps = retroPose(w, w.total, 1, BEND_LEN, EUS_RIGID as number, 32), cardia = [803 - 6, 250];
  const to = [cardia[0]! - ps.end[0], cardia[1]! - ps.end[1]], d = Math.hypot(to[0]!, to[1]!), off = (Math.acos((ps.a1[0] * to[0]! + ps.a1[1] * to[1]!) / d) * 180) / Math.PI;
  assert.ok(off < 20, `the lens looks within 20 degrees of the cardia (${off.toFixed(1)})`);
  assert.ok(d > 70, `and the tip is more than 70 units from it (${d.toFixed(0)})`);
  assert.ok(RETRO.head > 40 && RETRO.head < 80);
});
