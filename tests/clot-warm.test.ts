// The hepatic veins' wall data is made ahead in the quiet background (disease/host.ts warmWalls, clots.ts clotPrepareJobs), a lateral a step: the Budd-Chiari patient clots three hepatic
// veins in one frame, and each one's first write made it in the frame (37 ms in the first-open walk with the background made first, tests/frame-cost-walk.test.ts, 17 Dec).
// This pins what makes that safe: made ahead it is the same data (a vertex's neighbour data reads only its own position, so the laterals one at a time are the whole), a vein is
// made in small steps, and the jobs are registered for the veins the clot layer writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clotPrepareJobs } from '../src/scene/disease/clots.ts';
import { WALL_LATERALS, cavaFarWallShare, cavaWallShare, drawnHost, sideFlat, warmWalls } from '../src/scene/disease/host.ts';
import { neighbourAttr } from '../src/scene/vessels/neighbour.ts';
import { ostiumHostOf, HEPATIC_VEINS } from '../src/scene/vessels/fades.ts';

const OSTIAL = [...HEPATIC_VEINS].filter((id) => { const h = drawnHost(id); return h && ostiumHostOf(h.pieces[h.pieces.length - 1]!.id); });

test('a vein that opens into the cava has its wall data made in steps, and every step is a lateral or less', () => {
  assert.ok(OSTIAL.length >= 3, `the hepatic veins that open into the cava: ${OSTIAL.join(', ')}`);
  for (const id of OSTIAL) {
    const h = drawnHost(id)!;
    let steps = 0;
    for (const _ of warmWalls(h)) steps++;
    assert.equal(steps, 1 + WALL_LATERALS.length, `${id}: one step for the axis, then one a lateral`);
    assert.ok(cavaFarWallShare(h)! > 0 && cavaWallShare(h)! > 0, `${id} reads its wall shares from what was made ahead`);
  }
});

test('the laterals made one at a time are the whole made at once', () => {
  for (const id of OSTIAL) {
    const h = drawnHost(id)!, last = h.pieces[h.pieces.length - 1]!, flat = sideFlat(h), whole = neighbourAttr(last.id, flat)!;
    const per = flat.length / WALL_LATERALS.length, parts: number[] = [];
    for (let j = 0; j < WALL_LATERALS.length; j++) parts.push(...neighbourAttr(last.id, flat.subarray(j * per, (j + 1) * per))!);
    assert.deepEqual(parts, [...whole], `${id}: the same neighbour data`);
  }
});

test('the clot layer registers a job for each hepatic vein, and a job for a vein with nothing to make ends at once', () => {
  const jobs = clotPrepareJobs();
  assert.equal(jobs.length, HEPATIC_VEINS.size);
  for (const [tag, run] of jobs) { let n = 0; while (run() === true && n < 100) n++; assert.ok(n < 100, `${tag} ends`); }
});
