// The lobule's dew: lymph the lymphatics cannot carry beads along the interportal lymphatics (the terminal lymphatic along each edge, beside the inlet venule)
// and, fewer, on the lymphatic of each portal tract (9 Dec 2026, LOBULE_DEW_PER), and the lobule takes a faint lymph
// wash (Mohammad 8 Dec 2026, mock v5, "I like v5"; docs/approved/lymph-dew.md; the bead and its cycle are disease/dew.ts). Placed as the mock placed them, in its pixels
// of the app's own lobule frames (the hexagon 302 px from centre to corner), from the lobule's own net: a crown of up to six beads round each tract's lymphatic, up to
// eight along each edge lymphatic, no two touching, none on the tract's other vessels; then (9 Dec 2026, mock A, "Maybe more drops in lobule and color variances") as many again,
// laid the same way clear of the first (each was one of five greens until the clear straw drop, disease/dew.ts DROP, 8 Dec 2026).
// Drawn in the lobule's plane, moved by the Voronoi warp, clipped with the unit,
// dissolved with the lobule's one fade (one-fade.ts); every bead its own turn of the cycle, so the dew is never all born at once. 9 Dec 2026, his "can we make the lymph
// kinda seep outwards from the lymph ductule in lobule view? ... instead of the droplets disappearing in place": each bead leaves its lymphatic, seeps out through its place
// and fades to nothing as it seeps on as far again (disease/dew.ts seepLife); under Reduce Motion it holds whole at its place. Then "i like the radiating drops from the portal
// triad the big ones to leave trails like in the anatomy view liver drops": a tract's middling and large drops leave the liver runners' soft wet trail (disease/dew.ts TRAIL) from
// their lymphatic to wherever they are, faded at both ends and across its width, fading with the drop; under Reduce Motion it is gone, as the runners' are.
import { BufferGeometry, Color, CustomBlending, DoubleSide, Float32BufferAttribute, Mesh, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial, Vector2 } from 'three';
import { ORDER } from '../compositor.ts';
import { gate } from '../gate.ts';
import { FADE_GLSL } from '../materials/shaders.ts';
import { D_SMALL } from '../../shared/motion.ts';
import type { LookId } from '../../looks/looks.ts';
import { DEW_DROP_GLSL, DEW_DROP_UNIFORMS_GLSL, DROP_BLUR, DROP_BLUR_OUT, DROP_HUE_AT, DROP_QUAD, DEW_K, DEW_LIFE_GLSL, DEW_PEAK, DEW_PERIOD_S, DEW_TRAIL_GLSL, TRAIL, dewColours, dewFits, dewInk,
  dewMotion, dewRandom, dewDropUniforms, dropHue, glslNum, seepLife, setDewDrop } from '../disease/dew.ts';
import { LOB_CLIP_FS_GLSL, LOB_CLIP_VS_GLSL, LOB_WARP_GLSL, type LobuleNet, type P2 } from './geometry.ts';
import type { LobClipUniforms } from './plate.ts';
import { DISC_R, LT_R, inletRadius } from './widths.ts';
import { clock } from '../../clock/frame.ts';

/** One pixel of the mock's lobule frames, in lobule radii (its hexagon was 302 px from centre to corner). */
export const LOBULE_DEW_PX = 1 / 302;
/** The terminal lymphatic's radius, in the mock's pixels. */
const LT_PX = LT_R / LOBULE_DEW_PX;
/** The tract drops that leave a trail: the mock's middling and large sizes (its radius before DEW_K, px), "the big ones". */
export const LOBULE_TRAIL_R0 = 2.6;
/** How many drops each portal tract's lymphatic puts out in each of the two passes, and how many each interportal lymphatic (the terminal lymphatic along an edge, beside the inlet
 *  venules between two tracts) puts out in each pass: Mohammad 9 Dec 2026, "make the droplets seep out from the interportal lymphatics rather than the portal triads ... also portal
 *  triads but more from the interportal veins". Most of the dew now leaves the interportal lymphatics, a few leave the tracts. */
export const LOBULE_DEW_PER = { tract: 2, edge: 12 } as const;
/** An interportal drop's place is at least this far (lobule px of the mock's frames) clear of the lymphatic tube's wall and of any inlet venule's, so the whole drop shows. */
export const LOBULE_EDGE_GAP_PX = 1.5;
/** Every drop of the lobule seeps OUTWARD, away from the lobule's centre (Mohammad 9 Dec 2026: "the droplets are moving INTO the lobule (wrong direction) they have to seep to the OUTSIDE"):
 *  the seep's direction makes an angle of at most this many radians with the outward direction at the place it leaves from (the ray from the lobule's centre). A tract's crown is
 *  laid inside this fan round the tract's outward ray; an interportal drop leaves along the lymphatic's outward normal. */
export const LOBULE_SEEP_FAN = 1.35;

export interface LobuleBead {
  /** its place on the regular plate (lobule radii, y down) */
  x: number; y: number;
  /** its radius (lobule radii) and its ink line's width (in its radii) */
  r: number; ink: number;
  /** where in its turn it starts (0..1), and how much overflow it waits for before it shows (0..1 of the dew's whole) */
  phase: number; th: number;
  /** 'tract': round a portal tract's lymphatic; 'edge': on an edge lymphatic */
  at: 'tract' | 'edge';
  /** its seep (lobule radii): from where it leaves its lymphatic to its place (disease/dew.ts seepLife); `on`, how much of that again it seeps on past its place (0..1:
   *  less where going on would cross the tract's venule, arteriole or ductule, so it slows there as it fades) */
  sx: number; sy: number; on: number;
  /** whether it leaves a wet trail as it seeps (a tract's big drops: LOBULE_TRAIL_R0) */
  trail: boolean;
}

/** A tract bead's seep: from the edge of its lymphatic's disc out through its place. */
const fromDisc = (c: readonly number[], x: number, y: number): [number, number] => {
  const dx = x - c[0]!, dy = y - c[1]!, l = Math.hypot(dx, dy) || 1, k = Math.max(0, l - DISC_R.lv) / l;
  return [dx * k, dy * k];
};
/** An interportal bead's seep: from the lymphatic's line straight out across the rim to its place (the line runs 2 to 5 px inside the lobule's rim). */
const fromLine = (n: readonly number[], d: number): [number, number] => [n[0]! * d, n[1]! * d];

/** Distance from (x, y) to the segment a-b. */
const segDist = (x: number, y: number, a: readonly number[], b: readonly number[]): number => {
  const bx = b[0]! - a[0]!, by = b[1]! - a[1]!, bb = bx * bx + by * by, t = bb ? Math.min(1, Math.max(0, ((x - a[0]!) * bx + (y - a[1]!) * by) / bb)) : 0;
  return Math.hypot(x - a[0]! - t * bx, y - a[1]! - t * by);
};

const arcAt = (pts: readonly P2[], t: number): { p: P2; n: P2 } => {
  const a = [0];
  for (let i = 1; i < pts.length; i++) a.push(a[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const s = t * a[a.length - 1]!;
  let j = 0;
  while (j < a.length - 2 && a[j + 1]! < s) j++;
  const u = a[j + 1]! > a[j]! ? (s - a[j]!) / (a[j + 1]! - a[j]!) : 0, p = pts[j]!, q = pts[j + 1]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  return { p: [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], n: [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] };
};

/** The edge lymphatic from tract `k` to the next one round the lobule: the net's two half-courses that meet at that edge's middle (each runs from the middle to its own tract), joined. */
function edgeLymphatic(net: LobuleNet, k: number): P2[] | null {
  const n = net.triads.length, a = net.triads[k]!, b = net.triads[(k + 1) % n]!, mid: P2 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
  const half = (tri: number) => net.courses.filter((c) => c.kind === 'lt' && c.tri === tri)
    .sort((p, q) => Math.hypot(p.pts[0]![0] - mid[0], p.pts[0]![1] - mid[1]) - Math.hypot(q.pts[0]![0] - mid[0], q.pts[0]![1] - mid[1]))[0];
  const from = half(a.i), to = half(b.i);
  return from && to ? [...[...from.pts].reverse(), ...to.pts.slice(1)] : null;
}

/** How far past a segment's box a place must lie to skip measuring it (far above a distance's rounding, far below any gap). */
const BOX_SLACK = 1e-9;

/** The lobule's dew, placed (pure: the same net gives the same beads). Two passes, the second laid clear of the first. Each pass, for each tract: up to LOBULE_DEW_PER.tract beads round
 *  its lymphatic, then up to LOBULE_DEW_PER.edge along the interportal lymphatic to the next tract, standing clear of the inlet venule beside it (the interportal vein). */
export function lobuleDew(net: LobuleNet): LobuleBead[] {
  const g = lobuleDewSteps(net);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** `lobuleDew` in steps: each `yield` (after each tract of each pass, and each run of the seeps) is a place a background step may end. The same beads, try for try. */
export function* lobuleDewSteps(net: LobuleNet): Generator<void, LobuleBead[]> {
  const px = LOBULE_DEW_PX, placed: [number, number, number][] = [], out: LobuleBead[] = [];
  // (nothing on the tract's other vessels: the venule, the arteriole and the ductule, each with a little room)
  const keepOff: [number, number, number][] = [];
  for (const t of net.triads) keepOff.push([t.x, t.y, DISC_R.pv + 2 * px], [t.ha[0], t.ha[1], DISC_R.ha * 1.6 + 2 * px], [t.bd[0], t.bd[1], DISC_R.bd * 1.6 + 2 * px]);
  // (a place more than its reach off along x or y is clear of that vessel without measuring the distance: the same answer)
  const clear = (x: number, y: number, r: number) => {
    for (const [a, b, q] of keepOff) {
      const lim = q + r;
      if (Math.abs(x - a) - lim > BOX_SLACK || Math.abs(y - b) - lim > BOX_SLACK) continue;
      if (!(Math.hypot(x - a, y - b) > lim)) return false;
    }
    return true;
  };
  const seepClear = (b: LobuleBead, on: number) => { for (let i = 0; i < on; i++) if (!clear(b.x + b.sx * (i + 1) / 20, b.y + b.sy * (i + 1) / 20, b.r)) return false; return true; };
  // (an interportal drop's whole body stands clear of every inlet venule's wall, which flares out of the tract's venule)
  // (each segment's wall and the box round it worked out once, not for every try: the placing was 11 of the Lobule's constructor's 15 ms in node, a background step of 25 ms cold.
  //  A segment whose box lies farther off than the gap is farther still itself, so only the near ones are measured; the answer is the same, try for try)
  const segs: { a: readonly number[]; b: readonly number[]; w: number; x0: number; x1: number; y0: number; y1: number }[] = [];
  for (const c of net.courses) if (c.kind === 'in') c.pts.forEach((q, i) => {
    if (i + 1 >= c.pts.length) return;
    const b = c.pts[i + 1]!, w = inletRadius(i, c.pts.length, Math.hypot(q[0] - c.pts[0]![0], q[1] - c.pts[0]![1]));
    segs.push({ a: q, b, w, x0: Math.min(q[0], b[0]), x1: Math.max(q[0], b[0]), y0: Math.min(q[1], b[1]), y1: Math.max(q[1], b[1]) });
  });
  const clearOfInlet = (x: number, y: number, r: number) => {
    for (const g of segs) {
      const lim = g.w + r + LOBULE_EDGE_GAP_PX * px;
      if (Math.max(g.x0 - x, x - g.x1) - lim > BOX_SLACK || Math.max(g.y0 - y, y - g.y1) - lim > BOX_SLACK) continue;
      if (!(segDist(x, y, g.a, g.b) > lim)) return false;
    }
    return true;
  };
  const sizeTract = (u: number, g: () => number) => u < 0.5 ? 1.6 + g() * 1.0 : u < 0.88 ? 2.6 + g() * 1.0 : 3.6 + g() * 0.8;
  const pass = function* (rnd: () => number, when: (() => number) | null, tractTries: number, edgeTries: number, near: number, shift: number): Generator<void> {
    const bead = (x: number, y: number, r0: number, at: LobuleBead['at'], th: number, [sx, sy]: [number, number]) => {
      const r = r0 * DEW_K, phase = when ? when() : rnd();
      // (a tract's big drops leave a trail, and so do the big drops of an interportal lymphatic)
      out.push({ x, y, r: r * px, ink: dewInk(r), phase, th, at, sx, sy, on: 1, trail: r0 >= LOBULE_TRAIL_R0 });
    };
    for (let k = 0; k < net.triads.length; k++) {
      const t = net.triads[k]!;
      if (k > 0) yield;
      // a few round the tract's lymphatic, open toward the lobule (7.5 to 18.5 px out, mostly small)
      const c = t.lv;
      for (let n = 0, j = 0; n < tractTries && j < LOBULE_DEW_PER.tract; n++) {
        const g = t.a + (rnd() - 0.5) * 2 * LOBULE_SEEP_FAN, rr = 7.5 + Math.pow(rnd(), near) * 11, r0 = sizeTract(rnd(), rnd);
        const x = c[0] + Math.cos(g) * rr * px, y = c[1] + Math.sin(g) * rr * px;
        if (!clear(x, y, r0 * DEW_K * px) || !dewFits(placed, x, y, r0 * px, px)) continue;
        bead(x, y, r0, 'tract', 0.4 + 0.4 * ((j + shift) / LOBULE_DEW_PER.tract), fromDisc(c, x, y)); j++;
      }
      // most of the dew: along the interportal lymphatic to the next tract. It leaves the lymphatic's line (2 to 5 px inside the lobule's rim) and seeps OUTWARD across the rim, its place
      // clear of the lymphatic's wall and of the interportal vein's, the drops spread along the line's middle 84%.
      const lt = edgeLymphatic(net, k);
      if (!lt) continue;
      for (let n = 0, j = 0; n < edgeTries && j < LOBULE_DEW_PER.edge; n++) {
        const f = 0.08 + 0.84 * rnd(), r0 = 1.2 + rnd() * (j % 3 === 0 ? 2.0 : 1.2), r = r0 * DEW_K * px;
        // (its place stands out from the line by the tube's wall, its own radius and a gap, and up to 12 px more)
        const d = (LT_PX + r0 * DEW_K + LOBULE_EDGE_GAP_PX + rnd() * 12) * px;
        const { p, n: nn } = arcAt(lt, f);
        // (the normal turned to point out of the lobule)
        const sg = nn[0] * p[0] + nn[1] * p[1] < 0 ? -1 : 1, x = p[0] + sg * nn[0] * d, y = p[1] + sg * nn[1] * d;
        if (!clear(x, y, r) || !clearOfInlet(x, y, r) || !dewFits(placed, x, y, r0 * px, px)) continue;
        bead(x, y, r0, 'edge', 0.05 + 0.5 * ((j + shift) / LOBULE_DEW_PER.edge), fromLine([sg * nn[0], sg * nn[1]], d)); j++;
      }
    }
  };
  yield* pass(dewRandom(11), null, 80, 160, 1.4, 0);
  yield;
  yield* pass(dewRandom(29), dewRandom(37), 400, 240, 1.2, 0.5);
  yield;
  // (how far each seeps on past its place: as far again, or less where that would cross the tract's other vessels, in twentieths)
  for (let i = 0; i < out.length; i++) {
    const b = out[i]!;
    if (i > 0 && i % 60 === 0) yield;
    let on = 20;
    while (on > 0 && !seepClear(b, on)) on--;
    b.on = on / 20;
  }
  return out;
}

/** The smallest a lobule drop is drawn on screen, its whole radius in CSS px (pt on an iPhone): Mohammad 9 Dec 2026, his card pick "At least 2 pt", after "No droplets" on
 *  the Ascites talk's whole-lobule slide, where the drops' radii were 0.5 to 1.8 pt and the clear straw did not read on the tract's fibres. Laid on softly, sqrt(r^2 + 2^2), so
 *  a drop well over it keeps its own size: close on a tract every drop is as approved. Its ink line, in CSS px, is the larger of its own and the v5 rule's (a fifth of the
 *  radius, 0.4 to 0.8 px), as the picked picture drew it (/mnt/project-files/lymph-dew-lobule-size-9dec/). */
export const LOBULE_DROP_MIN_PT = 2;
/** A drop of radius `r` and ink `ink` (both lobule radii / radii) where one lobule radius is `pxR` CSS px on screen: how much larger it is drawn (`k`) and its ink (its radii). */
export function lobuleDropOnScreen(r: number, ink: number, pxR: number): { k: number; ink: number } {
  if (!(pxR > 0) || !Number.isFinite(pxR)) return { k: 1, ink };
  const rPx = r * pxR, rF = Math.hypot(rPx, LOBULE_DROP_MIN_PT);
  return { k: rF / Math.max(rPx, 1e-6), ink: Math.max(ink * rPx, Math.min(0.8, Math.max(0.4, 0.2 * rF))) / rF };
}
/** The same on the GPU: CSS px per lobule radius at a place on the lobule (through the camera, the area's scale), and the drop's `k` and ink. Needs uR, uZ, uRes. */
const LOB_DROP_SCREEN_GLSL = /* glsl */ `
float lobPxPerR(vec2 w) {
  vec4 a = projectionMatrix * modelViewMatrix * vec4(w.x * uR, -w.y * uR, uZ, 1.0);
  vec4 b = projectionMatrix * modelViewMatrix * vec4((w.x + 0.01) * uR, -w.y * uR, uZ, 1.0);
  vec4 c = projectionMatrix * modelViewMatrix * vec4(w.x * uR, -(w.y + 0.01) * uR, uZ, 1.0);
  vec2 sa = a.xy / a.w * 0.5 * uRes, sb = b.xy / b.w * 0.5 * uRes - sa, sc = c.xy / c.w * 0.5 * uRes - sa;
  return sqrt(abs(sb.x * sc.y - sb.y * sc.x)) * 100.0;
}
vec2 lobDropOnScreen(float r, float ink, float pxR) {
  float rPx = r * pxR, rF = sqrt(rPx * rPx + ${glslNum(LOBULE_DROP_MIN_PT * LOBULE_DROP_MIN_PT)});
  return vec2(rF / max(rPx, 1e-6), max(ink * rPx, clamp(0.2 * rF, 0.4, 0.8)) / rF);
}`;

/** Where a bead is and how it shows at turn `turn` (the JS twin of BEAD_VS, for the tests and the node pictures): its centre (lobule radii, unwarped), its size and opacity (0..1),
 *  for the overflow `amount` and Reduce Motion's `still` (0..1); `pxR`, CSS px per lobule radius on screen, lays on the 2 pt floor (none: as in lobule radii). */
export function lobuleBeadNow(b: LobuleBead, turn: number, amount: number, still: number, pxR = Infinity): { c: P2; size: number; a: number; soft: number; ink: number; hue: number } {
  const sm = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const u = (((turn + b.phase) % 1) + 1) % 1, vis = sm(b.th, b.th + 0.2, amount), l = seepLife(u), hue = dropHue(u, DROP_HUE_AT.seep) * (1 - still) + still;
  const size = l[0] + (1 - l[0]) * still, a = l[1] + (1 - l[1]) * still, t = l[2] + (0.5 - l[2]) * still, k = (2 * t - 1) * (t < 0.5 ? 1 : b.on);
  const scr = lobuleDropOnScreen(b.r, b.ink, pxR);
  return { c: [b.x + b.sx * k, b.y + b.sy * k], size: size * vis * scr.k, a: a * vis, soft: DROP_BLUR * (1 - a), ink: scr.ink, hue };
}

/** A big drop's trail at turn `turn` (the JS twin of TRAIL_VS): where it sets off (the lymphatic's edge) and where its drop is now (unwarped), how much of the drop's whole path
 *  (`L`, lobule radii) it covers (`len`, 0..1) and its opacity; nothing for a drop that leaves none. */
export function lobuleTrailNow(b: LobuleBead, turn: number, amount: number, still: number): { from: P2; to: P2; len: number; L: number; a: number } {
  const now = lobuleBeadNow(b, turn, 0, 0), l = seepLife((((turn + b.phase) % 1) + 1) % 1), k = 2 * l[2] - 1, m = k < 0 ? k : k * b.on;
  const sm = (e0: number, e1: number, x: number) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  const a = b.trail ? TRAIL.a * l[1] * sm(b.th, b.th + 0.2, amount) * (1 - still) : 0;
  return { from: [b.x - b.sx, b.y - b.sy], to: now.c, len: (m + 1) / (1 + b.on), L: Math.hypot(b.sx, b.sy) * (1 + b.on), a };
}

const BEAD_VS = /* glsl */ `
uniform float uR;
uniform float uZ;
uniform vec2 uRes;
uniform float uT;
uniform float uStill;
uniform float uAmt;
uniform float uOn;
attribute vec2 aC;
attribute vec2 aQ;
attribute vec4 aB;
attribute vec3 aS;
varying vec2 vQ;
varying float vA;
varying float vW;
varying float vSoft;
varying float vHue;
${LOB_CLIP_VS_GLSL}
${LOB_WARP_GLSL}
${DEW_LIFE_GLSL}
${LOB_DROP_SCREEN_GLSL}
void main() {
  float vis = smoothstep(aB.w, aB.w + 0.2, uAmt), u = fract(uT + aB.z);
  // (it seeps out of its lymphatic through its place; under Reduce Motion it holds whole at its place)
  vec3 life = mix(seepLife(u), vec3(1.0, 1.0, 0.5), uStill);
  // (colourless as it appears, whole in colour as it starts to fade; whole under Reduce Motion)
  vHue = mix(dewHue(u, ${glslNum(DROP_HUE_AT.seep)}), 1.0, uStill);
  vA = life.y * vis * uOn;
  // (as blurred as it has faded: DROP_BLUR radii when gone)
  vSoft = ${glslNum(DROP_BLUR)} * (1.0 - life.y);
  float k = 2.0 * life.z - 1.0;
  vec2 c = aC + aS.xy * (k < 0.0 ? k : k * aS.z);
  vLobP = c;
  vec2 w = lobWarp(c);
  // (at least LOBULE_DROP_MIN_PT on screen, laid on softly; its ink with it)
  vec2 scr = lobDropOnScreen(aB.x, aB.y, lobPxPerR(w));
  vW = scr.y;
  // (its quad grows with the blur, which reaches past the outline as far as it reaches in: dropQuad)
  float q = ${glslNum(DROP_QUAD)} + ${glslNum(DROP_BLUR_OUT)} * vSoft;
  vQ = vec2(aQ.x, -aQ.y) * q;
  vec2 p = w + aQ * q * aB.x * scr.x * max(life.x * vis, 0.001);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x * uR, -p.y * uR, uZ, 1.0);
}`;
const BEAD_FS = /* glsl */ `
uniform float uPeak;
varying vec2 vQ;
varying float vA;
varying float vW;
varying float vSoft;
varying float vHue;
${DEW_DROP_UNIFORMS_GLSL}
${FADE_GLSL}
${LOB_CLIP_FS_GLSL}
${DEW_DROP_GLSL}
void main() {
  float px = max(fwidth(vQ.x), fwidth(vQ.y));
  if (vA < 0.002 || fadedOut() || lobClipped()) discard;
  vec4 b = dewDrop(vQ, vW, px, uStraw, uGather, uDropInk, vSoft, vHue);
  if (b.a < 0.002) discard;
  gl_FragColor = b * (vA * uPeak);
}`;
// A big drop's trail: a strip along its seep from the lymphatic's edge (v 0) to as far as it seeps on (v 1), drawn up to the drop; the liver runners' soft streak (DEW_TRAIL_GLSL).
const TRAIL_VS = /* glsl */ `
uniform float uR;
uniform float uZ;
uniform vec2 uRes;
uniform float uT;
uniform float uStill;
uniform float uAmt;
uniform float uOn;
attribute vec2 aC;
attribute vec3 aS;
attribute vec4 aB;
attribute vec2 aV;
varying float vV;
varying float vX;
varying float vHalf;
varying float vA;
varying float vLen;
varying float vOut;
${LOB_CLIP_VS_GLSL}
${LOB_WARP_GLSL}
${DEW_LIFE_GLSL}
${LOB_DROP_SCREEN_GLSL}
void main() {
  // (as wide as its drop is drawn: the drop's 2 pt floor, at its place)
  float r = aB.x * lobDropOnScreen(aB.x, 0.0, lobPxPerR(lobWarp(aC))).x, on = aS.z, s = max(length(aS.xy), 1e-6), L = s * (1.0 + on);
  vec3 life = seepLife(fract(uT + aB.y));
  float k = 2.0 * life.z - 1.0, m = k < 0.0 ? k : k * on;
  vLen = (m + 1.0) / (1.0 + on);
  vV = aV.x;
  vHalf = ${glslNum(TRAIL.half)} * r;
  vOut = min(${glslNum(TRAIL.fadeOutR)} * r / L, ${glslNum(TRAIL.fadeOutMax)});
  vA = ${glslNum(TRAIL.a)} * life.y * smoothstep(aB.z, aB.z + 0.2, uAmt) * uOn * (1.0 - uStill);
  vX = aV.y * (vHalf + ${glslNum(2 * LOBULE_DEW_PX)});
  vec2 d = aS.xy / s, c = aC + aS.xy * (aV.x * (1.0 + on) - 1.0) + vec2(-d.y, d.x) * vX;
  vLobP = c;
  vec2 p = lobWarp(c);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x * uR, -p.y * uR, uZ, 1.0);
}`;
const TRAIL_FS = /* glsl */ `
uniform vec3 uTrail;
varying float vV;
varying float vX;
varying float vHalf;
varying float vA;
varying float vLen;
varying float vOut;
${FADE_GLSL}
${LOB_CLIP_FS_GLSL}
${DEW_TRAIL_GLSL}
void main() {
  float px = fwidth(vX);
  if (vA < 0.002 || vV > vLen || fadedOut() || lobClipped()) discard;
  float a = dewTrail(vV, vLen, vX, vHalf, px, vOut) * vA;
  if (a < 0.002) discard;
  gl_FragColor = vec4(uTrail * a, a);
}`;
const WASH_VS = /* glsl */ `
uniform float uR;
uniform float uZ;
${LOB_CLIP_VS_GLSL}
${LOB_WARP_GLSL}
void main() {
  vLobP = position.xy;
  vec2 p = lobWarp(position.xy);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x * uR, -p.y * uR, uZ, 1.0);
}`;
// (the mock's radial wash: 0.26 near the centre, 0.18 at 0.8 of the way out, 0.1 at the corners)
const WASH_FS = /* glsl */ `
uniform vec3 uWashC;
uniform float uWash;
${FADE_GLSL}
${LOB_CLIP_FS_GLSL}
void main() {
  if (uWash < 0.002 || fadedOut() || lobClipped()) discard;
  float r = length(vLobP);
  float a = r < 0.1 ? 0.26 : r < 0.8 ? mix(0.26, 0.18, (r - 0.1) / 0.7) : mix(0.18, 0.1, clamp((r - 0.8) / 0.2, 0.0, 1.0));
  gl_FragColor = vec4(uWashC * a, a) * uWash;
}`;
/** The programs, for the GLSL compile test (src/debug/gl-auto.ts reads GL_PROGRAMS). */
export const GL_PROGRAMS = [
  { name: 'lobule dew', vs: BEAD_VS, fs: BEAD_FS },
  { name: 'lobule dew trail', vs: TRAIL_VS, fs: TRAIL_FS },
  { name: 'lobule dew wash', vs: WASH_VS, fs: WASH_FS },
] as const;

const premult = { transparent: true, depthTest: true, depthWrite: false, side: DoubleSide, toneMapped: false,
  blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor } as const;

/** The lobule's dew, its big drops' trails and its wash: three meshes for the lobule's group. `step` each frame; true while anything moves. */
export class LobuleDew {
  readonly beads: Mesh;
  readonly trails: Mesh;
  readonly wash: Mesh;
  /** The beads, once placed (none before: `lazy`, placeSteps). */
  placed: readonly LobuleBead[] = [];
  private readonly bm: ShaderMaterial;
  private readonly tm: ShaderMaterial;
  private readonly wm: ShaderMaterial;
  private turn = 0;
  private stillK = NaN;
  private at = -1;
  private readonly net: LobuleNet;
  private placing: Generator<void, LobuleBead[]> | null = null;
  /** The beads are placed and laid in their meshes. */
  laid = false;
  /** `R` scene units per lobule radius; `z` the beads' height (over every tube), `washZ` the wash's (over the cells, under the vessels).
   *  `lazy`: the beads are placed later, a piece a step (placeSteps: the Lobule's constructor was one background step of 25 ms cold in node, 11 of it this); now otherwise. */
  constructor(net: LobuleNet, R: number, z: number, washZ: number, fade: { value: number }, warp: { value: Vector2[] }, clip: LobClipUniforms, res: { value: Vector2 }, lazy = false) {
    this.net = net;
    const g = new BufferGeometry();
    this.bm = new ShaderMaterial({ name: 'lobule dew', vertexShader: BEAD_VS, fragmentShader: BEAD_FS, ...premult,
      uniforms: { uR: { value: R }, uZ: { value: z }, uRes: res, uT: { value: 0 }, uStill: { value: 0 }, uAmt: { value: 0 }, uOn: { value: 0 }, uPeak: { value: DEW_PEAK },
        ...dewDropUniforms(), fade, uWarp: warp, ...clip } });
    this.beads = new Mesh(g, this.bm);
    this.beads.name = 'lobule3d/dew'; this.beads.frustumCulled = false; this.beads.renderOrder = ORDER.lobuleDew; gate(this.beads, 0);
    // the big drops' trails: a strip of 8 steps each along its seep, sharing the beads' cycle
    const tg = new BufferGeometry();
    const bu = this.bm.uniforms;
    this.tm = new ShaderMaterial({ name: 'lobule dew trail', vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, ...premult,
      uniforms: { uR: bu.uR!, uZ: bu.uZ!, uRes: res, uT: bu.uT!, uStill: bu.uStill!, uAmt: bu.uAmt!, uOn: bu.uOn!, uTrail: { value: new Color() }, fade, uWarp: warp, ...clip } });
    this.trails = new Mesh(tg, this.tm);
    this.trails.name = 'lobule3d/dew-trails'; this.trails.frustumCulled = false; this.trails.renderOrder = ORDER.lobuleDewTrail; gate(this.trails, 0);
    // the wash: the lobule's own hexagon (its corners about its centre), warped with it
    const wg = new BufferGeometry(), P: number[] = [0, 0, 0], W: number[] = [];
    net.corners.forEach((c, i) => { P.push(c[0], c[1], 0); W.push(0, i + 1, ((i + 1) % 6) + 1); });
    wg.setAttribute('position', new Float32BufferAttribute(P, 3)); wg.setIndex(W);
    this.wm = new ShaderMaterial({ name: 'lobule dew wash', vertexShader: WASH_VS, fragmentShader: WASH_FS, ...premult,
      uniforms: { uR: { value: R }, uZ: { value: washZ }, uWash: { value: 0 }, uWashC: { value: new Color() }, fade, uWarp: warp, ...clip } });
    this.wash = new Mesh(wg, this.wm);
    this.wash.name = 'lobule3d/dew-wash'; this.wash.frustumCulled = false; this.wash.renderOrder = ORDER.lobuleWash; gate(this.wash, 0);
    this.applyLook('light');
    // (the meshes stand empty until their beads are laid: their programs are made with the rest, the beads come in a step of their own)
    if (lazy) this.layIn([]); else this.layIn(lobuleDew(net));
    this.laid = !lazy;
  }
  /** The placing in steps (Lobule3D's vessel steps): true each step until the beads are laid. */
  *placeSteps(): Generator<void> {
    if (this.laid) return;
    this.placing ??= lobuleDewSteps(this.net);
    for (;;) {
      const r = this.placing.next();
      if (r.done) { this.placing = null; this.layIn(r.value); this.laid = true; return; }
      yield;
    }
  }
  /** The beads and the big drops' trails written into their meshes. */
  private layIn(placed: readonly LobuleBead[]): void {
    this.placed = placed;
    const n = placed.length, C = new Float32Array(n * 8), Q = new Float32Array(n * 8), B = new Float32Array(n * 16), Sp = new Float32Array(n * 12);
    const I: number[] = [];
    placed.forEach((b, i) => {
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([qx, qy], k) => {
        const v = i * 4 + k;
        C.set([b.x, b.y], v * 2); Q.set([qx!, qy!], v * 2); B.set([b.r, b.ink, b.phase, b.th], v * 4); Sp.set([b.sx, b.sy, b.on], v * 3);
      });
      I.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = this.beads.geometry;
    g.setAttribute('position', new Float32BufferAttribute(new Float32Array(n * 12), 3));
    g.setAttribute('aC', new Float32BufferAttribute(C, 2)); g.setAttribute('aQ', new Float32BufferAttribute(Q, 2)); g.setAttribute('aB', new Float32BufferAttribute(B, 4));
    g.setAttribute('aS', new Float32BufferAttribute(Sp, 3));
    g.setIndex(I);
    const tr = placed.filter((b) => b.trail), S = 8, tc: number[] = [], ts: number[] = [], tb: number[] = [], tv: number[] = [], ti: number[] = [];
    tr.forEach((b, j) => {
      for (let k = 0; k <= S; k++) for (const side of [-1, 1]) { tc.push(b.x, b.y); ts.push(b.sx, b.sy, b.on); tb.push(b.r, b.phase, b.th, 0); tv.push(k / S, side); }
      for (let k = 0; k < S; k++) { const a = j * (S + 1) * 2 + k * 2; ti.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    });
    const tg = this.trails.geometry;
    tg.setAttribute('position', new Float32BufferAttribute(new Float32Array(tc.length / 2 * 3), 3));
    tg.setAttribute('aC', new Float32BufferAttribute(tc, 2)); tg.setAttribute('aS', new Float32BufferAttribute(ts, 3)); tg.setAttribute('aB', new Float32BufferAttribute(tb, 4));
    tg.setAttribute('aV', new Float32BufferAttribute(tv, 2)); tg.setIndex(ti);
  }
  applyLook(look: LookId): void {
    const c = dewColours(look);
    setDewDrop(this.bm.uniforms, c);
    (this.tm.uniforms.uTrail!.value as Color).setRGB(...c.trail);
    (this.wm.uniforms.uWashC!.value as Color).setRGB(...c.wash);
  }
  /** One frame. `amount`: how much dew the overflow makes (0..1, the model's, eased); `on`: the slide's ask times the lymph layer's fade (0..1, eased); `washOn` the slide's
   *  ask alone; `rate`: the flow's eased rate (1 running, slower under Reduce Motion, 0 paused), which the cycle runs with. True while anything moves. */
  step(now: number, amount: number, on: number, washOn: number, rate: number): boolean {
    const dt = this.at < 0 ? 0 : Math.min(clock.hitchCap(100), Math.max(0, now - this.at));
    this.at = now;
    const shows = gate(this.beads, amount * on, 0.002), washes = gate(this.wash, amount * washOn, 0.002);
    gate(this.trails, this.placed.some((b) => b.trail) ? amount * on : 0, 0.002);
    const u = this.bm.uniforms;
    u.uAmt!.value = amount; u.uOn!.value = on; this.wm.uniforms.uWash!.value = amount * washOn;
    // (Reduce Motion: every bead eases whole and holds still over D_SMALL, never in one frame)
    const goal = dewMotion.still ? 1 : 0;
    let moving = false;
    if (Number.isNaN(this.stillK)) this.stillK = goal;
    else if (this.stillK !== goal) { const s = dt / D_SMALL, gap = goal - this.stillK; this.stillK = Math.abs(gap) <= s ? goal : this.stillK + Math.sign(gap) * s; moving = true; }
    u.uStill!.value = this.stillK;
    const run = Math.max(0, rate) * (1 - this.stillK);
    if (shows && run > 0) { this.turn = (this.turn + (dt / 1000 / DEW_PERIOD_S) * run) % 1; u.uT!.value = this.turn; moving = true; }
    return moving && (shows || washes);
  }
  dispose(): void { this.beads.geometry.dispose(); this.bm.dispose(); this.trails.geometry.dispose(); this.tm.dispose(); this.wash.geometry.dispose(); this.wm.dispose(); }
}
