// The course the TIPS stent is drawn on: the shunt's own course, then the right hepatic vein's own course on to where the engine ends the stent (16 Dec
// 2026, review MESH-06, Mohammad: "extend only the stent along the hepatic vein to the cava"). The engine ends the stent at RHV_T, 0.95 of the right
// hepatic vein (JUNCTION_ROWS, hales-engine PR 68: a covered stent is placed to reach the cava); the DRAWING keeps the vein's cut where the owner
// approved it (0.529, drawn-junctions.ts DRAWN_AT), so the shunt tube ends there. Only the DEVICE goes on: from the cut, along the vein's course (the
// piece RHV_IVC) to the engine's share, lying in the vein's own lumen as vein-stent.ts does for a vein. No junction, skin or vessel changes; the shunt's
// tube, its narrowing and the Circuit's lane keep the shunt's own length (StentCourse.Ls). The one corner (the shunt enters the vein at an angle) is
// rounded where it meets, within a few thousandths of both centrelines, so the wires turn in the lumen and do not kink.
import { CatmullRomCurve3, Vector3 } from 'three';
import { JUNCTION_ROWS } from '../../../engine/hales/portal/topology.js';
import { DRAWN_AT } from '../../drawn-junctions.ts';
import { centrelineOf, type Centreline } from '../../vessels/centreline.ts';
import { NETWORK_BY_ID } from '../../vessels/network.ts';
import type { Vec3 } from '../../anatomy/vessels.ts';

export interface StentCourse {
  /** the whole path, from the portal end to the stent's far end, scene units */
  readonly curve: CatmullRomCurve3;
  /** its length */
  readonly L: number;
  /** the length of the shunt's own course, where the vein's begins (= L when the stent is not carried on) */
  readonly Ls: number;
  /** the vein's drawn lumen radius at arc length s of `curve` (scene units), or null where the shunt's own tube is the lumen */
  veinR(s: number): number | null;
  /** the vein piece the stent is carried along and the engine's end of it as a share of that piece, or null */
  readonly vein: { id: string; uEnd: number; centre: Centreline } | null;
}

/** The distance before the shunt's end from which the vein's lumen counts as well as the shunt's (the shunt tube's end is buried in the vein and tapers there). */
const ZONE = 0.06;
/** How the corner where the shunt meets the vein is rounded: a Gaussian smoothing (sigma, scene units) that fades to nothing over `WINDOW` either side. */
const SIGMA = 0.017, WINDOW = 0.08;
/** Spacing of the points the path is resampled and smoothed at. */
const STEP = 0.004;

/** The vein piece a shunt's far end is carried along and where the engine ends it, or null (no table row for this shunt, or the drawing has no cut to carry on from). */
export function carryOf(shunt: string): { vein: string; uEnd: number } | null {
  const row = JUNCTION_ROWS.find((r) => r.ends.some(([id, end]) => id === shunt && end === 'to'));
  const cut = row ? DRAWN_AT[row.node] : undefined;
  if (!row || cut === undefined || !(row.at > cut)) return null;
  // (the drawing cuts the host at `cut`: the piece past it runs from there to the host's far end, so the engine's share of the host is this share of that piece)
  const piece = [...NETWORK_BY_ID.values()].find((v) => v.host === row.host && v.from === row.node);
  if (!piece) return null;
  return { vein: piece.id, uEnd: Math.min(1, (row.at - cut) / (1 - cut)) };
}

const lerp3 = (a: Vector3, b: Vector3, t: number): Vector3 => a.clone().lerp(b, t);

/** The path for a shunt: its own course, carried on along its vein when the engine's stent end is past the drawn one. */
export function stentCourse(shunt: string, shuntPts: readonly Vec3[]): StentCourse {
  const own = new CatmullRomCurve3(shuntPts.map((p) => new Vector3(...p)), false, 'centripetal'), Ls = own.getLength();
  const carry = carryOf(shunt), centre = carry ? centrelineOf(carry.vein) : null;
  if (!carry || !centre) return { curve: own, L: Ls, Ls, veinR: () => null, vein: null };
  const lv = centre.length * carry.uEnd, end = own.getPoint(1), start = new Vector3(...centre.pointAt(0));
  // (the vein's course must begin where the shunt's ends: else this is not the junction the table means)
  if (end.distanceTo(start) > 0.02) return { curve: own, L: Ls, Ls, veinR: () => null, vein: null };
  const raw: Vector3[] = [];
  const n0 = Math.max(2, Math.ceil(Ls / STEP)), n1 = Math.max(2, Math.ceil(lv / STEP));
  for (let i = 0; i <= n0; i++) raw.push(own.getPointAt(i / n0));
  for (let i = 1; i <= n1; i++) raw.push(new Vector3(...centre.pointAt((carry.uEnd * i) / n1)));
  // round the corner: smooth the points near the join (index n0), weighted to nothing at the window's edge, so the far ends of the path are exactly the two courses'
  const w = Math.round(WINDOW / STEP), k = Math.round((3 * SIGMA) / STEP), g: number[] = [];
  for (let j = -k; j <= k; j++) g.push(Math.exp(-0.5 * ((j * STEP) / SIGMA) ** 2));
  const gs = g.reduce((a, b) => a + b, 0), out = raw.map((p) => p.clone());
  for (let i = Math.max(1, n0 - w); i <= Math.min(raw.length - 2, n0 + w); i++) {
    const m = new Vector3();
    for (let j = -k; j <= k; j++) m.addScaledVector(raw[Math.min(raw.length - 1, Math.max(0, i + j))]!, g[j + k]! / gs);
    out[i] = lerp3(raw[i]!, m, 0.5 * (1 + Math.cos((Math.PI * Math.abs(i - n0)) / (w + 1))));
  }
  const curve = new CatmullRomCurve3(out, false, 'centripetal'), L = curve.getLength();
  return {
    curve, L, Ls, vein: { id: carry.vein, uEnd: carry.uEnd, centre },
    veinR: (s) => {
      if (s < Ls - ZONE) return null;
      const u = lv > 0 ? Math.min(carry.uEnd, Math.max(0, ((s - Ls) / lv) * carry.uEnd)) : 0;
      return centre.radiusAt(u);
    },
  };
}
