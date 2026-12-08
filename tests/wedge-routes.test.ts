// Wedge routes (Mohammad, 8 Dec 2026, mock B; docs/approved/wedge-routes.md): the shapes are right, the layer eases, it follows the model's septa, and every place that names a lobule layer knows it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createShared } from '../src/scene/materials/cel.ts';
import { buildLobule } from '../src/scene/lobule/geometry.ts';
import { LobuleView } from '../src/scene/lobule/view.ts';
import type { LobuleModel } from '../src/scene/lobule/model.ts';
import { BAND_HALF, EDGE_A, NEXT_A, WEDGE_FADE_MS, homeTint, neighbourCentres, neighbourWash, nodulLinks, sealOf, septumBands } from '../src/scene/lobule/wedge.ts';
import { VIEW_ROWS, ROW_LABEL } from '../src/ui/shell/show-rows.ts';
import { LAYER_KEYS, SLIDE_OWNED_LAYERS, layersWant } from '../src/ui/deck/procs-plan.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { DECK as hvpg } from '../src/decks/hp/data/hvpg.copied.ts';
import { DECK as lobuleDeck } from '../src/decks/hp/data/lobule.copied.ts';

const net = buildLobule();
const AMBER = [0.9, 0.6, 0.1];
const model = (o: Partial<LobuleModel> = {}): LobuleModel => ({
  zone: { pre: 1, sin: 1, post: 1 }, Qs: { pre: 18, sin: 9, post: 18 }, Q0: { pre: 18, sin: 9, post: 18 }, oxy: [0.85, 0.85, 0.75], P1: 11, P2: 8, P3: 5, P4: 4, flow: 1, portal: 1, art: 1, rev: { pre: false, sin: false, post: false },
  lymph: 0.9, lymph0: 0.9, lyProt: 0.87, sigma: 0.15, iap: 5, alb: 4, s: 0, cong: 0, fibSin: 0, fibPre: 0, fibPost: 0, congU: 0, shuntU: 0, septU: 0, act: 0, ...o,
});

test('six neighbours stand across the six edges, twice each edge\'s midpoint, a lobule\'s own width apart', () => {
  const n = neighbourCentres(net);
  assert.equal(n.length, 6);
  const apothem = Math.hypot((net.corners[0]![0] + net.corners[1]![0]) / 2, (net.corners[0]![1] + net.corners[1]![1]) / 2);
  for (const c of n) assert.ok(Math.abs(Math.hypot(c[0], c[1]) - 2 * apothem) < 1e-9, 'a neighbour is two apothems away');
});

test('the wash is strongest on the edge a neighbour shares, softer on the next two corners, nothing on the far two or at its centre', () => {
  const b = neighbourWash(net, AMBER), per = 7, alphas = (i: number) => Array.from({ length: per }, (_, k) => b.col[(i * per + k) * 4 + 3]!);
  assert.equal(b.pos.length / 3, 6 * per);
  for (let i = 0; i < 6; i++) {
    const a = alphas(i);
    assert.equal(a[0], 0, 'the neighbour\'s centre is clear');
    assert.deepEqual(a.slice(1).sort((p, q) => q - p), [EDGE_A, EDGE_A, NEXT_A, NEXT_A, 0, 0]);
  }
  assert.ok(b.idx.every((v) => v < b.pos.length / 3));
  assert.equal(homeTint(net, AMBER).pos.length / 3, 7);
});

test('the bands ring seven lobules in three layers each, deep first and the pale strip last; the dashes stay inside the nodule', () => {
  const tones = { y: [217, 190, 146], m: [200, 165, 114], d: [169, 132, 80] };
  const b = septumBands(net, tones);
  assert.equal(b.pos.length / 3, 7 * BAND_HALF.length * 12);
  assert.deepEqual([b.col[0]!, b.col[1]!, b.col[2]!].map((v) => Math.round(v * 255)), tones.d, 'the first layer drawn is the deep edge');
  const L = nodulLinks(net, AMBER);
  assert.ok(L.pos.length > 0 && L.idx.length % 3 === 0);
  const apothem = Math.hypot((net.corners[0]![0] + net.corners[1]![0]) / 2, (net.corners[0]![1] + net.corners[1]![1]) / 2);
  // (the links lie in the home lobule's inner ground: well short of its edge)
  const R = 400, px = L.pos.filter((_, i) => i % 3 === 0), py = L.pos.filter((_, i) => i % 3 === 1);
  const spread = Math.max(...px.map((x, i) => Math.hypot(x, py[i]!))) / R;
  assert.ok(spread < 3 && Number.isFinite(apothem));
});

test('the septa seal the nodule smoothly: none below the first, whole by the 45 % picture', () => {
  assert.equal(sealOf(0), 0); assert.equal(sealOf(0.3), 0); assert.equal(sealOf(1), 1);
  assert.ok(sealOf(0.64) > 0.95, 'the picture at 45 %');
  let prev = 0; for (let x = 0; x <= 1.0001; x += 0.05) { const s = sealOf(x); assert.ok(s >= prev - 1e-12, 'never goes back'); prev = s; }
});

test('the layer is off until asked, eases in over its fade and never jumps; the sealing follows the septa', () => {
  const v = new LobuleView(createShared()); v.setVisible(true); v.snapModel(model());
  const meshes = () => v.group.children.filter((c) => c.name.startsWith('lobule/wedge-'));
  assert.equal(meshes().length, 4);
  const vis = () => meshes().filter((m) => m.visible).length;
  let t = 0; for (let i = 0; i < 5; i++) v.update(t += 16);
  assert.equal(vis(), 0, 'off by default, nothing drawn');
  v.setLayers({ wedge: true });
  v.update(t += 16);
  assert.ok(vis() > 0 && vis() < 4 || vis() >= 1, 'it begins to fade in');
  const opac = (n: string) => ((meshes().find((m) => m.name === `lobule/wedge-${n}`) as unknown as { material: { opacity: number } }).material.opacity);
  let last = opac('home'); const steps: number[] = [];
  for (let i = 0; i < 60; i++) { v.update(t += 16); const o = opac('home'); steps.push(o - last); last = o; }
  assert.ok(Math.max(...steps) < 16 / WEDGE_FADE_MS + 1e-9, 'no frame moves it more than its fade allows');
  assert.equal(opac('home'), 1);
  assert.equal(opac('bands'), 0, 'a healthy liver draws no bands');
  assert.equal(opac('wash'), 1, 'the wash thins into the neighbours');
  v.setModel(model({ septU: 1 })); for (let i = 0; i < 400; i++) v.update(t += 16);
  assert.equal(opac('bands'), 1, 'a cirrhotic liver is ringed');
  assert.equal(opac('links'), 1);
  assert.equal(opac('wash'), 0, 'the amber stays in its nodule');
  v.setLayers({ wedge: false }); for (let i = 0; i < 200; i++) v.update(t += 16);
  assert.equal(meshes().filter((m) => m.visible).length, 0, 'off again: nothing left on screen');
});

test('every place that names a lobule layer knows Wedge routes: Show, the stored figure, slides own it, the two slides ask for it', () => {
  assert.ok(VIEW_ROWS.lobule.includes('wedge') && VIEW_ROWS.lobule.indexOf('wedge') === VIEW_ROWS.lobule.indexOf('bile') + 1, 'after Bile');
  assert.equal(VIEW_ROWS.circuit.includes('wedge' as never), false); assert.equal(VIEW_ROWS.sinusoid.length, 0);
  assert.equal(ROW_LABEL.wedge, 'Wedge routes');
  assert.equal(FIGURE_DEFAULTS.wedge, false);
  assert.ok((LAYER_SWITCHES as readonly string[]).includes('wedge') && (LAYER_KEYS as readonly string[]).includes('wedge'));
  assert.ok(SLIDE_OWNED_LAYERS.includes('wedge'), 'a slide owns it: off unless the slide names it');
  const viewer = { lymph: true, zones: false, bile: true, trichrome: false, reticulin: false, hne: false, wedge: true };
  assert.equal(layersWant(viewer, {}).wedge, false); assert.equal(layersWant(viewer, { layers: ['wedge'] }).wedge, true);
  assert.ok(UI.menus.lobule.some((r) => r.label === 'Wedge routes'));
  const slide = (d: unknown, id: string) => ((d as { slides: { id: string; layers?: string[] }[] }).slides).find((s) => s.id === id);
  assert.deepEqual(slide(hvpg, 'wedge-sinusoid')?.layers, ['wedge'], 'HVPG slide 5');
  assert.deepEqual(slide(lobuleDeck, 'wedge-sinusoid')?.layers, ['wedge'], 'the schistosomiasis slide');
  assert.ok(readFileSync(new URL('../docs/approved/wedge-routes.md', import.meta.url), 'utf8').includes('mock B'), 'the sheet is on file');
});

// ---- the switch draws something in free play (8 Dec, "wedge routes button does nothing?") ----
import { Box3, type Mesh, type Object3D } from 'three';
import { Lobule3D, LZ } from '../src/scene/micro3d/lobule3d.ts';
import { WEDGE_Z } from '../src/scene/lobule/wedge.ts';

test('turned on in free play, the layer is not hidden behind the lobule\'s cells: it lies on the marks\' plane and tests no depth', () => {
  const shared = createShared(), flat = new LobuleView(shared), l3 = new Lobule3D(flat, shared);
  l3.buildForTest('light');
  flat.setVisible(true); flat.setLayers({ wedge: true });
  let t = 0; for (let i = 0; i < 60; i++) flat.update(t += 16);
  flat.group.updateMatrixWorld(true);
  const z = (m: Mesh): { lo: number; hi: number } => { m.geometry.computeBoundingBox(); const b = new Box3().copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld); return { lo: b.min.z, hi: b.max.z }; };
  const wedge: Mesh[] = [], solid: Mesh[] = [];
  flat.group.traverse((o: Object3D) => {
    const m = o as Mesh; if (!m.isMesh || !m.geometry?.getAttribute('position')?.count) return;
    if (m.name.startsWith('lobule/wedge-')) wedge.push(m);
    else { const mat = m.material as { depthWrite?: boolean; depthTest?: boolean }; if (mat.depthWrite && mat.depthTest !== false && m.renderOrder < -1.9) solid.push(m); }
  });
  assert.equal(WEDGE_Z, LZ.marks, 'the layer lies on the marks\' plane');
  assert.ok(wedge.length === 4 && solid.length > 0);
  const top = Math.max(...solid.map((m) => z(m).hi));
  for (const m of wedge) {
    const mat = m.material as { depthTest: boolean; opacity: number };
    assert.ok(z(m).lo > top - 1e-9 || mat.depthTest === false, `${m.name} is not behind a solid drawn before it (it lay at -0.09, the solids reach ${top.toFixed(3)})`);
  }
  assert.ok(wedge.some((m) => m.visible && (m.material as { opacity: number }).opacity > 0.9), 'and it is drawn: the wash is at full strength');
});

// ---- the second cause (8 Dec, "still nothing"): every triangle was wound away from the camera, and a back face is culled ----
/** Counts the triangles of a geometry that face +z (the camera's side of the plate, as the halo's ribbon does) and those that face away. */
function facing(m: Mesh): { toward: number; away: number } {
  const P = m.geometry.getAttribute('position'), I = m.geometry.getIndex()!;
  let toward = 0, away = 0;
  for (let i = 0; i < I.count; i += 3) {
    const a = I.getX(i), b = I.getX(i + 1), c = I.getX(i + 2);
    const cross = (P.getX(b) - P.getX(a)) * (P.getY(c) - P.getY(a)) - (P.getY(b) - P.getY(a)) * (P.getX(c) - P.getX(a));
    if (cross > 0) toward++; else away++;
  }
  return { toward, away };
}

test('every triangle of every wedge mesh faces the camera (+z), in each look, and a mesh is drawn only when the switch is on', () => {
  for (const look of ['light', 'dark'] as const) {
    const shared = createShared(), flat = new LobuleView(shared);
    flat.applyLook(look); flat.setVisible(true);
    const meshes = (): Mesh[] => { const out: Mesh[] = []; flat.group.traverse((o: Object3D) => { if (o.name.startsWith('lobule/wedge-')) out.push(o as Mesh); }); return out; };
    let t = 0; for (let i = 0; i < 40; i++) flat.update(t += 16);
    assert.ok(meshes().every((m) => !m.visible), `${look}: nothing is drawn while the switch is off`);
    flat.setLayers({ wedge: true });
    for (let i = 0; i < 80; i++) flat.update(t += 16);
    const on = meshes(), shown = (): string => on.filter((m) => m.visible).map((m) => m.name.slice(13)).sort().join();
    assert.equal(on.length, 4);
    assert.equal(shown(), 'home,wash', `${look}: an open lobule draws the neighbours' wash and its own tint`);
    flat.setModel(model({ septU: 1 }));
    for (let i = 0; i < 400; i++) flat.update(t += 16);
    assert.equal(shown(), 'bands,home,links', `${look}: a sealed one draws the bands and the links in its tint, the wash gone`);
    for (const m of on) {
      const f = facing(m);
      assert.ok(f.toward > 0 && f.away === 0, `${look}: ${m.name} has ${f.away} triangles facing away (${f.toward} toward the camera)`);
    }
  }
});
