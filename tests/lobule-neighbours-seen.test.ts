// Two things he turned on in free play (Mohammad, 8 Dec 2026): "nothing happens when i hit detailed neighbors" and "when i draw lobule as portal or acinus, we should maybe
// recenter the camera/fit view?".
//  1. Root cause: the copies' flat camera was given the lobule's frame, scale and all (the lobule is a thousandth of the figure's size); three's camera leaves the scale out of
//     its view, so the lobule fell on one point in front of the near plane and both pictures came out empty: every copy clear. Measured here as the GPU places it, plus the
//     copies laid whole, nearest along the ray to each neighbour on the screen, and facing the camera.
//  2. Root cause: a pick framed the room a talk's cards leave (`boxes.free`), empty in free play, so no move was asked: the picks now frame the figure's own room
//     (view-actions.ts freePlayRoom).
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
const fakeGl = () => {
  const draws: string[] = [];
  const seen: ReturnType<typeof groundInPicture>[] = [];
  const gl = {
    autoClear: true, setClearColor: () => {}, clear: () => {}, clearDepth: () => {}, clearStencil: () => {},
    render: (sc: Object3D, cam: OrthographicCamera) => {
      draws.push(`${sc.name || sc.type} via ${cam.type}`);
      if (cam.type === 'OrthographicCamera' && sc.name === 'lobule3d') seen.push(groundInPicture(sc, cam));
    },
    getDrawingBufferSize: (v: { set(x: number, y: number): void }) => v.set(W * 2, H * 2), setRenderTarget: () => {}, getRenderTarget: () => null,
    getClearAlpha: () => 1, getClearColor: (c: unknown) => c, getPixelRatio: () => 2,
  };
  return { gl, draws, seen };
};

/** The share of the screen whose plate point lies outside the lobule in focus's hexagon (sampled on a grid): what the neighbours, field or copies, are seen on. */
function neighbourShare(s: Record<string, any>): number {
  const cam = s.rig.camera; cam.updateMatrixWorld();
  const g = s.lobule.group; g.updateWorldMatrix(true, false);
  const inv = g.matrixWorld.clone().invert(), rc = new Raycaster();
  let out = 0, n = 0;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 16; j++) {
    rc.setFromCamera(new Vector2(-1 + (2 * i + 1) / 24, -1 + (2 * j + 1) / 16), cam);
    const r = rc.ray.clone().applyMatrix4(inv), t = -r.origin.z / r.direction.z, x = (r.origin.x + t * r.direction.x) / 3, y = -(r.origin.y + t * r.direction.y) / 3;
    // (outside the flat-topped hexagon of radius 1: |y| > sqrt3/2, or past the slanted sides)
    const ax = Math.abs(x), ay = Math.abs(y);
    n++; if (ay > Math.sqrt(3) / 2 || Math.sqrt(3) * ax + ay > Math.sqrt(3)) out++;
  }
  return out / n;
}

test('Detailed neighbours: turning it on lays the copies whole, nearest along every ray there and facing the camera', async () => {
  const { s, clock } = await landed();
  const { lobuleShot, lobuleToScene } = await import(`${ROOT}/scene/lobule/shots.ts`);
  const { lobuleWorld } = await import(`${ROOT}/scene/lobule/frames.ts`);
  const { latticeAt } = await import(`${ROOT}/scene/lobule/geometry.ts`);
  const room = { x: 0, y: 0, w: W, h: H };
  try {
    let now = clock.now() + 1000;
    s.setView('lobule', now); s.goTo(lobuleShot('lobule'), room, now, 2000);
    for (let t = 0; t < 3000; t += 16) { now += 16; s.update(now); s.diveReady.step(now); }
    const ring = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]].map(([q, r]) => latticeAt(q!, r!));
    const ndc = (p: readonly number[]) => new Vector3(...lobuleWorld(lobuleToScene(p[0]!, p[1]!, 0))).project(s.rig.camera);
    const cp = s.lobule.copies;
    const weights = () => [...(cp.mat.uniforms.uW.value as Float32Array)].filter((x) => x > 0);
    { const { gl } = fakeGl(); for (let t = 0; t < 600; t += 16) { now += 16; s.update(now); s.render(gl); } }
    assert.equal(weights().length, 0, 'off (Classic): no copy is laid');
    s.lobule.setLayers({ neighbours: true });
    const { gl, draws, seen: pics } = fakeGl();
    for (let t = 0; t < 2500; t += 16) { now += 16; s.update(now); s.render(gl); }
    assert.ok(cp.captures >= 1 && draws.includes('lobule3d via OrthographicCamera'), 'the lobule was drawn into the copies\' picture');
    // the root cause: the flat camera carried the lobule's frame scale and all, three's camera leaves the scale out of its view, and the lobule fell on one point in front of the
    // near plane: both pictures empty. The lobule's ground must fill most of the picture and lie inside its depth.
    for (const p of pics) {
      assert.ok(p, 'the ground is drawn into the picture');
      const wide = p.x[1] - p.x[0], tall = p.y[1] - p.y[0];
      assert.ok(wide > 1.2 && tall > 1.2 && p.x[0] >= -1 && p.x[1] <= 1 && p.y[0] >= -1 && p.y[1] <= 1, `the ground spans ${wide.toFixed(2)} x ${tall.toFixed(2)} of the 2 x 2 picture`);
      assert.ok(p.z[0] > -1 && p.z[1] < 1, `the ground lies inside the picture's depth (${p.z[0].toFixed(3)}..${p.z[1].toFixed(3)})`);
    }
    assert.equal(cp.mesh.visible, true);
    assert.equal(Math.min(...weights()), 1, 'every copy whole');
    assert.equal(weights().length, 36, 'on: the three rings round the lobule are laid');
    const cam = s.rig.camera; cam.updateMatrixWorld(); s.scene.updateMatrixWorld(true);
    cp.mesh.updateWorldMatrix(true, false);
    // facing: the plane's front faces the camera and its frame is not mirrored (three culls by the winding it sees)
    const n = new Vector3(0, 0, 1).transformDirection(cp.mesh.matrixWorld), at = new Vector3().setFromMatrixPosition(cp.mesh.matrixWorld);
    assert.ok(n.dot(cam.position.clone().sub(at).normalize()) > 0.9 && cp.mesh.matrixWorld.determinant() > 0, 'the copies face the camera');
    const seen = ring.filter((c) => { const v = ndc(c); return Math.abs(v.x) < 1 && Math.abs(v.y) < 1; });
    assert.ok(seen.length >= 3 && neighbourShare(s) > 0.4, `the neighbours are on the screen (${seen.length} of 6 centres)`);
    for (const c of seen) {
      const v = ndc(c);
      // depth: along the ray to it, the first thing drawn on the figure's pass is the copies (nothing that writes depth stands in front of them)
      const rc = new Raycaster(); rc.setFromCamera(new Vector2(v.x, v.y), cam); rc.layers.set(0);
      const shown = (o: { visible: boolean; parent: unknown }) => { let x: any = o; while (x) { if (!x.visible) return false; x = x.parent; } return true; };
      const hits = rc.intersectObjects(s.scene.children, true).filter((h) => shown(h.object as never));
      assert.equal(hits[0]?.object.name, 'lobule/copies', `nearest along the ray: ${hits.slice(0, 3).map((h) => h.object.name).join(', ')}`);
    }
  } finally { s.dispose(); }
});

test('free play: a pick of Lobule drawn as glides the camera in the figure\'s own room (a talk\'s room is empty here)', async () => {
  const { sceneApi } = await import(`${ROOT}/scene/api.ts`);
  const { useShell } = await import(`${ROOT}/ui/shell/store.ts`);
  const { useUi, noBoxes } = await import(`${ROOT}/ui/ui-store.ts`);
  const { setUnitPick } = await import(`${ROOT}/ui/shell/figure-switch.ts`);
  const asked: [string, { w: number; h: number }, string][] = [];
  const api = sceneApi as unknown as Record<string, unknown>;
  const was = { showView: api.showView, setLobuleUnit: api.setLobuleUnit, setLobuleLayers: api.setLobuleLayers };
  api.showView = (v: string, room: { w: number; h: number }, cam: string) => { asked.push([v, room, cam]); };
  api.setLobuleUnit = () => {}; api.setLobuleLayers = () => {};
  try {
    useUi.setState({ boxes: noBoxes() });
    useShell.setState({ view: 'lobule' });
    for (const u of ['portal', 'acinus', 'classic'] as const) {
      setUnitPick(u);
      const [v, room, cam] = asked.at(-1)!;
      assert.equal(v, 'lobule'); assert.equal(cam, `lobule:unit-${u}`);
      assert.ok(room.w > 0 && room.h > 0, `${u}: framed in a room of ${room.w} x ${room.h}`);
    }
    const n = asked.length;
    useShell.setState({ view: 'anatomic' });
    setUnitPick('acinus');
    assert.equal(asked.length, n, 'off the Lobule nothing moves the camera');
  } finally {
    Object.assign(api, was);
    useShell.getState().setFigure({ unit: 'classic', neighbours: false });
  }
});
