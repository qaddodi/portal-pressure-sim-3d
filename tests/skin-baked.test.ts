// The Anatomy's junction skins are baked at build time (skin/baked.ts, scripts/bake-skins.mjs): the page plans and meshes nothing at load, the figure's first frame has its welds, and nothing
// is fetched late enough to pop
// (20 Nov: a first-frame stall is not acceptable). Run: node --test tests/skin-baked.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Float32BufferAttribute, Group, type Object3D } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { setSmoothJoins, smoothJoinsOn } from '../src/scene/vessels/join-mode.ts';
import { SkinSet, type SkinSetDeps } from '../src/scene/vessels/skin/skin-set.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { REST } from '../src/scene/vessels/shape.ts';
import { armTube } from '../src/scene/vessels/skin/braid-arm.ts';
import { PACES } from '../src/scene/vessels/skin/mesh.ts';
import { buildTubes } from '../src/scene/vessels/tubes.ts';
import { samePrint } from '../src/scene/fingerprint.ts';
import { ROUNDED_KEYS, ROUND_DROPS, decodeSkins, encodeSkins, normalsAsStored, octDecode, octEncode, octable, roundInterior, roundMantissa, roundedKey, skinsDigest, type BakedSkins } from '../src/scene/vessels/skin/baked.ts';
import type { SkinMesh } from '../src/scene/vessels/skin/types.ts';
import { sceneSource } from './helpers/scene-source.ts';
import { steady, timeOf } from './timing.ts';

const text = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

function setOf(scene: CelScene, baked?: () => BakedSkins | null): { set: SkinSet; meshes: SkinMesh[] } {
  const all: SkinMesh[] = [], parent = new Group();   // (`meshes`: the ones that stand, not those a retried plan took back)
  const deps: SkinSetDeps = {
    vessel: (id) => scene.vesselObject(id), stateOf: () => undefined,
    make: (mesh) => { all.push(mesh); return { mesh, object: new Group(), setArm() {}, setArc() {}, setPres() {}, setArmCopy() {}, setTransparent() {}, dispose() {} } as never; },
    add: (o: Object3D) => parent.add(o), remove: (o: Object3D) => parent.remove(o), warn: () => {}, baked,
  };
  const set = new SkinSet(deps);
  return { set, get meshes() { const live = new Set<unknown>(set.liveDraws().map((d) => (d as unknown as { mesh: SkinMesh }).mesh)); return all.filter((m) => live.has(m)); } };
}

/**
 * What the file holds of one mesh array (28 Nov, J3): the triangles exactly, the seam rings' positions exactly (the seams meet the tubes' own rings) and the rest of the positions rounded by ROUND_DROP, the normals, centres, blend
 * weights and radii by their own drop (ROUND_DROPS: 2^-11 to 2^-15 of themselves, which the rounding test below bounds).
 */
const same = (m: SkinMesh, k: 'position' | 'normal' | 'cen' | 'weight' | 'weight2' | 'restR' | 'index'): Float32Array | Uint32Array => {
  const a = m[k];
  return k === 'position' ? roundInterior(a as Float32Array, m.seamVerts) : k === 'normal' ? normalsAsStored(a as Float32Array) : a instanceof Float32Array ? roundedKey(a, k) : a;
};

test('the baked file unpacks to the skins it was made from, and a build that is given it lays those in and meshes nothing (live build once, then the baked one)', () => {
  const was = smoothJoinsOn(); setSmoothJoins(true);
  const scene = new CelScene({ joins: 'old' });
  try {
    const live = setOf(scene);
    const liveMs = timeOf(() => live.set.build(2)), made = live.set.bake();
    assert.ok(made.skins.length >= 12, `${made.skins.length} skins baked`);
    assert.ok(made.digest.length > 10);
    // (placed anatomy, round 18: the hepatic veins open at two ostia apart along the cava, the right one 3 cava radii below the common trunk (placed-network.ts HV_OSTIA), and no hull of the
    // five seam rings covers them all, so the cava's skin is
    //  meshed from the surface itself (skin-set.ts: the retry before a node keeps today's joins), the last rung, FROM_SURFACE. Round 17's one mouth closed on the first rung. Either way a later
    // rebuild starts at the rung that closed it)
    const ivcs = made.skins.find((s) => s.plan.junction.node.split('+').includes('IVCS'))!;   // (IVCS+RHV_T since the TIPS drains at the right hepatic vein's junction with the cava, 8 Dec 2026)
    assert.equal(ivcs.pace, PACES.length - 1, 'the cava closes on the slowest rung, which a later rebuild of it starts at');
    assert.equal(ivcs.plan.junction.surface, true, 'the cava\'s skin is meshed from the surface');

    // the file: pack, unpack
    const bin = encodeSkins(made), back = decodeSkins(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer)!;
    assert.ok(back, 'a baked file is known');
    assert.equal(back.digest, made.digest); assert.deepEqual(back.lost, made.lost); assert.deepEqual(back.dropped, made.dropped);
    assert.equal(back.skins.length, made.skins.length);
    back.skins.forEach((b, i) => {
      const a = made.skins[i]!;
      assert.deepEqual(b.plan, a.plan); assert.deepEqual(b.axes, a.axes); assert.equal(b.pace, a.pace);
      assert.equal(b.mesh.junction, b.plan.junction, 'the mesh and its plan share one junction, as they do when built live'); assert.equal(b.mesh.cuts, b.plan.cuts);
      for (const k of ['position', 'normal', 'cen', 'weight', 'weight2', 'restR', 'index'] as const) assert.deepEqual(b.mesh[k], same(a.mesh, k), `${a.plan.junction.node} ${k}`);
      assert.deepEqual(b.mesh.seamVerts, a.mesh.seamVerts);
      // the plain trunk of a skin with growing arms (plain.ts) ships baked too: its axes, mesh and pace, or the null that says it could not be built
      assert.equal(b.plain === undefined, a.plain === undefined, `${a.plan.junction.node}: the plain trunk is carried`);
      if (a.plain && b.plain) {
        assert.deepEqual(b.plain.axes, a.plain.axes); assert.equal(b.plain.pace, a.plain.pace);
        for (const k of ['position', 'normal', 'cen', 'weight', 'weight2', 'restR', 'index'] as const) assert.deepEqual(b.plain.mesh[k], same(a.plain.mesh, k), `${a.plan.junction.node}~plain ${k}`);
        assert.equal(b.plain.mesh.junction.node, `${a.plan.junction.node}~plain`); assert.equal(b.plain.mesh.cuts.length, b.plain.mesh.junction.arms.length);
      } else assert.equal(b.plain, a.plain);
    });
    const withPlain = made.skins.filter((x) => x.plain);
    assert.ok(withPlain.length >= 4, `${withPlain.length} skins bake a plain trunk (CONF, SV, RPV_T, IVCI at least)`);
    assert.deepEqual(made.skins.filter((x) => x.plain === null).map((x) => x.plan.junction.node), [], 'every plain trunk builds (LPV_A\'s too, since the forks\' sheets, 21 Nov); one that does not would be named here');
    assert.equal(decodeSkins(new ArrayBuffer(4)), null);

    // the page's build from the file: the same skins, the same cuts, a fraction of the time
    // (a baked build that is not a quarter of the live one is built again, fresh, before the test fails: tests/timing.ts)
    const { baked, bakedMs } = steady(() => { const baked = setOf(scene, () => back); return { baked, bakedMs: timeOf(() => baked.set.build(2)) }; },
      (r) => r.bakedMs < liveMs / 4 && r.bakedMs < 2000, (r) => r.bakedMs);
    assert.deepEqual(baked.set.nodes, live.set.nodes);
    assert.deepEqual(baked.set.fellBack, live.set.fellBack); assert.deepEqual(baked.set.dropped, live.set.dropped);
    assert.deepEqual(baked.meshes.map((m) => m.position.length), live.meshes.map((m) => m.position.length));
    for (const m of baked.meshes) assert.ok(back.skins.some((b) => b.mesh === m), `${m.junction.node}: the skin drawn is the baked mesh itself, not a new one`);
    for (const x of back.skins) if (x.plain) assert.equal(baked.set.plainOf(x.plan.junction.node), x.plain.mesh, `${x.plan.junction.node}: the plain trunk drawn is the baked mesh itself`);
    assert.ok(bakedMs < liveMs / 4 && bakedMs < 2000, `baked ${Math.round(bakedMs)} ms against ${Math.round(liveMs)} ms live`);
  } finally { scene.dispose(); setSmoothJoins(was); }
});

test('the rounding is bounded: a number rounded by d bits is within 2^(d-23-1) of itself (relative), zeros and non-finite numbers stay, seam positions and triangles are never rounded', () => {
  const a = new Float32Array([0, -0, 1, -1, 0.123456789, -987.654321, 1e-30, 3.4e38, Infinity, NaN]);
  for (const drop of new Set([8, ...Object.values(ROUND_DROPS)])) {
    const r = roundMantissa(a, drop);
    for (let i = 0; i < a.length; i++) {
      if (!Number.isFinite(a[i]!) || a[i] === 0) assert.ok(Object.is(r[i], a[i]) || (Number.isNaN(r[i]) && Number.isNaN(a[i])), `index ${i} stays`);
      else assert.ok(Math.abs(r[i]! - a[i]!) <= Math.abs(a[i]!) * 2 ** (drop - 24), `drop ${drop}, index ${i} moves by ${Math.abs(r[i]! - a[i]!)}`);
    }
  }
  // (what a key steers sets how coarse it may be: no shade, share of a move or surface place is off by more than a thousandth of itself, and the surface-placing ones by a ten-thousandth)
  for (const [k, d] of Object.entries(ROUND_DROPS)) assert.ok(d <= (k === 'weight' || k === 'weight2' ? 14 : 10), `${k}: ${d} bits is too coarse for what it steers`);
  assert.ok(!ROUNDED_KEYS.has('position') && !ROUNDED_KEYS.has('index'));
  // the position: a seam ring's vertices keep every bit, any other vertex is within 2^-16 of itself
  const pos = new Float32Array([0.123456789, 1.23456789, -2.3456789, 0.5551234, 0.4441234, 0.3331234]), r = roundInterior(pos, [new Uint32Array([0])]);
  assert.deepEqual([...r.slice(0, 3)], [...pos.slice(0, 3)], 'the seam vertex is exact');
  for (let i = 3; i < 6; i++) assert.ok(r[i] !== pos[i] && Math.abs(r[i]! - pos[i]!) <= Math.abs(pos[i]!) * 2 ** -16, `interior ${i}`);
});

test('a baked file is the file for one figure: a junction moved, or an arm tube made otherwise, is another figure; the last bits of another engine are not (scene/fingerprint.ts)', () => {
  const tube = (dx: number) => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1 + dx, 0, 0, 2, 0, 0], 3)); return { geometry: g, tubular: 2 }; };
  const j = (x: number) => ({ node: 'N', J: [x, 0, 0] as [number, number, number], arms: [] });
  const d = (dx: number, x = 0) => skinsDigest([j(x + 1)], new Map([['V', tube(dx)]]));
  assert.ok(samePrint(d(0), d(0)));
  assert.ok(samePrint(d(0), d(1e-9)), 'the last bits of sin and cos between node and a phone do not matter');
  assert.ok(!samePrint(d(0), d(0.1)), 'a moved vertex');
  assert.ok(!samePrint(d(0), d(0, 0.5)), 'a moved junction');
});

test('the digest walks what the tubes are made FROM: noise on every vertex changes nothing, a course moved where a person would see it does', () => {
  const ids = ['C7', 'C5', 'V_SPL', 'PV_TRUNK'];
  const make = (dy = 0, noise = 0) => new Map(ids.map((id) => {
    const def = NETWORK_BY_ID.get(id)!, at = armTube(def, REST);
    const courses = at.courses.map((c, i) => (i === 0 && dy ? { ...c, pts: c.pts.map((p) => [p[0], p[1] + dy, p[2]] as [number, number, number]) } : c));
    const b = buildTubes(courses, at.tubular, def.radius), pos = b.geometry.getAttribute('position').array as Float32Array;
    if (noise) for (let i = 0; i < pos.length; i++) pos[i] += noise * (((i * 2654435761) >>> 0) / 4294967296 - 0.5);   // (every vertex off by up to noise/2: the last bits of another engine's sin and cos)
    return [id, { geometry: b.geometry, tubular: b.runs[0]!.tubular, input: courses }] as const;
  }));
  const j = [{ node: 'N', J: [0, 0, 0] as [number, number, number], arms: [] }];
  const d = (dy = 0, noise = 0) => skinsDigest(j, make(dy, noise));
  assert.ok(samePrint(d(), d(0, 3e-4)), 'noise on the vertices does not reach the digest');
  assert.ok(!samePrint(d(), d(0.05)), 'a course moved by 0.05 of a unit (15 px of the 2D figure)');
});

test('the build bakes the skins before the bundler, the scene builds nothing before the file is in, and the boot waits for it with the fonts and the engine', () => {
  const build = text('../scripts/build.mjs');
  assert.ok(build.indexOf('bake-skins.mjs') > 0 && build.indexOf('bake-skins.mjs') < build.indexOf('vite.js'));
  const scene = sceneSource();
  assert.match(scene, /if \(bakedPending\(\)\) \{[\s\S]*?void bakedReady\.then\(\(\) => \{[^}]*this\.refreshSkins\(\)/, 'with the file still on its way the skins are built when it lands');
  assert.match(scene, /baked: bakedSkins,/);
  assert.match(text('../src/main.tsx'), /await Promise\.all\(\[[^\]]*fontsReady\(\)[^\]]*engineBooted[^\]]*bakedReady[^\]]*\]\)/, 'the first picture is after the file');
  assert.match(text('../.gitignore'), /public\/anatomy\/skins\.bin/, 'a built file is not committed (organs.bin beside it is)');
});

test('under node the baked files are read from disk, so a scene does not remesh its skins (about 35 s a scene before); the browser path keeps its fetch and node:fs stays out of the bundle', async () => {
  const src = text('../src/scene/vessels/skin/baked.ts');
  assert.match(src, /getBuiltinModule\('node:fs'\)/, 'read through getBuiltinModule, never an import of node:fs');
  assert.doesNotMatch(src, /from 'node:/, 'no static node import in a file the page bundles');
  assert.match(text('../scripts/bake-skins.mjs'), /PPS_NO_BAKED = '1'/, 'the bake itself builds live');
  assert.match(text('../package.json'), /"pretest": "node scripts\/ensure-baked\.mjs"/, 'npm test bakes once when the files are missing');
  const { existsSync } = await import('node:fs');
  if (!existsSync(new URL('../public/anatomy/skins.bin', import.meta.url))) return;   // (a bare checkout run without npm test: the live path)
  const { bakedSkins, bakedCircuitSkins } = await import('../src/scene/vessels/skin/baked.ts');
  assert.ok(bakedSkins() && bakedCircuitSkins(), 'both files are held under node');
  // (a lay-in over its bar is timed again before the test fails: tests/timing.ts)
  const ms = steady(() => timeOf(() => { new CelScene({ joins: 'old' }); }), (m) => m < 15000, (m) => m);
  assert.ok(ms < 15000, `a scene laid in from the baked file in ${ms.toFixed(0)} ms (live meshing is about 35 000)`);
});

test('the normals are written octahedral: every unit normal reads back within 1e-4 radian (ten times finer than the 2^-11 rounding it replaced), unit length, on every side of the sphere; a non-unit list is kept as it is', () => {
  const n: number[] = [];
  let seed = 7; const rnd = (): number => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (const v of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1e-9, 0, -1], [0.6, 0, -0.8], [-0.6, -0.8, 0], [0.577, -0.577, -0.577]]) n.push(...v);
  for (let i = 0; i < 3000; i++) { const z = rnd() * 2 - 1, t = rnd() * 2 * Math.PI, r = Math.sqrt(1 - z * z); n.push(r * Math.cos(t), r * Math.sin(t), z); }
  const a = new Float32Array(n);
  assert.ok(octable(a));
  const b = octDecode(octEncode(a));
  let worst = 0;
  for (let i = 0; i < a.length; i += 3) {
    const l = Math.hypot(b[i]!, b[i + 1]!, b[i + 2]!), la = Math.hypot(a[i]!, a[i + 1]!, a[i + 2]!);
    assert.ok(Math.abs(l - 1) < 1e-6, `unit at ${i}`);
    // (the angle between two near vectors is the length of their difference, which float noise does not blur the way an arccosine of a dot does)
    worst = Math.max(worst, Math.hypot(b[i]! - a[i]! / la, b[i + 1]! - a[i + 1]! / la, b[i + 2]! - a[i + 2]! / la));
  }
  assert.ok(worst < 1e-4, `worst angle ${worst}`);
  const flat = new Float32Array([0, 0, 0, 1, 0, 0]);
  assert.ok(!octable(flat) && normalsAsStored(flat) === flat, 'a zero normal is never folded to another');
});
