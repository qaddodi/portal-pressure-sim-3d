// new-feature: src/scene/lobule/tract-venule.ts
// The per-tract states, the one place the setting is read, and the 3D parts that draw them; no stain or zoom reaches the solver.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ShaderMaterial } from 'three';
import { INLET_FEED_END, N_TRACTS, TRACT_PATTERN, inletScale, inletWidthAt, tractVenules } from '../src/scene/lobule/tract-venule.ts';
import { tissueOf, type LobuleModel } from '../src/scene/lobule/model.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { framedTriad } from '../src/scene/lobule/captions.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

test('at full disease about four of six tracts are abnormal, at least one is spared, one has no lumen, and muscle is its own finding', () => {
  const t = tractVenules(1);
  assert.equal(t.length, N_TRACTS);
  const abnormal = t.filter((v) => v.patency !== 'spared');
  assert.ok(abnormal.length >= 3 && abnormal.length <= 4, `${abnormal.length} abnormal`);
  assert.ok(t.some((v) => v.patency === 'spared'), 'one is spared');
  assert.equal(t.filter((v) => v.patency === 'obliterated').length, 1, 'one has no lumen');
  assert.ok(t.some((v) => v.patency === 'narrowed' && v.kind === 'muscle'), 'a narrowed tract with a muscular wall');
  assert.ok(t.some((v) => v.patency === 'narrowed' && v.kind === 'fibre'), 'a narrowed tract with no muscle');
  for (const v of t) { assert.equal(v.id, t.indexOf(v)); assert.ok(Math.abs(v.lumen + v.wall - 1) < 1e-9); if (v.patency === 'spared') assert.equal(v.kind === 'none' ? v.coat : 0, 0); }
});

test('no PSVD, no change: every tract spared and no wall; the lumens only narrow as the setting rises', () => {
  assert.ok(tractVenules(0).every((v) => v.patency === 'spared' && v.lumen === 1 && v.coat === 0));
  for (let i = 0; i < N_TRACTS; i++) {
    let last = 1;
    for (let u = 0; u <= 1.0001; u += 0.05) { const l = tractVenules(u)[i]!.lumen; assert.ok(l <= last + 1e-9, `tract ${i} narrows monotonically`); last = l; }
  }
});

test('the framed tract (the one a slide that says "the portal venules" frames) is a narrowed one with a muscular wall', () => {
  const f = framedTriad(buildLobule().triads), v = tractVenules(1)[f]!;
  assert.equal(v.patency, 'narrowed'); assert.equal(v.kind, 'muscle');
  assert.ok(TRACT_PATTERN[f]!.from === 0, 'and the first to go');
});

test('the setting is read in one place: tissueOf takes params.psvd and params.nrh (0..1, absent 0)', () => {
  assert.equal(tissueOf({}, 5).psvdU, 0); assert.equal(tissueOf({}, 5).nrhU, 0);
  const t = tissueOf({ psvd: 0.7, nrh: 0.4 }, 5);
  assert.equal(t.psvdU, 0.7); assert.equal(t.nrhU, 0.4);
  assert.equal(tissueOf({ psvd: 3, nrh: -1 }, 5).psvdU, 1); assert.equal(tissueOf({ psvd: 3, nrh: -1 }, 5).nrhU, 0);
  // (cirrhosis and a presinusoidal fibrosis slider are not PSVD: the venules do not follow them)
  assert.equal(tissueOf({ cirrhosis: 1, fibrosis: { R: { pre: 70 } } }, 5).psvdU, 0);
});

const model = (o: Partial<LobuleModel> = {}): LobuleModel => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false },
  lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0, ...o,
});

test('the 3D lobule: every venule mouth knows its tract; the muscle and collagen walls hold only their tracts; the lumen follows the setting', () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  type Part = { geometry: { getAttribute(n: string): { array: ArrayLike<number>; count: number } | undefined }; toonMesh: { material: ShaderMaterial } };
  const parts = l3 as unknown as Record<string, Part>;
  const tractsOf = (name: string): number[] => {
    const a = parts[name]!.geometry.getAttribute('tract')!, ids = new Set<number>();
    for (let i = 0; i < a.count; i++) ids.add(a.array[i * 3 + 2]!);
    return [...ids].sort();
  };
  assert.deepEqual(tractsOf('mouthPv'), [0, 1, 2, 3, 4, 5], 'the lumen part has all six');
  assert.deepEqual(tractsOf('mouthPvM'), TRACT_PATTERN.map((p, i) => (p.kind === 'muscle' ? i : -1)).filter((i) => i >= 0));
  assert.deepEqual(tractsOf('mouthPvF'), TRACT_PATTERN.map((p, i) => (p.kind === 'fibre' ? i : -1)).filter((i) => i >= 0));
  const u = (name: string) => parts[name]!.toonMesh.material.uniforms.uTract!.value as number[];
  const step = (n = 6) => { for (let i = 0; i < n; i++) { flat.update(1000 + i * 50); l3.update(true, 0, 1000 + i * 50, 1, false); } };
  flat.snapModel(model()); step();
  assert.deepEqual([...u('mouthPv')], [1, 1, 1, 1, 1, 1], 'healthy: every lumen whole');
  assert.ok(u('mouthPvM').every((v) => v === 0) && u('mouthPvF').every((v) => v === 0), 'and no wall shows');
  flat.snapModel(model({ psvdU: 1 })); step();
  const want = tractVenules(1);
  want.forEach((v) => {
    assert.ok(Math.abs(u('mouthPv')[v.id]! - v.lumen) < 1e-6, `tract ${v.id} lumen`);
    assert.ok(Math.abs(u(v.kind === 'muscle' ? 'mouthPvM' : 'mouthPvF')[v.id]! - (v.kind === 'none' ? 0 : v.coat)) < 1e-6 || v.kind === 'none');
  });
  // the walls are at the venule's rest radius: the outer contour is kept (the ground's hole and the cells' baked wall stay as they were)
  const ex = (name: string) => { const a = parts[name]!.geometry.getAttribute('position')!; let m = 0; for (let i = 0; i < a.count; i++) m = Math.max(m, Math.hypot(a.array[i * 3]! - parts[name]!.geometry.getAttribute('tract')!.array[i * 3]!, a.array[i * 3 + 1]! - parts[name]!.geometry.getAttribute('tract')!.array[i * 3 + 1]!)); return m; };
  assert.ok(Math.abs(ex('mouthPvM') - ex('mouthPv')) < 1e-6, 'the wall disc and the lumen disc share the rest radius');
  // the inlets: each vertex has its tube's tract, and the six widths follow the lumens (none feed a shut venule, thinner ones a narrowed venule)
  assert.deepEqual(tractsOf('inlets'), [0, 1, 2, 3, 4, 5], 'inlet vertices know their tract');
  assert.ok(parts.inlets!.geometry.getAttribute('tractIn')!.count === parts.inlets!.geometry.getAttribute('tract')!.count);
  // (and which way round the hexagon it runs, the neighbour that feeds its far end: both ways for every tract)
  { const a = parts.inlets!.geometry.getAttribute('tractIn')!, o = parts.inlets!.geometry.getAttribute('tract')!, seen = new Set<string>();
    for (let i = 0; i < a.count; i++) seen.add(`${o.array[i * 3 + 2]}:${a.array[i * 3 + 2]}`);
    assert.deepEqual([...seen].sort(), [0, 1, 2, 3, 4, 5].flatMap((t) => [`${t}:0`, `${t}:1`])); }
  want.forEach((v) => {
    const w = u('inlets')[v.id]!;
    assert.ok(Math.abs(w - inletScale(v.lumen)) < 1e-6, `tract ${v.id} inlet width`);
    if (v.patency === 'obliterated') assert.ok(w < 0.03, 'no inlet feeds a shut venule'); else if (v.patency === 'narrowed') assert.ok(w < 1 && w > 0.3);
  });
});

test('a shut or narrowed venule leaves its edge tubes fed from the next tract: no tube ends on a vessel that is gone, and the two tubes of an edge meet at one width', () => {
  const net = buildLobule();
  const ins = net.courses.filter((c) => c.kind === 'in');
  assert.equal(ins.length, 12);
  // (each tract runs one tube each way round the hexagon; the one with sign +1 meets the next tract's -1 tube at the edge's middle)
  for (let i = 0; i < 6; i++) assert.deepEqual(ins.filter((c) => c.tri === i).map((c) => c.sign).sort(), [-1, 1]);
  for (const u of [0.25, 0.5, 1]) {
    const w = tractVenules(u).map((t) => inletScale(t.lumen));
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      assert.ok(Math.abs(inletWidthAt(w[i]!, w[j]!, 1) - inletWidthAt(w[j]!, w[i]!, 1)) < 1e-9, `edge ${i}-${j} meets whole at psvdU ${u}`);
      for (const [a, b] of [[i, j], [j, i]] as const) {
        const next = w[b]!;
        for (let y = 0; y <= 1.0001; y += 0.05) assert.ok(inletWidthAt(w[a]!, next, y) >= next * INLET_FEED_END - 1e-9, `tract ${a} tube at ${y.toFixed(2)} keeps the next tract's feed`);
      }
    }
  }
  // the obliterated tract's tubes taper to the feed's end width at the plug, never to nothing, while a spared tract's are whole
  const w = tractVenules(1).map((t) => inletScale(t.lumen)), shut = tractVenules(1).find((t) => t.patency === 'obliterated')!.id;
  assert.ok(Math.abs(inletWidthAt(w[shut]!, 1, 0) - INLET_FEED_END) < 1e-9);
  assert.equal(inletWidthAt(1, 1, 0), 1);
});
