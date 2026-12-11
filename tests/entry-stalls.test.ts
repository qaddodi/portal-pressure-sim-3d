// Mohammad's iPhone audit (21 Nov, 20x): the entries of the sinusoid, the lobule and the Circuit stalled (389, 91 and 180 ms frames). What ran inside the first shown frame, and what keeps it out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, PerspectiveCamera } from 'three';
import { GeometryUploader, hiddenGeometries } from '../src/scene/materials/warm.ts';
import { createShared } from '../src/scene/materials/cel.ts';
import { SinusoidView } from '../src/scene/sinusoid/view.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import { sceneSource } from './helpers/scene-source.ts';

const geo = () => { const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3)); return g; };

test('hiddenGeometries lists each undrawn geometry once: under a hidden object, never a drawn one', () => {
  const root = new Group(), shown = new Mesh(geo(), new MeshBasicMaterial()), hid = new Group(), a = new Mesh(geo(), new MeshBasicMaterial()), shared = geo(), b = new Mesh(shared, new MeshBasicMaterial()), c = new Mesh(shared, new MeshBasicMaterial());
  hid.visible = false; hid.add(a, b); root.add(shown, hid, c);
  const list = hiddenGeometries(root);
  assert.equal(list.length, 2);
  assert.ok(list.includes(a.geometry) && list.includes(shared) && !list.includes(shown.geometry));
});

test('the uploader draws one geometry per step into its own target and puts the target back', () => {
  const calls: string[] = [];
  let target: unknown = 'screen';
  const gl = { render: (s: Group) => { calls.push(`draw:${(s.children[0] as Mesh).geometry.uuid}@${String(target)}`); }, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; } };
  const root = new Group(); root.visible = false; const m1 = new Mesh(geo(), new MeshBasicMaterial()), m2 = new Mesh(geo(), new MeshBasicMaterial()); root.add(m1, m2);
  const up = new GeometryUploader(gl, new PerspectiveCamera(), 'tiny');
  up.add(root); up.add(root);   // (a second add finds nothing new)
  assert.equal(up.pending, 2);
  assert.equal(up.step(), true); assert.equal(up.step(), false);
  assert.deepEqual(calls, [`draw:${m1.geometry.uuid}@tiny`, `draw:${m2.geometry.uuid}@tiny`]);
  assert.equal(target, 'screen');
});

test('the uploader sends a geometry to the card without drawing it: the draw range is empty during the render call and put back after, for every geometry (no vertex work behind the first frames, the launch stall)', () => {
  const seen: number[] = [];
  let target: unknown = 'screen';
  const gl = { render: (s: Group) => { seen.push((s.children[0] as Mesh).geometry.drawRange.count); }, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; } };
  const root = new Group(); root.visible = false;
  const g1 = geo(), g2 = geo(); g2.setDrawRange(3, 12);
  root.add(new Mesh(g1, new MeshBasicMaterial()), new Mesh(g2, new MeshBasicMaterial()));
  const up = new GeometryUploader(gl, new PerspectiveCamera(), 'tiny');
  up.add(root);
  while (up.step());
  assert.deepEqual(seen, [0, 0], 'nothing is drawn while the buffers are sent');
  assert.equal(g1.drawRange.count, Infinity); assert.deepEqual([g2.drawRange.start, g2.drawRange.count], [3, 12], 'the range a geometry had is its own again');
  // a render that throws still gives the range back
  const bad = { render: () => { throw new Error('lost'); }, getRenderTarget: () => 'screen', setRenderTarget: () => undefined };
  const g3 = geo(); const r3 = new Group(); r3.visible = false; r3.add(new Mesh(g3, new MeshBasicMaterial()));
  const u3 = new GeometryUploader(bad, new PerspectiveCamera(), 'tiny'); u3.add(r3);
  assert.throws(() => u3.step()); assert.equal(g3.drawRange.count, Infinity);
});

test('the page uploads the hidden geometries once the micro views are primed, at the patient\'s state', () => {
  const stage = readFileSync('src/scene/Stage.tsx', 'utf8'), scene = sceneSource();
  assert.match(stage, /cel\.onMicroPrimed = /); assert.match(stage, /new GeometryUploader\(/);
  assert.match(scene, /this\.onMicroPrimed\?\.\(\)/);
  // (the lobule is snapped to the patient's state once, before its cells are primed, and its first frame is then built hidden)
  // (the first frame is a step of its own after the tiles: with the last tiles it was one 30 to 35 ms step on an iPhone, ?perf 3 Dec; its lens colours are laid in steps before it, ?perf at 2bf4d9eb,
  //  standing down while the ink worker works them out, lobule/ink-fill.ts)
  assert.match(scene, /this\.primeSnapped = true;[^\n]*this\.snapMicroToModel\(\);[\s\S]{0,300}if \(this\.micro\.lobule\.primeCells\(\)\) \{ this\.microPrimed = true; return false; \}\s*\}\s*else if \(!this\.lobuleInked\) \{[\s\S]{0,400}?primeInk\(\)[\s\S]{0,400}?\}\s*else if \(!this\.lobuleFramed\) \{\s*this\.lobuleFramed = true;[^\n]*this\.micro\.lobule\.update\(true, 0, 0, 1, true\);/);
});

test('the sinusoid: a stellate activation different from the primed one repaints no wall colours', () => {
  const shared = createShared(), flat: any = new SinusoidView(shared, { look: 'light' }), s3: any = new Sinusoid3D(flat, shared);
  flat.group.add(s3.group);
  while (!s3.shapeReady) s3.prepareShapeStep();
  s3.update(true, 1, true);
  flat.setVisible(true); flat.update(1000);
  s3.update(true, 1);
  let wall = 0, hsc = 0;
  const pw = s3.paintWall.bind(s3), ch = s3.colourHsc.bind(s3);
  s3.paintWall = () => { wall++; pw(); }; s3.colourHsc = (...a: unknown[]) => { hsc++; ch(...a); };
  flat.snapTargets({ ...flat.cur, act: 0.9 });
  flat.update(1016); s3.update(true, 1);
  assert.equal(wall, 0, 'the activation does not repaint the wall');
  assert.equal(hsc, 1, 'only the stellate cell is recoloured');
});
