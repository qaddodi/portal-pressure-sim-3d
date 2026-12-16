// THE INFERIOR MESENTERIC VEIN JOINS THE SPLENIC VEIN NEAR THE CONFLUENCE (Mohammad, 16 Dec; review LOOK-03).
// The frozen course joined it 58 % of the way along the splenic vein from the spleen, beside the kidney. The commonest end is the splenic vein
// (Thomson type I, 47 % pooled, Prado Neto and Petroianu 2022; 83 of 167 on 3-D CT, Nepal 2021), reached in its medial part, shortly before the portal vein.
// Sources and the drawing's own (unmeasured) choice of place: anatomy/drawn-courses.ts IMV_DRAWN.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { WHOLE_PIECES, PLACED_EDGE_3D } = await import('../src/scene/anatomy/placed-network.ts');
const { PLACED_COURSES } = await import('../src/scene/anatomy/placement.generated.ts');
const { DRAWN_COURSES, IMV_DRAWN } = await import('../src/scene/anatomy/drawn-courses.ts');

type V = readonly [number, number, number];
const course = (w: string): V[] => (WHOLE_PIECES as Record<string, string[]>)[w]!.flatMap((id) => PLACED_EDGE_3D[id] as V[]);
const dist = (a: V, b: V): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const length = (p: readonly V[]): number => p.reduce((s, a, i) => (i ? s + dist(a, p[i - 1]!) : 0), 0);
/** The nearest point of a polyline to p: its distance and its arc length from the start. */
function nearest(poly: readonly V[], p: V): { d: number; s: number } {
  let best = { d: Infinity, s: 0 }, run = 0;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[i - 1]!, c = poly[i]!, seg = dist(a, c), l2 = seg * seg;
    const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * (c[0] - a[0]) + (p[1] - a[1]) * (c[1] - a[1]) + (p[2] - a[2]) * (c[2] - a[2])) / l2)) : 0;
    const d = dist(p, [a[0] + t * (c[0] - a[0]), a[1] + t * (c[1] - a[1]), a[2] + t * (c[2] - a[2])]);
    if (d < best.d) best = { d, s: run + t * seg };
    run += seg;
  }
  return best;
}

test('the drawn IMV is the frozen one up to its colic stretch and takes a new end only', () => {
  const frozen = PLACED_COURSES['imv']!;
  assert.deepEqual(IMV_DRAWN.slice(0, 6), frozen.slice(0, 6), 'the lower course (the colic veins, the rectal take-off) is the frozen one');
  assert.equal(DRAWN_COURSES['imv'], IMV_DRAWN);
  assert.notDeepEqual(IMV_DRAWN.slice(-1), frozen.slice(-1), 'the end is new');
});

test('the IMV ends on the splenic vein in its medial part, near the confluence, not beside the kidney', () => {
  const sv = course('sv'), imv = course('imv'), end = imv[imv.length - 1]!, hit = nearest(sv, end), share = hit.s / length(sv);
  assert.ok(hit.d < 0.01, `the end is on the splenic vein's own course (${hit.d.toFixed(4)} off)`);
  assert.ok(share > 0.7 && share < 0.82, `the join is ${(share * 100).toFixed(0)} % of the way from the spleen (the frozen one was 58 %)`);
  // (the splenic vein's proximal piece is the stretch from the join to the confluence)
  const prox = (WHOLE_PIECES as Record<string, string[]>)['sv']!.at(-1)!;
  assert.ok(length(PLACED_EDGE_3D[prox] as V[]) / length(sv) < 0.3, 'the confluence stretch of the splenic vein is under 30 % of its length');
});

test('it arrives along the splenic vein\'s flow at an acute angle, never head-on or backwards', () => {
  const sv = course('sv'), imv = course('imv'), n = imv.length, a = imv[n - 1 - 12]!, b = imv[n - 1]!;
  const h: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], hit = nearest(sv, b);
  let run = 0, i = 1; for (; i < sv.length; i++) { run += dist(sv[i]!, sv[i - 1]!); if (run >= hit.s) break; }
  const hi = sv[Math.min(i + 6, sv.length - 1)]!, lo = sv[Math.max(i - 6, 0)]!;
  const f: V = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
  const cos = (h[0] * f[0] + h[1] * f[1] + h[2] * f[2]) / (Math.hypot(...h) * Math.hypot(...f));
  assert.ok(cos > 0.5, `the angle between the IMV's last heading and the splenic vein's flow is ${(Math.acos(cos) * 180 / Math.PI).toFixed(0)} degrees, under 60`);
});
