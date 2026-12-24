// The endoscope (eus-scope.js, whose way down is the only scope route the figure draws): in through the top of the figure, down the middle of the esophagus and through the cardia into the proximal
// stomach, a black insertion tube 12 units across with a rigid grey tip and a dark lens. Ways to work with it, one scope:
//   'scope'  to the cardia, looking (the plain endoscopy card). Banding adds nothing to it and never moves it (owner, 22 Nov 2026: "DO NOT put an extra thing on the scope with banding nor move the scope when bands apply"):
//            the bands are the varices' own (src/scene/devices/bands.ts); the scope has no ligator cap, no ring and no mode for them;
//   'eus'    the linear echoendoscope to a station in the stomach: its bending section turns the tip until the needle's line from the working channel meets the target (eusPose), the
//            ultrasound sector fans out, and the 25-gauge needle crosses the wall into the left portal vein (station 'pv') or the left hepatic vein (station 'hv').
// The route, the stations, the targets, the bend's limits and the needle's exit are copied by script; the scope travels at a steady pace and eases between places, never cutting.
import { ORDER } from '../../compositor.ts';
import { BufferAttribute, BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three';
import { builtInTone } from '../../materials/cel.ts';
import type { CelShared } from '../../materials/cel.ts';
import type { Palette } from '../../palette.ts';
import { TIER_Z, VESSEL_PLANE_Z, len3, x3, y3 } from '../../figure-frame.ts';
import { EDGE_PATH_PLANE } from '../../anatomy/source.ts';
import { centrelineOf } from '../../vessels/centreline.ts';
import { esoShift } from './eso-axis.ts';
import { xPlane, yPlane } from '../../figure-frame.ts';
import { ORGAN_MESHES } from '../../organs/meshes.ts';
import { ORGAN_Z } from '../../organs/z.ts';
import { bakeGeometry, centreAt, type CentreGrid } from '../../organs/centre-z.ts';
import {
  EUS_RETRO_ROUTE, EUS_GLUE_ROUTE, EUS_GLUE_STATION, EUS_GLUE_TARGET, EUS_ROUTE, EUS_SCOPE_R, EUS_STATIONS, EUS_TARGETS, EUS_BEND_MIN, EUS_RIGID, EUS_PORT_R, eusPose, newTip, pointOn,
} from './kit/eus-scope.js';
import { ESO_FADE_BASE, esoFadeAt } from '../../figure-frame.ts';
import type { Ring } from '../tube-rings.ts';
import { ProbePart, TubeBuf, linePart, lookOf, type PartColour, type PartStyle } from './parts.ts';
import { DEVICE_TOKENS } from '../../procedures/kit/device-tokens.ts';
import { NEEDLE_EDGE, mixHex, scopeEdge } from '../edges.ts';
import { showRings } from '../tube-rings.ts';
import { FLASHBACK_K, flashbackEnv, flashbackFront } from '../flashback.ts';
import type { ScopeMode, ScopeSite } from './state.ts';

type P2 = [number, number];
export const SCOPE_Z = TIER_Z.mid + 0.03;
/** The scope's pace down its way, figure units a second. */
export const SCOPE_SPEED = 170;
const RAD = Math.PI / 180;
const STEP = 1.2;
/** The tip's light: its radius in figure units, its centre's alpha, the disc's segments, and the time it takes to come up (ms). */
export const GLOW_R = 16, GLOW_ALPHA = 0.55, GLOW_SEGS = 24, GLOW_MS = 900;
/** The tip light goes out over this as the scope draws back (it fades with the scope's parts, never off in one frame: review A8-16). */
export const GLOW_OUT_MS = 240;
/** From rest the scope gathers its pace over this (s): it never sets off at full speed (review A8-16). */
export const SCOPE_START_S = 0.25;
/** The plain scope (the distal oesophagus view) stops this far above the cardia, figure units, so the tip is in the oesophagus a little above the gastro-oesophageal junction. */
export const SCOPE_UP = 86;   // (was 40: 20 Nov, "a bit higher looking down at the esophagus, maybe 10% higher": 10 % of the way's length from the top of the figure to the cardia, about 46 units, more)

/** The scope's way as laid: the lead-in above the figure, the esophagus, the cardia and the proximal stomach, resampled every STEP units. */
export interface ScopeWay {
  pts: P2[]; cum: number[]; total: number;
  /** the lengths along the way where the cardia ends, and the hepatic vein's station is nearest */
  cardiaD: number; hvD: number;
  /** a point and the unit direction at length d */
  at(r: ScopeWay, d: number): { p: P2; t: P2 };
}
let kept: ScopeWay | null = null, keptGlue: ScopeWay | null = null, keptRetro: ScopeWay | null = null;
export function scopeWay(): ScopeWay { return (kept ||= makeWay(EUS_ROUTE)); }
/** The way of the glue slide's scope: the esophagus, one wide turn through the cardia and on under the fundus to the station over the varix. */
export function glueScopeWay(): ScopeWay { return (keptGlue ||= makeWay(EUS_GLUE_ROUTE)); }
/** The way of the retroflexed scope (Tests > Endoscopy > Stomach): the echoendoscope's esophagus and cardia, then the descent into the body and the straight tip. retro.ts turns
 *  the bending section from its end. */
export function retroScopeWay(): ScopeWay { return (keptRetro ||= makeWay(EUS_RETRO_ROUTE)); }
export function makeWay(route: { build(B: object): void }): ScopeWay {
  const lists: { name: string; pts: P2[] }[] = [];
  route.build({ pts: (list: P2[], _id: string, _f: number, name = 'lead') => { lists.push({ name, pts: list.map((q) => [q[0], q[1]] as P2) }); } });
  const raw: P2[] = [], endOf: Record<string, number> = {};
  for (const l of lists) { for (const q of l.pts) raw.push(q); endOf[l.name] = raw.length - 1; }
  const c0 = [0];
  for (let i = 1; i < raw.length; i++) c0.push(c0[i - 1]! + Math.hypot(raw[i]![0] - raw[i - 1]![0], raw[i]![1] - raw[i - 1]![1]));
  const total = c0[c0.length - 1]!, n = Math.ceil(total / STEP) + 1, pts: P2[] = [], cum: number[] = [];
  for (let i = 0, j = 1; i < n; i++) {
    const d = (total * i) / (n - 1);
    while (j < c0.length - 1 && c0[j]! < d) j++;
    const s = c0[j]! - c0[j - 1]!, u = s > 0 ? Math.min(1, Math.max(0, (d - c0[j - 1]!) / s)) : 0;
    pts.push([raw[j - 1]![0] + (raw[j]![0] - raw[j - 1]![0]) * u, raw[j - 1]![1] + (raw[j]![1] - raw[j - 1]![1]) * u]); cum.push(d);
  }
  const lenAt = (k: number): number => c0[Math.min(k, c0.length - 1)]!;
  const near = (q: readonly number[]): number => { let best = Infinity, d = 0; pts.forEach((p, i) => { const e = Math.hypot(p[0] - q[0]!, p[1] - q[1]!); if (e < best) { best = e; d = cum[i]!; } }); return d; };
  // the way's direction at a length: over a few samples either side
  const way: ScopeWay = {
    pts, cum, total, cardiaD: lenAt(endOf.cardia ?? raw.length - 1), hvD: near(EUS_STATIONS.hv.at),
    at(r, d) {
      const x = Math.min(r.total, Math.max(0, d)), i = Math.min(r.pts.length - 2, Math.max(0, Math.floor(x / STEP))), u = Math.min(1, Math.max(0, (x - r.cum[i]!) / (r.cum[i + 1]! - r.cum[i]! || 1)));
      const a = r.pts[i]!, b = r.pts[i + 1]!, j0 = Math.max(0, i - 2), j1 = Math.min(r.pts.length - 1, i + 3), dx = r.pts[j1]![0] - r.pts[j0]![0], dy = r.pts[j1]![1] - r.pts[j0]![1], l = Math.hypot(dx, dy) || 1;
      return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], t: [dx / l, dy / l] };
    },
  };
  return way;
}

/** The way's lengths at which the esophagus's top fade is gone and whole (figure-frame.ts: plane y ESO_FADE_BASE[1] and [0]); the shaft's top fades between them. Cached per way. */
const topFades = new WeakMap<ScopeWay, [number, number]>();
/** The share of the esophagus's fade at which the shaft's top counts as seen (it claims room for labels from there). */
const SHAFT_SEEN = 0.15;
export function topFadeU(way: ScopeWay): [number, number] {
  let r = topFades.get(way);
  if (!r) {
    const at = (y: number): number => { const i = way.pts.findIndex((p) => p[1] >= y); return i < 0 ? way.total : way.cum[i]!; };
    r = [at(ESO_FADE_BASE[1]), at(ESO_FADE_BASE[0])]; topFades.set(way, r);
  }
  return r;
}
/** Where the scope comes in (owner, 4 Dec 2026: "the scope shouldn't come from off screen. Should come from the upper fade of the esophagus, that's the highest we can see the scope on the
 *  anatomy figure"): the length along its way at which the esophagus is gone. From rest the tip is laid here at once, where nothing of it shows, and advances out of the fade; on its way
 *  back it stops here, faded out, and is put away. No part of it is ever drawn above the fade (every part wears the esophagus's fade: `topK`, `wearFade`). */
export const scopeEntryD = (way: ScopeWay): number => topFadeU(way)[0];
/** How much of the scope shows at the length `s` along its way: the esophagus's own fade there (0 above it, 1 below it, a straight ramp between, as the shaft's top wears it). */
export function topK(way: ScopeWay, s: number): number { const [a, b] = topFadeU(way); return Math.min(1, Math.max(0, (s - a) / (b - a || 1))); }

/** How far down the way the scope's tip goes for a mode and a station (figure units). */
export function workD(mode: ScopeMode, station: 'pv' | 'hv', way: ScopeWay = scopeWay()): number {
  if (mode === 'glue') return way.total;
  if (mode === 'eus') return station === 'hv' ? way.hvD : way.total;
  return Math.max(0, way.cardiaD - SCOPE_UP);
}

/** The stomach organ's middle in depth (the oesophagus is part of it): the scope travels on it, inside the lumen. Baked once, when the organ file is in; until then the scope's own plane. */
let eso: CentreGrid | null | undefined;
function esoCentre(): CentreGrid | null {
  if (eso !== undefined) return eso;
  try { eso = bakeGeometry(ORGAN_MESHES.stomach!()); } catch { return null; }   // (not loaded yet: asked again at the next pose)
  return eso;
}
/** Bakes the oesophagus's middle and the way's sideways shift ahead of the first scope or band (scene/prepare.ts): baked at their first ask, 24 ms in node inside that frame. */
export function prepareEso(): void { esoCentre(); wayShift(0); }
/** The scope's depth at a scene point: the middle of the oesophagus and stomach there. */
// (The organ is drawn moved along z by ORGAN_Z (organs/z.ts), but the grid is baked from the raw mesh: the scope ran 0.06 in front of the oesophagus's real middle, so any turned view slid it off the tube
//  (owner, 20 Nov 2026: "the scope is NOT inside the esophagus"). The middle is the placed organ's: the raw middle plus the organ's own shift.)
export const scopeZ = (x: number, y: number): number => { const g = esoCentre(); return g ? centreAt(g, x, y) + (ORGAN_Z.stomach ?? 0) : SCOPE_Z; };
/** The way carried sideways onto the oesophagus the stomach mesh has (eso-axis.ts), worked out once when the organ file is in (0 until then). */
let shiftFn: ((y: number) => number) | null = null;
export function wayShift(y: number): number {
  if (!shiftFn) {
    let geo; try { geo = ORGAN_MESHES.stomach!(); } catch { return 0; }   // (not loaded yet: asked again at the next pose)
    const w = scopeWay(), eso = w.pts.filter((_, i) => w.cum[i]! <= w.cardiaD);
    shiftFn = esoShift(geo, (yy) => {
      for (let i = 1; i < eso.length; i++) {
        const a = eso[i - 1]!, b = eso[i]!, ya = y3(a[1]), yb = y3(b[1]);
        if ((yy - ya) * (yy - yb) <= 0 && ya !== yb) return x3(a[0] + ((b[0] - a[0]) * (yy - ya)) / (yb - ya));
      }
      return null;
    });
  }
  return shiftFn(y);
}
/** Whether the placed shift is known (the organ file is in). */
export function wayReady(): boolean { wayShift(0); return !!shiftFn; }
/** The scene point of a figure point on the scope's way: through the middle of the oesophagus and stomach. */
const at3 = (p: readonly number[], out: Vector3): Vector3 => { const y = y3(p[1]!), x = x3(p[0]!) + wayShift(y); return out.set(x, y, scopeZ(x, y)); };
/** A scene point back on the scope's own figure plane (the way's units, the placed shift taken off): where the pose aims. */
const onWay = (p: Vector3): P2 => [xPlane(p.x - wayShift(p.y)), yPlane(p.y)];
/** The scene point of a target in the liver (a vein the needle enters): on the vessels' plane. */
const atVessel = (p: readonly number[], out: Vector3): Vector3 => out.set(x3(p[0]!), y3(p[1]!), VESSEL_PLANE_Z);
const dir3 = (t: readonly number[], out: Vector3): Vector3 => out.set(t[0]!, -t[1]!, 0);

/** The share of a smoothstep turn done by the point `u` of the cover (the echoendoscope's aim). */
const smoothTurn = (u: number): number => u * u * (3 - 2 * u);

// THE RETROFLEXED SCOPE'S TURN (owner, 2 Dec 2026: with Tests > Endoscopy on Stomach, the scope on the figure advances through the cardia into the body and angulates back on
// itself until its lens looks up at the cardia). Pure numbers and the walk of the bending section, no GPU: scope.ts lays the tubes from them, tests/retro-way.test.ts holds them
// against the placed stomach.  The way ends with the scope straight (eus-scope.js RETRO_STRAIGHT: the bending section and the rigid tip lie straight along it). `retro`, 0
// to 1, is how far the bending section has turned toward its full angulation RETRO_DEG; the shaft stays where it is, only the cover turns, as the up-angulation of a real
// gastroscope does (owner's ruling, 2 Dec: the real, tighter turn, a bending section about 17 units in radius at its tightest: an exception to the kink bar of tests/scope-way-
// smooth.test.ts for this scope's own bending section only, which that test's way does not include).
/** The bending section's full angulation, degrees: a gastroscope's up-angulation reaches 180 to 210. */
export const RETRO_DEG = 180;
/** The curvature of the bending section runs up over the first RAMP of its length, is steady between, and runs down over the last RAMP: a real cover bends on a steady curve, not
 *  the way a smoothstep of the heading would (which peaks at one and a half times the average curvature, and so a tighter radius than the cover has). The tightest radius is then
 *  length x (1 - RAMP) / turn: 63 x 0.85 / pi = 17.0 at 180 degrees. */
export const RAMP = 0.15;
const TABLE_N = 128;
const TABLE: Float64Array = (() => {
  // curvature shape: smoothstep up over [0, RAMP], 1 between, smoothstep down over [1 - RAMP, 1]; its running integral, scaled to end at 1
  const k = (u: number): number => { const up = Math.min(1, u / RAMP), dn = Math.min(1, (1 - u) / RAMP), a = up * up * (3 - 2 * up), b = dn * dn * (3 - 2 * dn); return Math.min(a, b); };
  const t = new Float64Array(TABLE_N + 1);
  for (let i = 1; i <= TABLE_N; i++) t[i] = t[i - 1]! + 0.5 * (k((i - 1) / TABLE_N) + k(i / TABLE_N)) / TABLE_N;
  const end = t[TABLE_N]!;
  for (let i = 0; i <= TABLE_N; i++) t[i]! /= end;
  return t;
})();
/** The share of the turn done by the point `u` (0 to 1) along the cover. */
export function plateauTurn(u: number): number {
  const x = Math.min(1, Math.max(0, u)) * TABLE_N, i = Math.min(TABLE_N - 1, Math.floor(x)), f = x - i;
  return TABLE[i]! * (1 - f) + TABLE[i + 1]! * f;
}
/** The tightest radius of a cover of length `len` turned `deg` degrees (world units). */
export const tightestRadius = (len: number, deg: number): number => (len * (1 - RAMP)) / ((deg * Math.PI) / 180);

/** Walks the bending section: `n + 1` points from the way's own position and direction at `shaftEnd`, its heading turned by `phi` radians across `len` by `turn` (the share done
 *  by each point of it: a smoothstep for the echoendoscope's aim, plateauTurn for the retroflexed gastroscope). Writes xs and ys; returns the heading at the far end. */
export function bendWalk(way: ScopeWay, shaftEnd: number, len: number, phi: number, turn: (u: number) => number, n: number, xs: number[], ys: number[]): number {
  const q0 = way.at(way, shaftEnd), ds = len / n;
  let x = q0.p[0], y = q0.p[1], h = Math.atan2(q0.t[1], q0.t[0]);
  xs.length = 0; ys.length = 0; xs.push(x); ys.push(y);
  for (let i = 1; i <= n; i++) {
    const s = ds * (i - 0.5), t = way.at(way, shaftEnd + s).t;
    h = Math.atan2(t[1], t[0]) + (phi ? phi * turn(s / len) : 0);
    x += Math.cos(h) * ds; y += Math.sin(h) * ds; xs.push(x); ys.push(y);
  }
  return h;
}

/** The tip's pose with the bending section turned to `retro` (0 straight to 1 fully angulated), the tip end at `D` along the way: where the rigid tip starts and ends, and the direction it looks. */
export interface RetroPose { shaftEnd: number; phi: number; tipFrom: P2; end: P2; a1: P2; heading: number }
export function retroPose(way: ScopeWay, D: number, retro: number, bendLen: number, rigid: number, n: number, out?: RetroPose, xs: number[] = [], ys: number[] = []): RetroPose {
  const shaftEnd = D - rigid - bendLen, phi = -(Math.min(1, Math.max(0, retro)) * RETRO_DEG * Math.PI) / 180;
  const h = bendWalk(way, shaftEnd, bendLen, phi, plateauTurn, n, xs, ys), tipFrom: P2 = [xs[n]!, ys[n]!];
  const a1: P2 = [Math.cos(h), Math.sin(h)];
  const o = out ?? { shaftEnd: 0, phi: 0, tipFrom: [0, 0], end: [0, 0], a1: [0, 0], heading: 0 };
  o.shaftEnd = shaftEnd; o.phi = phi; o.tipFrom = tipFrom; o.a1 = a1; o.heading = h; o.end = [tipFrom[0] + a1[0] * rigid, tipFrom[1] + a1[1] * rigid];
  return o;
}

/** Below this the retroflexed scope's bending section counts as straight. */
const RETRO_EPS = 0.002;
/** The retroflexed scope's pace: it slows over the last RETRO_EASE-th of a second of its way to a stop (down to RETRO_PACE_MIN units a second); the bending section turns in over
 *  RETRO_IN_S seconds and back over RETRO_OUT_S. */
/** The scope's depth against the vessels (owner, 2 Dec 2026: on the Stomach site the scope is "hidden behind the varices"). Its parts are depth-tested and their depth moves by a
 *  push toward the camera (device-object.ts depthPush): in front of every vessel (the esophagus's hold, the echoendoscope's and the glue slide's ways: as they always were, no
 *  vessel hides them), and behind every one on the stomach's end of the retroflexed way, eased with how far the scope has gone (the fundal varix C2 and the shunt C5 lie behind
 *  the scope's own depth, so a plain depth test would hide nothing: the scope sinks behind the tubes). Scene units; the vessel tiers lie between -0.1 and +0.2. */
export const SCOPE_FRONT_PUSH = 0.12, SCOPE_BEHIND_PUSH = -0.3;
export const RETRO_EASE = 4, RETRO_PACE_MIN = 24, RETRO_IN_S = 1.3, RETRO_OUT_S = 0.9;
const ease01 = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const withTang = (g: BufferGeometry): BufferGeometry => { if (!g.getAttribute('tang')) g.setAttribute('tang', new Float32BufferAttribute(new Float32Array(g.getAttribute('position').count * 3), 3)); return g; };
/** The figure's hepatic-vein blue (--tr-hv) and the portal vein's (the device tokens' trPv), for the hit's rings and the manometer's ripples. */
/** The portal vein's ring colour: ONE function, so `recolour` knows it is the same colour and a glide is not restarted every frame. */
const PV_RING: PartColour = (t) => t.trPv;
const HV_RING = (_t: unknown, look: string): string => (look === 'dark' || look === 'navy' || look === 'black' ? '#5CA4F2' : '#2A78D6');
/** The needle's half width (figure units) and the bevel it comes to a point over (eus-scope.js nw0, bev; a little wider than 0.62 so a thin steel needle still reads on the figure). */
const CAP_RINGS = 8;
/** The sector's mesh: arcs (rows) of points (columns) and the apex; its alpha at the apex and at the far arc, and the share of it left at the two sides. */
export const FAN_ROWS = 4, FAN_COLS = 19, FAN_VERTS = 1 + FAN_ROWS * FAN_COLS, FAN_A0 = 0.26, FAN_A1 = 0.03, FAN_SIDE = 0.35;
const FACE_Z = new Vector3(), FACE_N = new Vector3(), FACE_A = new Vector3(), FACE_B = new Vector3();
/** The needle (owner, 20 Nov 2026: "more needle-y"): a thin bright steel shaft (half width NEEDLE_HALF), a long sharp bevel (NEEDLE_BEV units, down to NEEDLE_POINT of its width), and the
 *  catheter's sheath round its base, out of the working channel for SHEATH_LEN units at SHEATH_HALF, a matte blue-grey plastic. */
export const NEEDLE_HALF = 0.42, NEEDLE_BEV = 6.5, NEEDLE_POINT = 0.01, NEEDLE_BEV_RINGS = 10, NEEDLE_STEM_RINGS = 4;
export const NEEDLE_RINGS = NEEDLE_STEM_RINGS + NEEDLE_BEV_RINGS, SHEATH_LEN = 9, SHEATH_HALF = 0.95;
/** The share of the needle's width at `k` (0 at the bevel's start, 1 at its point): a straight cone, so the sides run in at one steady slope right to the point.
 *  (It was a smoothstep: flat at the shoulder AND flat at the end, so the last rings stayed nearly full width and the tip drew as a rounded nib;
 *  the sharpness asked for on 20 and 25 Nov 2026 never reached the point.) */
export const needleTaper = (k: number): number => 1 - (1 - NEEDLE_POINT) * Math.min(1, Math.max(0, k));
/** Where ring `i` of the needle (of NEEDLE_RINGS) lies along a needle `nU` long whose bevel is `bev` long: the stem's rings (few: it is straight) spread over the stem,
 *  the bevel's (many: the taper is where the eye looks) over the bevel, the last one on the point. */
export function needleRingAt(i: number, nU: number, bev: number): { l: number; k: number } {
  const stem = nU - bev, last = NEEDLE_RINGS - 1, first = NEEDLE_STEM_RINGS - 1;
  const l = i <= first ? (stem * i) / Math.max(1, first) : stem + (bev * (i - first)) / (last - first);
  return { l, k: bev > 0 ? Math.min(1, Math.max(0, (l - stem) / bev)) : 0 };
}
export const SCOPE_SHEATH = '#5E7186';
/** The insertion tube's depth marks (a real scope's thin white rings, a heavier one every fifth): every MARK_UNITS figure units back from the tip, half MARK_HALF wide; the bending section's fine grooves (BEND_GROOVES of them). */
export const MARK_UNITS = 30, MARK_HALF = 0.2, MARK_EVERY = 5, BEND_GROOVES = 8;
/** The metals and the cap the scope is drawn in, from the device tokens: the distal housing a polished silver (the tip's grey lifted toward white), the bending section the tube's black a little lifted with grooves a shade down, the transducer's cap a warm cream and its dark acoustic face, the needle bright steel. */
export const SCOPE_SILVER = (t: { scopeTip: string }): string => mixHex(t.scopeTip, '#FFFFFF', 0.38);
/** The plain scope's distal end: the tube's black a shade lifted, not chrome. */
export const SCOPE_DISTAL = (t: { scope: string; scopeTip: string }): string => mixHex(t.scope, t.scopeTip, 0.12);
/** The distal end as the owner's photo has it (20 Nov 2026, "the tip end should look different"): a bending section a little WIDER than the insertion tube (its rubber cover, BEND_WIDE of the tube's radius),
 *  glossy black, with soft creases where its cover wrinkles (CREASES of them, the deepest CREASE_DEPTH of the radius, bunched toward its two ends as a bent cover bunches), then the cap, the cover's width, domed. */
/** The bending section's length, figure units (about five of the slim tube's widths, as in the owner's photo). */
export const BEND_LEN = 63;   // (was 42: owner, 20 Nov 2026, marked on a shot: the cover reaches about 74 units back from the tip's end, past the 60-unit mark)
export const BEND_RINGS = 90, BEND_WIDE = 1.12, TIP_WIDE = 1.12, CREASES = 7, CREASE_DEPTH = 0.07;
export function bendRadius(u: number): number {
  const rise = Math.min(1, u / 0.08);   // (a short swell from the tube's width up to the cover's: a collar, not a step)
  const w = 1 + (BEND_WIDE - 1) * rise * rise * (3 - 2 * rise);
  // the creases: narrow soft grooves, deeper near the ends of the section
  let c = 0;
  for (let k = 0; k < CREASES; k++) { const at = 0.12 + (0.8 * k) / (CREASES - 1), d = (u - at) / 0.022, depth = CREASE_DEPTH * (0.55 + 0.45 * Math.abs(at - 0.52) / 0.4); c = Math.max(c, depth * Math.exp(-d * d)); }
  return w * (1 - c);
}
const SCOPE_SILVER_C: PartColour = (t) => SCOPE_SILVER(t), SCOPE_DISTAL_C: PartColour = (t) => SCOPE_DISTAL(t);
export const SCOPE_BEND = (t: { scope: string; scopeTip: string }): string => mixHex(t.scope, t.scopeTip, 0.08);
export const SCOPE_GROOVE = (t: { scope: string }): string => mixHex(t.scope, '#000000', 0.55);
export const SCOPE_CREAM = (t: { scopeTip: string }): string => mixHex(t.scopeTip, '#FFFFFF', 0.3);
/** The insertion tube's tone: black polymer lifted a little toward the tip's grey, a soft glossy black, never a near-black slab (owner, 20 Nov 2026: "too cartoony and too prominent"). */
export const SCOPE_TUBE = (t: { scope: string; scopeTip: string }): string => mixHex(t.scope, t.scopeTip, 0.18);
/** The scope is slimmer than its plain radius (owner's photos: a slim tube), and every tube of it is round (SCOPE_RADIAL sides, not 8 facets). */
export const SCOPE_SLIM = 0.7, SCOPE_RADIAL = 24;
export const SCOPE_NEEDLE = '#D5DAE2', SCOPE_LIGHT = '#F6EEDB', MARK_WHITE = '#F4F2EC';
/** The tip's face on a forward-viewing endoscope: the lens, two light guides and the working channel, as stubs standing this far (figure units) off the end, at offsets of the tube's radius. */
export const FACE_STUB = 0.35;
/** The rigid tip's rings, and its radius along it (0 at its start, 1 at its end): whole, then a dome over the last DOME of its length down to DOME_END of the radius. */
export const TIP_RINGS = 9, DOME = 0.3, DOME_END = 0.62;
export const tipRadius = (u: number): number => (u <= 1 - DOME ? 1 : DOME_END + (1 - DOME_END) * Math.sqrt(Math.max(0, 1 - ((u - (1 - DOME)) / DOME) ** 2)));
/** The procedure-frame fields the echoendoscope follows in EUS-PPG (proc-anim.js eusFrame): way in (u), station (tgt, 0 portal to 1 hepatic), port, elevator (aim), sector, needle, rings, reading. */
export interface EusDrive { u: number; tgt: number; aim: number; fan: number; needle: number; flash: number; read: number }

/** What the glue slide's procedure sets on the scope each frame (the `procFrame('eusglue')` record): how far in (u), the port and elevator (aim), the sector (fan) and the needle (0..1). */
export interface ScopeDrive { u: number; aim: number; fan: number; needle: number; /** the hit's window, 0..1 (0 or left out: none) */ flash?: number }

export class EndoScope {
  readonly group = new Group();
  readonly parts: ProbePart[] = [];
  private readonly bufs: TubeBuf[] = [];
  /** how far down its way the tip is, figure units; the bend's turn (0 straight to 1 aimed), the sector's, the needle's, each eased */
  d = 0; aim = 0; fan = 0; needle = 0; opacity = 1;
  private way = scopeWay(); private readonly eusWay = this.way; private readonly glueWay = glueScopeWay(); private readonly retroWay = retroScopeWay();
  /** The bending section's angulation on the retroflexed way (0 straight, 1 fully turned back on itself: retro.ts), eased; and the pose it lays (kept: no allocation in a frame). */
  retro = 0;
  private readonly rpose: RetroPose = { shaftEnd: 0, phi: 0, tipFrom: [0, 0], end: [0, 0], a1: [0, 0], heading: 0 };
  private readonly rxs: number[] = []; private readonly rys: number[] = [];
  /** how far the parked glue scope has faded out (0 whole, 1 gone) once the slide's procedure is taken off */
  private gone = 0;
  /** the glue slide's target: the varix, at its needle's point */
  private glueT: P2 = [0, 0];
  private readonly shaft: TubeBuf; private readonly bend: TubeBuf; private readonly tip: TubeBuf; private readonly lens: TubeBuf;
  private readonly needleBuf: TubeBuf; private readonly faceBuf: TubeBuf; private readonly portBuf: TubeBuf; private readonly arrayBuf: TubeBuf;
  private sheathBuf!: TubeBuf; private sheathPart!: ProbePart; private sheathLen = 0;
  private readonly lightBufs: TubeBuf[] = []; private readonly chanBuf: TubeBuf;
  private readonly parts_: { shaft: ProbePart; bend: ProbePart; tip: ProbePart; lens: ProbePart; needle: ProbePart; face: ProbePart; port: ProbePart; array: ProbePart; lights: ProbePart[]; chan: ProbePart };
  /** the shaft's rings in all (the longer of the two ways): its uv.x runs 0 to 1 over them */
  private readonly N: number;
  /** the hit's two rings and the manometer's two ripples at the target */
  /** the parts the scope's own numbers ease (see `update`), and the parts the mode switches off this frame (kept: no allocation in a frame) */
  private own: ProbePart[] | null = null; private readonly off = new Set<ProbePart>();
  private readonly rippleRings: ProbePart[] = [];
  /** the hit's flashback: the needle's own stretch filled with the station's blood (no flat ring), written with the needle in `lay` */
  private flashBuf!: TubeBuf; private flashPart!: ProbePart;
  /** where the needle is aimed, for both stations; and how far the aim has gone from the portal vein's to the hepatic vein's (0 to 1) */
  private readonly targets: [P2, P2] = [[0, 0], [0, 0]];
  private placedAimed = false; private shaftOf: ScopeWay | null = null; private shaftAt = -1;
  tgt = 0;
  /** the hit's rings (0 none to 1) and the reading (0 none, 1 portal, 2 hepatic) the last drive gave */
  flash = 0; read = 0;
  private drove = false; loopOnly = false;   // (loopOnly: the last ask was for a reading's ripples alone)
  /** The Tests card's EUS run (or a slide's) is driving the scope: the camera may follow its tip. */
  get driven(): boolean { return this.drove; }
  private readonly tgtPt: P2 = [0, 0];
  private readonly fanGeo = new BufferGeometry();
  private readonly fanMat = new MeshBasicMaterial({ transparent: true, vertexColors: true, depthTest: false, depthWrite: false, side: DoubleSide });
  private readonly fanMesh: Mesh;
  /** The soft light at the tip (owner, 20 Nov 2026): a round glow that fades in once the scope is on the figure, a centre of warm white easing to nothing at its edge. */
  private readonly glowGeo = new BufferGeometry();
  private readonly glowMat = new MeshBasicMaterial({ transparent: true, vertexColors: true, depthTest: false, depthWrite: false, side: DoubleSide });
  private readonly glowMesh: Mesh;
  private glow = 0;
  /** How much of the tip end shows: the esophagus's fade at the tip (topK), worn by the small parts at the tip and its light. */
  private tipK = 1;
  /** the pace the insertion has now (units a second): it gathers from rest and eases to every stop */
  private spd = 0;
  private readonly g = newTip() as { c1: P2; c2: P2; a1: P2; side: P2; exit: P2; nd: P2; p2: P2; end: P2; p0: P2; len: number; phi: number; d0: number; bend: number };
  private readonly v = new Vector3(); private readonly w = new Vector3(); private readonly dv = new Vector3();
  private mode: ScopeMode = 'scope'; private station: 'pv' | 'hv' = 'pv'; private dirty = true;
  /** the bending section is laid (turning, or straight behind the rigid tip) */
  private bendOn = false;
  /** The tube's runs of rings, for the room the labels keep clear of (cover.ts ringsClaims): shaft, bending section and rigid tip in order; null while the scope is not out. */
  coverRuns(): { runs: { rings: readonly Ring[]; from: number; to: number }[]; alpha: number; at: Vector3 } | null {
    if (!(this.d > 0.5) && this.gone === 0) return null;
    // (the tip still in the esophagus's fade claims no room: what cannot be seen claims none)
    if (this.tipK < SHAFT_SEEN) return null;
    // (the shaft's top is faded out with the esophagus's (figure-frame.ts): what cannot be seen claims no room)
    let seen = 0; while (seen < this.shaft.n - 1 && esoFadeAt(yPlane(this.shaft.rings[seen]!.c.y)) < SHAFT_SEEN) seen++;
    const runs: { rings: readonly Ring[]; from: number; to: number }[] = [{ rings: this.shaft.rings, from: seen, to: Math.min(this.shaft.n - 1, this.pose.shaftRings + 1) }];
    if (this.bendOn) runs.push({ rings: this.bend.rings, from: 0, to: this.bend.n - 1 });
    runs.push({ rings: this.tip.rings, from: 0, to: this.tip.n - 1 });
    return { runs, alpha: this.opacity * (1 - this.gone), at: this.pose.tip };
  }
  /** the last pose laid, for tests and tags */
  readonly pose = { tip: new Vector3(), dir: new Vector3(), needleEnd: new Vector3(), shaftRings: 0 };

  constructor(shared: CelShared) {
    const R = len3(EUS_SCOPE_R as number) * SCOPE_SLIM;
    const mk = (tone: Parameters<typeof linePart>[1], colour: Parameters<typeof linePart>[2], rings: number, px: number, order: number, style: PartStyle = {}) => {
      const { part, buf } = linePart(shared, tone, colour, rings, px, order, { ...style, depthTested: true });
      this.parts.push(part); this.bufs.push(buf); this.group.add(part.group);
      return { part, buf };
    };
    const N = Math.max(this.way.pts.length, this.glueWay.pts.length, this.retroWay.pts.length);
    // The materials and edges (eus-scope.js, tokens.css): the insertion tube black polymer (--dev-scope) and the rigid tip grey (--dev-scope-tip), each in a faint hairline of the scope's own colour
    // (the edge moved 55 % to the body's, drawn at 0.26: devices/edges.ts), the needle's steel in the catheter's dark edge at 0.8, the transducer's face and the port as the device table has them. Not the look's ink.
    const SOFT: PartStyle = { edge: scopeEdge(), radial: SCOPE_RADIAL };
    // (the insertion tube, the bending section and the silver housing cast a soft shadow on what they lie in: devices/contact-shadow.ts)
    const CAST: PartStyle = { ...SOFT, shadow: R };
    // (the redesign, 20 Nov 2026, from the owner's photos of echoendoscopes: a black flexible tube with thin white depth rings; a bending section a shade lifted and grooved; a polished silver distal housing; the curvilinear transducer's
    //  cream cap with its dark acoustic face; a thin bright needle out of the port behind it. A forward-viewing endoscope has the bending section too, and a tip with a lens, two light guides and the working channel.)
    const sh = mk('poly', (t) => SCOPE_TUBE(t), N, 1, 1, CAST), bd = mk('poly', (t) => SCOPE_BEND(t), BEND_RINGS, 1, 1, CAST), tp = mk('steel', (t) => SCOPE_SILVER(t), TIP_RINGS, 1, 2, { ...CAST }), ln = mk('poly', (t) => t.port, 2, 0.7, 3, SOFT);
    const nd = mk('steel', SCOPE_NEEDLE, NEEDLE_RINGS, 0.6, 5, { edge: NEEDLE_EDGE, radial: 12 });
    // the transducer's cap (cream, curved, on the side that meets the wall), its dark face, and the working port, where the needle leaves (--dev-scope-face, --dev-port; the port has no outline)
    const fc = mk('graft', (t) => SCOPE_CREAM(t), CAP_RINGS, 0.6, 3, { edge: scopeEdge(), radial: SCOPE_RADIAL }), pt = mk('graft', (t) => t.port, 2, 0.4, 4, { edge: 'none' });
    const ar = mk('graft', (t) => t.port, CAP_RINGS, 0.4, 4, { edge: 'none' });
    const lights = [0, 1].map(() => mk('graft', SCOPE_LIGHT, 2, 0.4, 3, { edge: 'none' })), ch = mk('graft', (t) => t.port, 2, 0.4, 3, { edge: 'none' });
    this.faceBuf = fc.buf; this.portBuf = pt.buf; this.arrayBuf = ar.buf; this.chanBuf = ch.buf; this.lightBufs = lights.map((l) => l.buf); this.N = N;
    const ringPart = (colour: PartColour, order: number): ProbePart => { const part = new ProbePart(withTang(new RingGeometry(0.8, 1, 48)), 'steel', shared, colour, { px: 0, order }, { edge: 'none' }); this.parts.push(part); this.group.add(part.group); return part; };
    for (let i = 0; i < 2; i++) this.rippleRings.push(ringPart((t) => t.trPv, 6));
    { const fb = mk('graft', PV_RING, 2, 0, 6, { edge: 'none', radial: 12 }); this.flashBuf = fb.buf; this.flashPart = fb.part; }
    this.shaft = sh.buf; this.bend = bd.buf; this.tip = tp.buf; this.lens = ln.buf; this.needleBuf = nd.buf;
    { const sb = mk('poly', SCOPE_SHEATH, 2, 0.6, 5, { edge: scopeEdge(), radial: 16 }); this.sheathBuf = sb.buf; this.sheathPart = sb.part; }
    this.parts_ = { shaft: sh.part, bend: bd.part, tip: tp.part, lens: ln.part, needle: nd.part, face: fc.part, port: pt.part, array: ar.part, lights: lights.map((l) => l.part), chan: ch.part };
    for (const o of this.parts) o.setDepthPush(SCOPE_FRONT_PUSH);
    for (const b of [this.shaft, this.bend, this.tip, this.lens]) b.rings.forEach((r) => { r.r = R; });
    // The sector is a see-through wash (owner, 20 Nov 2026: "like the FibroScan waves"): the apex, then FAN_ROWS arcs of FAN_COLS points; its alpha falls off with the reach and toward its two sides, never a flat sheet.
    this.fanGeo.setAttribute('position', new BufferAttribute(new Float32Array(FAN_VERTS * 3), 3));
    this.fanGeo.setAttribute('color', new BufferAttribute(new Float32Array(FAN_VERTS * 4), 4));
    const idx: number[] = [];
    for (let j = 0; j < FAN_COLS - 1; j++) idx.push(0, 1 + j, 2 + j);
    for (let r = 1; r < FAN_ROWS; r++) for (let j = 0; j < FAN_COLS - 1; j++) { const a = 1 + (r - 1) * FAN_COLS + j, b = a + FAN_COLS; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    this.fanGeo.setIndex(idx);
    this.fanMesh = new Mesh(this.fanGeo, this.fanMat);
    this.fanMesh.renderOrder = ORDER.device; this.fanMesh.frustumCulled = false; this.fanMesh.visible = false;
    this.group.add(this.fanMesh);
    {
      const n = GLOW_SEGS, pos = new Float32Array((n + 1) * 3), col = new Float32Array((n + 1) * 4), idx: number[] = [];
      col.set([1, 0.93, 0.74, GLOW_ALPHA], 0);
      for (let i = 1; i <= n; i++) { col.set([1, 0.93, 0.74, 0], i * 4); idx.push(0, i, i === n ? 1 : i + 1); }
      this.glowGeo.setAttribute('position', new BufferAttribute(pos, 3));
      this.glowGeo.setAttribute('color', new BufferAttribute(col, 4));
      this.glowGeo.setIndex(idx);
      this.glowMesh = new Mesh(this.glowGeo, this.glowMat);
      this.glowMesh.renderOrder = ORDER.deviceGlow; this.glowMesh.frustumCulled = false; this.glowMesh.visible = false;
      this.group.add(this.glowMesh);
    }
    this.setTargets();
  }

  /** Where the needle is aimed at each station: the target on the figure (the left portal vein's near end, the left hepatic vein). */
  private setTargets(): void {
    (['pv', 'hv'] as const).forEach((station, i) => {
      const [id, f] = (EUS_TARGETS as unknown as Record<string, [string, number]>)[station]!;
      // (the target is ON the vein's drawn centreline, depth included, and the pose aims at it on the way's own plane)
      const c = centrelineOf(id);
      if (c) { const p = c.pointAt(f); this.targets3[i].set(p[0], p[1], p[2]); this.targets[i] = onWay(this.targets3[i]); return; }
      const path = (EDGE_PATH_PLANE as Record<string, P2[]>)[id]!;
      const q = pointOn(path, f) as P2;
      this.targets[i] = [q[0], q[1]];
      atVessel(this.targets[i], this.targets3[i]);
    });
  }
  /** The placed targets in the scene (their twins `targets` are on the way's plane) */
  private readonly targets3: [Vector3, Vector3] = [new Vector3(), new Vector3()];
  private readonly glueT3 = new Vector3();
  /** The aim's target now in the scene: between the two, or the varix's point. */
  private target3(out: Vector3): Vector3 { return this.mode === 'glue' ? out.copy(this.glueT3) : out.lerpVectors(this.targets3[0], this.targets3[1], this.tgt); }
  /** One of the two targets in the scope's plane (0 the portal vein's, 1 the hepatic vein's): where the EUS-PPG's cards point. */
  targetAt(i: 0 | 1, out: Vector3): Vector3 { return out.copy(this.targets3[i]); }
  /** The aim's target now: between the two. */
  private target(out: P2 = [0, 0]): P2 {
    if (this.mode === 'glue') { out[0] = this.glueT[0]; out[1] = this.glueT[1]; return out; }
    const a = this.targets[0], b = this.targets[1], k = this.tgt;
    out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k;
    return out;
  }
  /** The glue slide's target: the varix, at its needle's point (EUS_GLUE_TARGET). */
  private setGlueTarget(): void {
    const [id, f] = EUS_GLUE_TARGET as unknown as [string, number];
    const c = centrelineOf(id);
    if (c) { const p = c.pointAt(f); this.glueT3.set(p[0], p[1], p[2]); this.glueT = onWay(this.glueT3); return; }
    const q = pointOn((EDGE_PATH_PLANE as Record<string, P2[]>)[id]!, f) as P2;
    this.glueT = [q[0], q[1]];
    atVessel(this.glueT, this.glueT3);
  }

  /** Lays the scope for the tip at `this.d`: the shaft along the way to where its bend starts, the bending section, the rigid tip with its lens, the needle and its sector. */
  /** The shaft on a way, written for another way or a newly placed organ only (it lies on the way: a travelling scope shows more or less of one mesh), and once ahead (layer.ts prepareJobs). */
  layShaft(way: ScopeWay = this.way): void {
    const pk = (wayReady() ? 1 : 0) + (esoCentre() ? 2 : 0), laid = this.shaftOf === way && this.shaftAt === pk; this.shaftOf = way; this.shaftAt = pk;
    if (!laid) { way.pts.forEach((p, i) => { const r = this.shaft.rings[i]!; at3(p, r.c); dir3(way.at(way, way.cum[i]!).t, r.t); }); this.shaft.commit(); }
  }
  private lay(): void {
    // (the placed shift is known once the organ file is in: the targets' places on the way's plane are worked out again then)
    if (!this.placedAimed && shiftFn) { this.placedAimed = true; this.setTargets(); if (this.mode === 'glue') this.setGlueTarget(); }
    const way = this.way, R = len3(EUS_SCOPE_R as number) * SCOPE_SLIM, g = this.g, v = this.v, w = this.w, dv = this.dv;
    const D = this.d, eus = this.mode === 'eus' || this.mode === 'glue';
    const dA = Math.max(0, D - (EUS_RIGID as number));
    let end: P2, a1: P2, shaftEnd = dA, phi = 0, bendLen = 0, tipFrom: P2;
    if (eus) {
      const ST = EUS_STATIONS as Record<string, { exit: number; hand: number }>;
      const glue = this.mode === 'glue', G = EUS_GLUE_STATION as { exit: number; hand: number }, S = glue ? G : this.tgt < 0.5 ? ST.pv! : ST.hv!, exitA = glue ? G.exit : ST.pv!.exit + (ST.hv!.exit - ST.pv!.exit) * this.tgt;
      eusPose(way, D, way.at, this.target(this.tgtPt), this.drove ? this.aim : ease01(this.aim), exitA, S.hand, g);
      end = g.end; a1 = g.a1; phi = g.phi; bendLen = g.bend; tipFrom = g.p2;
      // a scope still straight (the bend not begun) is the way itself to the rigid tip
      if (Math.abs(phi) > 1e-4 && bendLen > 0.01) shaftEnd = g.d0; else { tipFrom = way.at(way, dA).p; phi = 0; bendLen = 0; }
    } else if (this.retro > RETRO_EPS && way === this.retroWay) {
      // the retroflexed gastroscope: the shaft stays on its way, the bending section turns back on itself (retro.ts), the tip's end and direction are where that walk leaves them
      const rp = retroPose(way, D, ease01(this.retro), BEND_LEN, EUS_RIGID as number, this.bend.n - 1, this.rpose, this.rxs, this.rys);
      end = rp.end; a1 = rp.a1; phi = rp.phi; bendLen = BEND_LEN; tipFrom = rp.tipFrom; shaftEnd = rp.shaftEnd;
    } else {
      const e = way.at(way, D);
      end = e.p; a1 = e.t; tipFrom = way.at(way, dA).p;
    }
    // The bending section is on every scope (owner, 20 Nov 2026: the endoscope redesign): where it is not turning it lies straight along the way, the bend's shortest length behind the rigid tip, and the shaft ends where it starts.
    const straight = !(Math.abs(phi) > 1e-4 && bendLen > 0.01), len0 = Math.min(EUS_BEND_MIN as number, dA);
    if (straight && len0 > 0.5) { shaftEnd = dA - len0; bendLen = len0; phi = 0; }
    // (owner, 20 Nov 2026: "the bending part should be longer": a real bending section is several widths long. The cover runs BEND_LEN back from the rigid tip; where the pose turns over a shorter
    //  length, the extra lies straight along the way before the turn, so the tip, the port and the needle's aim stay exactly as they were.)
    const extra = Math.max(0, Math.min(BEND_LEN - bendLen, shaftEnd)), turnLen = straight ? 0 : bendLen;
    shaftEnd -= extra; bendLen += extra;
    this.layShaft(way);   // (the way's rings up to where the bend or the rigid tip begins; how many show is below)
    // the depth marks: thin white rings every MARK_UNITS back from the tip's end (so they travel with the tube), a heavier one every fifth; the way's length is uv.x over the shaft's rings
    const uvU = (way.pts.length - 1) / (way.total * (this.N - 1));
    // The shaft's top is the esophagus's top: nothing where the esophagus is gone, whole where it is whole, the same straight ramp (figure-frame.ts), so the two appear together (owner, 3 Dec 2026)
    const [uA, uB] = topFadeU(way); this.parts_.shaft.setTailRamp(uA * uvU, true, uB * uvU);
    this.parts_.shaft.setStripes(MARK_UNITS * uvU, D * uvU, MARK_HALF * uvU, 0, MARK_WHITE, 1.6);
    const k = Math.max(0, Math.min(way.pts.length - 1, Math.floor(shaftEnd / STEP)));
    showRings(this.shaft.geometry, 0, Math.min(way.pts.length - 1, k + 1), this.shaft.radial);   // (one ring more, so the shaft runs under the tip's start)
    this.pose.shaftRings = k;
    // the bending section: BEND_N + 1 points walked from the way's own direction at its start, turning by phi across it (eus-scope.js bendWalk)
    const showBend = bendLen > 0.01;
    this.bendOn = showBend;
    if (showBend) {
      const n = this.bend.n - 1;
      // (owner, 20 Nov 2026: "EUS scope also has the bendy region": the turn runs through the whole cover, eased in and out, not a short knee. Walked so, its end misses the pose's tip start by a
      //  little; that miss is taken up smoothly along the cover (none at the shaft, all of it at the tip), so the tip, the port and the needle's aim stay exactly as they were.)
      const turn = this.retro > RETRO_EPS && way === this.retroWay ? plateauTurn : smoothTurn;
      const xs: number[] = [], ys: number[] = [];
      bendWalk(way, shaftEnd, bendLen, turnLen > 0 ? phi : 0, turn, n, xs, ys);
      const ex = turnLen > 0 ? tipFrom[0] - xs[n]! : 0, ey = turnLen > 0 ? tipFrom[1] - ys[n]! : 0;
      for (let i = 0; i <= n; i++) {
        const u = i / n, k = u * u * (3 - 2 * u), r = this.bend.rings[i]!;
        xs[i] = xs[i]! + ex * k; ys[i] = ys[i]! + ey * k;
        r.r = R * bendRadius(u);
        at3([xs[i]!, ys[i]!], r.c);
      }
      for (let i = 0; i <= n; i++) {
        const a0 = Math.max(0, i - 1), a1 = Math.min(n, i + 1), dx = xs[a1]! - xs[a0]!, dy = ys[a1]! - ys[a0]!, l = Math.hypot(dx, dy) || 1;
        this.bend.rings[i]!.t.set(dx / l, -dy / l, 0);
      }
      this.bend.commit();
    }
    // the rigid tip, from the bend's end (or the way at D - RIGID) to the end, with the lens a hair beyond it
    at3(tipFrom, v); at3(end, w); dir3(a1, dv);
    // (One tube with the shaft: the tip is the shaft's own width from end to end, and it starts a ring's length back inside the shaft, so there is no step and no gap at the seam: owner, 20 Nov 2026, "the tip of the
    //  scope is disconnected from its body". It was 8 % wider than the shaft and started where the shaft's last ring stopped.)
    v.addScaledVector(dv, -len3(STEP * 1.5));
    for (let i = 0; i < this.tip.n; i++) { const r = this.tip.rings[i]!, u = i / (this.tip.n - 1); r.c.lerpVectors(v, w, u); r.t.copy(dv); r.r = R * TIP_WIDE * tipRadius(u); }   // (the end domed, as a real distal end is, not a box)
    this.tip.commit();
    // Every part wears the esophagus's top fade where it lies, as the shaft does (owner, 4 Dec 2026: the scope comes out of the upper fade, never from off screen): the bending section and the
    // tip by their own length along the way, the small parts at the tip end (lens, lights, port, needle) by the tip's own share.
    {
      const [fa, fb] = topFadeU(way), ramp = (part: ProbePart, s0: number, L: number): void => { if (L > 1e-6) part.setWayRamp((fa - s0) / L, (fb - s0) / L); };
      ramp(this.parts_.bend, shaftEnd, bendLen);
      const t0 = dA - STEP * 1.5; ramp(this.parts_.tip, t0, D - t0);
      const k = topK(way, D);
      if (k !== this.tipK) { this.tipK = k; this.wearFade(); }
    }
    // the tip's face: a forward-viewing endoscope's lens (dead centre, a hair toward the eye), two light guides either side and the working channel behind them; the echoendoscope has its lens alone (its working end is the transducer)
    {
      const nz = FACE_Z.set(0, 0, 1), n1 = FACE_N.set(-dv.y, dv.x, 0), stub = len3(FACE_STUB), fa = FACE_A, fb = FACE_B;
      const put = (buf: TubeBuf, side: number, up: number, r: number): void => {
        fa.copy(w).addScaledVector(n1, side * R).addScaledVector(nz, up * R); fb.copy(fa).addScaledVector(dv, stub);
        buf.line(fa, fb, R * r);
      };
      if (eus) put(this.lens, 0, 0.1, 0.34);
      else { put(this.lens, 0, 0.1, 0.34); put(this.lightBufs[0]!, -0.56, 0, 0.22); put(this.lightBufs[1]!, 0.56, 0, 0.22); put(this.chanBuf, 0, -0.42, 0.26); }
    }
    this.pose.tip.copy(w); this.pose.dir.copy(dv);
    // the needle out of the working channel, and the ultrasound sector it works in
    if (eus) {
      const R2 = (EUS_SCOPE_R as number) * SCOPE_SLIM, RIG = EUS_RIGID as number;
      // the transducer: its curved array, a pale face on the side that meets the wall, just behind the tip's end (centred 0.3 rigid lengths back and 0.52 radii across, 0.56 rigid lengths long)
      // (the redesign: the cap is the curvilinear array's cream housing, proud of the silver tip on the wall's side and rounded at both ends; on its outer face a darker, narrower strip, the acoustic lens)
      const fx = g.end[0] - g.a1[0] * RIG * 0.3 + g.side[0] * R2 * 0.62 * TIP_WIDE, fy = g.end[1] - g.a1[1] * RIG * 0.3 + g.side[1] * R2 * 0.62 * TIP_WIDE;
      const fr = len3(R2 * 0.55 * TIP_WIDE), fh = Math.max(0, len3(RIG * 0.56) - fr), U1 = len3(1);
      const capRings = (buf: TubeBuf, cx: number, cy: number, half: number, r0: number): void => {
        const a = at3([cx - g.a1[0] * half / U1, cy - g.a1[1] * half / U1], this.v), b = at3([cx + g.a1[0] * half / U1, cy + g.a1[1] * half / U1], this.w);
        const t = this.dv.subVectors(b, a).normalize();
        for (let i = 0; i < buf.n; i++) { const u = i / (buf.n - 1), r = buf.rings[i]!; r.c.lerpVectors(a, b, u); r.t.copy(t); r.r = r0 * (0.5 + 0.5 * Math.sqrt(Math.max(0, Math.sin(Math.PI * u)))); }
        buf.commit();
      };
      capRings(this.faceBuf, fx, fy, fh, fr);
      capRings(this.arrayBuf, fx + g.side[0] * R2 * 0.5, fy + g.side[1] * R2 * 0.5, fh * 0.8, fr * 0.34);
      // the working channel's port, where the needle leaves the scope
      const pr = len3(R2 * (EUS_PORT_R as number)), ps = at3(g.exit, this.v), pe = this.w.copy(ps).addScaledVector(dv.set(g.a1[0], -g.a1[1], 0), len3(0.15));
      this.portBuf.line(ps.clone(), pe, pr);
      // the needle: steel from the port to its bevelled point, the last NEEDLE_BEV units a straight cone down to NEEDLE_POINT of its width (needleTaper)
      const ex = at3(g.exit, this.v), nd = this.dv.set(g.nd[0], -g.nd[1], 0);
      // (the needle crosses the wall straight to its target ON the vein's centreline, depth included, so at a full throw its point is in the lumen of the vein it reads)
      let nl = g.len * this.needle;
      { const T3 = this.target3(this.w); nd.subVectors(T3, ex); const l = nd.length(); if (l > 1e-6) { nd.multiplyScalar(1 / l); nl = (l / len3(1)) * this.needle; } else nd.set(g.nd[0], -g.nd[1], 0); }
      const nU = len3(nl), bev = Math.min(len3(NEEDLE_BEV), nU);
      const stem = nU - bev;
      for (let i = 0; i < NEEDLE_RINGS; i++) {
        const { l, k } = needleRingAt(i, nU, bev), r = this.needleBuf.rings[i]!;
        r.c.copy(ex).addScaledVector(nd, l); r.t.copy(nd);
        r.r = len3(NEEDLE_HALF) * needleTaper(k);
      }
      this.needleBuf.commit();
      // the sheath: from just inside the port along the needle, as far out as the needle has gone (never past its bevel)
      // (the sheath's start is its own vector: `ex` is this.v, and writing it there moved the port and the needle's point 0.6 units back along the needle)
      { const sl = Math.min(len3(SHEATH_LEN), Math.max(0, nU - bev)); const a = new Vector3().copy(ex).addScaledVector(nd, -len3(0.6)), b = new Vector3().copy(ex).addScaledVector(nd, sl); this.sheathBuf.line(a, b, len3(SHEATH_HALF)); this.sheathLen = sl; }
      // the flashback: blood runs back along the needle from its point (the stem, not the bevel) as the hit goes, holds and drains
      { const reach = stem * flashbackFront(this.flash), a = new Vector3().copy(ex).addScaledVector(nd, Math.max(0, stem - reach)), b = new Vector3().copy(ex).addScaledVector(nd, stem); this.flashBuf.line(a, b, len3(NEEDLE_HALF) * FLASHBACK_K); }
      const tipPt = this.w.copy(ex).addScaledVector(nd, nU);
      this.pose.needleEnd.copy(tipPt);
      // the sector: from the array toward the target, a little past it, 30 degrees either side (apex 0.45 rigid lengths back and 0.85 radii across, reach 1.12 times the distance to the target)
      const ax = g.end[0] - g.a1[0] * RIG * 0.45 + g.side[0] * R2 * 0.85, ay = g.end[1] - g.a1[1] * RIG * 0.45 + g.side[1] * R2 * 0.85;
      const T = this.tgtPt, apex = at3([ax, ay], new Vector3());
      const fdx = T[0] - ax, fdy = T[1] - ay, reach = len3(Math.hypot(fdx, fdy) * 1.12), ang0 = Math.atan2(-fdy, fdx), half = 30 * RAD;
      const pos = this.fanGeo.getAttribute('position') as BufferAttribute, col = this.fanGeo.getAttribute('color') as BufferAttribute;
      pos.setXYZ(0, apex.x, apex.y, apex.z); col.setW(0, FAN_A0);
      for (let r = 1; r <= FAN_ROWS; r++) {
        const k = r / FAN_ROWS, rr = reach * k, a0 = FAN_A0 + (FAN_A1 - FAN_A0) * k * (2 - k);   // (the alpha falls fast near the apex and slowly out at the far arc)
        for (let j = 0; j < FAN_COLS; j++) {
          const a = ang0 - half + (2 * half * j) / (FAN_COLS - 1), side = 1 - (1 - FAN_SIDE) * Math.pow(Math.abs(j / (FAN_COLS - 1) - 0.5) * 2, 2), i = 1 + (r - 1) * FAN_COLS + j;
          pos.setXYZ(i, apex.x + Math.cos(a) * rr, apex.y + Math.sin(a) * rr, apex.z); col.setW(i, a0 * side);
        }
      }
      pos.needsUpdate = true; this.fanGeo.computeBoundingSphere();
      col.needsUpdate = true;
    }
  }

  /** The hit's rings and the manometer's ripples at the target (two discs running out and fading, in the vein's colour), at `now` ms. */
  private layRings(now: number, vis: boolean): void {
    const eus = this.mode === 'eus' && vis, T = this.target3(this.v);
    const hv = this.tgt >= 0.5, pvC: PartColour = PV_RING, hvC: PartColour = HV_RING as PartColour;
    const rings = (parts: ProbePart[], on: boolean, ph: number, r0: number, r1: number, a0: number, colour: PartColour): void => {
      parts.forEach((o, i) => {
        if (on) o.recolour(colour);   // (before it shows: a ring that is not drawn takes its colour at once, one that is glides to it)
        o.show(on);
        if (!on) return;
        const k = i ? (ph + 0.5) % 1 : ph, s = len3(r0 + r1 * k);
        o.group.position.copy(T); o.group.scale.setScalar(s); o.setAlpha((1 - k) * (1 - k) * a0 * this.opacity);
      });
    };
    // the hit: the needle fills with the station's blood (flashback), no ring
    const fb = (eus || (this.mode === 'glue' && vis)) && this.flash > 0 && this.needle * this.g.len > 0.4;
    if (fb) this.flashPart.recolour(hv ? hvC : pvC);
    this.flashPart.show(fb);
    if (fb) this.flashPart.setAlpha(flashbackEnv(this.flash) * this.opacity);
    // the reading: two ripples in the vein it reads, one cycle every 1.3 s
    rings(this.rippleRings, eus && this.read > 0, (now / 1300) % 1, 2, 5, 0.9, this.read === 2 ? hvC : pvC);
  }

  /**
   * Steps the scope toward what is asked; true while it moves. `u` and `needleSet` override the scope's own pace (a pane that plays the steps). `drive`: for mode 'eus' the EUS-PPG's procedure frame (an
   * EusDrive, proc-anim.js eusFrame): the scope then goes where the frame puts it, the way in, the aim and the station, the sector, the needle, the hit's rings and the ripples, and has no pace;
   * for mode 'glue' the glue slide's frame (a ScopeDrive): how far in, the port, the sector and the needle. `now`: the clock's ms, for the ripples' cycle. `place`: the scope appears at its station (see ProbeState.endoscope.place).
   */
  update(
    dtMs: number, on: boolean, mode: ScopeMode, station: 'pv' | 'hv', u?: number, needleSet?: number, drive: EusDrive | ScopeDrive | null = null,
    now = 0, place = false, site: ScopeSite = 'eso', snap = false,
  ): boolean {
    const dt = Math.max(0, dtMs) / 1000;
    let moving = false, rings = this.loopOnly = false;   // (`rings`: a frame wanted only for the reading's ripples, which go round)
    const driven = !!drive && on && mode === 'eus', glued = !!drive && mode === 'glue';
    // (the drive let go: the port, the sector and the needle ease home from where the drive left them (the steps below), and the flashback fades: nothing is set to 0 in one frame, review A8-16)
    if (!driven && this.drove) { this.drove = false; this.read = 0; this.dirty = true; }
    if (!driven && !glued && this.flash) { this.flash = Math.max(0, this.flash - dt / 0.3); this.dirty = true; }
    if (driven) {
      const D = drive as EusDrive;
      // (the ways share their path from the mouth: the tip stays where it is, never back at the mouth)
      if (this.way !== this.eusWay) { this.way = this.eusWay; this.d = Math.min(this.d, this.way.total); }
      this.retro = 0;
      if (this.gone > 0) this.restore();
      const goal = D.u * (this.way.total + (this.way.hvD - this.way.total) * D.tgt);
      moving = Math.abs(goal - this.d) > 1e-6 || D.aim !== this.aim || D.fan !== this.fan || D.needle !== this.needle || D.tgt !== this.tgt || D.flash !== this.flash || D.read !== this.read || this.mode !== 'eus';
      this.mode = 'eus'; this.station = D.tgt >= 0.5 ? 'hv' : 'pv'; this.drove = true;
      this.d = goal; this.aim = D.aim; this.fan = D.fan; this.needle = D.needle; this.tgt = D.tgt; this.flash = D.flash; this.read = D.read;
      if (this.read > 0 || this.flash > 0) rings = true;
    } else {
      if (mode !== this.mode || station !== this.station) {
        // another job or station: the needle goes in, and the tip travels to the new place
        // (then the sector fades and the port closes, before the tip moves on: none of them goes in one frame, review A8-16)
        if (this.needle > 0.002) { this.needle = Math.max(0, this.needle - dt / 0.5); this.lay(); return true; }
        if (this.fan > 0.002 || this.aim > 0.002) {
          this.fan = Math.max(0, this.fan - dt / 0.3); this.aim = Math.max(0, this.aim - dt / 0.5);
          this.fanMat.opacity = this.fan; this.sector(this.fan > 0.002); this.parts_.port.setAlpha(0.9 * this.aim);
          this.lay(); return true;
        }
        this.mode = mode; this.station = station; this.tgt = station === 'hv' ? 1 : 0; if (mode === 'glue') this.setGlueTarget(); this.aim = 0; this.fan = 0; this.retro = 0; this.dirty = true;
        const w = mode === 'glue' ? this.glueWay : this.eusWay;
        if (w !== this.way) { this.way = w; this.d = Math.min(this.d, w.total); }
      }
      if (glued && this.gone > 0) this.restore();
      // The retroflexed gastroscope (Tests > Endoscopy > Stomach): on the way with the descent in the stomach while the site is the stomach (or the bend is still turned, or the
      // tip is still below the hold), the esophagus's own way otherwise; the two ways share their path to the cardia, so a switch of way at the hold moves nothing. The hold is
      // always the echoendoscope's way's, so 'back up the esophagus' lands where it always did.
      const plain = this.mode === 'scope' && u == null, hold = workD('scope', this.station, this.eusWay);
      const retroSite = plain && on && !place && site === 'gas';
      if (plain) {
        const w = retroSite || this.retro > RETRO_EPS || (this.way === this.retroWay && this.d > hold + 1e-3) ? this.retroWay : this.eusWay;
        if (w !== this.way) this.way = w;
      }
      // (a bent scope straightens before it moves: the bend unwinds first on the way back, and on leaving)
      const goal = !on ? (plain && this.retro > RETRO_EPS ? this.d : 0)
        : retroSite ? this.retroWay.total : plain ? (this.retro > RETRO_EPS ? this.d : hold)
        : u == null ? workD(this.mode, this.station, this.way) : Math.min(1, Math.max(0, u)) * workD(this.mode, this.station, this.way);
      // (`place`: a slide's procedure stands the scope at its station; it is not yet drawn, so it is laid there at once and its parts fade in (never travelling in along the esophagus: owner, 22 Nov, the scope never moves))
      if (place && on) { if (this.gone > 0) this.restore(); if (this.d < goal - 1e-3) { this.d = goal; this.dirty = true; } }
      // (it comes in out of the esophagus's top fade and goes back into it (scopeEntryD): from rest the tip is laid at the fade at once, where it cannot be seen, never travelling in from off the
      //  figure; on its way out it travels up into the fade, then is put away there)
      const entry = scopeEntryD(this.way);
      if (on && goal > entry && this.d < entry) { this.d = entry; this.spd = 0; this.dirty = true; }
      const travelGoal = goal < entry && this.d > entry ? entry : goal;
      const was = this.d;
      // (on every way it gathers its pace from rest and eases to its stops, never halts: its pace falls over the last stretch, as the retroflexed way's always did; review A8-16)
      // (the retroflexed way keeps its own approved pace, eased only at its stops: owner's 3.2 s trip, tests/retro-motion.test.ts)
      const pace = Math.min(SCOPE_SPEED, Math.max(RETRO_PACE_MIN, Math.abs(travelGoal - this.d) * RETRO_EASE)), retroWay = this.way === this.retroWay;
      if (Math.abs(travelGoal - this.d) > 1e-3) {
        this.spd = retroWay ? pace : Math.min(pace, this.spd + (SCOPE_SPEED / SCOPE_START_S) * dt);
        this.d += Math.sign(travelGoal - this.d) * Math.min(Math.abs(travelGoal - this.d), snap && plain ? Infinity : this.spd * dt);
      } else this.spd = 0;
      if (travelGoal !== goal && Math.abs(travelGoal - this.d) < 1e-3) this.d = goal;   // (faded out at the fade: put away)
      const there = Math.abs(goal - this.d) < 1e-3 && on;
      const eus = this.mode === 'eus' || this.mode === 'glue', aimGoal = eus && there ? 1 : 0, fanGoal = eus && this.aim > 0.98 ? 1 : 0;
      const needleGoal = needleSet != null ? needleSet : eus && this.fan > 0.98 ? 1 : 0;
      const step = (x: number, g: number, secs: number): number => (Math.abs(g - x) < 1e-3 ? g : x + Math.sign(g - x) * Math.min(Math.abs(g - x), dt / secs));
      const a0 = this.aim, f0 = this.fan, n0 = this.needle, r0 = this.retro;
      const retroGoal = retroSite && Math.abs(this.retroWay.total - this.d) < 1e-3 ? 1 : 0;
      if (plain) this.retro = snap ? retroGoal : step(this.retro, retroGoal, retroGoal ? RETRO_IN_S : RETRO_OUT_S);
      this.aim = step(this.aim, aimGoal, 1.3); this.fan = step(this.fan, fanGoal, 0.5); this.needle = step(this.needle, needleGoal, 0.9);
      // (a pane that plays the glue slide's steps (the procedure layer's frame) sets all of it: how far in, the elevator and port, the sector and the needle)
      if (glued) { const G = drive as ScopeDrive; this.d = goal; this.aim = G.aim; this.fan = G.fan; this.needle = G.needle; const gf = G.flash ?? 0; if (gf !== this.flash) this.dirty = true; this.flash = gf; }
      moving = this.d !== was || this.aim !== a0 || this.fan !== f0 || this.needle !== n0 || this.retro !== r0;
    }
    const eus = this.mode === 'eus' || this.mode === 'glue';
    const vis = this.d > 0.5;
    // (no container is switched: the scope's parts leave the draw list one by one as they fade, and an empty container draws nothing. A scope that is leaving has exits of its own: `leave`.)
    if (!vis) this.sector(false);
    if (!vis && this.gone === 0) for (const o of this.parts) o.show(false);
    if (vis && (moving || this.dirty)) {
      this.dirty = false;
      this.lay();
      const p = this.parts_;
      // Every part is asked to show or go (fading over DEVICE_FADE_MS, never a frame's switch): the mode decides which (a gastroscope's lens and lights, an echoendoscope's transducer and needle). The rings are `layRings`'s,
      // and the port is eased by the scope's own number (aim), so its alpha alone brings it and takes it away.
      const needleOn = eus && this.needle * this.g.len > 0.4, own = (this.own ||= [p.port, this.flashPart, ...this.rippleRings]);
      p.tip.recolour(eus ? SCOPE_SILVER_C : SCOPE_DISTAL_C);   // (a forward-viewing gastroscope's end is short, black and rounded (owner's Fujifilm photo); the echoendoscope's is the chrome housing)
      const off = this.off; off.clear();
      if (!this.bendShown()) off.add(p.bend);
      if (!needleOn) off.add(p.needle);
      if (!(needleOn && this.sheathLen > 0.001)) off.add(this.sheathPart);
      if (!eus) { off.add(p.face); off.add(p.array); } else { for (const l of p.lights) off.add(l); off.add(p.chan); }
      if (this.gone === 0) for (const o of this.parts) if (!own.includes(o)) o.show(!off.has(o));
      p.port.present(); p.port.setAlpha(eus ? 0.9 * this.aim : 0);
      this.sheathPart.setGloss(1); p.needle.setGloss(1);
      this.sector(eus && this.fan > 0.002); this.fanMat.opacity = this.fan;
    }
    // the light at the tip fades in once the scope is on the figure and goes with it
    const glow0 = this.glow;
    this.glow = vis ? Math.min(1, this.glow + Math.max(0, dtMs) / GLOW_MS) : Math.max(0, this.glow - Math.max(0, dtMs) / GLOW_OUT_MS);
    if (this.glow !== glow0) moving = true;
    const glowOn = this.glow > 0.002;
    this.sector(this.fanMesh.visible, glowOn);
    if (glowOn) {
      const pos = this.glowGeo.getAttribute('position') as BufferAttribute, t = this.pose.tip, r = len3(GLOW_R), z = t.z + 0.01;
      pos.setXYZ(0, t.x, t.y, z);
      for (let i = 0; i < GLOW_SEGS; i++) { const a = (i / GLOW_SEGS) * Math.PI * 2; pos.setXYZ(i + 1, t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, z); }
      pos.needsUpdate = true; this.glowGeo.computeBoundingSphere();
      this.glowMat.opacity = ease01(this.glow) * this.gloneK() * this.tipK;
    }
    if (this.applyDepth()) moving = true;
    this.layRings(now, vis);
    if (vis && (this.mode === 'eus' || this.mode === 'glue') && (this.read > 0 || this.flash > 0)) rings = true;   // (the ripples run on their own clock while a reading is taken)
    this.loopOnly = rings && !moving && (driven || this.flash === 0); return moving || rings;   // (a flashback fading out is a change)
  }
  /** How far behind the vessels the scope lies, 0 to 1: how far along the retroflexed way it is beyond the esophagus's hold. Any other way, or the EUS and glue jobs, none. */
  behind(): number {
    if (this.mode !== 'scope' || this.way !== this.retroWay) return 0;
    const hold = workD('scope', this.station, this.eusWay), span = this.retroWay.total - hold;
    return span > 0 ? ease01(Math.min(1, Math.max(0, (this.d - hold) / span))) : 0;
  }
  /** The depth push every part wears now (SCOPE_FRONT_PUSH to SCOPE_BEHIND_PUSH by `behind`). */
  get depthPush(): number { return this.push; }
  private push = SCOPE_FRONT_PUSH;
  private applyDepth(): boolean {
    const v = SCOPE_FRONT_PUSH + (SCOPE_BEHIND_PUSH - SCOPE_FRONT_PUSH) * this.behind();
    if (Math.abs(v - this.push) < 1e-9) return false;
    this.push = v; for (const o of this.parts) o.setDepthPush(v);
    return true;
  }
  /** The scene point the figure frames on the Stomach site: the middle of the turned scope's reach, between where its bending section starts and its tip at full angulation. It is
   *  fixed (the same whatever the scope is doing), so the camera's pan settles once and never chases the motion; null until the stomach is placed. */
  retroFocus(out: Vector3): Vector3 | null {
    if (!wayReady()) return null;
    const way = this.retroWay, rp = retroPose(way, way.total, 1, BEND_LEN, EUS_RIGID as number, this.bend.n - 1), a = way.at(way, rp.shaftEnd).p;
    return at3([(a[0] + rp.end[0]) / 2, (a[1] + rp.end[1]) / 2], out);
  }
  /** Where the scope stands for the Tests card's site: 'gas' once its bend is fully turned at the end of the retroflexed way, 'eso' once it is back at the hold with the bend
   *  straight, null on the way between. */
  placedSite(): ScopeSite | null {
    if (this.mode !== 'scope') return null;
    const hold = workD('scope', this.station, this.eusWay);
    if (this.way === this.retroWay && this.retro > 0.999 && Math.abs(this.retroWay.total - this.d) < 0.5) return 'gas';
    if (this.way === this.eusWay && this.retro < RETRO_EPS && Math.abs(hold - this.d) < 0.5) return 'eso';
    return null;
  }
  /** The glue slide's scope once its procedure is taken off: parked where it stood, it fades out in place (600 ms), never travelling back up the esophagus. True while it fades. */
  leave(dtMs: number): boolean {
    this.loopOnly = false; if (this.d < 0.5 && this.gone === 0) return false;
    this.gone = Math.min(1, this.gone + Math.max(0, dtMs) / 600);
    const k = 1 - ease01(this.gone);
    this.wearFade();
    this.fanMat.opacity = this.fan * k * this.tipK;
    if (this.gone < 1) return true;
    this.restore(); this.d = 0; this.aim = 0; this.fan = 0; this.needle = 0; this.retro = 0; this.mode = 'scope'; this.way = this.eusWay;
    this.sector(false, false); this.fanMat.opacity = 0;   // (the sector and the light went with the scope; they sat in the container that used to be switched)
    // (its parts are at fade 0 now, so out of the list costs no pop: `park` is for exactly this, a part that is already invisible; restoring the fade first would bring them back whole)
    for (const o of this.parts) o.park();
    this.dirty = true;
    return false;
  }
  /** The light follows the scope's own fade when the glue scope is parked and leaving. */
  private gloneK(): number { return this.gone > 0 ? 1 - ease01(this.gone) : 1; }
  private restore(): void { this.gone = 0; this.dirty = true; this.wearFade(); this.fanMat.opacity = this.fan * this.tipK; }
  /** Each part's own fade: the parked scope's way out (`gone`), and for the parts at the tip end the esophagus's fade there (`tipK`).
   *  The shaft, the bend and the tip wear that fade along their length. */
  private wearFade(): void {
    const k = this.gloneK(), p = this.parts_, tubes = [p.shaft, p.bend, p.tip];
    for (const o of this.parts) o.setFade(tubes.includes(o) ? k : k * this.tipK);
  }
  /** The two meshes that are not parts (the sector and the tip's light) are drawn only while their own opacity is above nothing: derived, never a switch of their own. `glow` left out: unchanged. */
  private sector(fan: boolean, glow = this.glowMesh.visible): void { this.fanMesh.visible = fan; this.glowMesh.visible = glow; }
  private bendShown(): boolean { return this.bendOn; }

  applyPalette(p: Palette): void {
    for (const o of this.parts) o.applyPalette(p);
    const c = builtInTone(DEVICE_TOKENS[lookOf(p)].dopGlow);   // (the sector is drawn in the Doppler's glow, --dop-glow: eus-scope.js MAT.fan)
    const col = this.fanGeo.getAttribute('color') as BufferAttribute;
    for (let i = 0; i < FAN_VERTS; i++) col.setXYZ(i, c.r, c.g, c.b);
    col.needsUpdate = true;
    // the bending section's fine grooves, a shade down from its tube
    const t = DEVICE_TOKENS[lookOf(p)];
    void SCOPE_GROOVE(t);   // (no grooves: a bending section wears a smooth rubber cover, as in the owner's photos)
    for (const part of [this.parts_.shaft, this.parts_.bend, this.parts_.tip]) part.setGloss(1);
  }
  setPhone(phone: boolean): void { for (const o of this.parts) o.setPhone(phone); }
  dispose(): void { for (const o of this.parts) o.dispose(); for (const b of this.bufs) b.geometry.dispose(); this.fanGeo.dispose(); this.fanMat.dispose(); this.glowGeo.dispose(); this.glowMat.dispose(); }
}
void EUS_BEND_MIN;
