// A vein divided at surgery (stage-geo.js divideLen, suture-marks.js stumpCentre / clearArc): the Warren shunt divides the splenic vein, a portocaval shunt the portal trunk at the confluence,
// and the Warren operation also cuts and ties the coronary (left gastric) vein where it joins the portal trunk (Mohammad, 5 Dec: option A, "cut and tie", the splenic stump's own drawing).
// A vein is cut at EITHER end (`end`: 0 its start, 1 its far end; every length below is measured from that end). The vein's cut stretch is not drawn, so the shunt and the tied-off stump stand
// apart with a clear gap, the stump ending round and narrowing a little at its tie. The stretch opens and
// closes with the shunt's drawing on and off (nothing pops); a side-to-side portocaval shunt keeps the trunk whole. Pure: lengths in the figure's units.
import { EDGE_PATH_PLANE } from '../anatomy/source.ts';
import { NETWORK_BY_ID } from './network.ts';
import { firstPiece, piecesOf } from '../procedures/kit/part-names.js';
import { UNITS_PER_SCENE } from '../figure-frame.ts';
import { PINCH_K, PINCH_W } from './glsl-shared.ts';

/** The portal trunk's first stretch, at the confluence (the trunk is cut where the coronary vein joins it). */
export const PV_START: string = firstPiece('PV_TRUNK') as string;
/** One divided vein: [the shunt whose drawing opens the cut, the vein, the end it is cut at (0 its start, 1 its far end), the vessels the cut must clear (default: the shunt)]. */
export type Divided = readonly [shunt: string, vein: string, end: 0 | 1, clear?: readonly string[]];
/** Every divided vein (original LIGATED, and the coronary vein a Warren shunt ties: engine topology.js tiedOff). The coronary vein is cut at its far end, where it joins the portal trunk
 *  (the junction PVT_L, between the trunk's two pieces), and the cut clears the trunk there. */
export const DIVIDED: readonly Divided[] = [
  ['S_DSR', 'SV_MID', 0],
  ['S_PC', PV_START, 0],
  ['S_DSR', 'LGV_CONF', 1, piecesOf('PV_TRUNK') as string[]],
];
/** The entry of a divided vein, by its shunt and vein. */
export const dividedOf = (shunt: string, vein: string): Divided | undefined => DIVIDED.find(([s, v]) => s === shunt && v === vein);
/** Whether the shunt divides the vein whenever it is drawn at all: every divided vein but the portal trunk, which a side-to-side portocaval shunt keeps whole (stumpOf `keepWhole`).
 *  A divided vein's cut end and such a shunt are then never drawn whole together (skin/cuts.ts neverTogether, skin-set.ts: the distal splenorenal shunt runs straight on from the
 *  splenic vein along the stretch it divides; owner's pick, 11 Dec). */
export const certainlyDivided = (shunt: string, vein: string): boolean => !!dividedOf(shunt, vein) && vein !== PV_START;
/** The end a divided vein is cut at (0 when it is not divided: its start). */
export const cutEndOf = (shunt: string, vein: string): 0 | 1 => dividedOf(shunt, vein)?.[2] ?? 0;
/** The tie's pinch (suture-marks.js PINCH_K, PINCH_W) and where the tie sits on a stump cut `cut` long on a vein `len` long (stumpCentre). */
export { PINCH_K, PINCH_W };
export const stumpCentre = (cut: number, len: number): number => Math.min(cut + 5, len * 0.6) + 4;
const WALL = 1;   // (the original wallPx: the outline's width on each side of a vessel)

type Pt = readonly [number, number];
const distToLine = (cur: readonly Pt[], x: number, y: number): number => {
  let m = Infinity;
  for (let i = 1; i < cur.length; i++) {
    const [ax, ay] = cur[i - 1]!, [bx, by] = cur[i]!, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    m = Math.min(m, Math.hypot(x - (ax + t * dx), y - (ay + t * dy)));
  }
  return m;
};
/** How far along `vcur` (from its first point) the vein still lies within `need` of the shunt's course (suture-marks.js clearArc): the stretch the cut must clear. */
export function clearArc(vcur: readonly Pt[], scur: readonly Pt[], need: number): number {
  let s = 0, last = 0;
  for (let i = 0; i < vcur.length; i++) {
    if (i) s += Math.hypot(vcur[i]![0] - vcur[i - 1]![0], vcur[i]![1] - vcur[i - 1]![1]);
    if (distToLine(scur, vcur[i]![0], vcur[i]![1]) < need) last = s;
  }
  return last;
}
const lengthOf = (c: readonly Pt[]): number => { let s = 0; for (let i = 1; i < c.length; i++) s += Math.hypot(c[i]![0] - c[i - 1]![0], c[i]![1] - c[i - 1]![1]); return s; };

export interface Divide {
  /** the divided stretch, figure units, whole */
  cut: number;
  /** the tie's place from the vein's start */
  tie: number;
  /** the stump's round end: a quarter circle over one radius from the cut */
  cap: number;
}
const memo = new Map<string, Divide | null>();
/** The cut a vein takes when its shunt is wholly drawn: as long as the vein is wide (2.2 widths and the outline), and at least the stretch where it still lies against what it is cut from (the
 *  shunt, or the
 *  entry's `clear` vessels: original: but never over 4.8 widths or 0.45 of the vein). Both lengths are measured from the cut end (`end`), so a vein cut at its far end reads its course backwards. */
export function divideOf(shunt: string, vein: string): Divide | null {
  const key = `${shunt}/${vein}`;
  if (memo.has(key)) return memo.get(key)!;
  const e = dividedOf(shunt, vein), clearIds = e?.[3] ?? [shunt];
  const v = NETWORK_BY_ID.get(vein), x = NETWORK_BY_ID.get(shunt), a0 = EDGE_PATH_PLANE[vein] as readonly Pt[] | undefined;
  const a = a0 && e?.[2] === 1 ? [...a0].reverse() : a0;
  const others = clearIds.map((id) => ({ v: NETWORK_BY_ID.get(id), c: EDGE_PATH_PLANE[id] as readonly Pt[] | undefined }));
  let out: Divide | null = null;
  if (v && x && a && others.every((o) => o.v && o.c)) {
    const vw = 2 * v.radius * UNITS_PER_SCENE, len = lengthOf(a);
    const clearOf = (o: (typeof others)[number]): number => clearArc(a, o.c!, (vw + 2 * o.v!.radius * UNITS_PER_SCENE) / 2 + 2 * WALL + 0.35 * vw);
    const clear = Math.min(Math.max(...others.map(clearOf)), vw * 4.8, len * 0.45);
    const cut = Math.max(vw * 2.2 + 2 * WALL, clear);
    // the tie sits on the stump's straight wall, never on its round end (the end is a quarter circle over one radius from the cut, and the pinch is PINCH_W wide each side of the tie: the portal trunk's 0.6-of-its-length clamp put the tie 6.7 units past a 7.8 cap, so the pale
    // turns of the tie crossed the cap, 23 Nov): at least the cap, and the pinch's two widths, past the cut, and still inside the vein
    out = { cut, tie: Math.min(len - vw / 2, Math.max(stumpCentre(cut, len), cut + vw / 2 + 2 * PINCH_W)), cap: vw / 2 };
  }
  memo.set(key, out);
  return out;
}
// (a divided vein's stump stretch is built with dense rings, the rest of it at the usual spacing: shape.ts denseRingsOf, tubes.ts `dense`)
/** What the shader gets for one divided vein: the cut and the tie in units from the cut end, the pinch share and that end (0 the start, 1 the far end); `amount` is the shunt's drawing (0..1),
 *  `keepWhole` a side-to-side portocaval shunt. */
export function stumpOf(shunt: string, vein: string, amount: number, keepWhole: boolean): [number, number, number, 0 | 1] {
  const d = divideOf(shunt, vein), end = cutEndOf(shunt, vein);
  if (!d || keepWhole || !(amount > 0.001)) return [0, 0, 0, end];
  const k = amount * amount * (3 - 2 * amount);   // (the original easeInOut)
  return [k * d.cut, d.tie, k, end];
}

/** A stump that lies inside the tube's own stretch (every length here from the cut end: for a vein cut at its far end the "far seam" is its START's, units from the far end) (27 Nov: "the
 *  proximal end of the splenic vein that is tied off ... not just disappear like this").
 *  The cut and the tie come from the figure's clearance, but the junction skin takes over the vein at its far seam
 *  (`seam`, units from the vein's start: skinCut.y times its length; Infinity when no skin does), and the tube is not drawn past it.
 *  On the placed arrangement the SV_MID stump's cut lay PAST that seam (cut 45.3, seam 43.1 of 63): the round end and the tie were
 *  both under the skin's cut, and the skin's open seam ring stood where the end should be, a flat disc with no tie.
 *  So the whole stump (the tie's pinch, `PINCH_W` each side of it, lies past the round end) is brought back to end one unit before the seam:
 *  the cut moves toward the vein's start by what it overran and the tie with it, and a stump that already fits is left as it is.
 *  Given the stump's round end (`cap`, divideOf), the tie first comes toward the cut, down to where its pinch starts at the round end's foot (the cap and ONE pinch width past the cut,
 *  where it stood a width further on), and the cut moves back only by what is left: the stump drawn shorter, so the distal splenorenal shunt can run straight on from the splenic vein
 *  past its round end (owner's pick, 11 Dec, "Shorter stump, smooth run-on"; SV_MID's stump began 0.42 of the vein from SVD and begins 0.475 now). */
export function fitStump(cut: number, tie: number, seam: number, cap?: number): [number, number] {
  const end = tie + PINCH_W;
  if (!(seam < end + 1)) return [cut, tie];
  let back = end + 1 - seam, t = tie;
  if (cap != null) { const squeeze = Math.min(back, Math.max(0, tie - (cut + cap + PINCH_W))); t -= squeeze; back -= squeeze; }
  return [Math.max(0, cut - back), t - back];
}
