// The Voronoi lobules (docs/approved/lobule-units.md; Lau and colleagues, Sci Rep 2021; his pick 8 Dec 2026, "Vague neighbour cells"): the lobule in focus is laid into its own cell (his word 8 Dec),
// the cells round it are irregular and blurred as the field is, and the cells' outer edge is the lattice's own, so the regular field beyond meets them with no seam.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VORONOI_RING, focusCorners, hexAbout, lobUnwarp, lobWarp, voronoiCells, voronoiMinEdge } from '../src/scene/lobule/geometry.ts';
import { VORONOI_MS, voronoiField, voronoiWalk } from '../src/scene/lobule/field.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';

const cells = voronoiCells();
const HEX_AREA = (3 * Math.sqrt(3)) / 2;

test('the lobule in focus is its own Voronoi cell: six corners, each the nearest of its own to one of the hexagon\'s, so the regular lobule can be laid into it', () => {
  const f = cells[0]!;
  assert.equal(f.ring, 0); assert.deepEqual(f.vein, [0, 0]);
  assert.equal(f.poly.length, 6);
  const hex = hexAbout([0, 0]), fc = focusCorners(cells);
  assert.equal(new Set(fc.map((p) => p.join())).size, 6, 'six different corners');
  assert.ok(fc.some((p, k) => Math.hypot(p[0] - hex[k]![0], p[1] - hex[k]![1]) > 0.05), 'not the regular hexagon (Mohammad 8 Dec: "it should also deform the current hexagonal focused lobule")');
  for (const p of fc) assert.ok(f.poly.some((q) => q[0] === p[0] && q[1] === p[1]));
});

test('the warp lays the regular lobule into the cell and back exactly: corners onto corners, every point and its return the same', () => {
  const fc = focusCorners(cells), hex = hexAbout([0, 0]);
  hex.forEach((h, k) => { const w = lobWarp(h, fc); assert.ok(Math.hypot(w[0] - fc[k]![0], w[1] - fc[k]![1]) < 1e-9); });
  assert.deepEqual(lobWarp([0, 0], fc), [0, 0]);
  for (let i = 0; i < 400; i++) {
    const p: [number, number] = [Math.cos(i * 2.39996) * 1.3 * ((i % 37) / 37), Math.sin(i * 2.39996) * 1.3 * ((i % 37) / 37)];
    const q = lobUnwarp(lobWarp(p, fc), fc);
    assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-9, `round trip at ${p}`);
  }
});

test('the cells round it are irregular, mostly six or seven sides, none of three or four, no side too short for two tracts', () => {
  const inner = cells.filter((c) => c.ring >= 1 && c.ring <= 4), by = new Map<number, number>();
  for (const c of inner) by.set(c.poly.length, (by.get(c.poly.length) ?? 0) + 1);
  assert.ok(!by.has(3) && !by.has(4), `sides: ${[...by].join(' ')}`);
  assert.ok(((by.get(6) ?? 0) + (by.get(7) ?? 0)) / inner.length > 0.55, `six or seven sides: ${[...by].join(' ')}`);
  assert.ok((by.get(5) ?? 0) > 0 && (by.get(7) ?? 0) > 0, 'not the regular lattice');
  assert.ok(voronoiMinEdge(cells, 4) >= 0.15, `shortest side ${voronoiMinEdge(cells, 4).toFixed(3)}`);
});

test('the cells tile the lattice\'s region out to their ring exactly, every triangle facing the camera, the lobule in focus laid as it is', () => {
  const g = voronoiField(cells), P = g.getAttribute('position').array, Q = g.getAttribute('aReg').array;
  let area = 0;
  for (let t = 0; t < P.length / 9; t++) {
    const ar = ((P[9 * t + 3]! - P[9 * t]!) * (P[9 * t + 7]! - P[9 * t + 1]!) - (P[9 * t + 4]! - P[9 * t + 1]!) * (P[9 * t + 6]! - P[9 * t]!)) / 2;
    assert.ok(ar > 0, `triangle ${t} faces away from the camera`);
    area += ar;
  }
  const lattice = 1 + 3 * VORONOI_RING * (VORONOI_RING + 1);
  assert.ok(Math.abs(area / 9 - lattice * HEX_AREA) < 1e-3, `the cells cover ${(area / 9).toFixed(4)}, the lattice's region ${(lattice * HEX_AREA).toFixed(4)}`);
  // (the first cell's twelve triangles read the tissue of the regular lobule: its corners from the hexagon's, the same match the warp makes)
  const fc = focusCorners(cells), hex = hexAbout([0, 0]);
  for (let v = 0; v < 36; v++) {
    const x = P[3 * v]! / 3, y = -P[3 * v + 1]! / 3, k = fc.findIndex((p) => Math.abs(p[0] - x) < 1e-5 && Math.abs(p[1] - y) < 1e-5);
    if (k >= 0) assert.ok(Math.abs(Q[2 * v]! - hex[k]![0]) < 1e-5 && Math.abs(Q[2 * v + 1]! - hex[k]![1]) < 1e-5, `focus corner ${k} reads the hexagon's`);
  }
  // (each cell's outline, his pick "outlined and blurred": 1 at its vein, 0 on its edge, so the line lies on the edge alone)
  const E = g.getAttribute('aEdge').array;
  for (let v = 0; v < E.length; v++) assert.ok(E[v] === (v % 3 === 0 ? 1 : 0), `vertex ${v}: the vein first, the edge after`);
  assert.deepEqual(voronoiWalk(6), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const n of [5, 7, 8]) assert.equal(voronoiWalk(n).length, 2 * n + 1);
});

test('picking Voronoi eases the field into the cells and back: the lattice\'s picture first, nothing pops', () => {
  const v = new LobuleView({} as never, { canvas: () => null });
  const f = v.field as unknown as { voronoi: { visible: boolean; geometry: { getAttribute(n: string): { count: number } | undefined } }; voronoiNow: number; mesh: { material: { uniforms: { uVorIn: { value: number } } } } };
  let now = 0;
  const tick = () => { now += 16; v.update(now); };
  try {
    v.setVisible(true); v.update(0);
    // (before the first pick the cells' geometry is empty, so they draw nothing, and the lattice draws their place)
    assert.equal(f.voronoi.geometry.getAttribute('position')?.count ?? 0, 0); assert.equal(f.mesh.material.uniforms.uVorIn.value, 0);
    v.setUnit('voronoi'); tick();
    assert.ok(f.voronoi.visible && (f.voronoi.geometry.getAttribute('position')?.count ?? 0) > 0 && (f.mesh.material.uniforms.uVorIn.value as number) === 1, 'the cells take their place');
    assert.ok(f.voronoiNow > 0 && f.voronoiNow < 0.1, `eased in from the lattice's own picture (${f.voronoiNow})`);
    for (let t = 0; t < VORONOI_MS + 100; t += 16) tick();
    assert.equal(f.voronoiNow, 1);
    const vu = (v.field as unknown as { vorMat: { uniforms: Record<string, { value: number }> } }).vorMat.uniforms;
    assert.equal(vu.uCellK, vu.uVor, 'the outline comes and goes with the cells');
    // (the lobule in focus has eased into its cell with the field, and its names and taps go with it)
    assert.equal(v.warpNow, 1);
    const fc = focusCorners(cells);
    v.warp.value.forEach((w, k) => assert.ok(Math.hypot(w.x - fc[k]![0], w.y - fc[k]![1]) < 1e-6));
    const back = v.unwarpPt(...v.warpPt(0.4, -0.3));
    assert.ok(Math.hypot(back[0] - 0.4, back[1] + 0.3) < 1e-9);
    v.setUnit('classic'); tick();
    assert.ok(f.voronoi.visible && f.voronoiNow < 1 && f.voronoiNow > 0.9, 'eases back');
    for (let t = 0; t < VORONOI_MS + 100; t += 16) tick();
    // (back at the lattice's own picture, uVor 0; the cells keep their place, so leaving Voronoi switches nothing)
    assert.equal(f.voronoiNow, 0); assert.equal(f.voronoi.visible, true); assert.equal(f.mesh.material.uniforms.uVorIn.value, 1);
    assert.equal(v.warpNow, 0); v.warp.value.forEach((w, k) => assert.ok(Math.hypot(w.x - Math.cos((k * Math.PI) / 3), w.y - Math.sin((k * Math.PI) / 3)) < 1e-9));
  } finally { v.dispose(); }
});
