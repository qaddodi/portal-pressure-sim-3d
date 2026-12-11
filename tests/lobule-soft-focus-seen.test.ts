// The neighbours in soft focus, run in the real scene (Mohammad, 11 Dec 2026: "let's do it C for all"; src/scene/lobule/field.ts LobuleCopies, parts/render.ts, micro3d/lobule3d.ts paintCopy).
// No browser and no GPU: the scene is built and stepped as the page does, the renderer is a recording stand-in, and the lobule's pictures are measured as the GPU would place them.
// It holds that the lobule IS drawn into the copies' pictures (the 8 Dec failure was both pictures empty), whole whichever unit is in focus (its clip is off for the draw), without the
// unit's outline, the dew or the flow's marks, the tracts alone in their own picture, that the copies lie nearest along every ray to a neighbour, and that they follow the unit chosen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Raycaster, Vector2, Vector3, type Object3D, type OrthographicCamera } from 'three';

const ROOT = '../src';
const W = 1200, H = 800;

async function landed() {
  const { CelScene } = await import(`${ROOT}/scene/scene.ts`);
  const { clock } = await import(`${ROOT}/clock/frame.ts`);
  const s = new CelScene() as never as Record<string, any>;
  s.resize(W, H);
  s.buildMicroIdle = () => {};
  while (!s.microStep()) { /* the micro views built and primed */ }
  return { s, clock };
}
/** Where the lobule's ground lands in the flat camera's picture, as the GPU would place it (clip space: the picture is -1..1 each way, and the depth too, or it is clipped). */
function groundInPicture(sc: Object3D, cam: OrthographicCamera): { x: [number, number]; y: [number, number]; z: [number, number] } | null {
  sc.updateMatrixWorld(); cam.updateMatrixWorld();
  const g = sc.getObjectByName('lobule3d/ground') as (Object3D & { geometry: { boundingBox: Box3 | null; computeBoundingBox(): void } }) | undefined;
  if (!g) return null;
  if (!g.geometry.boundingBox) g.geometry.computeBoundingBox();
  const b = g.geometry.boundingBox!, c = [...Array(8)].map((_, i) => new Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)
    .applyMatrix4(g.matrixWorld).project(cam));
  const span = (k: 'x' | 'y' | 'z'): [number, number] => [Math.min(...c.map((v) => v[k])), Math.max(...c.map((v) => v[k]))];
  return { x: span('x'), y: span('y'), z: span('z') };
}
/** Whether `o` or anything under it would be drawn through `cam`: visible all the way down, and on the camera's layers (a layer is not inherited, each object has its own). */
function drawsAny(o: Object3D, cam: OrthographicCamera): boolean {
  if (!o.visible) return false;
  if ((o as { isMesh?: boolean }).isMesh && (o.layers.mask & cam.layers.mask) !== 0) return true;
  return o.children.some((c) => drawsAny(c, cam));
}
interface Pic { ground: ReturnType<typeof groundInPicture>; shown: Object3D[]; clip: [number, number] }
/** A renderer that only records: each draw of the lobule through a flat camera is a picture, with what was shown in it and the unit clip's two weights at that moment. */
const fakeGl = (s: Record<string, any>) => {
  const pics: Pic[] = [], mains: [number, number][] = [];
  const gl = {
    autoClear: true, setClearColor: () => {}, clear: () => {}, clearDepth: () => {}, clearStencil: () => {},
    render: (sc: Object3D, cam: OrthographicCamera) => {
      const n = s.lobule.clip.uClipN.value;
      if (cam.type === 'OrthographicCamera' && sc.name === 'lobule3d') {
        const shown = sc.children.filter((k) => drawsAny(k, cam));
        pics.push({ ground: groundInPicture(sc, cam), shown, clip: [n.z, n.w] });
      }
      else mains.push([n.z, n.w]);
    },
    getDrawingBufferSize: (v: { set(x: number, y: number): void }) => v.set(W * 2, H * 2), setRenderTarget: () => {}, getRenderTarget: () => null,
    getClearAlpha: () => 1, getClearColor: (c: unknown) => c, getPixelRatio: () => 2,
  };
  return { gl, pics, mains };
};

test('the soft focus is drawn in the real scene: both pictures of the lobule, whole in whichever unit, nothing of the unit\'s outline, the dew or the flow in them', async () => {
  const { s, clock } = await landed();
  const { lobuleShot, lobuleToScene } = await import(`${ROOT}/scene/lobule/shots.ts`);
  const { lobuleWorld } = await import(`${ROOT}/scene/lobule/frames.ts`);
  const { latticeAt } = await import(`${ROOT}/scene/lobule/geometry.ts`);
  const room = { x: 0, y: 0, w: W, h: H };
  try {
    let now = clock.now() + 1000;
    s.setView('lobule', now); s.goTo(lobuleShot('lobule'), room, now, 2000);
    for (let t = 0; t < 3000; t += 16) { now += 16; s.update(now); s.diveReady.step(now); }
    const cp = s.lobule.copies, lob = s.lobule3d;
    s.lobule.setUnit('portal');
    // the page draws the Lobule before the sinusoid's shapes are built (microLive false, lobuleReadyNow true): the picture must not wait for them (found on a real render, 11 Dec)
    Object.defineProperty(s, 'microLive', { get: () => false });
    assert.equal(s.lobuleLive, true, 'the Lobule is live on its own');
    const { gl, pics, mains } = fakeGl(s);
    const frames = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; s.update(now); s.render(gl); } };
    frames(2500);
    // Portal: its neighbours are in soft focus
    assert.equal(cp.state().in, 'portal'); assert.equal(cp.state().inK, 1); assert.ok(cp.mesh.geometry.drawRange.count > 0);
    assert.ok(cp.captures >= 1, 'a picture was drawn'); assert.ok(pics.length >= 2, `body and tracts: ${pics.length} draws of the lobule`);
    // the 8 Dec root cause: a flat camera carrying the lobule's scale left both pictures empty. The ground must fill most of the picture and lie inside its depth.
    for (const p of pics) {
      assert.ok(p.ground, 'the ground is drawn into the picture');
      const wide = p.ground.x[1] - p.ground.x[0], tall = p.ground.y[1] - p.ground.y[0];
      const inside = p.ground.x[0] >= -1 && p.ground.x[1] <= 1 && p.ground.y[0] >= -1 && p.ground.y[1] <= 1;
      assert.ok(wide > 1.2 && tall > 1.2 && inside, `the ground spans ${wide.toFixed(2)} x ${tall.toFixed(2)} of the 2 x 2 picture`);
      assert.ok(p.ground.z[0] > -1 && p.ground.z[1] < 1, `the ground lies inside the picture's depth (${p.ground.z[0].toFixed(3)}..${p.ground.z[1].toFixed(3)})`);
    }
    // the first picture is the body, the second the tracts alone
    const tractGroups = new Set<Object3D>([lob.mouthPv, lob.mouthHa, lob.mouthBd, lob.mouthLv].map((p: { group: Object3D }) => p.group));
    const left = new Set<Object3D>([lob.unitInk.mesh, lob.dew.wash, lob.dew.trails, lob.dew.beads]);
    const body = pics.find((p) => p.shown.some((k) => k.name === 'lobule3d/hepatocytes-v1' || k.name === 'lobule3d/marks'))!;
    const tracts = pics.find((p) => p.shown.length > 0 && p.shown.every((k) => tractGroups.has(k)))!;
    assert.ok(body && tracts, 'a picture of the body and a picture of the tracts alone');
    assert.ok(body.shown.every((k) => !tractGroups.has(k) && !left.has(k)), 'the body has no tract vessels, no unit outline, no dew');
    assert.equal(tracts.shown.length, 4, 'the tracts\' own four vessels');
    // the copies lie nearest along the ray to each neighbour's centre, over the field, facing the camera
    const cam = s.rig.camera; cam.updateMatrixWorld(); s.scene.updateMatrixWorld(true); cp.mesh.updateWorldMatrix(true, false);
    const n = new Vector3(0, 0, 1).transformDirection(cp.mesh.matrixWorld), at = new Vector3().setFromMatrixPosition(cp.mesh.matrixWorld);
    assert.ok(n.dot(cam.position.clone().sub(at).normalize()) > 0.9 && cp.mesh.matrixWorld.determinant() > 0, 'the copies face the camera');
    const ndc = (p: readonly number[]) => new Vector3(...lobuleWorld(lobuleToScene(p[0]!, p[1]!, 0))).project(cam);
    const ring = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([q, r]) => latticeAt(q!, r!));
    const seen = ring.filter((c) => { const v = ndc(c); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1; });
    assert.ok(seen.length >= 3, `the neighbours are on the screen (${seen.length} of 6 centres)`);
    for (const c of seen) {
      const v = ndc(c), rc = new Raycaster(); rc.setFromCamera(new Vector2(v.x, v.y), cam); rc.layers.set(0);
      const shown = (o: { visible: boolean; parent: unknown }) => { let x: any = o; while (x) { if (!x.visible) return false; x = x.parent; } return true; };
      const hits = rc.intersectObjects(s.scene.children, true).filter((h) => shown(h.object as never));
      // (where the unit reaches into a neighbour the live band lies over the copies, LiveBand; everywhere else the copies are what is seen)
      const first = hits[0]?.object.name ?? '';
      assert.ok(first === 'lobule/copies' || first.endsWith('/band'), `nearest along the ray: ${hits.slice(0, 3).map((h) => h.object.name).join(', ')}`);
    }
    // Acinus: the copies follow the unit; its clip comes on for the lobule in the frame, and is off for every picture of it (a clipped picture would have the outside of the unit missing in every copy)
    pics.length = 0; mains.length = 0;
    s.lobule.setUnit('acinus');
    frames(1500);
    assert.equal(cp.state().in, 'acinus', 'the copies follow the unit chosen'); assert.equal(cp.state().out, null);
    assert.ok(mains.some(([a, b]) => a + b > 0.99), 'the lobule itself is clipped to the unit in the frame');
    for (const p of pics) assert.equal(p.clip[0] + p.clip[1], 0, 'and whole in every picture');
    assert.equal(s.lobule.clip.uClipN.value.w, 1, 'the clip is put back after the picture');
    // Classic and Voronoi: the blurred field as before, no copies
    s.lobule.setUnit('classic'); frames(1500);
    assert.equal(cp.state().in, null);
    s.lobule.setUnit('portal'); frames(1500);
    s.lobule.setUnit('voronoi'); frames(1500);
    assert.equal(cp.state().in, null); assert.equal(cp.mesh.geometry.drawRange.count, 0);
  } finally { s.dispose(); }
});
