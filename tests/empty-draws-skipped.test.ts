// Draws that put nothing on screen are not made (GPU cost, iPhone ?perf 3c89c597): the gut's depth pass under a body fade of one half, and the crossing shadow of a dotted thread.
// Each skip is exact: the shader's own discard covers every fragment the draw would have made, so the picture is the same and only draw calls and triangles go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const { setOrganData } = await import('../src/scene/organs/meshes.ts');
const { setArtData } = await import('../src/scene/organs/organ-art.ts');
{ const f = readFileSync(root + 'public/anatomy/organs.bin'); setOrganData(f.buffer.slice(f.byteOffset, f.byteOffset + f.byteLength) as ArrayBuffer);
  setArtData(JSON.parse(readFileSync(root + 'public/anatomy/organ-art.json', 'utf8'))); }
const { CelScene } = await import('../src/scene/scene.ts');
const { PASSES } = await import('../src/scene/compositor.ts');
const { organPreFs, PRE_DEPTH_MIN_FADE } = await import('../src/scene/organs/organ-shader.ts');

interface Count { draws: number; tris: number; by: Map<string, number> }
function count(sc: any, pass: 'organs' | 'vessels'): Count {
  const cam = sc.rig.camera, m0 = cam.layers.mask; cam.layers.set(PASSES[pass].layer);
  const c: Count = { draws: 0, tris: 0, by: new Map() };
  const walk = (o: any): void => {
    if (!o.visible) return;
    if ((o.isMesh || o.isLine || o.isPoints) && o.layers.test(cam.layers) && o.geometry) {
      const g = o.geometry, n = Math.min(g.index ? g.index.count : g.getAttribute('position')?.count ?? 0, g.drawRange.count === Infinity ? 1e12 : g.drawRange.count) / 3;
      c.draws++; c.tris += n; const k = o.material?.name || o.material?.type || '?'; c.by.set(k, (c.by.get(k) ?? 0) + 1);
    }
    for (const ch of o.children) walk(ch);
  };
  walk(sc.scene); cam.layers.mask = m0; return c;
}

test('the gut depth pass is skipped exactly where its shader drops every fragment', async () => {
  const sc: any = new CelScene({ joins: 'old' as never });
  await sc.organsBuilt; sc.resize(440, 900); sc.update(100); sc.update(200); sc.scene.updateMatrixWorld(true);
  const fs = organPreFs(false);
  assert.match(fs, new RegExp(`vA \\* fade < ${PRE_DEPTH_MIN_FADE.toFixed(1)}\\) discard`), 'the shader and the skip read one constant');
  // every vertex alpha a gut part carries is at most 1, so vA * fade < 0.5 holds for every fragment once fade < 0.5
  let maxA = 0, parts = 0;
  sc.scene.traverse((o: any) => { if (o.name === 'gut-depth') { parts++; const a = o.geometry.getAttribute('esoA'); if (a) for (let i = 0; i < a.count; i++) maxA = Math.max(maxA, a.getX(i)); } });
  assert.ok(parts > 0); assert.ok(maxA <= 1, `esoA max ${maxA}`);
  const rows: string[] = [];
  const at = (f: number): Count => { sc.disease.setFade(f); return count(sc, 'organs'); };
  const full = at(1), just = at(PRE_DEPTH_MIN_FADE), under = at(PRE_DEPTH_MIN_FADE - 0.01), gone = at(0), back = at(1);
  const pre = (c: Count): number => c.by.get('organ gut depth') ?? 0;
  for (const [n, c] of [['fade 1', full], ['fade 0.5', just], ['fade 0.49', under], ['fade 0', gone], ['fade 1 again', back]] as const) rows.push(`${n.padEnd(13)} draws ${String(c.draws).padStart(3)}  tris ${String(Math.round(c.tris)).padStart(8)}  gut depth ${pre(c)}`);
  console.log('organs pass, free play, before (fade 1) and after the skip:\n' + rows.join('\n'));
  assert.ok(pre(full) > 0 && pre(just) === pre(full), 'at one half the pass still draws (its fragments survive where vA is 1)');
  assert.equal(pre(under), 0); assert.equal(pre(gone), 0);
  assert.equal(full.draws - under.draws, pre(full), 'nothing else is skipped');
  assert.equal(back.draws, full.draws, 'it returns with the fade, in the same frame');
});

test('a dotted thread casts no crossing shadow', async () => {
  const sc: any = new CelScene({ joins: 'old' as never });
  await sc.organsBuilt; sc.resize(440, 900); sc.update(100); sc.update(200); sc.scene.updateMatrixWorld(true);
  // (counted as the vessel's own mesh drawn on any layer: which pass takes it is not what this test is about)
  const drawn = (): number => { let n = 0; sc.scene.traverse((o: any) => { if (o.name === 'crossing/shadow' && o.visible && o.layers.mask !== 0) n++; }); return n; };
  const before = drawn();
  assert.ok(before > 0);
  const owner = (sc.vessels as any[]).find((v: any) => v.shadowMesh && v.revealed && !v.skinHidden && typeof v.setDotted === 'function');
  assert.ok(owner, 'a vessel with a shadow');
  owner.setDotted(true); const during = drawn();
  owner.setDotted(false); const after = drawn();
  console.log(`crossing shadows drawn: ${before} -> ${during} with one thread dotted -> ${after}`);
  assert.equal(during, before - 1); assert.equal(after, before);
});

// ROOT CAUSE (audit 10 Dec): VesselObject.syncShadow put a drawn shadow on camera layer 0, the organs' pass, where the vessel stencil bit it tests is not yet written, so it drew nothing: every tube a skin
// cut or a reveal had touched (51 of 55 at rest) lost its crossing shadow, and the organs' pass carried the empty draws. A drawn shadow is on the vessels' pass and on no other.
test('every crossing shadow that draws is on the vessels\' pass, never the organs\'', async () => {
  const sc: any = new CelScene({ joins: 'old' as never });
  await sc.organsBuilt; sc.resize(440, 900); sc.update(100); sc.update(200); sc.scene.updateMatrixWorld(true);
  const on: number[] = [];
  sc.scene.traverse((o: any) => { if (o.name === 'crossing/shadow' && o.layers.mask !== 0) on.push(o.layers.mask); });
  assert.ok(on.length > 20, `${on.length} shadows drawn`);
  const want = 1 << PASSES.vessels.layer;
  assert.deepEqual(on.filter((m) => m !== want), [], 'a shadow on any other layer');
  const organs = count(sc, 'organs');
  assert.equal(organs.by.get('vessel crossing shadow') ?? 0, 0, 'the organs\' pass draws no crossing shadow');
});
