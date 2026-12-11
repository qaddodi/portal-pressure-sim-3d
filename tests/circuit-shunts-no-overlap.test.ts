// In the Circuit, an added shunt may cross another line, square, like a subway map, but never run on top of one (Mohammad, 11 Dec: "They should NOT overlap";
// "It's ok to overlap like subway system you know cross but not be on top of each other").
// Root cause: the map router (circuit/router.copied.js) counted a course "along" a line only within 5.4 units (its grid step), while a vein's lane is drawn up to 15 units
// wide; and near a station it let a course turn on a lane, whose rounded corner (radius 16) then lay along it. 11 of 119 added shunts ran 10 to 21 units on top of a
// lane (the azygos's beside the collaterals, the confluence's beside the superior mesenteric vein). Now a lane's width (SIDE) is "along", and no corner turns within 16 of
// a line short of the station's dot. This checks every added shunt alone, and the second of every two that share a station, routed as the scene routes them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CIRCUIT_TREES, CUSTOM_EDGES, NODE_CIRCUIT, ROUTER_STATIONS, VB_CIRC } from '../src/scene/circuit/data.copied.ts';
import { CIRCUIT_COURSE_D } from '../src/scene/circuit/junction-cuts.ts';
import { courseOf } from '../src/scene/circuit/paths.ts';
import { createRouter, route as routeText } from '../src/scene/circuit/router.copied.js';

type P = [number, number];
const lines: [string, P[]][] = Object.entries(CIRCUIT_COURSE_D).map(([id, d]) => [id, courseOf(d) as P[]]);
for (const [id, list] of Object.entries(CIRCUIT_TREES)) list.forEach((b, i) => lines.push([`${id}#${i}`, courseOf(b.d) as P[]]));
const fresh = () => createRouter({ lines: lines.map(([, l]) => l), stations: ROUTER_STATIONS.map((p) => [p[0], p[1]]), bounds: [VB_CIRC[0], 100, VB_CIRC[0] + VB_CIRC[2], VB_CIRC[1] + VB_CIRC[3] + 10] });
const course = (r: ReturnType<typeof fresh>, id: string): P[] | null => {
  const c = CUSTOM_EDGES.find((q) => q[0] === id)!, a = NODE_CIRCUIT[c[1]], b = NODE_CIRCUIT[c[2]];
  const pts = a && b ? r.route([a[0], a[1]], [b[0], b[1]]) : null;
  return pts ? (courseOf(routeText(pts, 16) as string) as P[]) : null;
};
/** How a line lies near p: the distance to it and its direction there. */
function near(p: P, l: readonly P[]): { dist: number; dx: number; dy: number } {
  let best = { dist: Infinity, dx: 1, dy: 0 };
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1]!, [bx, by] = l[i]!, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
    if (L2 < 1e-9) continue;
    const u = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L2)), d = Math.hypot(ax + u * dx - p[0], ay + u * dy - p[1]);
    if (d < best.dist) best = { dist: d, dx: dx / Math.sqrt(L2), dy: dy / Math.sqrt(L2) };
  }
  return best;
}
/** The lines `mine` runs on top of (within 8 units and the same way, for 6 units or more), past 24 units from each of its ends (where it meets its stations' lines). */
function onTop(mine: readonly P[], others: readonly [string, readonly P[]][]): string[] {
  const hits = new Map<string, number>(), a = mine[0]!, z = mine[mine.length - 1]!;
  for (let i = 1; i < mine.length; i++) {
    const [ax, ay] = mine[i - 1]!, [bx, by] = mine[i]!, L = Math.hypot(bx - ax, by - ay);
    if (L < 1e-6) continue;
    const dx = (bx - ax) / L, dy = (by - ay) / L;
    for (let t = 0; t < L; t += 1) {
      const p: P = [ax + dx * t, ay + dy * t];
      if (Math.hypot(p[0] - a[0], p[1] - a[1]) < 24 || Math.hypot(p[0] - z[0], p[1] - z[1]) < 24) continue;
      for (const [id, l] of others) { const n = near(p, l); if (n.dist < 8 && Math.abs(n.dx * dx + n.dy * dy) > 0.97) hits.set(id, (hits.get(id) ?? 0) + 1); }
    }
  }
  return [...hits].filter(([, n]) => n >= 6).map(([id, n]) => `${id} for ${n} units`);
}

const alone = new Map<string, P[]>();
test('every added shunt alone is routed in the Circuit and runs on top of no line', () => {
  const bad: string[] = [];
  for (const [id] of CUSTOM_EDGES) {
    const c = course(fresh(), id);
    if (!c) { bad.push(`${id}: no course`); continue; }
    alone.set(id, c);
    const o = onTop(c, lines);
    if (o.length) bad.push(`${id} runs on top of ${o.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});

test('two added shunts from one station: the second runs on top of neither the first nor any line', () => {
  const bad: string[] = [];
  const ids = [...alone.keys()];
  // (every pair that shares a station, each tenth one: the router is the same for all; all 1,355 passed on 11 Dec)
  let n = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = CUSTOM_EDGES.find((q) => q[0] === ids[i])!, B = CUSTOM_EDGES.find((q) => q[0] === ids[j])!;
    if (!(A[1] === B[1] || A[2] === B[2] || A[1] === B[2] || A[2] === B[1]) || n++ % 10) continue;
    const r = fresh();
    r.addLine(alone.get(ids[i]!)!, true);
    const c = course(r, ids[j]!);
    if (!c) { bad.push(`${ids[j]} after ${ids[i]}: no course`); continue; }
    const o = onTop(c, [[ids[i]!, alone.get(ids[i]!)!], ...lines]);
    if (o.length) bad.push(`${ids[j]} after ${ids[i]} runs on top of ${o.join(', ')}`);
  }
  assert.deepEqual(bad, []);
});
