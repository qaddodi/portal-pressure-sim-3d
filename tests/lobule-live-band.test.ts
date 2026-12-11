// The unit's neighbours drawn live (Mohammad, 11 Dec 2026: the copies had no arrows where in focus; src/scene/lobule/field.ts LiveBand, geometry.ts LOB_CLIP_FS_GLSL).
// The Portal triangle reaches into two more lobules, the Acinus diamond into one; each is the lobule's own meshes (shared geometry and materials) laid at that lobule, drawn keeping only what lies
// inside the unit; the portal tracts, the unit's outline and the dew are not mirrored. No browser, no GPU: the scene is built and stepped as the page does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Mesh, Object3D, ShaderMaterial } from 'three';

const ROOT = '../src';

async function landed() {
  const { CelScene } = await import(`${ROOT}/scene/scene.ts`);
  const s = new CelScene() as never as Record<string, any>;
  s.resize(1200, 800);
  s.buildMicroIdle = () => {};
  while (!s.microStep()) { /* the micro views built and primed */ }
  return s;
}

test('the unit reaches into the lobules it covers: the triangle two, the diamond one, the hexagon none', async () => {
  const { unitLobules } = await import(`${ROOT}/scene/lobule/field.ts`);
  const { unitShape } = await import(`${ROOT}/scene/lobule/geometry.ts`);
  assert.deepEqual(unitLobules(unitShape('portal')), [[0, 1], [1, 0]]);
  assert.deepEqual(unitLobules(unitShape('acinus')), [[0, 1]]);
  assert.deepEqual(unitLobules(unitShape('classic')), []);
  assert.deepEqual(unitLobules(null), []);
});

test('the clip keeps only the unit in a band draw (8 added to the corner count), and the whole lobule otherwise', async () => {
  const { LOB_CLIP_FS_GLSL } = await import(`${ROOT}/scene/lobule/geometry.ts`);
  assert.ok(LOB_CLIP_FS_GLSL.includes('bool only = uClipN.x > 7.5;'));
  assert.ok(LOB_CLIP_FS_GLSL.includes('if (uClipN.z + uClipN.w < 0.001) return only;'));
  assert.ok(LOB_CLIP_FS_GLSL.includes('float keep = only ? 0.0 : 1.0 - uClipN.z - uClipN.w;'));
});

test('in the real scene the band mirrors the lobule at each neighbour, without its tracts, outline or dew, and its draws shift the unit and restore the clip', async () => {
  const s = await landed();
  const { clock } = await import(`${ROOT}/clock/frame.ts`);
  const { lobuleShot } = await import(`${ROOT}/scene/lobule/shots.ts`);
  const { unitShape } = await import(`${ROOT}/scene/lobule/geometry.ts`);
  const { LOBULE_R } = await import(`${ROOT}/scene/lobule/shots.ts`);
  try {
    let now = clock.now() + 1000;
    s.setView('lobule', now); s.goTo(lobuleShot('lobule'), { x: 0, y: 0, w: 1200, h: 800 }, now, 2000);
    const frames = (ms: number) => { for (let t = 0; t < ms; t += 16) { now += 16; s.update(now); s.diveReady.step(now); } };
    frames(3000);
    const lob = s.lobule3d, band = lob.band, clip = s.lobule.clip;
    assert.equal(band.drawn, 0, 'Classic: no neighbour is drawn live');
    s.lobule.setUnit('portal'); frames(1500);
    assert.equal(band.drawn, 2, 'Portal: two neighbours');
    const roots = band.group.children as Object3D[];
    assert.deepEqual(roots.map((r) => [Math.round(r.position.x / LOBULE_R * 100) / 100, Math.round(r.position.y / LOBULE_R * 100) / 100]).sort(),
      [[0, -1.73], [1.5, -0.87]].sort(), 'laid at the lattice centres of (0, 1) and (1, 0), y up');
    const meshes = (o: Object3D) => { const out: Mesh[] = []; o.traverse((k) => { if ((k as Mesh).isMesh) out.push(k as Mesh); }); return out; };
    const tractGroups = new Set<Object3D>([lob.mouthPv, lob.mouthHa, lob.mouthBd, lob.mouthLv].map((p: { group: Object3D }) => p.group));
    const left = new Set<Object3D>([...tractGroups, lob.unitInk.mesh, lob.dew.wash, lob.dew.trails, lob.dew.beads]);
    const live = meshes(lob.group).filter((m) => !m.name.endsWith('/band') && !roots.some((r) => r.getObjectById(m.id)));
    const under = (m: Mesh) => { let x: Object3D | null = m; while (x) { if (left.has(x)) return true; x = x.parent; } return false; };
    const wanted = live.filter((m) => !under(m));
    for (const r of roots) {
      const got = meshes(r);
      assert.equal(got.length, wanted.length, 'a mesh for each mesh of the lobule that is not a tract, the outline or the dew');
      for (const g of got) {
        const of = g.userData.of as Mesh;
        assert.ok(g.geometry === of.geometry && g.material === of.material, `${g.name}: the lobule's own geometry and material, shared`);
        assert.equal(g.frustumCulled, false);
      }
    }
    // a draw of a neighbour: the unit's corners are moved to its lobule, the clip is told to keep only the unit, and the lobule in focus's own is back after
    const g = meshes(roots[0]!)[0]!, mat = g.material as ShaderMaterial;
    const A = clip.uClipA.value, B = clip.uClipB.value, N = clip.uClipN.value, n0 = N.x, b0 = B[0]!.clone();
    (g.onBeforeRender as unknown as (...a: unknown[]) => void)(null, null, null, null, mat, null);
    assert.equal(N.x, n0 + 8, 'only the unit is kept');
    assert.notEqual(clip.uClipB.value, B, 'the unit moved the lobule\'s way');
    const at = [roots[0]!.position.x / LOBULE_R, -roots[0]!.position.y / LOBULE_R];
    assert.ok(Math.abs(clip.uClipB.value[0]!.x - (b0.x - at[0]!)) < 1e-9 && Math.abs(clip.uClipB.value[0]!.y - (b0.y - at[1]!)) < 1e-9, 'every corner moved by the lobule\'s centre');
    assert.equal(mat.uniformsNeedUpdate, true);
    mat.uniformsNeedUpdate = false;
    (g.onAfterRender as unknown as (...a: unknown[]) => void)(null, null, null, null, mat, null);
    assert.equal(N.x, n0); assert.ok(clip.uClipA.value === A && clip.uClipB.value === B, 'the lobule in focus\'s own clip is back');
    assert.equal(mat.uniformsNeedUpdate, true, 'and the next draw with this material sends it');
    // Acinus: one neighbour; Voronoi and Classic: none, once the unit has eased out
    s.lobule.setUnit('acinus'); frames(1500);
    assert.equal(band.drawn, 1, 'Acinus: one neighbour');
    s.lobule.setUnit('classic'); frames(2500);
    assert.equal(band.drawn, 0, 'Classic: none again');
    void unitShape;
  } finally { s.dispose(); }
});
