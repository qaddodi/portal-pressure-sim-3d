// Every shunt's two ends lie on the veins it is named for (Mohammad, 1 Dec: "this supposed to be PV-MHV shunt ... doesn't even come close", "ALL SHUNTS").
// Root cause: a custom shunt's body course (Add shunt) was the retired 2D plate's path (data.copied.ts CUSTOM_SHUNT_PATH) at one flat depth, while the figure draws the approved 3D
// placement: its ends missed the named veins by 0.09 to 0.27 scene units (the PV to MHV shunt's hepatic end 0.139, 7 of the vein's radii). Now circuit/custom-course.ts lays it on them.
// This checks all 120 custom shunts at the Add shunt's 10 mm, and every named shunt and collateral of the figure; tests/custom-shunt-pick.test.ts checks the tube the scene builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM_EDGES } from '../src/scene/circuit/data.copied.ts';
import { BEND_R, bendR, customHost, customShuntCourse, nearestOn } from '../src/scene/circuit/custom-course.ts';
import { NETWORK, NETWORK_BY_ID, radiusOf, widthPx } from '../src/scene/vessels/network.ts';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';
import type { Vec3 } from '../src/scene/anatomy/vessels.ts';

type E = { id: string; from: string; to: string; kind: string; label?: string };
const edgeById = new Map((EDGES as E[]).map((e) => [e.id, e]));
const nameOf = (n: string): string => (NODES as { id: string; label: string }[]).find((q) => q.id === n)!.label;
const dist = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const angle = (a: Vec3, b: Vec3): number => { const l = Math.hypot(...a) * Math.hypot(...b); return (Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l)) * 180) / Math.PI; };
const arcAt = (c: readonly Vec3[], k: number): number => { let s = 0; for (let i = 1; i <= k; i++) s += dist(c[i]!, c[i - 1]!); return s; };
const radiusAt = (id: string, dmm: number): number => radiusOf(widthPx(edgeById.get(id)! as never, dmm));

test('each end of every custom shunt lies on the vein its station names, on the half of it nearer that station', () => {
  const bad: string[] = [];
  for (const [id, p, q] of CUSTOM_EDGES) {
    const c = customShuntCourse(id, radiusAt(id, 10));
    assert.ok(c, `${id} is laid`);
    for (const [k, node] of [[0, p], [1, q]] as const) {
      const host = NETWORK_BY_ID.get(c.hosts[k])!, end = c.pts[k ? c.pts.length - 1 : 0]!;
      if (host.from !== node && host.to !== node) bad.push(`${id}: ${host.id} is not at ${node}`);
      const on = nearestOn(host.pts as Vec3[], end);
      if (on.d > 1e-6) bad.push(`${id}: end ${k} lies ${on.d.toFixed(3)} off ${host.id}`);
      // (on the station's half of the vein: a shunt to the middle hepatic vein lands on that vein near its station, not anywhere along a long piece)
      const L = arcAt(host.pts as Vec3[], host.pts.length - 1), fromStation = host.from === node ? on.s : L - on.s;
      if (fromStation > L / 2 + 1e-6) bad.push(`${id}: end ${k} is ${(fromStation / L).toFixed(2)} of ${host.id} from ${node}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('the vein at each station is the one the station is named for (never the intrarenal, brachiocephalic or jejunal veins that also meet there)', () => {
  const want: Record<string, string> = {
    CONF: 'PV_TRUNK_1', PVH: 'PV_TRUNK', SMV: 'SMV_CONF', LRV: 'LRV_IVC', SVC: 'SVC_RA_1', MHV: 'MHV_IVC',
    RHV: 'RHV_IVC_1', LHV: 'LHV_IVC', RPV: 'PVH_R_2', LPV: 'PVH_L_3', LGV: 'LGV_CONF', AZY: 'AZY_SVC',
  };
  for (const [node, id] of Object.entries(want)) assert.equal(customHost(node, nameOf(node))?.v.id, id, `${node} (${nameOf(node)})`);
  // his case: the main portal vein to the middle hepatic vein shunt runs from the portal trunk to the middle hepatic vein
  assert.deepEqual(customShuntCourse('X_PVH_MHV', radiusAt('X_PVH_MHV', 10))!.hosts, ['PV_TRUNK', 'MHV_IVC']);
  assert.deepEqual(customShuntCourse('X_CONF_MHV', radiusAt('X_CONF_MHV', 10))!.hosts, ['PV_TRUNK_1', 'MHV_IVC']);
});

test('every custom shunt leaves and reaches its veins side-on, bends no tighter than 3 of its radii, and passes through no other vessel', () => {
  const bad: string[] = [];
  for (const dmm of [10]) for (const [id, p, q] of CUSTOM_EDGES) {
    const r = radiusAt(id, dmm), c = customShuntCourse(id, r)!, D = c.pts, n = D.length;
    for (let i = 2; i < n - 2; i++) { const b = bendR(D[i - 2]!, D[i]!, D[i + 2]!); if (b < BEND_R * r * 0.98) { bad.push(`${id} @${dmm}mm bends at ${(b / r).toFixed(1)} radii`); break; } }
    // (over its first and last two radii: at least 35 degrees off the vein's axis (the shortest, the left portal to the left hepatic vein, 0.13 long, opens at 39), so it never lies along its host)
    for (const k of [0, 1] as const) {
      const host = NETWORK_BY_ID.get(c.hosts[k])!, end = k ? D[n - 1]! : D[0]!, j = k ? n - 1 - Math.max(2, Math.ceil((2 * r) / 0.006)) : Math.max(2, Math.ceil((2 * r) / 0.006));
      const a = angle(sub(D[Math.min(n - 1, Math.max(0, j))]!, end), nearestOn(host.pts as Vec3[], end).dir);
      if (a < 35) bad.push(`${id} @${dmm}mm end ${k} leaves ${host.id} at ${a.toFixed(0)} degrees`);
    }
    // (wall to wall, away from its two ends: the vessels at its own stations count from twice their entry stretch)
    const at = new Set(NETWORK.filter((v) => [p, q].includes(v.from) || [p, q].includes(v.to)).map((v) => v.id));
    const L = arcAt(D, n - 1);
    let s = 0;
    for (let i = 1; i < n - 1; i++) {
      s += dist(D[i]!, D[i - 1]!);
      if (s < 0.15 || L - s < 0.15) continue;
      for (const v of NETWORK) {
        if (v.kind === 'liver' || v.pts.length < 2 || c.hosts.includes(v.id) || (at.has(v.id) && (s < 0.3 || L - s < 0.3))) continue;
        const g = nearestOn(v.pts as Vec3[], D[i]!).d - r - v.radius;
        if (g < 0) { bad.push(`${id} @${dmm}mm runs ${(-g).toFixed(3)} into ${v.id}`); i = n; break; }
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('every named shunt and collateral of the figure ends on a vein at its own stations', () => {
  const main = NETWORK.filter((v) => v.kind !== 'shunt' && v.kind !== 'collateral' && v.kind !== 'liver' && v.pts.length > 1);
  // (the one approved exception: the inferior mesenteric to rectal collateral ends in the rectum, docs/approved/anatomy-placement.md
  //  "the rectal varices into the rectum"; the iliac veins are not drawn there)
  const INTO_ORGAN = new Set(['C4:1']);
  const bad: string[] = [];
  for (const v of NETWORK.filter((x) => x.kind === 'shunt' || x.kind === 'collateral')) {
    for (const [k, node] of [[0, v.from], [1, v.to]] as const) {
      if (INTO_ORGAN.has(`${v.id}:${k}`)) continue;
      const end = (k ? v.pts[v.pts.length - 1] : v.pts[0]) as Vec3;
      const pool = main.filter((h) => h.from === node || h.to === node), hosts = pool.length ? pool : NETWORK.filter((h) => h.id !== v.id && (h.from === node || h.to === node));
      const d = Math.min(...hosts.map((h) => nearestOn(h.pts as Vec3[], end).d));
      if (!(d <= 0.5 * v.radius)) bad.push(`${v.id} end ${k} (${node}) lies ${d.toFixed(3)} from its vein`);
    }
  }
  assert.deepEqual(bad, []);
});
