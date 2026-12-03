// The catheter's live refit (route3d setLive: the path laid again on the veins' live width, every time a width changes). Root cause of its cost (iPhone ?perf, 3 Dec): where the
// lumen has no room left to round a bend to the catheter's radius (PPG, BATO), limitBend went on for 800 to 1,300 passes per change, each moving the path less than the last.
// The live path now settles once no sample moves more than LIVE_SETTLE of the shaft's radius in a pass. This pins, on every route, both join modes and six live widths:
// the settled path is within 0.1 % of the shaft's radius of the full run, and PPG and BATO take under a quarter of the passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route3d, setLiveSettle } from '../src/scene/procedures/route3d.ts';
import { ROUTE_KINDS } from '../src/scene/procedures/route.ts';
import { bendPasses } from '../src/scene/devices/bend-path.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { indexOf } from '../src/engine/vessel-data.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import type { Vector3 } from 'three';

const liveD = (k: number): Float64Array => {
  const d = new Float64Array(400).fill(NaN);
  for (const v of NETWORK_BY_ID.values()) { const i = indexOf(v.lensId); if (i >= 0) d[i] = v.baseD * k; }
  return d;
};
const WIDTHS = [0.9, 0.7, 0.55, 0.42, 0.6, 0.61];
const SAMPLES = 400;

test('the live catheter path settles within 0.1 % of the shaft radius of the full run, in far fewer passes where the lumen has no room left', () => {
  const passes = new Map<string, [number, number]>();
  let worst = 0, at = '';
  for (const mode of [true, false]) {
    setSmoothJoins(mode);
    for (const kind of ROUTE_KINDS) {
      const r = route3d(kind);
      if (!r) continue;
      for (const k of WIDTHS) {
        const lay = (s: number | null): { pts: Vector3[]; n: number } => {
          setLiveSettle(s); r.setLive(null);
          const n0 = bendPasses.n;
          r.setLive(liveD(k));
          const n = bendPasses.n - n0, pts: Vector3[] = [];
          for (let q = 0; q <= SAMPLES; q++) pts.push(r.point((r.route.total * q) / SAMPLES).clone());
          return { pts, n };
        };
        const full = lay(0), kept = lay(null);
        for (let q = 0; q <= SAMPLES; q++) {
          const rel = kept.pts[q]!.distanceTo(full.pts[q]!) / r.rc;
          if (rel > worst) { worst = rel; at = `${kind} ${mode ? 'smooth' : 'plain'} x${k}`; }
        }
        const p = passes.get(kind) ?? [0, 0];
        passes.set(kind, [p[0] + full.n, p[1] + kept.n]);
      }
    }
  }
  setLiveSettle(null);
  setSmoothJoins(false);
  assert.ok(worst < 1e-3, `the settled path is ${(worst * 100).toFixed(3)} % of the shaft radius from the full run (${at})`);
  for (const kind of ['ppgperc', 'bato']) {
    const [full, kept] = passes.get(kind)!;
    assert.ok(kept * 4 < full, `${kind}: ${kept} passes settled against ${full} for the full run`);
  }
  for (const [kind, [full, kept]] of passes) assert.ok(kept <= full, `${kind}: settling never takes more passes (${kept} against ${full})`);
});
