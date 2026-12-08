// The hover read (link-wire.ts, the shunt pointer) asks only "which vessel is here". It used pickTargetAt, whose organ, gut and fluid rays ran at every point with no vessel and were then thrown away
// (8 Dec, Mac ?perf at 18d710eb: link-wire 3 to 5 ms in a frame). vesselAtPoint is now the vessel half alone: the same id at every point, in less time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { Raycaster } from 'three';
import { organsReady, setOrganData } from '../src/scene/organs/meshes.ts';
import { CelScene } from '../src/scene/scene.ts';

test('vesselAtPoint gives the vessel pickTargetAt gave, at every point of the figure, and costs less', async () => {
  const b = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
  setOrganData(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const s = new CelScene(); s.resize(900, 700);
  await organsReady; await new Promise((r) => setTimeout(r, 0));
  s.goTo('play', { x: 0, y: 0, w: 900, h: 700 }, 0, 0); s.update(0); s.update(1000); s.scene.updateMatrixWorld(true);
  const rc = new Raycaster(), old = (x: number, y: number): string | null => { const h = s.pickTargetAt(x, y, rc, false); return h && h.type === 'edge' ? h.id : null; };
  const pts: [number, number][] = [];
  for (let y = 0; y < 700; y += 7) for (let x = 0; x < 900; x += 7) pts.push([x, y]);
  let hits = 0, t0 = performance.now();
  const want = pts.map(([x, y]) => old(x, y));
  const tOld = performance.now() - t0;
  t0 = performance.now();
  const got = pts.map(([x, y]) => s.vesselAtPoint(x, y));
  const tNew = performance.now() - t0;
  pts.forEach((p, i) => { assert.equal(got[i], want[i], `at ${p}`); if (want[i]) hits++; });
  assert.ok(hits > 100, `vessels are found (${hits})`);
  assert.ok(tNew < tOld * 0.6, `cheaper: ${tOld.toFixed(0)} ms -> ${tNew.toFixed(0)} ms for ${pts.length} points`);
  console.log(`vesselAtPoint: ${(tOld / pts.length).toFixed(2)} -> ${(tNew / pts.length).toFixed(2)} ms a point, ${hits} vessel hits of ${pts.length}`);
});
