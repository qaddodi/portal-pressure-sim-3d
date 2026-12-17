// GFX-12: per-layer render lists (src/scene/compositor.ts). A mask pass draws the meshes on its layer from a list, not from a walk of the whole figure; the list must be what the walk would have drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, type Object3D } from 'three';
import { GLOW_LAYER, LayerIndex, MASK_LAYERS, ORGAN_BACK_LAYER, ORGAN_GLOW_LAYER, ORGAN_MAP_LAYER, visibleChain } from '../src/scene/compositor.ts';
import { LayerPass, layerListsOf } from '../src/scene/layer-pass.ts';
import { CelScene } from '../src/scene/scene.ts';

const mesh = (...layers: number[]): Mesh => { const m = new Mesh(new BoxGeometry(), new MeshBasicMaterial()); m.layers.disableAll(); for (const l of layers) m.layers.enable(l); return m; };
/** What the renderer's own walk would draw for a camera on `mask`: every visible-chain renderable on those layers. */
const walk = (root: Object3D, mask: number): Object3D[] => { const out: Object3D[] = []; root.traverseVisible((o) => { if ((o.layers.mask & mask) !== 0 && (o as Mesh).isMesh) out.push(o); }); return out; };

test('the list is what the walk draws: the layer\'s meshes, in the walk\'s order, none under a hidden parent; and it follows the graph (added, removed) without walking again while still', () => {
  const root = new Scene(), a = new Group(), b = new Group(), hidden = new Group();
  root.add(a, b, hidden);
  const m1 = mesh(GLOW_LAYER), m2 = mesh(ORGAN_MAP_LAYER, ORGAN_BACK_LAYER), m3 = mesh(GLOW_LAYER), m4 = mesh(0), m5 = mesh(GLOW_LAYER);
  a.add(m1, m4); b.add(m2); b.add(m3); hidden.add(m5); hidden.visible = false;
  const idx = new LayerIndex(root), pass = new LayerPass(idx);
  for (const l of MASK_LAYERS) assert.deepEqual(pass.listFor(1 << l), walk(root, 1 << l), `layer ${l}`);
  const both = (1 << ORGAN_MAP_LAYER) | (1 << ORGAN_BACK_LAYER);
  assert.deepEqual(pass.listFor(both), walk(root, both));
  assert.equal(pass.listFor(1 << GLOW_LAYER).includes(m5), false, 'a hidden parent hides its children');
  assert.equal(idx.builds, 1, 'a still scene is walked once, however many lists are asked for');
  // the graph changes: the index notices
  const m6 = mesh(GLOW_LAYER); a.add(m6);
  assert.deepEqual(pass.listFor(1 << GLOW_LAYER), walk(root, 1 << GLOW_LAYER));
  assert.ok(pass.listFor(1 << GLOW_LAYER).includes(m6)); assert.equal(idx.builds, 2);
  a.remove(m1);
  assert.equal(pass.listFor(1 << GLOW_LAYER).includes(m1), false);
  // a subtree built apart and added whole is found, and so are things added to it afterwards
  const sub = new Group(); const deep = new Group(); sub.add(deep); deep.add(mesh(ORGAN_GLOW_LAYER)); b.add(sub);
  assert.equal(pass.listFor(1 << ORGAN_GLOW_LAYER).length, 1);
  deep.add(mesh(ORGAN_GLOW_LAYER));
  assert.equal(pass.listFor(1 << ORGAN_GLOW_LAYER).length, 2);
  // visibility is read at the time of the pass, not frozen in the index
  hidden.visible = true;
  assert.ok(pass.listFor(1 << GLOW_LAYER).includes(m5)); assert.equal(visibleChain(m5), true);
});

test('a layer enabled, disabled or switched on an object AFTER the index has seen it is noticed at the next ask (the list equals the walk, on every mask layer)', () => {
  const root = new Scene(), g = new Group();
  root.add(g);
  const plain = mesh(0), lit = mesh(GLOW_LAYER), moved = mesh(ORGAN_MAP_LAYER);
  g.add(plain, lit, moved);
  const idx = new LayerIndex(root), pass = new LayerPass(idx);
  const same = (): void => { for (const l of MASK_LAYERS) assert.deepEqual(pass.listFor(1 << l), walk(root, 1 << l), `layer ${l}`); };
  same();
  assert.equal(idx.builds, 1);
  // a mesh the index passed over (it was on no mask layer) gets one afterwards
  plain.layers.enable(GLOW_LAYER);
  assert.ok(pass.listFor(1 << GLOW_LAYER).includes(plain), 'enable');
  same();
  // a listed mesh loses its layer
  lit.layers.disable(GLOW_LAYER);
  assert.equal(pass.listFor(1 << GLOW_LAYER).includes(lit), false, 'disable');
  same();
  // set and toggle, and a second ask in between does not walk again
  moved.layers.set(ORGAN_BACK_LAYER);
  assert.ok(pass.listFor(1 << ORGAN_BACK_LAYER).includes(moved) && !pass.listFor(1 << ORGAN_MAP_LAYER).includes(moved), 'set');
  moved.layers.toggle(ORGAN_GLOW_LAYER);
  same();
  const builds = idx.builds;
  same(); same();
  assert.equal(idx.builds, builds, 'a still scene (layers too) is not walked again');
  // the in-figure helper `inVesselPass` and `layers.set` on a subtree are layer changes of the same kind
  g.traverse((c) => c.layers.enable(ORGAN_MAP_LAYER));
  same();
});

test('a pass hands the renderer a holder scene with exactly the list, the objects keep their parents (and so their world matrices), the override is the pass\'s, and nothing is left behind', () => {
  const root = new Scene(), g = new Group(); root.add(g);
  const m = mesh(GLOW_LAYER); g.add(m);
  const idx = new LayerIndex(root), pass = new LayerPass(idx), cam = new PerspectiveCamera();
  const seen: { kids: Object3D[]; override: unknown; auto: boolean; parentOfFirst: Object3D | null }[] = [];
  const gl = { render: (s: Scene) => { seen.push({ kids: [...s.children], override: s.overrideMaterial, auto: s.matrixWorldAutoUpdate, parentOfFirst: s.children[0]?.parent ?? null }); } };
  const white = new MeshBasicMaterial();
  pass.render(gl, cam, 1 << GLOW_LAYER, white);
  assert.deepEqual(seen[0]!.kids, [m]); assert.equal(seen[0]!.override, white); assert.equal(seen[0]!.auto, false); assert.equal(seen[0]!.parentOfFirst, g);
  assert.equal(m.parent, g, 'not re-parented');
  pass.render(gl, cam, 1 << GLOW_LAYER);
  assert.equal(seen[1]!.override, null, 'the override of one pass never reaches the next');
  assert.equal((pass as unknown as { holder: Scene }).holder.children.length, 0, 'the list is emptied after the draw');
  // a draw that throws still leaves nothing behind
  assert.throws(() => pass.render({ render: () => { throw new Error('x'); } }, cam, 1 << GLOW_LAYER));
  assert.equal((pass as unknown as { holder: Scene }).holder.children.length, 0);
});

test('in the figure: the lists equal the walk for every mask layer on the body, with a pick lit, and in the Circuit; walking the whole scene is no longer how the masks are drawn', () => {
  const s = new CelScene();
  s.scene.updateMatrixWorld();
  const { index, pass } = layerListsOf(s.scene);
  const check = (when: string): void => {
    for (const l of MASK_LAYERS) assert.deepEqual(pass.listFor(1 << l), walk(s.scene, 1 << l), `${when}: layer ${l}`);
    const both = (1 << ORGAN_MAP_LAYER) | (1 << ORGAN_BACK_LAYER);
    assert.deepEqual(pass.listFor(both), walk(s.scene, both), `${when}: the map's two`);
  };
  check('at rest');
  const everyone = (mask: number): Object3D[] => { const out: Object3D[] = []; s.scene.traverse((o) => { if ((o.layers.mask & mask) !== 0 && (o as Mesh).isMesh) out.push(o); }); return out; };
  for (const l of MASK_LAYERS) assert.deepEqual([...index.forMask(1 << l)], everyone(1 << l), `layer ${l}: the index lists the hidden ones too`);
  assert.ok(index.forMask(1 << GLOW_LAYER).length > 100, 'the vessels\' glow meshes are the bulk of the mask layers');
  s.highlight.setOnly(['V_SPL']);
  s.applyLook('dark'); s.applyLook('light');
  check('a pick lit, the look changed');
  s.circuit.go(true, 0); s.circuit.update(10_000);
  check('the Circuit');
  const before = index.builds;
  for (let i = 0; i < 20; i++) pass.listFor(1 << GLOW_LAYER);
  assert.equal(index.builds, before, 'asking again walks nothing');
  s.dispose();
});
