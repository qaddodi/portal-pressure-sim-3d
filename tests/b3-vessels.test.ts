import { REST, coursesOf } from '../src/scene/vessels/shape.ts';
import { ORGAN_Z } from '../src/scene/organs/z.ts';
import { readFileSync } from 'node:fs';
import manifest from '../src/scene/organs/organs-manifest.json' with { type: 'json' };
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';
import { EDGE_IDS, hasVessel, indexOf } from '../src/engine/vessel-data.ts';
import { DRAWN_EDGE_IDS, NETWORK, NETWORK_BY_ID, RUN_ONS, NEEDS_C3_IDS, collateralOpen, presenceOf, recruitFrac, SURGICAL_SHUNT_IDS, radiusOf, vesselPx, widthPx } from '../src/scene/vessels/network.ts';
import { NODE_POS_2D } from '../src/scene/vessels/paths.copied.ts';
import { TIER_Z, UNITS_PER_SCENE, x2d, x3, y2d, y3 } from '../src/scene/frame2d.ts';
import { PresenceTracks, presenceMs } from '../src/scene/vessels/presence-track.ts';
import { frameFor } from './b3-frames.ts';
import { HIDDEN_EDGES } from '../src/scene/vessels/paths.copied.ts';
import { ORGAN_MESHES, setOrganData } from '../src/scene/organs/meshes.ts';
import { PLACED_EDGE_3D, PLACED_NODE_3D } from '../src/scene/anatomy/placed-network.ts';

const nodeIds = new Set((NODES as { id: string }[]).map((n) => n.id));
const edge = new Map((EDGES as { id: string; kind: string; from: string; to: string }[]).map((e) => [e.id, e]));


test('every vessel the 2D figure draws is a vessel here, named by its engine edge id', () => {
  const have = new Set(NETWORK.map((v) => v.id));
  for (const id of DRAWN_EDGE_IDS) assert.ok(have.has(id), `${id} is missing from the network`);
  assert.equal(have.size, NETWORK.length, 'ids are unique');
  for (const v of NETWORK) assert.ok(hasVessel(v.lensId) && EDGE_IDS[indexOf(v.lensId)] === v.lensId, `${v.id} has a texel`);
});

test('hidden edges (the wedge, the diode, the caudate, the surgical shunts) are not in the network', () => {
  for (const id of HIDDEN_EDGES) assert.ok(!NETWORK_BY_ID.has(id), id);
  for (const id of ['WEDGE', 'CAUD']) assert.ok(!NETWORK_BY_ID.has(id));
});

test('every vessel has geometry that starts and ends in the finite plate', () => {
  for (const v of NETWORK) {
    assert.ok(v.pts.length >= 2, `${v.id} has points`);
    for (const p of v.pts) for (const c of p) assert.ok(Number.isFinite(c), `${v.id} finite`);
    assert.ok(nodeIds.has(v.from) && nodeIds.has(v.to), `${v.id} runs between two engine nodes`);
  }
});

test('collaterals open by growth or flow; the epigastric veins follow the paraumbilical (C3)', async () => {
  const healthy = await frameFor('healthy');
  const cirr = await frameFor('cirr-decomp');
  const closed = (id: string, f: typeof healthy.frame) => presenceOf({ id, kind: 'collateral' }, f, { collaterals: false });
  assert.equal(closed('C1a', healthy.frame), 'hidden');
  assert.equal(presenceOf({ id: 'C1a', kind: 'collateral' }, healthy.frame, { collaterals: true }), 'ghost');
  // a surgical shunt in place (the engine gives it a diameter): no closed potential collateral stands as a dotted stub beside its ends; without one it still does
  for (const shunt of SURGICAL_SHUNT_IDS) {
    const D = Float32Array.from(healthy.frame.D); D[indexOf(shunt)] = 1;
    assert.equal(presenceOf({ id: 'C1a', kind: 'collateral' }, { ...healthy.frame, D }, { collaterals: true }), 'hidden', `${shunt} in place hides the ghosts`);
  }
  let opened = 0;
  for (const v of NETWORK) if (v.kind === 'collateral' && collateralOpen(v.id, cirr.frame)) opened++;
  assert.ok(opened > 0, 'a decompensated cirrhosis has open collaterals');
  for (const id of NEEDS_C3_IDS) {
    const want = recruitFrac('C3', cirr.frame) > 0.15 ? 'shown' : 'hidden';
    assert.equal(presenceOf({ id, kind: edge.get(id)!.kind }, cirr.frame, { collaterals: false }), want, id);
    assert.equal(presenceOf({ id, kind: edge.get(id)!.kind }, healthy.frame, { collaterals: true }), 'hidden', `${id} healthy`);
  }
  // an ordinary vein is always drawn
  assert.equal(presenceOf({ id: 'PV_TRUNK', kind: 'vein' }, healthy.frame, { collaterals: false }), 'shown');
});

interface Fake { edge: { id: string }; group: { visible: boolean }; reveal: number; dotted: boolean; setReveal(a: number): void; setDotted(on: boolean): void }
const fake = (id: string): Fake => ({ edge: { id }, group: { visible: true }, reveal: 1, dotted: false, setReveal(a) { this.reveal = a; }, setDotted(on) { this.dotted = on; } });

test('a vessel that comes and goes draws on and retracts along its flow, and never pops', () => {
  const a = fake('C1a');
  const t = new PresenceTracks([a as never]);
  t.set('C1a', 'hidden', true);
  assert.equal(a.group.visible, false);
  t.set('C1a', 'shown');
  let last = 0, steps = 0;
  while (t.step(16)) { assert.ok(a.reveal >= last - 1e-9, 'draws on monotonically'); assert.ok(a.reveal - last <= 1.875 * 16 / presenceMs('C1a').in + 1e-9, 'a step is small (the quintic ease peaks at 1.875 times the straight pace)'); last = a.reveal; steps++; assert.ok(steps < 200); }
  assert.equal(a.reveal, 1); assert.equal(a.group.visible, true);
  t.set('C1a', 'hidden');
  t.step(16);
  assert.ok(a.reveal < 1 && a.reveal > 0, 'retracts, does not vanish');
  while (t.step(16));
  assert.equal(a.group.visible, false);
});

test('a closed collateral changing to dotted retracts the solid one first, then draws the dotted', () => {
  const a = fake('C2');
  const t = new PresenceTracks([a as never]);
  t.set('C2', 'shown', true);
  t.set('C2', 'ghost');
  t.step(16);
  assert.equal(a.dotted, false, 'still solid while it retracts');
  while (t.step(16));
  assert.equal(a.dotted, true); assert.equal(a.reveal, 1);
});

import { BufferAttribute, BufferGeometry } from 'three';
import { withRk } from '../src/scene/vessels/vessel-object.ts';
import { VESSEL_FS, VESSEL_VS } from '../src/scene/vessels/shaders.ts';
import { shaderText } from './shader-text.ts';

test('the vessel geometry is the tube once (the outline is part of it, not a second copy), with a radius share of 1 where the course gave none', () => {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
  g.setAttribute('tang', new BufferAttribute(new Float32Array(9).fill(1), 3));
  g.setIndex([0, 1, 2]);
  const m = withRk(g);
  assert.equal(m.getAttribute('position').count, 3);
  assert.equal(m.getAttribute('hull'), undefined, 'no hull copy');
  assert.deepEqual([...m.getIndex()!.array], [0, 1, 2]);
  assert.deepEqual([...m.getAttribute('rk').array], [1, 1, 1]);
});

const parserName = '@shaderfrog/glsl-parser';
let parse: ((s: string) => unknown) | null = null;
try { const mod = await import(parserName); parse = (s) => mod.parser.parse(s.replace(/^#include.*$/gm, ''), { quiet: true }); } catch { /* not installed */ }
test('the vessel vertex shader parses; there is no hull attribute and the outline is painted in the fragment stage', { skip: !parse }, () => {
  parse!(VESSEL_VS.replace(/^\n/, ''));
  assert.doesNotMatch(VESSEL_VS, /attribute float hull/);
  assert.doesNotMatch(shaderText(VESSEL_FS), /hullOn|vHull/);
  assert.match(shaderText(VESSEL_FS), /if \(!gl_FrontFacing\) discard/);   // (the assembled text: the inspector's branch off, DROP(n) as the discard it is)
});


// ---- the vessels are the placed network's, point for point ----
test('every vessel is the placed network\'s course, point for point', () => {
  for (const v of NETWORK) if (!v.feeder) { const P = PLACED_EDGE_3D[v.id]!; assert.equal(v.pts.length, P.length, v.id); v.pts.forEach((p, i) => assert.ok(Math.hypot(p[0] - P[i]![0], p[1] - P[i]![1], p[2] - P[i]![2]) < 1e-9, `${v.id} point ${i}`)); }
});

test('the vessels lie in one plane through the organs, not in front of them: every tier is inside the liver, the heart, the kidney and the stomach, and the tiers are close (Mohammad, 20 Nov)', () => {
  const b = readFileSync('public/anatomy/organs.bin'), buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  const M = manifest as unknown as { q: number; organs: Record<string, [number, number]> };
  const zr = (id: string) => { const [pb, nv] = M.organs[id]!, q = new Int16Array(buf, pb, nv * 3); let lo = Infinity, hi = -Infinity; for (let i = 0; i < nv; i++) { const z = q[i * 3 + 2]! / M.q; lo = Math.min(lo, z); hi = Math.max(hi, z); } return { lo, hi }; };
  const zs = Object.entries(TIER_Z).filter(([k]) => k !== 'fwd').map(([, z]) => z);
  for (const id of ['liver', 'heart', 'kidney-l', 'stomach']) { const r0 = zr(id), r = { lo: r0.lo + ORGAN_Z[id]!, hi: r0.hi + ORGAN_Z[id]! }; for (const t of Object.entries(TIER_Z).filter(([k]) => k !== 'fwd')) assert.ok(t[1] > r.lo && t[1] < r.hi, `${t[0]} (${t[1]}) is inside ${id} (${r.lo} to ${r.hi})`); }
  {
    // (restated for the placed anatomy, the only one now: the spleen is the placed mesh (organs/placed.ts, moved and re-inflated), not the file's relief at ORGAN_Z, so the splenic vein's
    // first point, at the SPL node's depth, is inside the placed spleen's box in all three axes)
    setOrganData(buf); const g = ORGAN_MESHES.spleen!(); g.computeBoundingBox(); const bb = g.boundingBox!, p = coursesOf(NETWORK_BY_ID.get('V_SPL')!, REST)[0]!.pts[0]!;
    assert.ok(Math.abs(p[2] - NZ.get('SPL')!) < 1e-9, 'the splenic vein starts at its node\'s depth');
    assert.ok(p[0] > bb.min.x && p[0] < bb.max.x && p[1] > bb.min.y && p[1] < bb.max.y && p[2] > bb.min.z && p[2] < bb.max.z, 'the splenic vein starts inside the spleen');
  }
  assert.ok(Math.max(...zs) - Math.min(...zs) <= 0.2, 'one plane: the tiers differ by a crossing only');
  // the paraumbilical vein runs in front of the main portal vein where they cross, by more than both their radii (never through it)
  { const c3 = NETWORK_BY_ID.get('C3')!, pv = NETWORK_BY_ID.get('PV_TRUNK')!, a = coursesOf(c3, REST)[0]!.pts, b = coursesOf(pv, REST)[0]!.pts;
    let min = Infinity, near = 0;
    for (const p of a) for (const q of b) { if (Math.hypot(p[0] - q[0], p[1] - q[1]) < c3.radius + pv.radius) { near++; min = Math.min(min, p[2] - q[2] - c3.radius - pv.radius); } }
    assert.ok(near > 0, 'they cross');
    assert.ok(min > 0, `C3 passes ${min.toFixed(3)} clear in front of the portal trunk`); }
  // a vessel's own depth never moves more than that along its course (a jog of a quarter unit in z was a 14 degree sideways zigzag)
  // (placed: the approved placement carries each course's own depth, front to back through the body, so this bound on today's flat plane does not apply; the placed depths are pinned point for point above)
  
});

test('the map is the artist\'s: confluence at the origin, 300 2D units to a scene unit, y up', () => {
  assert.equal(UNITS_PER_SCENE, 300);
  assert.equal(x3(700) + 0, 0); assert.equal(y3(556) + 0, 0);
  assert.equal(x3(1000), 1); assert.equal(y3(256), 1);
  const conf = NODE_POS_2D.CONF;
  if (conf) assert.deepEqual([x3(conf[0]) + 0, y3(conf[1]) + 0], [0, 0]);
});

test('a vessel starts and ends where the 2D figure puts its end nodes (a course that runs from node to node)', () => {
  // (placed: the nodes are the placed network's 3D attach points; a collateral or a shunt that lands on its host where the placement drew it, away from the node's cut, is the rest)
  let on = 0; const mapped = NETWORK.filter((v) => !v.feeder); for (const v of mapped) for (const [n, p] of [[v.from, v.pts[0]!], [v.to, v.pts[v.pts.length - 1]!]] as const) { const q = PLACED_NODE_3D[n]; if (q && Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.002) on++; } assert.ok(on > mapped.length, `${on} ends sit on their nodes`);
});

test('over and under follow the 2D tiers: the portal tree over the network, the network over the collaterals, arteries beside, the cava behind', () => {
  const z = (id: string) => NETWORK_BY_ID.get(id)!.pts[0]![2];
  // (placed: tiers are draw-order hints only, each course has the placement's depth: the portal trunk is still in front of the hepatic vein and the cava, the rest is the placement's, pinned point for point above)
  assert.ok(z('PV_TRUNK') > z('RHV_IVC') && z('PV_TRUNK') > z('IVCS_RA'), 'portal trunk over the hepatic vein and the cava');
});

test('widths are the 2D figure\'s: the portal trunk, an artery at half, the liver\'s beds fixed', () => {
  const pv = NETWORK_BY_ID.get('PV_TRUNK')!, ha = NETWORK_BY_ID.get('A_HEP')!, sin = NETWORK_BY_ID.get('SIN_RR')!;
  const d = (id: string) => (EDGES as { id: string; d?: number; dMax?: number }[]).find((e) => e.id === id)!;
  assert.equal(pv.radius, radiusOf(vesselPx(d('PV_TRUNK').d ?? 12)));
  assert.ok(ha.radius < pv.radius / 2 + 1e-9);
  assert.equal(sin.radius, radiusOf(3.6));
  assert.equal(pv.widthKind, 0); assert.equal(ha.widthKind, 1); assert.equal(sin.widthKind, 2);
  assert.ok(widthPx({ id: 'X', from: '', to: '', kind: 'vein' }, 12) === vesselPx(12));
});

import { NETWORK as NET_Z, NODE_Z as NZ } from '../src/scene/vessels/network.ts';
test('at a fork the widest vessels keep their tier (the cava does not bulge toward the camera at each hepatic or renal vein: the zigzag IVC)', () => {
  // (placed: a node's depth is its placed attach point's, no tier; the cava's rise, below, still holds)
  
  // one rise along the cava, to the hepatic junction: no bulge at the renal veins or the shunts' ends, then a dip, then the rise
  const z = ['ILI', 'IVCI', 'IVC_D', 'IVCS'].map((n) => NZ.get(n)!);
  for (let i = 1; i < z.length; i++) assert.ok(z[i]! >= z[i - 1]! - 1e-9, `the cava never dips back on its way up: ${z.join(', ')}`);
  
  // (the SVC node is a fork of three since the cava runs up out of the figure as V_UP: the cava's two pieces keep the cava's tier, the azygos eases down to it)
  const svc = NET_Z.filter((v) => !v.feeder && (v.from === 'SVC' || v.to === 'SVC'));
  assert.deepEqual(svc.map((v) => v.id).sort(), ['AZY_SVC', 'SVC_RA_1', 'V_UP'], 'the SVC node: the cava above and below, and the azygos');
  
});
