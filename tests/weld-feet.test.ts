// A junction skin's vertices each find their foot on up to five courses (lobule-welded.ts projectArc). 3 Dec, iPhone ?perf: a "lobule vessels" step of 20 ms; in node the welded
// build's steps were 12 to 45 ms, each about 200 000 looks at a course's segments the build meter (cel3d.ts meshWork) did not count. Now each skin looks only at the segments that can
// hold a foot for a point of its box (nearRun), the same foot exactly, and every look is on the meter (VISIT_W).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { CelScene } from '../src/scene/scene.ts';
import { weldRequest } from '../src/scene/micro3d/lobule3d.ts';
import { planWelds } from '../src/scene/lobule/welds.ts';
import { decodePlan, weldDigest } from '../src/scene/lobule/weld-codec.ts';
import { VISIT_W, boxOf, nearRun, projectArc } from '../src/scene/micro3d/lobule-welded.ts';
import { meshWork } from '../src/scene/micro3d/cel3d.ts';

const req = weldRequest(new CelScene().lobule.net);
const plan = (() => {
  try { const b = gunzipSync(readFileSync('public/lobule/welds.bin')); const p = decodePlan(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), weldDigest(req)); if (p) return p; } catch { /* planned below */ }
  return planWelds(req.courses, { avoid: req.avoid, splay: false });
})();

test('a skin\'s feet looked for on its near run are the feet the whole course gives, to the bit, for every skin, arm and vertex', () => {
  let n = 0, looks = 0, whole = 0;
  for (const sk of plan.skins) {
    const box = boxOf(sk.mesh.position);
    for (const key of new Set([sk.host, ...sk.arms.map((a) => a.key)])) {
      const c = plan.courses.get(key);
      if (!c) continue;
      const run = nearRun(c, box);
      for (let v = 0; v < sk.mesh.position.length; v += 3) {
        const x = sk.mesh.position[v]!, y = sk.mesh.position[v + 1]!;
        assert.deepEqual(projectArc(c, x, y, run), projectArc(c, x, y), `skin of ${sk.host}, course ${key}, vertex ${v / 3}`);
        n++; looks += run.length; whole += c.pts.length - 1;
      }
      // (and the box's corners, the farthest points of it)
      for (const [x, y] of [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]] as const) assert.deepEqual(projectArc(c, x, y, run), projectArc(c, x, y));
    }
  }
  assert.ok(n > 10_000, `${n} feet compared`);
  assert.ok(looks < whole / 2, `the near runs look at ${looks} segments where the whole courses were ${whole}`);
});

test('every look at a segment is on the build meter', () => {
  const c = [...plan.courses.values()].find((x) => x.pts.length > 20)!;
  const m0 = meshWork.n; projectArc(c, 0, 0);
  assert.equal(meshWork.n - m0, (c.pts.length - 1) * VISIT_W);
  const run = Int32Array.from([0, 1, 2]), m1 = meshWork.n; projectArc(c, 0, 0, run);
  assert.equal(meshWork.n - m1, 3 * VISIT_W);
});
