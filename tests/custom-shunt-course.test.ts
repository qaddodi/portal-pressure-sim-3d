// Every shunt's two ends lie on the veins it is named for (Mohammad, 1 Dec: "this supposed to be PV-MHV shunt ... doesn't even come close", "ALL SHUNTS").
// Root cause: a custom shunt's body course (Add shunt) was the retired 2D plate's path (data.copied.ts CUSTOM_SHUNT_PATH) at one flat depth, while the figure draws the approved 3D
// placement: its ends missed the named veins by 0.09 to 0.27 scene units (the PV to MHV shunt's hepatic end 0.139, 7 of the vein's radii). Now circuit/custom-course.ts lays it on them.
// This checks which vein each station names, and every named shunt and collateral of the figure; tests/shunt-courses.test.ts checks every added shunt's laid course
// (11 Dec: on solid vein, clear of organs and vessels, smooth), tests/custom-shunt-pick.test.ts the tube the scene builds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { customHost, customShuntCourse, nearestOn } from '../src/scene/circuit/custom-course.ts';
import { NETWORK } from '../src/scene/vessels/network.ts';
import { NODES } from '../src/engine/hales/portal/topology.js';
import type { Vec3 } from '../src/scene/anatomy/vessels.ts';
import { loadShuntCourses } from '../src/scene/circuit/custom-course.ts';

// (the added shunts' laid courses are a chunk of their own, read in behind the first picture: in before any shunt is laid here)
await loadShuntCourses();

const nameOf = (n: string): string => (NODES as { id: string; label: string }[]).find((q) => q.id === n)!.label;

test('the vein at each station is the one the station is named for (never the intrarenal, brachiocephalic or jejunal veins that also meet there)', () => {
  const want: Record<string, string> = {
    CONF: 'PV_TRUNK_1', PVH: 'PV_TRUNK', SMV: 'SMV_CONF', LRV: 'LRV_IVC', SVC: 'SVC_RA_1', MHV: 'MHV_IVC',
    RHV: 'RHV_IVC_1', LHV: 'LHV_IVC', RPV: 'PVH_R_2', LPV: 'PVH_L_3', LGV: 'LGV_CONF', AZY: 'AZY_SVC',
  };
  for (const [node, id] of Object.entries(want)) assert.equal(customHost(node, nameOf(node))?.v.id, id, `${node} (${nameOf(node)})`);
  // his case: the main portal vein to the middle hepatic vein shunt runs from the portal trunk to the middle hepatic vein (its hosts are the host veins, engine edges)
  assert.deepEqual(customShuntCourse('X_PVH_MHV')!.hosts, ['PV_TRUNK', 'MHV_IVC']);
  assert.deepEqual(customShuntCourse('X_CONF_MHV')!.hosts, ['PV_TRUNK', 'MHV_IVC']);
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
