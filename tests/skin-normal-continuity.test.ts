// Mohammad, 2 Dec: "a faint lengthwise dotted line on the right portal vein". The cel shade is a hard threshold of n.L, so the line where it flips runs along the vessel, and every jump of the shade's normal (or of the light it is
// built from) is a step in it. ROOT CAUSE (exact-normal.ts SKIN_AXIS_BLEND): the normal was the nearest axis segment's alone, so across the plane where one segment hands over to the next it jumped by the bend; the slope term stopped dead
// at a segment's ends; and the light followed the nearest segment's axis. The same on every skin and every arm, and between the two halves of a run through a node. Pinned across ALL of them by bisecting each tie to machine precision.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gateSkins, shadeJumps } from './skin-gate-lib.ts';

test('every skin: the shade\'s normal and light do not step where an axis segment, or one half of a run, hands over to the next; the nearest-segment rule they replace did, on the right portal vein among them', () => {
  const g = gateSkins();
  try {
    const now = shadeJumps(g.skins, true), was = shadeJumps(g.skins, false);
    const segs = now.reduce((n, s) => n + s.seg, 0), mates = now.reduce((n, s) => n + s.mates, 0);
    assert.ok(now.length >= 20 && segs > 200, `${now.length} skins, ${segs} joint crossings judged`);
    assert.ok(mates >= 5, `${mates} run-halves ties judged`);
    for (const s of now) {
      assert.ok(s.nDeg < 0.5, `${s.node}: the normal steps ${s.nDeg.toFixed(2)} degrees across an axis joint`);
      assert.ok(s.ndl < 0.01, `${s.node}: n.L steps ${s.ndl.toFixed(4)} across an axis joint`);
      assert.ok(s.mateDeg < 0.5 && s.mateNdl < 0.01, `${s.node}: the run's halves step ${s.mateDeg.toFixed(2)} degrees / ${s.mateNdl.toFixed(4)} n.L at their tie`);
    }
    const rpv = was.find((s) => s.node === 'RPV_T')!;
    assert.ok(rpv.nDeg > 10, `the old rule steps the right portal vein's normal ${rpv.nDeg.toFixed(1)} degrees (this check sees the dotted line)`);
    assert.ok(was.filter((s) => s.nDeg > 5).length >= 15, 'and most of the other skins');
  } finally { g.done(); }
});
