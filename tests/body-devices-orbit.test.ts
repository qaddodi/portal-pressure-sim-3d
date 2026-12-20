// One placement rule for every device that stands on the body (owner, 2 Dec 2026: "the fibroscan probe is insane when I move around, the US probe behaves better").
// A device is a screen-sized thing anchored at a 3D point, drawn in the plane that faces the camera. The figure's own plane turns edge-on when the figure is orbited
// to the side, and a map taken from it goes to infinity there (the probe grew into a disc the size of the screen). The shared map (screen.ts basisAt) never uses it:
// this walks the camera all the way round, to the side-on view and behind, with the Doppler probe and the FibroScan probe, and holds every device to the same size and place.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3, type Mesh, type Object3D } from 'three';
import { createShared } from '../src/scene/materials/cel.ts';
import { basisAt, newBasis, toPlate, towardCamera, type Box, type ScreenEnv } from '../src/scene/devices/probes/screen.ts';
import { DopplerProbe } from '../src/scene/devices/probes/doppler-probe.ts';
import { FibroProbe } from '../src/scene/devices/probes/fibro-probe.ts';
import { len3 } from '../src/scene/figure-frame.ts';

/** A stand-in camera that orbits the figure: yaw about the vertical and pitch about the horizontal, drawn at `k` px per figure px, a mild perspective like the real one. */
const orbitEnv = (yawDeg: number, pitchDeg = 0, k = 1.5): ScreenEnv => {
  const y = (yawDeg * Math.PI) / 180, p = (pitchDeg * Math.PI) / 180, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  return {
    project: (v, out) => {
      const x0 = v.x / len3(1), y0 = v.y / len3(1), z0 = v.z / len3(1);
      const x1 = cy * x0 + sy * z0, z1 = -sy * x0 + cy * z0, y1 = cp * y0 - sp * z1, z2 = sp * y0 + cp * z1;
      const f = 1 / (1 - z2 / 6000);
      out.x = 500 + x1 * k * f; out.y = 350 - y1 * k * f; return out;
    },
    size: () => ({ w: 1000, h: 700 }),
    cards: () => [],
    presenting: () => false,
  };
};
const VIEWS: [number, number][] = [[0, 0], [20, 5], [45, 0], [70, 10], [85, 0], [90, 0], [95, 0], [90, 25], [110, -10], [135, 0], [180, 0], [225, 0], [270, 15], [300, 0]];

test('the shared map keeps a px the same size on every angle, to the side-on view and behind, and its vectors lie square to the view', () => {
  const at = new Vector3(0.2, -0.1, 0.05), ref = basisAt(orbitEnv(0), at, newBasis()).sc;
  for (const [yaw, pitch] of VIEWS) {
    const env = orbitEnv(yaw, pitch), B = basisAt(env, at, newBasis());
    assert.ok(Math.abs(B.sc / ref - 1) < 0.08, `the scale at yaw ${yaw}, pitch ${pitch}: ${B.sc} against ${ref} (it fell with the plate's foreshortening before)`);
    const p = toPlate(B, 1, 0, new Vector3()), q = toPlate(B, 0, 1, new Vector3()), n = towardCamera(B, new Vector3());
    for (const v of [p, q, n]) assert.ok(Number.isFinite(v.x + v.y + v.z), `finite at yaw ${yaw}`);
    // a px right is a px right and a px down a px down, on the screen (the vector's own step projected back)
    const o = { x: 0, y: 0 }, s = { x: 0, y: 0 };
    env.project(at, o); env.project(new Vector3().copy(at).addScaledVector(p, 20), s);
    assert.ok(Math.abs(s.x - o.x - 20) < 0.8 && Math.abs(s.y - o.y) < 0.8, `20 px right at yaw ${yaw}: ${s.x - o.x}, ${s.y - o.y}`);
    env.project(new Vector3().copy(at).addScaledVector(q, 20), s);
    assert.ok(Math.abs(s.x - o.x) < 0.8 && Math.abs(s.y - o.y - 20) < 0.8, `20 px down at yaw ${yaw}: ${s.x - o.x}, ${s.y - o.y}`);
    // and it lies in the plane facing the camera: no step along the view line
    assert.ok(Math.abs(p.dot(n)) < 1e-6 * Math.max(1, p.length()) && Math.abs(q.dot(n)) < 1e-6 * Math.max(1, q.length()), `square to the view at yaw ${yaw}`);
    assert.ok(Math.abs(n.length() - 1) < 1e-9);
  }
});

/** The extent of everything a device draws on the screen (px), by its geometry. */
function extent(group: Object3D, env: ScreenEnv): { w: number; h: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const v = new Vector3(), o = { x: 0, y: 0 };
  // (only what is showing: a part that is hidden keeps the geometry it last had)
  const walk = (m: Object3D): void => {
    if (!m.visible) return;
    const g = (m as Mesh).geometry;
    if (g && g.getAttribute('position')) {
      const pos = g.getAttribute('position');
      for (let i = 0; i < pos.count; i++) {
        v.set(pos.getX(i), pos.getY(i), pos.getZ(i)); env.project(v, o);
        if (!Number.isFinite(o.x + o.y)) continue;
        x0 = Math.min(x0, o.x); x1 = Math.max(x1, o.x); y0 = Math.min(y0, o.y); y1 = Math.max(y1, o.y);
      }
    }
    m.children.forEach(walk);
  };
  walk(group);
  return { w: x1 - x0, h: y1 - y0 };
}

test('the FibroScan probe keeps its size and its place on every angle of an orbit (it was a screen-sized disc side-on)', () => {
  const box = () => new Box3(new Vector3(-1, -0.5, -0.2), new Vector3(1, 0.5, 0.2));
  const sizes: number[] = [], tips: [number, number][] = [];
  for (const [yaw, pitch] of VIEWS) {
    const f = new FibroProbe(createShared()), env = orbitEnv(yaw, pitch);
    let now = 0;
    for (let t = 0; t < 1500; t += 16) { now += 16; f.update(16, now, true, 'liver', box, 12, env); }
    const e = extent(f.group, env), tip = { x: 0, y: 0 };
    env.project(f.placement.tip, tip);
    assert.ok(Math.abs(f.screenAt.x - tip.x) < 1e-6 && Math.abs(f.screenAt.y - tip.y) < 1e-6, `the tip is where the screen says at yaw ${yaw}`);
    assert.ok(e.w < 400 && e.h < 400, `at yaw ${yaw}, pitch ${pitch} the probe spans ${e.w.toFixed(0)} x ${e.h.toFixed(0)} px`);
    sizes.push(Math.max(e.w, e.h)); tips.push([tip.x, tip.y]);
    f.dispose();
  }
  const base = sizes[0]!;
  sizes.forEach((s, i) => assert.ok(s < base * 1.3 && s > base * 0.7, `view ${VIEWS[i]!.join('/')}: ${s.toFixed(0)} px against ${base.toFixed(0)} px head-on`));
});

test('the Doppler probe stays a probe on the same orbit (it picks its own distance and side from the view, but never grows with the plate\'s turn)', () => {
  for (const [yaw, pitch] of VIEWS) {
    const d = new DopplerProbe(createShared()), env = orbitEnv(yaw, pitch);
    let now = 0;
    for (let t = 0; t < 2500; t += 16) { now += 16; d.update(16, true, 'PV_TRUNK', null, env, now); }
    const e = extent(d.group, env);
    assert.ok(e.w > 20 && e.h > 20 && e.w < 450 && e.h < 450, `at yaw ${yaw}, pitch ${pitch} the Doppler probe spans ${e.w.toFixed(0)} x ${e.h.toFixed(0)} px`);
    d.dispose();
  }
});
