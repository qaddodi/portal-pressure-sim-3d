// The normal liver's connective tissue under a stain (Mohammad, 2 Dec 2026, the stain critique: "thin very slight is OK"): a stained lobule with no fibrosis still shows a slight
// portal tract stroma and a fainter rim at the central vein, the same rule for every stain and state; Gross is unchanged and fibrosis above it is unchanged.
// It is a PLACE, not the fibrosis' early growth: early growth is the front of a ring spreading from each triad, which drew partial concentric arcs round the venule
// ("blue rings ... halo artefacts rather than stroma", 2 Dec). So within the tract every strand shows whatever its arrival time: no front, no ring, at any zoom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { growGoal } from '../src/scene/lobule/growth.ts';
import { STROMA, STROMA_GLSL, STROMA_N, stromaUv, stromaVis } from '../src/scene/lobule/trichrome.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { BD_K, DISC_R, HA_K } from '../src/scene/lobule/widths.ts';
import { LOBULE_PLATE_FS, PLATE_BOX } from '../src/scene/lobule/plate.ts';
import { RET_BEHIND_GLSL } from '../src/scene/micro3d/cel3d.ts';

const net = buildLobule(), place = stromaUv(net.triads, [DISC_R.ha * HA_K, DISC_R.bd * BD_K, DISC_R.lv], DISC_R.cv, PLATE_BOX);
const u = (k: number) => ({ k, c: place.c, r: place.r });
const uvOf = (x: number, y: number): [number, number] => [0.5 + x / (2 * PLATE_BOX), 0.5 - y / (2 * PLATE_BOX)];
const NONE = 1;

test('a healthy lobule grows no collagen of its own (the stroma is the stain\'s, not the model\'s)', () => {
  assert.deepEqual(growGoal({ septU: 0, fibPre: 0, fibPost: 0 }), [0, 0, 0]);
});

test('one place per triad, and the chunk looks at all of them', () => {
  assert.equal(net.triads.length, STROMA_N);
  assert.ok(STROMA_GLSL.includes(`uStromaC[${STROMA_N}]`));
});

test('no ring: inside a tract every strand shows the same, whatever its arrival time (no reveal front), on every stain amount', () => {
  for (const t of net.triads) for (const v of [[t.x, t.y], t.ha, t.bd, t.lv]) {
    const uv = uvOf(v[0]!, v[1]!);
    for (const k of [0.3, 1]) {
      const seen = [0, 0.1, 0.3, 0.5, 0.8, 0.99].map((g) => stromaVis(uv, [NONE, g, NONE], u(k)));
      assert.ok(seen.every((s) => Math.abs(s - seen[0]!) < 1e-12), `one opacity for every arrival time: ${seen.join(', ')}`);
      assert.ok(seen[0]! > 0.85 * STROMA.k * k, `every triad vessel sits in its tract's stroma (${seen[0]!.toFixed(3)})`);
    }
  }
});

test('Gross shows none; where no strand lies there is none; between the tracts and away from the vein there is none (no septa in a normal liver)', () => {
  const t = net.triads[0]!, uv = uvOf(t.x, t.y);
  assert.equal(stromaVis(uv, [NONE, 0.2, NONE], u(0)), 0);
  assert.equal(stromaVis(uv, [NONE, NONE, NONE], u(1)), 0);
  const a = net.triads[0]!, b = net.triads[1]!, mid = uvOf((a.x + b.x) / 2 * 0.8, (a.y + b.y) / 2 * 0.8);
  assert.equal(stromaVis(mid, [0, 0, 0], u(1)), 0, 'the plate between the tracts is bare');
});

test('the central vein\'s rim is thin and only round it: none in the lumen, none a little way out', () => {
  const at = (r: number) => stromaVis(uvOf(r, 0), [NONE, NONE, 0.5], u(1));
  assert.equal(at(DISC_R.cv * 0.8), 0, 'not in the lumen');
  assert.ok(at(DISC_R.cv * 1.08) > 0.5 * STROMA.k, 'a rim at the wall');
  assert.equal(at(DISC_R.cv * 1.3), 0, 'thin: gone by 1.3 radii');
  assert.ok(STROMA.cvOut[1] < 1.3);
});

test('the plate and every vessel\'s backing read the one chunk, beside the fibrosis\' own fronts (the larger shows)', () => {
  assert.ok(LOBULE_PLATE_FS.includes('stromaVis(uvC, at)') && LOBULE_PLATE_FS.includes('float stromaVis('));
  assert.ok(RET_BEHIND_GLSL.includes('stromaVis(uv, at)') && RET_BEHIND_GLSL.includes('float stromaVis('));
});

import { createShared } from '../src/scene/materials/cel.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import { Lobule3D } from '../src/scene/micro3d/lobule3d.ts';

test('the Lobule: the stroma at the stain\'s amount on every stain, the fibrosis\' growth untouched (no growth ring in a healthy lobule), none in Gross', async () => {
  const flat = new LobuleView(createShared()), l3 = new Lobule3D(flat, createShared());
  flat.setVisible(true); l3.buildForTest('dark');
  type U = Record<string, { value: number & { x: number; y: number; z: number } }>;
  const u = (l3 as unknown as { marksMat: { uniforms: U } }).marksMat.uniforms;
  const bh = (l3 as unknown as { retU: { behind: { uStroma: { value: number }; uStromaC: { value: { x: number; y: number }[] }; uStromaR: { value: { x: number; y: number } } } } }).retU.behind;
  assert.equal(u.uStroma, bh.uStroma as never, 'the plate and the vessels share one uniform');
  const cs = bh.uStromaC.value;
  assert.equal(cs.length, STROMA_N);
  cs.forEach((c, i) => { assert.ok(Math.abs(c.x - place.c[i]![0]) < 1e-9 && Math.abs(c.y - place.c[i]![1]) < 1e-9, `triad ${i}'s centre`); });
  assert.ok(bh.uStromaR.value.x > 0 && bh.uStromaR.value.y > 0);
  const real = performance.now.bind(performance); let fake = real(), t = 1000;
  const frame = () => { t += 50; fake += 50; flat.update(t); l3.update(true, 0, t, 1, false); };
  performance.now = () => fake;
  const on = () => (u.uTri!.value as unknown as number);
  try {
    frame();
    // (the Trichrome first: in node the strands are not repainted, so a stain comes on from Gross only in the strands' first painting, the Trichrome's; the others cross from it)
    for (const kind of ['trichrome', 'hne', 'reticulin'] as const) {
      flat.setLayers({ trichrome: kind === 'trichrome', hne: kind === 'hne', reticulin: kind === 'reticulin' });
      for (let i = 0; i < 200 && !(on() === 1); i++) { frame(); await new Promise((r) => setTimeout(r, 5)); }
      for (let i = 0; i < 40; i++) frame();
      assert.equal(u.uTri!.value, 1, `${kind}: the stain is on`);
      assert.equal(bh.uStroma.value, 1, `${kind}: the stroma at the full stain`);
      assert.equal(u.uTG!.value, 0, `${kind}: no tract ring front`); assert.equal(u.uVG!.value, 0, `${kind}: no vein ring front`);
      assert.equal(u.uP!.value.y, 0); assert.equal(u.uP!.value.z, 0);
    }
    flat.setLayers({ trichrome: false, hne: false, reticulin: false });
    for (let i = 0; i < 60; i++) frame();
    assert.equal(bh.uStroma.value, 0, 'Gross: no stroma');
  } finally { performance.now = real; }
});
