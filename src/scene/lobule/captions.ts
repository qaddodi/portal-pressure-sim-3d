// The lobule's words, as 2D writes them (lobule-zoom-labels.js, lobule-tract-labels.js): the three zone names (Zone 1 periportal, Zone 2 midzonal, Zone 3 centrilobular, on the radius to the
// flat bottom edge, shown with the Zones layer), and the stations: the portal venule, the sinusoids and the central vein with the pressure in each, the hepatic arteriole and the bile
// ductule named, and (Lymph layer on) the hepatic lymph. This builds what the one label solver (labels/solver.ts) is given, from the plate as it stands on the canvas. Pure: no DOM, no three.js.
// Each tract name stands out along the ray from the venule through what it names (the 2D rule, lobule-tract-labels.js: spokes of one hub never cross), so the solver is given that spoke's
// side first. The zone names rank above the stations (2D places them first: a station gives way to a zone name, not the other way).
import { sinusoidUnsettled } from './model.ts';
import { MICRO_UNIT, MICRO_WIDEST, microText, type MicroAt, type MicroLens, type MicroModel } from './lens-reading.ts';
import type { Box, Dir } from '../labels/geometry.ts';
import type { Form, Item } from '../labels/solver.ts';
import { type Measure, type Run, type Vp, lobuleRun, boxSize as plainBox, nameRun, stationRuns } from '../labels/type.ts';
/** A Lobule caption's box: its runs as the Lobule sets them (lobuleRun), the stylesheet's sizes matching (lobuleTypeVars). */
const boxSize = (runs: readonly Run[], vp: Vp, measure: Measure, organ = false) => plainBox(runs.map(lobuleRun), vp, measure, organ);
import { lymphText, LYMPH_UNIT } from '../../ui/charts/fluid/lymph-day.generated.js';
import type { Course, LobuleNet, P2 } from './geometry.ts';
import { BD_K, DISC_R, HA_K, RS_N } from './widths.ts';
import { WALL_TISSUE } from './trichrome.ts';
import { UNIT_WORDS, type UnitShape } from './geometry.ts';

/** Where each zone's name stands along the radius to the flat bottom edge, in shares of the apothem (2D ZONE_Q), and the radius's direction (down, in 2D's y-down plane). */
export const ZONE_Q = [0.83, 0.51, 0.2] as const;
export const APOTHEM = 0.866;
/**
 * On a portrait phone (390 and 393 px wide are the ones the review measured) the zones' names crowd the tract's own: the middle zone,
 * whose name stands on the sinusoids between the two, ranks under every station there, so where the two compete it is Zone 2 that is left
 * out and never a station (owner W19, 27 Nov; review A-D11). Zones 1 and 3 keep their rank above the stations, as 2D has them.
 */
export const PHONE_PORTRAIT_MAX_W = 430;
export const zoneRank = (zone: number, vp: { w: number; h: number }): number => (zone === 2 && vp.w <= PHONE_PORTRAIT_MAX_W && vp.h > vp.w ? 40 : 95);
export const ZONE_WORDS: readonly (readonly [string, string])[] = [['Zone 1', 'periportal'], ['Zone 2', 'midzonal'], ['Zone 3', 'centrilobular']];

export type CapKey = 'triad' | 'sin' | 'cv' | 'ha' | 'bd' | 'lymph';
/** What a placed caption writes: the words of each form, and the reading it carries (a pressure of the model, or the lymph). */
export interface CapMeta {
  id: string; kind: 'zone' | 'station'; forms: readonly { name: string; value: boolean }[]; read: 'P1' | 'P2' | 'P3' | 'lymph' | 'O1' | 'O2' | 'O3' | null; label: string; target: string;
  /** false: the name's point wears no ring of the names' own (a unit's vein: the unit's ink rings it, unit-ink.ts) */
  ring?: false;
}

export interface CapCtx {
  /** a point of the lobule plate (its own units) on the canvas now, CSS px */
  proj(x: number, y: number): [number, number];
  /** A point already where the warped lobule's cell is (a unit's outline) to the screen, not moved again (view.ts anchorCell); proj where there is no warp. */
  projCell?(x: number, y: number): [number, number];
  vp: Vp;
  measure: Measure;
  net: Pick<LobuleNet, 'triads' | 'courses' | 'corners'>;
  /** stain: a stain is on (H&E, the Trichrome or the Reticulin): the triad's walls are drawn by tissue and the names clear them (stationR) */
  layers: { zones: boolean; lymph: boolean; stain?: boolean; /** the zones are told by the numbers 1 2 3 and their arrows (zone-marks.ts), not by names */ zonemarks?: boolean };
  /** the oxygen lens is on: each zone's name carries the saturation its colour is read from (Lobule 3, capture 52ef8e63: a slide that teaches a gradient printed no number) */
  oxygen?: boolean;
  /** the lymph reads "not established" (model.ts sinusoidUnsettled), so its box is that wide */
  lymphOff?: boolean;
  /** the tracts whose venule is shut (tract-venule.ts): the names stand with an open tract */
  shut?: ReadonlySet<number>;
  /** the slide names these station keys (they stand first) */
  must?: ReadonlySet<string>;
  /** whether a canvas point is on screen and clear of the cards (the tract the names are about is one whose venule is: 2D labels the bottom tract of what it shows) */
  inView?(x: number, y: number): boolean;
  /** every part of the lobule is unmeasured (the model has no pressures): the readings are '?' */
  hide?: boolean;
  /** a slide is on: a pressure carries its unit ("12.3 mmHg"), as every label on a slide does (2D B2, 16 Nov: "Varices 14.4" with no unit on a slide), where in free play the legend says it once */
  unit?: boolean;
  /** a pressure carries its unit: a slide is on and the lens key does not already say it (labels/unit-rule.ts); defaults to `unit` */
  pUnit?: boolean;
  /** what the three stations print, by the lens the view wears (lens-reading.ts; default the pressure) */
  lens?: MicroLens;
  /** the lobule unit whose outline the figure draws (geometry.ts units): its name and who drew it stand under it, and its own central vein and portal tract are named in place of the stations */
  lobuleUnit?: UnitShape | null;
}

const WORDS: Record<CapKey, { name: string; short: string; pri: number; tone: string; target: string }> = {
  triad: { name: 'Portal venule', short: 'Portal venule', pri: 90, tone: 'portal', target: 'lobule:triad' },
  sin: { name: 'Sinusoids', short: 'Sinusoids', pri: 80, tone: 'portal', target: 'lobule:sinusoid' },
  cv: { name: 'Central vein', short: 'Central vein', pri: 85, tone: 'hepatic', target: 'lobule:central' },
  ha: { name: 'Hepatic arteriole', short: 'Arteriole', pri: 60, tone: 'artery', target: 'lobule:arteriole' },
  bd: { name: 'Bile ductule', short: 'Bile ductule', pri: 55, tone: 'bile', target: 'lobule:ductule' },
  lymph: { name: 'Hepatic lymph', short: 'Lymph', pri: 50, tone: 'lymph', target: 'lobule:lymph' },
};
/** The courses a name stands clear of or avoids: the blood's sinusoids and cross-links, the inlets and the arteriole's twigs. */
export const LINE_KINDS: ReadonlySet<string> = new Set(['s0', 's1', 's2', 'an', 'in', 'tw']);
/** The words of a station stand at least this far from its vessel's edge, so its leader and ring always show (2D keeps a visible stretch, lobule-zoom-records.js solve: 16 px from the vessel's middle; here from its edge, over the 12 px a leader needs, so the least that always shows). */
export // the figure's names stay within about 70 px of their vessel (solver LONG_LEAD); the lobule's names reach as far as 2D's did, so the tract's names can stand on the side their vessels face
const LOBULE_REACH = 140;
const MIN_LEAD = 13;
/** The central vein's name may stand this far from the vein (px) to find a place clear of the sinusoids that run into it (on a phone the hexagon fills the width, so the nearest clear band is past its rim). */
export const CV_REACH = 300;
/** A name wholly clear of the lines is taken only this far (px) past its vessel's edge; a plate that fills the screen has none nearer, and the name then stands by its dot over the lines. */
export const CLEAR_NEAR = 100;
/** The most line crossings a lobule name is charged for (each costs 8): three, so that a box beside the dot is never dearer than a long leader. */
export const LINE_CAP = 3;
/** The widest an oxygen reading prints ("100% O₂"), so the box keeps its size as the number moves. */
export const OXY_SAMPLE = '100% O₂';
const READ: Record<CapKey, CapMeta['read']> = { triad: 'P1', sin: 'P2', cv: 'P3', ha: null, bd: null, lymph: 'lymph' };

const UNIT: Record<Dir, readonly [number, number]> = {
  E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1], NE: [Math.SQRT1_2, -Math.SQRT1_2], NW: [-Math.SQRT1_2, -Math.SQRT1_2], SE: [Math.SQRT1_2, Math.SQRT1_2], SW: [-Math.SQRT1_2, Math.SQRT1_2],
};
/** The three sides of the compass nearest a direction on the canvas (a spoke), best first. */
export function sidesToward(dx: number, dy: number): Dir[] {
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  return (Object.keys(UNIT) as Dir[]).map((d) => [d, UNIT[d][0] * ux + UNIT[d][1] * uy] as const).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 3).map((x) => x[0]);
}

type Tri2 = LobuleNet['triads'][number];
/** The tract the tract names are about: the one lowest on the canvas now (2D labels the lobule's bottom tract, where its zone names stand too).
 *  A shut venule has no portal venule to name: the lowest open tract takes the names, a shut one only when no other is in view. */
export function labelledTriad(ctx: Pick<CapCtx, 'proj' | 'net' | 'inView' | 'shut'>): number {
  const lowest = (skip: (t: Tri2) => boolean): number => {
    let best = -1, by = -Infinity;
    for (const t of ctx.net.triads) {
      if (skip(t)) continue;
      const y = ctx.proj(t.x, t.y)[1];
      if (y > by + 1e-6) { by = y; best = t.i; }
    }
    return best;
  };
  const seen = (q: P2): boolean => { const [x, y] = ctx.proj(q[0], q[1]); return !ctx.inView || ctx.inView(x, y); };
  const shut = (t: Tri2): boolean => !!ctx.shut?.has(t.i);
  // (a tract with its arteriole, ductule or lymphatic off the view or under a card has a name with no dot, "hidden" by the solver: the lowest with all four in view)
  // (a tract off screen has no names to put)
  for (const open of ctx.shut?.size ? [true, false] : [false]) for (const whole of [true, false]) {
    const at = lowest((t) => (open && shut(t)) || !seen([t.x, t.y]) || (whole && ![t.ha, t.bd, t.lv].every(seen)));
    if (at >= 0) return at;
  }
  return lowest(() => false);
}

/** The radius of what a station names, in lobule radii: the disc of an end-on vessel, the lumen of a sinusoid (2D lobule-zoom-field.js radiusAt). */
export const STATION_R: Record<CapKey, number> = { triad: DISC_R.pv, sin: RS_N, cv: DISC_R.cv, ha: DISC_R.ha, bd: DISC_R.bd, lymph: DISC_R.lv };
/** What a name and its leader must clear round a station. Under a stain the triad's walls are drawn by tissue (trichrome.ts WALL_TISSUE): the arteriole's opening as drawn (HA_K, BD_K,
 *  lobule3d.ts mouths) and its muscle coat round it, the ductule's and its ring of cells; with DISC_R alone the "Portal venule" leader ran under the arteriole's coat and its name read
 *  as the arteriole's (Mohammad, 2 Dec 2026). Gross keeps the disc as it was (the approved placement, tests/scene-lobule-captions-anchors.test.ts). */
export const stationR = (k: CapKey, stained = false): number =>
  !stained ? STATION_R[k] : k === 'ha' ? DISC_R.ha * HA_K * (1 + WALL_TISSUE.muscle.k) : k === 'bd' ? DISC_R.bd * BD_K * (1 + WALL_TISSUE.duct.k) : STATION_R[k];

/** Where a station's dot stands on the plate (its own units): the tract's venule, arteriole, ductule and lymphatic, the middle of a sinusoid of the tract's side, the centre. */
export function stationAt(net: CapCtx['net'], tri: number, k: CapKey): P2 {
  const t = net.triads[tri]!;
  if (k === 'triad') return [t.x, t.y];
  if (k === 'ha') return t.ha;
  if (k === 'bd') return t.bd;
  if (k === 'lymph') return t.lv;
  if (k === 'cv') return [0, 0];
  const c = sinCourse(net, tri);
  return c ? c.pts[Math.floor(c.pts.length / 2)]! : [t.x * 0.5, t.y * 0.5];
}

/** The sinusoid a tract's "Sinusoids" station stands on: the s1 course that leaves nearest the tract's angle,
 *  judged by the middle of its length. The pair of readings (labels/pair.ts) rings two points of this one. */
export function sinCourse(net: Pick<CapCtx['net'], 'triads' | 'courses'>, tri: number): Course | null {
  const t = net.triads[tri]!;
  let best: Course | null = null, bd = Infinity;
  for (const c of net.courses) {
    if (c.kind !== 's1' || c.pts.length < 3) continue;
    const m = c.pts[Math.floor(c.pts.length / 2)]!, d = Math.hypot(m[0] - t.x * 0.55, m[1] - t.y * 0.55);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

type Tri = { x: number; y: number }[];
/** The triad the lobule shots frame: the one nearest the corner at angle pi, (-1, 0) (shots.ts: `along = -1 + wf`). Derived, never numbered. */
export function framedTriad(triads: Tri): number {
  let best = 0, bd = Infinity;
  triads.forEach((t, i) => { const d = Math.hypot(t.x + 1, t.y); if (d < bd) { bd = d; best = i; } });
  return best;
}

const form = (text: string, w: number, h: number): Form => ({ text, w, h });

/** How the Lobule's leaders keep off the drawn vessels (UI review 4 Dec, B-07, decided: "leaders never cross vessels" holds here too, with a capped count): a clear route wins on cost, and where
 *  the dense net leaves none a leader may cross up to two lines rather than its name being dropped. */
export const LOBULE_LEADERS = { leaderLineCost: 9, leaderLineCap: 2 } as const;

/** Everything the lobule says now: the solver's items and what each writes. */
export function buildLobuleCaptions(ctx: CapCtx): { items: Item[]; meta: Map<string, CapMeta>; tri: number; keep: { id: string; x: number; y: number; r: number }[]; lines: [number, number, number, number][] } {
  const items: Item[] = [], meta = new Map<string, CapMeta>(), { vp, measure } = ctx;
  const tri = labelledTriad(ctx);
  // how big a lobule radius is on the canvas now: a vessel's disc and lumen, as the names must clear them
  const o0 = ctx.proj(0, 0), o1 = ctx.proj(1, 0), pxR = Math.hypot(o1[0] - o0[0], o1[1] - o0[1]) || 1;
  const rOf = (k: CapKey) => Math.max(2, stationR(k, !!ctx.layers.stain) * pxR);

  // ── the zone names: on the radius to the flat bottom edge, at 0.83, 0.51 and 0.20 of the apothem ──
  if (ctx.layers.zones && !ctx.layers.zonemarks) {
    ZONE_WORDS.forEach(([t, d], i) => {
      const [ax, ay] = ctx.proj(0, APOTHEM * ZONE_Q[i]!);
      const full = `${t} ${d}`, bf = boxSize([{ ...nameRun(full), size: 10.5, weight: 600 }], vp, measure), bs = boxSize([{ ...nameRun(t), size: 10.5, weight: 600 }], vp, measure);
      const id = `z:${i + 1}`;
      const forms: Form[] = [form(full, bf.w, bf.h), form(t, bs.w, bs.h)], formsM: { name: string; value: boolean }[] = [{ name: full, value: false }, { name: t, value: false }];
      // with the oxygen lens the reading stands after the name, widest form first; the plain names stay as the forms a tight room falls back to
      if (ctx.oxygen) {
        const sample = ctx.hide ? '?' : OXY_SAMPLE, mkv = (n: string): Form => { const b = boxSize(stationRuns(n, true, false, sample), vp, measure); return form(n, b.w, b.h); };
        forms.unshift(mkv(full), mkv(t)); formsM.unshift({ name: full, value: true }, { name: t, value: true });
      }
      items.push({ id, ax, ay, au: 0.5, forms, pri: zoneRank(i + 1, vp), region: true });
      meta.set(id, { id, kind: 'zone', forms: formsM, read: ctx.oxygen ? (`O${i + 1}` as 'O1' | 'O2' | 'O3') : null, label: `${t}, ${d}`, target: `lobule:zone${i + 1}` });
    });
  }

  // ── a lobule unit's words (geometry.ts units; the lobule-definitions mocks, 8 Dec 2026): the unit's name and who drew it under its outline, and its own central vein and portal tract named ──
  if (ctx.lobuleUnit) { unitCaptions(ctx, ctx.lobuleUnit, items, meta); return { items, meta, tri, keep: [], lines: [] }; }

  // ── the stations ──
  const venule = ctx.proj(ctx.net.triads[tri]!.x, ctx.net.triads[tri]!.y);
  const keys: CapKey[] = ['triad', 'sin', 'cv', 'ha', 'bd'];
  if (ctx.layers.lymph) keys.push('lymph');
  // the tract's spokes (2D tractFan): the arteriole's, the ductule's and the lymphatic's names stand out along the ray from the venule through what they name; the venule's own straight out from the
  // central vein when the lymph's is not shown, else between the arteriole's and the lymphatic's, so the four run round the tract in the order of what they name and no leader crosses another
  const cvAt = ctx.proj(0, 0);
  const unit = (dx: number, dy: number, fb: readonly [number, number]): [number, number] => { const l = Math.hypot(dx, dy); return l < 1e-6 ? [fb[0], fb[1]] : [dx / l, dy / l]; };
  const out = unit(venule[0] - cvAt[0], venule[1] - cvAt[1], [0, 1]);
  const spokeOf: Partial<Record<CapKey, [number, number]>> = {};
  for (const k of ['ha', 'bd', 'lymph'] as const) { if (k === 'lymph' && !ctx.layers.lymph) continue; const a = ctx.proj(...stationAt(ctx.net, tri, k)); spokeOf[k] = unit(a[0] - venule[0], a[1] - venule[1], out); }
  if (ctx.layers.lymph && spokeOf.lymph) { const base = spokeOf.ha ?? spokeOf.bd!; spokeOf.triad = unit(base[0] + spokeOf.lymph[0], base[1] + spokeOf.lymph[1], out); } else spokeOf.triad = out;
  const keep: { id: string; x: number; y: number; r: number }[] = [], lines: [number, number, number, number][] = [];
  // the discs of the vessels seen end-on (the tract's four, the central vein): no name stands on one, no leader runs across another's
  for (const k of ['triad', 'ha', 'bd', 'lymph', 'cv'] as const) {
    if (k === 'lymph' && !ctx.layers.lymph) continue;
    const a = ctx.proj(...stationAt(ctx.net, tri, k)); keep.push({ id: k, x: a[0], y: a[1], r: rOf(k) });
  }
  // the courses drawn under the names (sinusoids, cross-links, inlets, twigs), every sample of each: a name avoids standing across one (a soft cost in the solver), and the central vein's, where they all
  // converge, stands wholly clear of them (`clearLines`)
  for (const c of ctx.net.courses) {
    if (!LINE_KINDS.has(c.kind)) continue;
    let prev: [number, number] | null = null;
    for (let i = 0; i < c.pts.length; i++) { const q = ctx.proj(c.pts[i]![0], c.pts[i]![1]); if (prev) lines.push([prev[0], prev[1], q[0], q[1]]); prev = q; }
  }
  for (const k of keys) {
    // (a sinusoid the slide shows its reading for stands on the framed tract's side, where the slide's own callout is kept off it (callout-spot.ts):
    //  the tract the tract names are about is the lowest one in view, and when the framed tract is at the screen's edge (a phone's zoomed shot)
    //  that is another one, whose sinusoid is off the screen: the name was left out, wedge slide on an iPhone, 25 Nov)
    // (the sinusoid stands on the tract the names stand with; where that sinusoid is off the view or under a card it stands on the framed tract's instead.
    //  The sinusoid shot frames the framed tract's sinusoid, but the names' tract is the lowest one with all four names in view; none is whole there,
    //  so it fell to the lowest tract overall, whose sinusoid is off the screen, and Lobule 2's sinusoid beat named nothing, 8 Dec)
    const framed = framedTriad(ctx.net.triads);
    const sinTri = k === 'sin' && ctx.must?.has('sin') ? framed : tri;
    let at = stationAt(ctx.net, sinTri, k);
    if (k === 'sin' && sinTri !== framed && ctx.inView) { const [qx, qy] = ctx.proj(at[0], at[1]); if (!ctx.inView(qx, qy)) at = stationAt(ctx.net, framed, k); }
    const w = WORDS[k], [ax, ay] = ctx.proj(at[0], at[1]);
    const ml = ctx.lens ?? 'pressure';
    const reads = READ[k] !== null, must = !!ctx.must?.has(k), pressureSample = (ctx.pUnit ?? ctx.unit)
      ? (ml === 'oxygen' ? OXY_SAMPLE : ml === 'velocity' ? `${MICRO_WIDEST[ml]}${MICRO_UNIT[ml]}` : `${MICRO_WIDEST[ml]} ${MICRO_UNIT[ml]}`)
      : MICRO_WIDEST[ml];
    const lymphSample = ctx.lymphOff ? NOT_ESTABLISHED : ctx.unit ? `0,000 ${LYMPH_UNIT}` : '0,000';
    const sample = ctx.hide ? '?' : k === 'lymph' ? lymphSample : pressureSample;
    const mk = (name: string, v: boolean): Form => { const b = boxSize(stationRuns(name, v, false, sample), vp, measure); return form(name, b.w, b.h); };
    const formsM: { name: string; value: boolean }[] = [{ name: w.name, value: reads }];
    const forms: Form[] = [mk(w.name, reads)];
    if (w.short !== w.name) { forms.push(mk(w.short, reads)); formsM.push({ name: w.short, value: reads }); }
    // a station the slide shows its reading for (`must`) keeps only the forms that carry it: "Sinusoids" with no number is not what the slide asked for,
    // and the solver's cost took the narrower bare form over the wide one on a net this dense (Mohammad, 25 Nov, wedge slide: no 16.7 beside the WHVP card)
    const stand = reads && must;
    if (reads && !stand) { forms.push(mk(w.short, false)); formsM.push({ name: w.short, value: false }); }
    // (No form is a number alone, as 2D's: its lobule label always builds the name, long or short, `.n-long` / `.n-short` in lobule-zoom-labels.js labBuild; a name with no room is left out whole.)
    // a tract name stands out along the ray from the venule through what it names (its spoke); the others on the side their dot faces
    const spoke = spokeOf[k] ?? (k === 'cv' ? [0, 1] : [0, -1]);
    items.push({
      id: k, ax, ay, au: 0.5, forms, pri: must ? 100 : w.pri, must, dirs: sidesToward(spoke[0]!, spoke[1]!), vw: rOf(k), minLead: MIN_LEAD, looseFar: true,
      // (the vein's, venule's and sinusoid's names stand nearer their own dot than another of the three's: solver.ts `own`)
      ...(k === 'triad' || k === 'cv' || k === 'sin' ? { own: true } : {}),
      reach: LOBULE_REACH + rOf(k) + 10, lineCap: LINE_CAP,
      ...(k === 'cv' ? { clearLines: true, clearReach: rOf(k) + CLEAR_NEAR, prefer: [-out[0], -out[1]] as const } : stand ? { clearLines: true, clearReach: rOf(k) + CLEAR_NEAR } : {}),
      ...(k === 'triad' || k === 'ha' || k === 'bd' || k === 'lymph' ? { face: { cx: venule[0], cy: venule[1], ux: spoke[0]!, uy: spoke[1]! } } : {}),
    });
    meta.set(k, { id: k, kind: 'station', forms: formsM, read: READ[k], label: w.name, target: w.target });
  }
  return { items, meta, tri, keep, lines };
}

/** How far under the unit's lowest corner its name stands (lobule radii), clear of the ring on a vein there. */
export const UNIT_NAME_DROP = 0.26;
/** The unit's words: its name with who drew it (the bare name where the room is short) centred under the outline, then the central vein and the portal tract it is built round, each named
 *  on its own point with a leader, as the stations are. A vein the unit's ink already rings wears no second ring. */
function unitCaptions(ctx: CapCtx, u: UnitShape, items: Item[], meta: Map<string, CapMeta>): void {
  const { vp, measure } = ctx, w = UNIT_WORDS[u.id], proj = ctx.projCell ?? ctx.proj;
  let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of u.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const [ax, ay] = proj((x0 + x1) / 2, y1 + UNIT_NAME_DROP);
  const full = `${w.name} (${w.who})`, mk = (t: string): Form => { const b = boxSize([nameRun(t)], vp, measure); return form(t, b.w, b.h); };
  items.push({ id: 'u:name', ax, ay, au: 0.5, forms: [mk(full), mk(w.name)], pri: 100, region: true });
  meta.set('u:name', { id: 'u:name', kind: 'zone', forms: [{ name: full, value: false }, { name: w.name, value: false }], read: null, label: full, target: `lobule:unit-${u.id}` });
  const named: [string, string, readonly [number, number] | undefined][] = [['u:cv', 'Central vein', u.veins[u.veins.length - 1]], ['u:pt', 'Portal tract', u.tracts[0]]];
  const [cx, cy] = proj(u.centre[0], u.centre[1]);
  for (const [id, name, at] of named) {
    if (!at) continue;
    const [px, py] = proj(at[0], at[1]), b = boxSize([nameRun(name)], vp, measure);
    // (the name stands out from the unit's middle, beyond its point; a point AT the middle (the portal lobule's tract) takes the side away from the unit's name, up)
    const dx = px - cx, dy = py - cy, far = Math.hypot(dx, dy) > 4;
    items.push({ id, ax: px, ay: py, au: 0.5, forms: [form(name, b.w, b.h)], pri: 95, must: true, dirs: far ? sidesToward(dx, dy) : sidesToward(0, -1), minLead: MIN_LEAD, vw: 10, lineCap: LINE_CAP });
    meta.set(id, { id, kind: 'station', forms: [{ name, value: false }], read: null, label: name, target: id === 'u:cv' ? 'lobule:central' : 'lobule:triad', ring: false });
  }
}

const NOT_ESTABLISHED = 'not established';
type ReadModel = MicroModel & { lymph: number } & Parameters<typeof sinusoidUnsettled>[0];
/** The reading a station carries, as text (the model's own numbers, one place so a test reads what the layer writes). */
export function readingText(
  read: CapMeta['read'], m: ReadModel, hide: boolean, unit = false, pUnit = unit, lens: MicroLens = 'pressure', ref: ArrayLike<number> | null = null,
): string {
  if (!read) return '';
  if (hide) return '?';
  if (read === 'lymph' && sinusoidUnsettled(m)) return NOT_ESTABLISHED;
  if (read === 'lymph') return unit ? `${lymphText(m.lymph)} ${LYMPH_UNIT}` : lymphText(m.lymph);   // (a slide's label carries its unit, as the pressures beside it do: "Lymph 3,580" had a number and no unit, capture 2a54261a)
  if (read[0] === 'O') {
    // a zone's oxygen: the saturation at its end of the sinusoid (zone 1 at the portal venule, zone 3 at the central vein), the same number the lens colours it by
    const sat = m.oxy?.[Number(read[1]) - 1];
    return typeof sat === 'number' && Number.isFinite(sat) ? `${Math.round(sat * 100)}% O₂` : '—';
  }
  // (the station's reading under the lens the view wears, lens-reading.ts: the drop, the congestion, the saturation or the flow the key names; `pUnit`: it says that unit)
  return microText(read as MicroAt, lens, m, ref, pUnit);
}

/** What a reading changes about where the words may stand: only how wide each prints (its characters), never its value. A pressure that moves by a tenth between two frames must not send the words
 *  through a fade out, a new solve and a fade in (Mohammad, 20 Nov: "the labels in the lobule view are flashing"): the signature the layout is judged by holds these lengths, and the text itself is
 *  written again in place (LobuleCaptions refreshReadings). */
export function readingSig(m: ReadModel | null | undefined, unit = false, pUnit = unit, lens: MicroLens = 'pressure', ref: ArrayLike<number> | null = null): string {
  if (!m) return '-';
  return `${lens}:` + (['P1', 'P2', 'P3', 'lymph', 'O1', 'O2', 'O3'] as const).map((k) => readingText(k, m, false, unit, pUnit, lens, ref).length).join(',');
}

/** The canvas the lobule's names may use: the screen inside its safe areas from the figure's top (`top`, ui/layout/figure-top.ts), down to the foot of the room the lobule is framed in plus 8 px (2D lobule-zoom.js liveFreeInto: the room
 *  ends 8 px over --bot-occ, the dock and the view pill; its labels keep to the free space, `fr`, which ends at --bot-occ). Nothing of a name stands over the dock. */
export function lobuleLabelView(vp: { w: number; h: number; safe: { top: number; bottom: number; left: number; right: number } }, top: number, room: { y: number; h: number } | null): { x0: number; y0: number; x1: number; y1: number } {
  const bottom = vp.h - vp.safe.bottom;
  return { x0: vp.safe.left, y0: Math.max(vp.safe.top, top), x1: vp.w - vp.safe.right, y1: room && room.h > 1 ? Math.min(bottom, room.y + room.h + 8) : bottom };
}

// The zone marks of the Lobule: the numbers 1 2 3 stood in a row across the lobule with an arrow from each to the next, portal tract to central vein (Mohammad, 8 Dec 2026: option 4 of the
// Lobule 2 mocks, "4 but has to be better visible like label style outline of arrows and 1 2 3 similar to how we did the numbers on other slides").
// The numbers are the step numbers' look (docs/approved/step-markers.md: bold Inter in the text colour with the names' halo), the arrows are the labels' own line (the ink over the halo).
// This file is the pure part: where the marks stand on the plate and whether they may show. LobuleCaptions.tsx draws them.
// (Held in this file, with the DOM below, so the boot entry gains no file: tests/boot-entry.test.ts.)

/** Where each number stands on the plate, in lobule radii: along the line from the tract corner (-1, 0) to the central vein (0, 0), at the shares of the radius the zone names use (ZONE_Q: 0.83,
 *  0.51, 0.2 from the centre), and one row above that line (plate y runs down). */
export const ZONE_MARK_X = ZONE_Q.map((q) => -q) as readonly number[];
export const ZONE_MARK_Y = -0.2;
/** (`reach`: how much of the number's half size an arrow keeps clear: the digit is narrower than tall, and the row runs sideways.)
 *  The air between a number's box and the arrow that leaves or reaches it, and the arrow's head and shaft, CSS px. */
export const ZONE_ARROW = { gap: 5, head: 16, halfHead: 8.5, shaft: 4.6, shortest: 18, reach: 0.62 } as const;

export interface ZoneArrow { x0: number; y0: number; x1: number; y1: number; len: number; angle: number }
export interface ZoneMarkPlan { nums: { x: number; y: number }[]; arrows: ZoneArrow[]; half: number }

/** The marks on the screen for a projection of the plate: the three numbers' centres and the arrows between them (each shortened by the number's half size and the gap). */
export function zoneMarkPlan(proj: (x: number, y: number) => readonly [number, number], half: number): ZoneMarkPlan {
  const nums = ZONE_MARK_X.map((x) => { const [px, py] = proj(x, ZONE_MARK_Y); return { x: px, y: py }; });
  const arrows: ZoneArrow[] = [];
  for (let i = 0; i < nums.length - 1; i++) {
    const a = nums[i]!, b = nums[i + 1]!, dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, cut = half * ZONE_ARROW.reach + ZONE_ARROW.gap;
    const len = d - 2 * cut;
    arrows.push({ x0: a.x + ux * cut, y0: a.y + uy * cut, x1: b.x - ux * cut, y1: b.y - uy * cut, len, angle: Math.atan2(dy, dx) });
  }
  return { nums, arrows, half };
}

/** The marks show only whole: every number inside the view with `air` px round it, none under a card or other blocker, and room for both arrows. A view that frames only the tract (the triad) holds
 *  one number or none and shows no marks, never a lone 1. */
export function zoneMarksShown(plan: ZoneMarkPlan, view: Box, blockers: readonly Box[], air = 12): boolean {
  const h = plan.half + air;
  for (const n of plan.nums) {
    if (!(n.x - h > view.x0 && n.x + h < view.x1 && n.y - h > view.y0 && n.y + h < view.y1)) return false;
    if (blockers.some((b) => n.x + h > b.x0 && n.x - h < b.x1 && n.y + h > b.y0 && n.y - h < b.y1)) return false;
  }
  return plan.arrows.every((a) => a.len >= ZONE_ARROW.shortest);
}

// The Lobule's zone marks as DOM (zone-marks.ts holds where they stand): three bold numbers in the step numbers' look and two arrows between them in the labels' line, each wearing the labels' halo.
// Built once; a frame writes only transform and opacity (the shaft is drawn by scaleX, as the step leaders are, so nothing is laid out per frame), and the marks fade with the captions' own gate
// and ease out when a card covers one or the camera leaves the three in view, never pop.

const HEAD = ZONE_ARROW.head, HW = ZONE_ARROW.halfHead;
/** The head, tip at the origin and pointing along +x. */
const HEAD_PATH = `M0 0L${-HEAD} ${-HW}L${-HEAD * 0.78} 0L${-HEAD} ${HW}Z`;
/** How fast the marks ease toward their goal (a time constant, ms). */
const EASE_MS = 110;

interface Arrow { shaft: HTMLElement; head: HTMLElement; txS: string; txH: string }

export class ZoneMarksDom {
  private readonly nums: HTMLElement[] = [];
  private readonly arrows: Arrow[] = [];
  private readonly tx: string[] = [];
  private level = 0;
  private shown = false;
  private easing = false;
  private readonly root: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    for (let i = 0; i < 3; i++) {
      const n = document.createElement('b'); n.className = 'zm-n'; n.textContent = String(i + 1); n.setAttribute('aria-hidden', 'true');
      root.appendChild(n); this.nums.push(n); this.tx.push('');
    }
    for (let i = 0; i < 2; i++) {
      const shaft = document.createElement('i'); shaft.className = 'zm-s';
      const head = document.createElement('i'); head.className = 'zm-h';
      const w = HEAD + 8, h = 2 * HW + 8;
      head.innerHTML = `<svg width="${w}" height="${h}" viewBox="${-HEAD - 4} ${-HW - 4} ${w} ${h}" style="left:${-HEAD - 4}px;top:${-HW - 4}px" aria-hidden="true"><path d="${HEAD_PATH}"/></svg>`;
      root.appendChild(shaft); root.appendChild(head); this.arrows.push({ shaft, head, txS: '', txH: '' });
    }
  }

  /** True while the marks are still easing (the caller keeps its clock hold). */
  get busy(): boolean { return this.easing; }

  /** One frame. `plan` is where the marks stand now (null when the slide does not ask for them), `goal` how visible they should be (0 to 1: the captions' own fade, 0 when they may not show). */
  paint(dt: number, plan: ZoneMarkPlan | null, goal: number): void {
    const want = plan ? goal : 0;
    const k = 1 - Math.exp(-dt / EASE_MS);
    this.level = Math.abs(want - this.level) < 0.004 ? want : this.level + (want - this.level) * k;
    this.easing = this.level !== want;
    const on = this.level > 0.004;
    if (!on) {
      if (this.shown) { this.shown = false; for (const e of this.all()) { e.style.opacity = '0'; e.removeAttribute('data-on'); } }
      return;
    }
    if (!plan) return;
    this.shown = true;
    const op = String(Math.round(this.level * 1000) / 1000);
    plan.nums.forEach((p, i) => {
      const e = this.nums[i]!, t = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      if (this.tx[i] !== t) { this.tx[i] = t; e.style.transform = t; }
      e.style.opacity = op; e.setAttribute('data-on', '');
    });
    plan.arrows.forEach((a, i) => {
      const r = this.arrows[i]!, ang = (a.angle * 180) / Math.PI;
      const body = Math.max(0, a.len - HEAD * 0.6);
      const ts = `translate3d(${a.x0.toFixed(1)}px,${a.y0.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scaleX(${body.toFixed(2)})`;
      const th = `translate3d(${a.x1.toFixed(1)}px,${a.y1.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg)`;
      if (r.txS !== ts) { r.txS = ts; r.shaft.style.transform = ts; }
      if (r.txH !== th) { r.txH = th; r.head.style.transform = th; }
      r.shaft.style.opacity = op; r.head.style.opacity = op; r.shaft.setAttribute('data-on', ''); r.head.setAttribute('data-on', '');
    });
  }

  private all(): HTMLElement[] { return [...this.nums, ...this.arrows.flatMap((a) => [a.shaft, a.head])]; }
  /** The marks live in the caption layer's own root, which goes with the component; nothing is taken out on its own (a node that vanishes is a pop): they are only set unseen. */
  dispose(): void { for (const e of this.all()) { e.style.opacity = '0'; e.removeAttribute('data-on'); } }
}
