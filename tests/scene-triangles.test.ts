// MESH-01, MESH-02, MESH-04, MESH-09 (review 16 Dec): the triangles the Anatomy sends at a phone's whole-figure fit, per pass, are capped. The ceilings are the numbers after the organs' second level (organs/lod.ts) and the front-face-only
// shadows; a change that sends more fails here. The count is over the real scene on the baked organs and draws nothing (tests/scene-triangles.ts).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { budgets } from './budgets.ts';
import { PASSES, countLayer } from './scene-triangles.ts';
const { setOrganData, setBakedOrgans } = await import('../src/scene/organs/meshes.ts');
const f = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
const { decodeOrgans } = await import('../src/scene/organs/baked.ts');
const bb = gunzipSync(readFileSync(new URL('../public/anatomy/organs-baked.bin', import.meta.url)));
const baked = decodeOrgans(bb.buffer.slice(bb.byteOffset, bb.byteOffset + bb.byteLength) as ArrayBuffer)!;
// (the second levels are a file of their own, read after the first picture: the page's layers take them on arrival, organs/meshes.ts onOrganLod; here they are in before the scene is made)
const lb = gunzipSync(readFileSync(new URL('../public/anatomy/organs-lod.bin', import.meta.url)));
Object.assign(baked.lod, decodeOrgans(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength) as ArrayBuffer)!.lod);
const { CelScene } = await import('../src/scene/scene.ts');
const B = budgets(import.meta.url);
const CSS_W = 440, CSS_H = 894, DPR = 1.5;   // an iPhone's Anatomy

async function scene(zoom: number, level?: 0 | 1) {
  setBakedOrgans(baked);
  const sc = new CelScene({ joins: 'old' } as never) as unknown as Record<string, any>;
  await sc.organsBuilt; sc.resize(CSS_W, CSS_H);
  let now = 0; for (let i = 0; i < 30; i++) sc.update(now += 16);
  if (zoom !== 1) { sc.rig.holdHand(); sc.rig.setHand({ k: zoom, x: 0, y: 0 }); for (let i = 0; i < 30; i++) sc.update(now += 16); }
  sc.scene.updateMatrixWorld(true);
  const cam = sc.rig.camera; cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  sc.disease.organs.setDetail(cam, CSS_H * DPR);
  void level;
  return { sc, cam };
}
const ORGANS_LOD = ['stomach', 'spleen', 'kidney-l', 'heart-ra', 'duodenum', 'bowel', 'colon'], BY_SIZE = ['stomach', 'spleen', 'kidney-l', 'heart-ra'];

test('the whole-figure fit on a phone draws the organs\' second level', async () => {
  const { sc } = await scene(1);
  const d = sc.disease.organs.detail as Record<string, number>;
  assert.deepEqual(Object.keys(d).sort(), [...ORGANS_LOD].sort());
  for (const id of BY_SIZE) assert.equal(d[id], 1, `${id} at the fit is drawn at level 1`);
});

test('close in, the organs go back to their finest level', async () => {
  const { sc } = await scene(4);
  const d = sc.disease.organs.detail as Record<string, number>;
  for (const id of ORGANS_LOD) assert.equal(d[id], 0, `${id} at 4x is drawn at level 0`);
});

test('triangles sent per pass at the phone fit stay under their ceilings', async () => {
  const { sc, cam } = await scene(1);
  const got = Object.fromEntries(Object.entries(PASSES).map(([k, layer]) => [k, countLayer(sc.scene, cam, layer)]));
  console.log('# triangles at the fit', JSON.stringify(got));
  assert.ok(got.organs!.sent <= B.ORGANS_SENT_MAX!, `organs pass sent ${got.organs!.sent} > ${B.ORGANS_SENT_MAX}`);
  assert.ok(got.organs!.facing <= B.ORGANS_FACING_MAX!, `organs pass facing ${got.organs!.facing} > ${B.ORGANS_FACING_MAX}`);
  assert.ok(got.vessels!.sent <= B.VESSELS_SENT_MAX!, `vessels pass sent ${got.vessels!.sent} > ${B.VESSELS_SENT_MAX}`);
  assert.ok(got.vessels!.facing <= B.VESSELS_FACING_MAX!, `vessels pass facing ${got.vessels!.facing} > ${B.VESSELS_FACING_MAX}`);
  assert.ok(got.organMap!.sent <= B.ORGAN_MAP_SENT_MAX!, `organ map sent ${got.organMap!.sent} > ${B.ORGAN_MAP_SENT_MAX}`);
  assert.ok(got.backMask!.sent <= B.BACK_MASK_SENT_MAX!, `back mask sent ${got.backMask!.sent} > ${B.BACK_MASK_SENT_MAX}`);
});

test('the detail governor\'s coarse notch draws every organ with two levels coarse, the gut as one, and sends fewer triangles', async () => {
  const { DETAIL_CUTS } = await import('../src/scene/detail-cuts.ts');
  const { sc, cam } = await scene(1);
  const lay = sc.disease.organs, at = (): Record<string, number> => lay.detail as Record<string, number>;
  for (const id of ['duodenum', 'bowel', 'colon']) assert.equal(at()[id], 0, `${id} at the fit keeps its fine level until the coarse gut is approved`);
  const rest = countLayer(sc.scene, cam, PASSES.organs).sent, mapRest = countLayer(sc.scene, cam, PASSES.organMap).sent;
  DETAIL_CUTS.coarse = true;
  try {
    lay.setDetail(cam, CSS_H * DPR);
    for (const [id, lv] of Object.entries(at())) assert.equal(lv, 1, `${id} under the notch is coarse`);
    const cut = countLayer(sc.scene, cam, PASSES.organs).sent, mapCut = countLayer(sc.scene, cam, PASSES.organMap).sent;
    console.log(`# coarse notch: organs pass ${rest} -> ${cut}, organ map ${mapRest} -> ${mapCut}`);
    assert.ok(cut < rest * 0.85 && mapCut < mapRest * 0.8, `the notch cut the organs pass ${rest} -> ${cut} and the map ${mapRest} -> ${mapCut}`);
  } finally { DETAIL_CUTS.coarse = false; lay.setDetail(cam, CSS_H * DPR); }
});
