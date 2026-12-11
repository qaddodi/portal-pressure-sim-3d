// Every added shunt runs from a vein to a vein, smoothly, through nothing (Mohammad, 11 Dec: "every possible shunt ... start from a vein and end in a vein without intersecting
// inside the stomach or any other organ or vein"; on his mock: "Can't have the shunt join the faded portion of the vessel").
// Root cause: the course was laid on every open (custom-course.ts) with no organs in view and ends on the half of the station's piece, faded or not: 45 of 119 crossed an organ (23 the
// stomach, 17 the heart), 29 touched a vessel, 16 wobbled four times or more, 44 ended on a faded stretch. Now the shunt router (scripts/shunt-route/shunt-router.ts) lays them all once
// (scripts/gen-shunt-courses.mjs) and the app reads the table. This checks the table is what its inputs lay, and every course in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM_EDGES } from '../src/scene/circuit/data.copied.ts';
import { BEND_R, bendR, customShuntCourse, landingAlpha, nearestOn } from '../src/scene/circuit/custom-course.ts';
import { SHUNT_COURSES_SIG } from '../src/scene/circuit/shunt-courses.generated.ts';
import { bodyGrid, buildOrganFields } from '../scripts/shunt-route/organ-field.ts';
import { CLEAR, ORGAN_GIVE, ORGAN_GRID, RouteSpace, SOLID, type RouteVessel } from '../scripts/shunt-route/shunt-router.ts';
import type { EndJob, ShuntJob } from '../scripts/shunt-route/shunt-jobs.ts';
import { hostOf } from '../src/scene/anatomy/whole-pieces.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import type { Vec3 } from '../src/scene/anatomy/vessels.ts';
import { organMeshes, shuntInputs } from '../scripts/shunt-courses-lib.mjs';
import { loadShuntCourses } from '../src/scene/circuit/custom-course.ts';

// (the added shunts' laid courses are a chunk of their own, read in behind the first picture: in before any shunt is laid here)
await loadShuntCourses();

const { jobs, vessels, sig } = (await shuntInputs()) as { jobs: ShuntJob[]; vessels: RouteVessel[]; sig: string };
// (on the field the router lays on, a centimetre grid: on a 2 cm one this check read 2 to 4 mm deeper than the router, and a course it laid clean failed here, 11 Dec)
const space = new RouteSpace(buildOrganFields(await organMeshes(), bodyGrid(ORGAN_GRID)), vessels);
const dist = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const angle = (a: Vec3, b: Vec3): number => {
  const l = Math.hypot(...a) * Math.hypot(...b);
  return (Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / l)) * 180) / Math.PI;
};
const arc = (c: readonly Vec3[]): number[] => { const s = [0]; for (let i = 1; i < c.length; i++) s.push(s[i - 1]! + dist(c[i]!, c[i - 1]!)); return s; };

test('the table is what the router lays from the organs, the vessels and their fades as they are now (run node scripts/gen-shunt-courses.mjs when they move)', () => {
  assert.equal(SHUNT_COURSES_SIG, sig);
  assert.deepEqual(CUSTOM_EDGES.map(([id]) => id).filter((id) => !customShuntCourse(id)), [], 'every added shunt has a course');
});

/** The place each end of a course was laid: of the places its job allows (its own piece first, then the rest of its whole vein), the one its end lies on. */
const endsOf = (j: ShuntJob): [EndJob, EndJob] => {
  const c = customShuntCourse(j.id)!;
  const on = (list: readonly EndJob[], p: Vec3): EndJob => list.reduce((a, b) => (nearestOn(NETWORK_BY_ID.get(b.piece)!.pts as Vec3[], p).d < nearestOn(NETWORK_BY_ID.get(a.piece)!.pts as Vec3[], p).d ? b : a));
  return [on(j.as, c.ends[0]), on(j.bs, c.ends[1])];
};

test('each end lands on its vein, on a stretch the figure draws solid', () => {
  const bad: string[] = [];
  for (const j of jobs) {
    const c = customShuntCourse(j.id)!, [ea, eb] = endsOf(j);
    for (const [k, e] of [[0, ea], [1, eb]] as const) {
      const end = c.ends[k], v = NETWORK_BY_ID.get(e.piece)!, pts = v.pts as Vec3[], on = nearestOn(pts, end), u = on.s / arc(pts).at(-1)!;
      if (c.hosts[k] !== hostOf(e.piece)) bad.push(`${j.id} end ${k}: host ${c.hosts[k]}, laid on ${e.piece}`);
      if (on.d > 3e-4) bad.push(`${j.id} end ${k} lies ${on.d.toFixed(4)} off ${v.id}`);
      if (u < e.span[0] - 0.02 || u > e.span[1] + 0.02) bad.push(`${j.id} end ${k} at ${u.toFixed(2)} of ${v.id}, solid ${e.span.map((x) => x.toFixed(2)).join(' to ')}`);
    }
    // (the opacity it fades to there is the vein's own, and never a vein's faded tip: at least SOLID of a receded vein's level)
    for (const k of [0, 1] as const) if (landingAlpha(c.hosts[k], c.ends[k]) < SOLID * 0.45 - 0.01) bad.push(`${j.id} end ${k} lands where its vein is drawn at ${landingAlpha(c.hosts[k], c.ends[k]).toFixed(2)}`);
  }
  assert.deepEqual(bad, []);
});

test('every course is smooth: no bend tighter than 3 of its radii, and it leaves and reaches each vein side-on', () => {
  const bad: string[] = [];
  for (const j of jobs) {
    const D = customShuntCourse(j.id)!.pts, n = D.length, r = j.r, [ea, eb] = endsOf(j);
    let tight = Infinity;
    for (let i = 2; i < n - 2; i++) tight = Math.min(tight, bendR(D[i - 2]!, D[i]!, D[i + 2]!) / r);
    if (tight < BEND_R * 0.98) bad.push(`${j.id} bends at ${tight.toFixed(1)} radii`);
    for (const [k, e] of [[0, ea], [1, eb]] as const) {
      const end = k ? D[n - 1]! : D[0]!, s = arc(D), want = Math.min(2 * r, s[n - 1]! / 2), i = k ? s.findIndex((x) => s[n - 1]! - x <= want) : s.findIndex((x) => x >= want);
      const a = angle(sub(D[i]!, end), nearestOn(NETWORK_BY_ID.get(e.piece)!.pts as Vec3[], end).dir);
      if (a < 35) bad.push(`${j.id} end ${k} leaves its vein at ${a.toFixed(0)} degrees`);
    }
  }
  assert.deepEqual(bad, []);
});

test('every course stays out of every organ (the liver only when an end lies in it) and off every other vessel', () => {
  const bad: string[] = [];
  for (const j of jobs) {
    const D = customShuntCourse(j.id)!.pts, s = arc(D), L = s.at(-1)!, r = j.r, [{ piece: A }, { piece: B }] = endsOf(j);
    // (an end inside the liver: on a piece that runs mostly in it, any piece its end lies on where two meet)
    const c = customShuntCourse(j.id)!, inLiver = [[j.as, c.ends[0]], [j.bs, c.ends[1]]].some(([list, p]) => (list as readonly EndJob[]).some((e) => space.intra.has(e.piece) && nearestOn(NETWORK_BY_ID.get(e.piece)!.pts as Vec3[], p as Vec3).d < 3e-4));
    const allow = new Set<string>(inLiver ? ['liver'] : []);
    const near = [space.nearIds(D[0]!), space.nearIds(D.at(-1)!)];
    let organ = { g: Infinity, id: '' }, vessel = { g: Infinity, id: '' };
    for (let i = 0; i < D.length; i++) {
      // (each end enters its vein over its first 1.6 entry stretches: there it meets that vein and what joins it there)
      const inA = s[i]! < 1.6 * (NETWORK_BY_ID.get(A)!.radius + 2.5 * r), inB = L - s[i]! < 1.6 * (NETWORK_BY_ID.get(B)!.radius + 2.5 * r);
      const o = space.organGap(D[i]!, allow);
      if (o.g < organ.g && !inA && !inB) organ = o;
      const v = space.vesselGap(D[i]!, (id) => ((inA || inB) && (space.same(id, A) || space.same(id, B))) || (inA && near[0]!.has(id)) || (inB && near[1]!.has(id)));
      if (v.g < vessel.g) vessel = v;
    }
    // (the router's own hair of give into an organ's surface, on its own field)
    if (organ.g < r - ORGAN_GIVE) bad.push(`${j.id} comes ${(organ.g - r).toFixed(3)} into the ${organ.id}`);
    if (vessel.g < r - 0.001) bad.push(`${j.id} runs ${(r - vessel.g).toFixed(3)} into ${vessel.id}`);
  }
  assert.deepEqual(bad, [], `wall to wall, at least ${CLEAR} is laid for`);
});
