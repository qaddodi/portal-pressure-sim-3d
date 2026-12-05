// The HVPG catheter (and every catheter on a route) turns smoothly from one ring to the next (owner, 28 Nov 2026: "the HVPG catheter kinks at the joint, should be smooth, no acute angles").
// Root cause: `limitBend` measured a bend over a window of about 6.7 shaft radii (bendWindow: a third of the least radius, never under three samples), and the tube is drawn in rings only about ONE shaft
// radius apart, so a turn of 33 degrees between two rings (a radius of 3 shaft radii) read as 12 radii and passed (tests/device-bends.test.ts walks the same coarse window). route3d.ts now measures over
// BEND_WINDOW_RC shaft radii, the ring gap. This test bounds the angle between consecutive ring chords itself, for every route, at rest and with the hepatic veins drawn narrower than built.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { setOrganData } from '../src/scene/organs/meshes.ts';
import { route3d } from '../src/scene/procedures/route3d.ts';
import { ROUTE_KINDS } from '../src/scene/procedures/route.ts';
import { NETWORK_BY_ID } from '../src/scene/vessels/network.ts';
import { indexOf } from '../src/engine/vessel-data.ts';
import { NETWORK, RUN_ONS } from '../src/scene/vessels/network.ts';
import { REST, bodyTubularOf, coursesOf, type ShapeState } from '../src/scene/vessels/shape.ts';
import { MIN_BEND_RADIUS, buildTubes } from '../src/scene/vessels/tubes.ts';
import { joinSwell } from '../src/scene/vessels/smooth-joins.ts';
import { setSmoothJoins } from '../src/scene/vessels/join-mode.ts';
import { widthSwell } from '../src/scene/vessels/live-width.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { frameFor } from './b3-frames.ts';
import { budgets } from './budgets.ts';

const file = readFileSync(new URL('../public/anatomy/organs.bin', import.meta.url));
setOrganData(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

/** The most the shaft may turn between two rings (degrees), as proc-catheter.ts lays them (a ring every 2.4 route units, about one shaft radius): the HVPG catheter, and every other route. */
const HVPG_MAX = budgets(import.meta.url).HVPG_MAX;
const ANY_MAX = budgets(import.meta.url).ANY_MAX;

/** The turn between consecutive ring chords along the way the shaft is drawn, as the catheter builds its rings. */
function ringTurns(kind: string, hepaticD: number | null): { worst: number; at: number; of: number } {
  const r3 = route3d(kind)!, r = r3.route;
  const D = new Array<number>(200).fill(NaN);
  if (hepaticD != null) for (const id of r.ids) { const v = NETWORK_BY_ID.get(id)!; D[indexOf(v.lensId)] = /RHV|HV|PVH|SIN/.test(id) ? hepaticD : v.baseD; }
  r3.setLive(hepaticD == null ? null : D);
  const nS = Math.max(24, Math.ceil(r.total / 2.4)), P: Vector3[] = [];
  for (let i = 0; i < nS; i++) P.push(r3.point((r.total * i) / (nS - 1), new Vector3()));
  let worst = 0, at = 0;
  for (let i = 1; i < nS - 1; i++) {
    const th = (P[i]!.clone().sub(P[i - 1]!).angleTo(P[i + 1]!.clone().sub(P[i]!)) * 180) / Math.PI;
    if (th > worst) { worst = th; at = i; }
  }
  return { worst, at, of: nS };
}

for (const hepaticD of [null, 8, 5, 3]) {
  test(`no catheter turns sharply between two rings (${hepaticD == null ? 'veins as built' : `hepatic veins at ${hepaticD} mm`})`, () => {
    for (const kind of ROUTE_KINDS) {
      const t = ringTurns(kind, hepaticD), max = kind === 'hvpg' ? HVPG_MAX : ANY_MAX;
      assert.ok(t.worst <= max, `the ${kind} catheter turns ${t.worst.toFixed(1)} degrees between rings ${t.at} and ${t.at + 1} of ${t.of}; the most is ${max}`);
    }
  });
}

test('the cava and the hepatic vein both narrowed (a collapsed cava) leave no elbow in the HVPG catheter either', () => {
  const r3 = route3d('hvpg')!;
  r3.setLive(new Array<number>(200).fill(5));
  const r = r3.route, nS = Math.max(24, Math.ceil(r.total / 2.4)), P: Vector3[] = [];
  for (let i = 0; i < nS; i++) P.push(r3.point((r.total * i) / (nS - 1), new Vector3()));
  let worst = 0;
  for (let i = 1; i < nS - 1; i++) worst = Math.max(worst, (P[i]!.clone().sub(P[i - 1]!).angleTo(P[i + 1]!.clone().sub(P[i]!)) * 180) / Math.PI);
  assert.ok(worst <= 45, `turns ${worst.toFixed(1)} degrees between two rings`);
});


// ---- every tube: the one measure -------------------------------------------------------------------------------------------------------------------------------

/** The most a tube may turn between two neighbouring rings (degrees): the HVPG catheter's own bound, for every tube you can see. */
const TURN_MAX = budgets(import.meta.url).TURN_MAX;
/** A width STEP is a change of a third of the width or more between two neighbouring rings (STEP_REL) that is also steep: the wall leaning more than 30 degrees off the axis over the distance between the rings (STEP_LEAN, tan 30).
 *  Either alone is no step: a free tip that narrows to a point over one long ring changes its width wholly but gently, and a bead's flank is steep but changes the width by a fifth or less in a ring. */
const STEP_REL = 0.3, STEP_LEAN = Math.tan((30 * Math.PI) / 180);
/** How far over the step bound a ring pair is: 1 is at the bound, above 1 is a step (the lesser of its two shares). */
const stepOf = (r0: number, r1: number, chord: number): number => (chord < 1e-9 || !(r0 + r1 > 0) ? 0 : Math.min((Math.abs(r1 - r0) / ((r0 + r1) / 2)) / STEP_REL, (Math.abs(r1 - r0) / chord) / STEP_LEAN));

/** The one measure: the worst turn between two neighbouring ring chords (degrees, the first and last four rings left out as they lie inside the junctions they end on) and the worst wall lean. */
function tubeSmoothness(centres: readonly Vector3[], radii: readonly number[], hidden: { first: number; last: number } = { first: 0, last: 0 }): { turn: number; turnAt: number; slope: number; slopeAt: number } {
  const n = centres.length;
  let turn = 0, turnAt = -1, slope = 0, slopeAt = -1;
  // (the stretch at an end that lies inside the vein or trunk it is sewn or buried into is out of sight, `hidden` long at each end, scene units: its narrowing is the host's)
  const arc = [0];
  for (let k = 1; k < n; k++) arc.push(arc[k - 1]! + centres[k]!.distanceTo(centres[k - 1]!));
  const total = arc[n - 1]!;
  for (let k = 4; k <= n - 5; k++) {
    const a = centres[k]!.clone().sub(centres[k - 1]!), b = centres[k + 1]!.clone().sub(centres[k]!);
    if (a.lengthSq() < 1e-16 || b.lengthSq() < 1e-16) continue;   // (a doubled ring has no direction)
    const th = (a.angleTo(b) * 180) / Math.PI;
    if (th > turn) { turn = th; turnAt = k; }
  }
  for (let k = 1; k < n; k++) {
    if (arc[k]! <= hidden.first || arc[k - 1]! >= total - hidden.last || arc[k]! > total - hidden.last && arc[k - 1]! >= total - hidden.last) continue;
    if (arc[k - 1]! < hidden.first || arc[k]! > total - hidden.last) continue;   // (a pair that reaches into the hidden stretch is judged by the part that is seen: the next pair)
    const sl = stepOf(radii[k - 1]!, radii[k]!, centres[k]!.distanceTo(centres[k - 1]!));
    if (sl > slope) { slope = sl; slopeAt = k; }
  }
  return { turn, turnAt, slope, slopeAt };
}

interface Built { id: string; course: number; centres: Vector3[]; radii: number[]; radius: number; hidden: { first: number; last: number } }
/** Every course of every vessel as the scene builds it in `state`: the ring centres and the radius at each ring (buildTubes' own `rk`). */
function builtTubes(state: ShapeState): Built[] {
  const out: Built[] = [];
  for (const v of NETWORK) {
    if (!v.plan) continue;
    const courses = coursesOf(v, state), tub = bodyTubularOf(v), b = buildTubes(courses, courses.map((_, i) => tub[i] ?? tub[0]!), v.radius || 1);
    const P = b.geometry.getAttribute('position'), RK = b.geometry.getAttribute('rk');
    b.runs.forEach((run, ci) => {
      const stride = run.radial + 1, centres: Vector3[] = [], radii: number[] = [], c = courses[ci]!;
      for (let k = 0; k <= run.tubular; k++) {
        const m = new Vector3();
        for (let j = 0; j < run.radial; j++) m.add(new Vector3(P.getX(run.tubeStart + k * stride + j), P.getY(run.tubeStart + k * stride + j), P.getZ(run.tubeStart + k * stride + j)));
        centres.push(m.divideScalar(run.radial)); radii.push(RK.getX(run.tubeStart + k * stride) * (v.radius || 1));
      }
      // (a shunt's or a collateral's end that is sewn into its host's wall, and an end buried in a trunk, narrows inside that wall, where it is not seen: that last ring pair is the host's, not the tube's)
      // (a buried end eases back to its own width by `d1`; a sewn end narrows inside its host's wall, 0.6 of the host's radius, and its collar melts over the span after it: all out of sight under the host)
      const hide = (e: 0 | 1): number => Math.max(c.clamp?.[e]?.d1 ?? 0, c.sewn?.[e] ? 0.6 * c.sewn[e]!.hostR : 0, c.flare?.[e] ? c.flare[e]!.wall : 0);
      out.push({ id: v.id, course: ci, centres, radii, radius: c.radius, hidden: { first: hide(0), last: hide(1) } });
    });
  }
  return out;
}

/** The shape states the talks put the network in: at rest, the varix at its smallest and its fullest, thickened by pressure, beaded, banded once and to the end, the collaterals not yet recruited, the vessels wobbling. */
const STATES: [string, ShapeState][] = [
  ['rest', REST], ['small varix', { ...REST, spr: 0.55 }], ['pressure', { ...REST, prs: 1 }], ['beaded', { ...REST, bead: 0.35 }], ['beaded under pressure', { ...REST, bead: 0.35, prs: 1 }],
  ['banded twice', { ...REST, bands: 2 }], ['banded four times', { ...REST, bands: 4, bead: 0.35 }], ['collaterals not recruited', { ...REST, rec: 0 }], ['wobbling', { ...REST, wig: 1 }],
];
/** Turns still over TURN_MAX that are known and named (a ratchet: it only shrinks). EPI_ILI c0 has 141 points on 25 rings, 16.27 degrees at its worst (ringsForBends would add rings: its radius is over MIN_BEND_RADIUS).
 *  The cause is proved: it is an arm of a junction skin, whose seam rings lie where the tube's rings do (tubes.ts, "BUILT BUT NOT WIRED":
 *  more rings on them moves the skin's mesh, 15 skin tests); the strands, which no skin is meshed on, were given their rings on 28 Nov (shape.ts bodyTubularOf). */
const KNOWN_TURNS = new Set(['EPI_ILI c0']);

test('every vessel, collateral, shunt and varix strand, in every shape the talks put it in: no turn over 16 degrees between two rings, and no width step', () => {
  setSmoothJoins(true);
  const turns: string[] = [], steps: string[] = [], seen = new Set<string>();
  let tubes = 0;
  for (const [name, state] of STATES) {
    for (const t of builtTubes(state)) {
      tubes++;
      const m = tubeSmoothness(t.centres, t.radii, t.hidden), key = `${t.id} c${t.course}`;
      if (t.radius >= MIN_BEND_RADIUS && m.turn > TURN_MAX) { if (KNOWN_TURNS.has(key)) seen.add(key); else turns.push(`${key} (${name}): ${m.turn.toFixed(1)} degrees at ring ${m.turnAt} of ${t.centres.length - 1}`); }
      if (m.slope > 1) steps.push(`${key} (${name}): the width steps ${(m.slope).toFixed(2)} times the bound in one ring, at ring ${m.slopeAt} of ${t.centres.length - 1} (radius ${t.radii[m.slopeAt - 1]!.toFixed(4)} to ${t.radii[m.slopeAt]!.toFixed(4)})`);
    }
  }
  assert.ok(tubes > 500, `tubes measured: ${tubes}`);
  assert.deepEqual(turns, [], 'a tube turns sharply between two rings');
  assert.deepEqual(steps, [], 'a tube steps in width between two rings');
  assert.deepEqual([...KNOWN_TURNS].filter((k) => !seen.has(k)), [], 'a known turn is gone: take it off the list');
});

test('the engine\'s own widths, the twenty patients: the two vessels of every run-on join are drawn at one width at the join, and the width never steps along a vessel as it eases to its mate', async () => {
  setSmoothJoins(true);
  const tubes = new Map<string, Built>(), byId = new Map(NETWORK.map((v) => [v.id, v]));
  // (a collateral drawn by its strands has no tube of its own: its trunk course is built at no width)
  for (const t of builtTubes(REST)) if (t.course === 0 && t.radius > 0) tubes.set(t.id, t);
  const worst = { gap: 0, at: '', slope: 0, slopeAt: '' };
  let joins = 0;
  for (const preset of (UI.presets as readonly { id: string }[]).map((p) => p.id)) {
    const D = (await frameFor(preset)).frame.D as ArrayLike<number>;
    const swell = (id: string): number => { const v = byId.get(id)!; return widthSwell(v.widthKind, v.baseD, D[indexOf(v.lensId)]); };
    // the width a vessel is DRAWN at, ring by ring: its built width times its live swell, eased toward the mean with the vessel it carries on into over the last 30 % (the vertex shader's rule)
    const drawn = (id: string, ends: { end: 0 | 1; mate: string }[]): number[] => {
      const t = tubes.get(id)!, own = swell(id), n = t.radii.length;
      return t.radii.map((r, k) => {
        const u = k / (n - 1);
        let s = own;
        for (const e of ends) s += (joinSwell(own, swell(e.mate), u, e.end) - own);
        return r * s;
      });
    };
    const ends = new Map<string, { end: 0 | 1; mate: string }[]>();
    for (const r of RUN_ONS) {
      if (!tubes.has(r.a) || !tubes.has(r.b)) continue;
      (ends.get(r.a) ?? ends.set(r.a, []).get(r.a)!).push({ end: r.ia as 0 | 1, mate: r.b });
      (ends.get(r.b) ?? ends.set(r.b, []).get(r.b)!).push({ end: r.ib as 0 | 1, mate: r.a });
    }
    for (const r of RUN_ONS) {
      if (!tubes.has(r.a) || !tubes.has(r.b)) continue;
      const ra = drawn(r.a, ends.get(r.a)!), rb = drawn(r.b, ends.get(r.b)!);
      const a = ra[r.ia ? ra.length - 1 : 0]!, b = rb[r.ib ? rb.length - 1 : 0]!;
      joins++;
      const gap = Math.abs(a - b) / Math.max(a, b);
      if (gap > worst.gap) { worst.gap = gap; worst.at = `${preset}: ${r.a} (end ${r.ia}) ${a.toFixed(4)} against ${r.b} (end ${r.ib}) ${b.toFixed(4)}`; }
    }
    for (const [id, e] of ends) {
      const t = tubes.get(id)!, rad = drawn(id, e), m = tubeSmoothness(t.centres, rad, t.hidden);
      if (m.slope > worst.slope) { worst.slope = m.slope; worst.slopeAt = `${preset}: ${id} ring ${m.slopeAt} of ${rad.length - 1}, ${rad[m.slopeAt - 1]!.toFixed(4)} to ${rad[m.slopeAt]!.toFixed(4)}`; }
    }
  }
  assert.ok(joins > 500, `run-on joins measured: ${joins}`);
  assert.ok(worst.gap < 0.02, `a run-on join is drawn at two widths: ${worst.at}`);
  assert.ok(worst.slope <= 1, `a vessel steps in width as the engine's widths ease it into its mate: ${worst.slopeAt}, ${worst.slope.toFixed(2)} times the bound`);
});
