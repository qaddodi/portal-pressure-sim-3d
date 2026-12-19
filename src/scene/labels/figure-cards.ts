// What a slide stands on the figure besides the station names: a mark's words ("Clot", "Covered stent"), the numbered steps and the calipers' and
// brackets' readings. Every reading is a tag (tag-dom.ts): words with the labels' halo, and a leader where they stand away from what they name. There is no card, no glass and no pointer
// here to draw a speech bubble with (Mohammad, 22 and 23 Nov). The place is named, not projected: a vessel (its middle), a station, a point of the 2D plate, so the layer follows the camera by
// itself. Layout (`placeCards`) is pure and judged in node; `FigureCards` builds the DOM once and writes only transform and opacity per frame.
// Like every label here the tags ride the picture (C-01, Mohammad 30 Nov: "the labels should be unified across the app and act similar way"): a glide, a tilt, a follow or the hand carries each tag
// with the point it names (its solved place plus that point's drift); only a cut (a point that jumps more than FOLLOW_JUMP px in a frame, not by the hand) fades them out and back FADE.settleMs after.
// Once the picture has been still for FOLLOW_MS they are placed again: a tag whose carried place is still clear stays where it stands; one that must move fades out and comes back at its new place.
import { Vector3 } from 'three';
import { FADE } from './alpha.ts';
import { HandWatch, isCut, type HandView } from './hand-watch.ts';
import { FOLLOW_JUMP } from './ride.ts';
import { type Box, hits, within, grow, crosses, segsCross } from './geometry.ts';
import { PILL_GAP, tagType, tagSize, type TagType, type Measure } from './cath.ts';
import { calloutClaims } from './callout-claims.ts';
import { lobuleLines, type CourseLine } from './lobule-lines.ts';
import { PAIR_AIR, PAIR_AT, PAIR_RING_R, PAIR_SIN_AT, PAIR_STROKE, ringDisc } from './pair.ts';
import { AIR_BLOCKER, LineGrid, onLine } from './solver.ts';
import { makeTag, words, fade, place, size, show, painted, TagLead, type Tag } from './tag-dom.ts';
import { boxLeader, leaderToEdge, leaderShort, LEAD_AIR } from './tag-lead.ts';
import { restyle } from './roll.ts';
import { LS, RING_STROKE, type Vp } from './type.ts';
import { stationById, curveOf, nodeAt } from './stations.ts';
import { NETWORK_BY_ID } from '../vessels/network.ts';
import { x3, y3, UNITS_PER_SCENE } from '../figure-frame.ts';
import { scopeClaims, clearParam } from './scope-claims.ts';
import { RING, BADGE_R } from '../disease/kit/scope-lens-rule.js';
import { RING_REST } from '../disease/scope-ring.ts';
import { spanOf, spanStrokes } from './span-math.ts';
import { TIP_FADE_2D } from '../vessels/fade-table.ts';
import { clock } from '../../clock/frame.ts';

/** Where a card points: a vessel's middle, a station, a point of the 2D plate (organs, the spleen's ends), or a node of the 2D figure. */
export type Anchor =
  | { edge: string }
  | { edges: readonly string[] }
  | { station: string }
  // (a point of the 2D figure has no depth of its own: `z` is where it stands, scene units: organs/organ-front.ts for an organ, stream-fit.ts for the tear)
  | { at2d: readonly [number, number]; z: number }
  | { node: string }
  | { lobule: string };

/** A bracket on the Circuit between two stations (a slide's `span`): its words, as printed, standing under its middle. */
export interface FigSpan { id: string; from: string; to: string; text: string }
export type CardKind = 'mark' | 'step';
export interface FigCard {
  id: string; kind: CardKind;
  /** The words (a mark's label). */
  text: string; value?: string; unit?: string;
  /** The colour token (2D: 'pv', '--tour-sys', 'accent'), or one of the card tones: block (danger), treat (accent), note (the quiet ink). */
  tone: string;
  anchor: Anchor;
  /** The tag stands below its point. */
  below?: boolean;
  /** ms after the slide lands (a glow step). */
  at?: number;
  /** The number in a step's circle. */
  n?: number;
  /** A step: the vessel's half width on screen is read live; a group's number stands between its vessels with a leader to the middle of each (2D stage-label-solve.js, `fans`). */
  group?: readonly string[];
}
/** The calipers across the varices' own vessels (the slide's `calipers: ['varix']` and the marked columns): the ones that keep clear of the scope ring. */
export const VARIX_CALIPERS: ReadonlySet<string> = new Set(['varix', 'C1a', 'C1b']);
export interface FigCaliper {
  id: string;
  /** An organ's long axis, pole to pole on the drawn organ (the spleen's, which grows with its size: CardDeps.organEnds), or a line across a vessel at its middle. */
  line: { organ: string } | { across: string };
  text: string;
}

/** A slide's ring on the figure (2D lobule-zoom-labels.js RING_STROKE, RING_GAP): its stroke, the air a label keeps off it, its least radius, px. */
export { RING_STROKE };
const ringPx = (r: number) => Math.max(10, Math.round(r * 10) / 10);
/** The label of a ring stands this far (px) off the leader's end, so the line never runs in under the letters (2D CALL_GAP). */
export const RING_LABEL_GAP = 7;
/** The leader's least length beyond the ring's stroke, px (2D lobule-zoom-records.js: `Math.max(0, 16 - lead)`). Root cause of the ring with no line (23 Nov, the SOS slide): the words stood RING_STROKE/2 + 8 off the ring and the leader stops
 *  RING_LABEL_GAP short of them, so straight above or below (the first spot tried) it was 3 px, under ringLeader's 4 px, and it was null on every slide. */
export const RING_LEAD_MIN = 16;
/** The air the words keep off a ring (its centre line out to the words' box): half the stroke, the leader, and the gap the leader stops short of the words. */
export const RING_AIR = RING_STROKE / 2 + RING_LEAD_MIN + RING_LABEL_GAP;

/** A varix's size reads as a callout, not a ruler (3 Dec): no line or ticks across the vessel, the words ("7.3 mm") stand clear of it
 *  on a thin leader to its wall, like every other figure callout. Only a line across a varix vessel; the spleen and the stents keep their rulers. */
export const isVarixCallout = (c: { id: string; line: FigCaliper['line'] }): boolean => 'across' in c.line && VARIX_CALIPERS.has(c.id);

/** A caliper's or span's three nodes, taken out together (only once it is at opacity 0, or the layer is going): the one place they leave. */
function takeOut(r: { root: Element; card: Tag; lead: TagLead }): void { for (const n of [r.root, r.card.root, r.lead.root]) n.remove(); }

/** A leader from a ring's edge to its label: it starts on the ring (at its radius, on the line to the label's centre) and stops RING_LABEL_GAP short of the label's box, where that line enters it.
 *  null when the label stands too close for a line to show. */
export function ringLeader(at: { x: number; y: number }, r: number, box: Box): [number, number, number, number] | null {
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, dx = cx - at.x, dy = cy - at.y, len = Math.hypot(dx, dy);
  if (len < 1e-6) return null;
  // where the line from the ring's centre to the label's centre enters the label's box grown by the gap (the slab test, per axis)
  const g = RING_LABEL_GAP, lo = [box.x0 - g, box.y0 - g], hi = [box.x1 + g, box.y1 + g], from = [at.x, at.y], d = [dx, dy];
  let t0 = 0;
  for (let i = 0; i < 2; i++) {
    if (Math.abs(d[i]!) < 1e-9) { if (from[i]! < lo[i]! || from[i]! > hi[i]!) return null; continue; }
    const a = (lo[i]! - from[i]!) / d[i]!, b = (hi[i]! - from[i]!) / d[i]!;
    t0 = Math.max(t0, Math.min(a, b));
  }
  const end = Math.min(t0, 1) * len;
  if (end - r < 4) return null;
  return [at.x + (dx / len) * r, at.y + (dy / len) * r, at.x + (dx / len) * end, at.y + (dy / len) * end];
}

/** How near its point a step's number may stand, at least (2D STEP_LEAD_GAP), px. */
export const STEP_LEAD_GAP = 10;
/** Inter's line, 1.21 em (ascent 0.969 + descent 0.241): a line of words is sized in node, not asked of the page. */
const normal = (px: number) => px * (0.96875 + 0.2412);
const ceil2 = (n: number) => Math.ceil(n * 100) / 100;

/** A mark on the figure (a vessel's, an organ's) is a coloured label with a leader; only a slide's lobule pointer (a ring, its own leader) and the other card kinds are not. */
export const isLabelMark = (c: FigCard): boolean => c.kind === 'mark' && !('lobule' in c.anchor);
/** The label's weight (labels.css `.cl[data-fig="mark"] .cl-k`), and the air round its words in its box, px. */
const MARK_WEIGHT = 650;
const MARK_AIR = 2;

export { boxLeader, leaderToEdge, LEAD_AIR };
/** One leader as the figure draws it: its point, its line, whether it ends in a dot, and (to a vessel's wall) how far from the point it may end. */
export interface LeadSeg { p: { x: number; y: number } | null; seg: [number, number, number, number] | null; dotted: boolean; cap: number | null }

/** The cards (and the key, the bar) a callout keeps off, each grown by the station names' own air (solver.ts AIR_BLOCKER): the keep-out was the card's bare edge, so the gastroesophageal junction's words stood
 *  flush under the patient card, their halo touching it (capture 572259fd, varices 2.2 to 2.4). */
export const cardKeepOut = (blockers: readonly Box[]): Box[] => blockers.map((b) => grow(b, AIR_BLOCKER));

/** A card's size: a mark is one line of words (a vessel's, an organ's, the lobule's ring callout: the station names' look, words with a halo, its box its words and a breath of air); a step's
 *  number is a bold numeral (its box the old disc's size, so it stands where it did). */
export function cardSize(c: FigCard, t: TagType, measure: Measure): { w: number; h: number } {
  if (c.kind === 'mark') return { w: ceil2(measure(c.text, t.name, MARK_WEIGHT, 0) + 2 * MARK_AIR), h: ceil2(normal(t.name) + 2 * MARK_AIR) };
  const d = Math.round(t.name * 1.9);
  return { w: d, h: d };
}

export interface CardIn { id: string; /** the lower of a pair of readings on one sinusoid (pair.ts): its words stand straight below the ring, never moved to clear ground */ pair?: boolean; /** boxes its words keep off (the pair's other ring) */ avoid?: readonly Box[]; /** a slide's ring on the figure (2D's lobule pointer): its radius with its stroke and air, px; the card stands clear of it, the leader runs from its edge */ ring?: number; /** the point it names, canvas px */ x: number; y: number; w: number; h: number; below?: boolean; /** a step's number: how far its edge stands from the point it names, px (2D `near`); it stands off the point, on a leader to it */ near?: number }
export interface CardOut { id: string; /** the words' corner */ x0: number; y0: number; /** the words and the run of a leader to their point (a station's name keeps clear of all of it) */ box: Box; /** false: no clear place in the view (the tag waits) */ ok: boolean; /** the words stand at their own spot (no leader needed), not where the sweep put them */ direct?: boolean }

const overlap = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

type Seg = [number, number, number, number];
/** What a callout's leader costs where its words would stand (HUMANIZED-DESIGN section 6: leaders never cross, 8 px of air; review 3 Dec P-07: only the words' box was priced, so a far spot's
 *  long diagonal leader could run under a card, through another callout's words or across another leader). `seg` runs from the words' edge to the point. A crossing of a card, of an earlier
 *  callout's words or of an earlier leader costs as much as standing on a card; each vessel it crosses on the way costs a little (the vessel it names is not counted: the last LEAD_END px). */
export const LEAD_CROSS = 1e4, LEAD_VESSEL = 6, LEAD_END = 8;
export function leadCost(seg: Seg | null, hold: readonly Box[], placed: readonly Box[], leads: readonly Seg[], vessel?: (seg: Seg) => number): number {
  if (!seg) return 0;
  let cost = 0;
  // (a box the point itself stands in is not counted: every leader to that point would cross it, and the point's own seen-ness is decided before, seenU)
  const at = (b: Box) => seg[2] >= b.x0 && seg[2] <= b.x1 && seg[3] >= b.y0 && seg[3] <= b.y1;
  for (const b of hold) if (!at(b) && crosses(seg[0], seg[1], seg[2], seg[3], b)) cost += LEAD_CROSS;
  for (const b of placed) if (!at(b) && crosses(seg[0], seg[1], seg[2], seg[3], b)) cost += LEAD_CROSS;
  for (const l of leads) if (segsCross(seg, l)) cost += LEAD_CROSS;
  if (vessel) {
    const len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]);
    if (len > LEAD_END + 1) {
      const k = (len - LEAD_END) / len, cut: Seg = [seg[0], seg[1], seg[0] + (seg[2] - seg[0]) * k, seg[1] + (seg[3] - seg[1]) * k];
      cost += LEAD_VESSEL * Math.min(vessel(cut), 6);
    }
  }
  return cost;
}
/** A words box's leader to its point: from the nearest point of the box (tag-lead.ts boxLeader); null when the words stand on it. */
const leadOf = (b: Box, x: number, y: number): Seg | null => boxLeader({ x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }, { x, y });
/** A step's leader: from its circle's edge to the point. */
const stepLeadOf = (b: Box, x: number, y: number): Seg | null => stepLeader({ cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, r: (b.x1 - b.x0) / 2 }, { x, y });

/** A ring's or a pair's run from its words to the ring's edge (the words' box at `o`, the ring round the point): null where the words stand on the ring. */
export function ringLeadOf(it: Pick<CardIn, 'x' | 'y' | 'w' | 'h' | 'ring' | 'pair'>, o: Pick<CardOut, 'x0' | 'y0'>): Seg | null {
  const g = leadOf({ x0: o.x0, y0: o.y0, x1: o.x0 + it.w, y1: o.y0 + it.h }, it.x, it.y);
  if (!g) return null;
  const r = it.pair ? PAIR_RING_R : it.ring ?? 0, len = Math.hypot(g[2] - g[0], g[3] - g[1]);
  if (len <= r + 1) return null;
  const k = (len - r) / len;
  return [g[0], g[1], g[0] + (g[2] - g[0]) * k, g[1] + (g[3] - g[1]) * k];
}

/** The directions a step's number tries, in 2D's order (stage-label-solve.js placeMulti: NE, NW, SE, SW, N, S, E, W): the first that is clear wins. */
export const STEP_DIRS: readonly (readonly [number, number])[] = [[1, -1], [-1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]].map(([x, y]) => { const n = Math.hypot(x!, y!); return [x! / n, y! / n] as const; });

/** A step's number (a circle) by the point it names: its edge `near` px from the point, off the vessel, in the first of eight directions that is in view and clear of the cards; where none is, the
 *  one that covers least. The point stands on a leader from the circle (stepLeader). Before, the circle stood straight above or below the point at the callout gap, on the vessel it numbered or far from it. */
export function placeStep(it: CardIn, view: Box, blockers: readonly Box[], placed: readonly Box[], leads: readonly Seg[] = [], vessel?: (seg: Seg) => number): CardOut {
  const r = it.w / 2, d = r + (it.near ?? 10);
  let best: { cost: number; o: CardOut } | null = null;
  STEP_DIRS.forEach(([ux, uy], i) => {
    const cx = it.x + ux * d, cy = it.y + uy * d, box: Box = { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r };
    let cost = i * 0.01;
    if (!within(box, view)) cost += 1e6;
    for (const b of blockers) if (hits(box, b)) cost += 1e4 + overlap(box, b);
    for (const b of placed) if (hits(box, b)) cost += 1e4 + overlap(box, b);
    // (and as few vessels as it can: UI review 4 Dec, B-03, the step's leader was the one leader not priced for the vessels it crosses)
    cost += leadCost(stepLeadOf(box, it.x, it.y), blockers, placed, leads, vessel);
    const o: CardOut = { id: it.id, x0: box.x0, y0: box.y0, box, ok: cost < 1e4 };
    if (!best || cost < best.cost) best = { cost, o };
  });
  // Every direction is out of view or under a card: the nearest clear place within a leader's reach, never one under a card (Mohammad, 3 Dec, Sites 2 on an iPhone Pro Max: the splanchnic veins'
  // "1" took "the one that covers least", which was under the words card, so the words named a number the figure did not show and its leader came out from under the card to the splenic vein).
  // None within that reach: the nearest clear place in the whole view, on a leader that crosses nothing (review 3 Dec P-17: the number was hidden while the words still named it).
  if (!best!.o.ok) { const f = stepSpot(it, view, blockers, placed, leads, STEP_REACH, vessel) ?? stepSpot(it, view, blockers, placed, leads, Infinity, vessel); if (f) return f; }
  return best!.o;
}

/** How far inside the view's edge and outside a card a card's point must stand to be seen (px), and how finely a vessel is searched for such a point. */
const SEEN_INSET = 6, SEEN_SAMPLES = 40;
/** The farthest (px, centre to the point) a step's number stands on its fallback search, and that search's grid. */
export const STEP_REACH = 140;
const STEP_GRID = 4;
/** The clear place nearest a step's point for its number (the circle's box): in view, clear of every card and the cards placed before it,
 *  its edge at least `near` from the point. null when none within STEP_REACH. */
export function stepSpot(it: CardIn, view: Box, blockers: readonly Box[], placed: readonly Box[], leads: readonly Seg[] = [], reach = STEP_REACH, vessel?: (seg: Seg) => number): CardOut | null {
  const r = it.w / 2, least = r + (it.near ?? 10);
  // (the nearest place whose leader crosses no vessel, else the nearest that crosses one: UI review 4 Dec, B-03)
  let best: { d: number; box: Box } | null = null, crossing: { d: number; box: Box } | null = null;
  // (past STEP_REACH the search runs over the view itself, on a coarser grid)
  const grid = Number.isFinite(reach) ? STEP_GRID : 8;
  const ys0 = Number.isFinite(reach) ? it.y - reach : view.y0 + r, ys1 = Number.isFinite(reach) ? it.y + reach : view.y1 - r;
  const xs0 = Number.isFinite(reach) ? it.x - reach : view.x0 + r, xs1 = Number.isFinite(reach) ? it.x + reach : view.x1 - r;
  for (let cy = ys0; cy <= ys1; cy += grid) {
    for (let cx = xs0; cx <= xs1; cx += grid) {
      const d = Math.hypot(cx - it.x, cy - it.y);
      if (d < least || d > reach || (best && d >= best.d)) continue;
      const box: Box = { x0: cx - r, y0: cy - r, x1: cx + r, y1: cy + r };
      if (!within(box, view) || blockers.some((b) => hits(box, b)) || placed.some((b) => hits(box, b))) continue;
      const g = stepLeadOf(box, it.x, it.y);
      if (leadCost(g, blockers, placed, leads) > 0) continue;
      if (vessel && leadCost(g, [], [], [], vessel) > 0) { if (!crossing || d < crossing.d) crossing = { d, box }; continue; }
      best = { d, box };
    }
  }
  const pick = best ?? crossing;
  return pick ? { id: it.id, x0: pick.box.x0, y0: pick.box.y0, box: pick.box, ok: true } : null;
}

/** Whether a step's or a mark's leader ends in a dot: only where it names a point that is not a vessel (an organ, a station, a node), never on a vessel or a group of vessels (plan 21b), where each line's end at the vessel's edge is the mark. */
export const leadHasDot = (anchor: Anchor): boolean => !('edge' in anchor) && !('edges' in anchor);

/** A leader from a step's circle to a point it names: it starts on the circle's edge, on the line to the point, and ends at the point. null when the point stands inside the circle. */
export function stepLeader(circle: { cx: number; cy: number; r: number }, to: { x: number; y: number }): [number, number, number, number] | null {
  const dx = to.x - circle.cx, dy = to.y - circle.cy, len = Math.hypot(dx, dy);
  if (len <= circle.r + 1) return null;
  return [circle.cx + (dx / len) * circle.r, circle.cy + (dy / len) * circle.r, to.x, to.y];
}

/** Where each card stands (the 2D callout rule: above its point, or below it, slid sideways until it clears the cards, the view's edges and the others; the first clear
 *  spot in that order wins, and a card with none takes the one that covers least). In order, so the first of a slide has its pick. */
export function placeCards(
  items: readonly CardIn[], view: Box, blockers: readonly Box[], before: readonly Box[] = [], courses: readonly CourseLine[] = [], vessels: readonly CourseLine[] = [],
): CardOut[] {
  const placed: Box[] = [...before];
  // (the body figure's vessels on the screen: a mark's words keep off them where a place near the point allows, C-D14)
  const vgrid = vessels.length ? new LineGrid(vessels.map((l) => [l[0], l[1], l[2], l[3]] as const)) : null;
  const onVessel = (b: Box): number => { let n = 0; vgrid?.some(b.x0, b.y0, b.x1, b.y1, 0, (l) => { if (onLine(l, b, 0)) n++; return false; }); return n; };
  // (the vessels a leader crosses on its way: a vessel line whose segment it properly crosses)
  const segVessels = vgrid ? (g: Seg): number => {
    let n = 0;
    vgrid.some(Math.min(g[0], g[2]), Math.min(g[1], g[3]), Math.max(g[0], g[2]), Math.max(g[1], g[3]), 0, (l) => { if (segsCross(g, [l[0], l[1], l[2], l[3]])) n++; return false; });
    return n;
  } : undefined;
  // (the leaders of the callouts placed so far: a later one never crosses them)
  const leads: Seg[] = [];
  const keepLead = (o: CardOut, it: CardIn) => {
    if (!o.ok) return;
    // (a ring's or a pair's run from its words to the ring is a leader too: a later callout's never crosses it; UI review 4 Dec, B-04)
    if (it.pair || it.ring) { const g = ringLeadOf(it, o); if (g) leads.push(g); return; }
    const own: Box = it.near != null ? o.box : { x0: o.x0, y0: o.y0, x1: o.x0 + it.w, y1: o.y0 + it.h };
    const g = it.near != null ? stepLeadOf(own, it.x, it.y) : leadOf(own, it.x, it.y);
    if (g) leads.push(g);
  };
  // The biggest card first (a stable sort: equal areas keep the slide's order): a small mark that stood first in the middle of a short view left bands too thin for a bigger card.
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => b.it.w * b.it.h - a.it.w * a.it.h || a.i - b.i);
  const out: CardOut[] = [];
  for (const { it } of order) {
    if (it.w >= view.x1 - view.x0) { const x0 = Math.max(it.x - it.w / 2, view.x0 + 4); out.push({ id: it.id, x0, y0: it.y, box: { x0, y0: it.y, x1: x0 + it.w, y1: it.y + it.h }, ok: false }); continue; }
    if (it.near != null) { const o = placeStep(it, view, blockers, placed, leads, segVessels); placed.push(o.box); out.push(o); keepLead(o, it); continue; }
    // a slide's ring callout stands its words in the clear between the vessels (the lobule's courses), as near its ring as such a place is: words over the net are hard to read
    if (it.ring && courses.length && !it.pair) { const o = placeClear(it, view, blockers, placed, courses); if (o) { placed.push(o.box); out.push(o); continue; } }
    const sides: boolean[] = it.below ? [false, true] : [true, false];
    const gap = it.ring ?? PILL_GAP, own = it.pair ? ringDisc(it.x, it.y) : it.ring ? { x0: it.x - it.ring, y0: it.y - it.ring, x1: it.x + it.ring, y1: it.y + it.ring } : null;
    const hold = own ? [...blockers, own, ...(it.avoid ?? [])] : blockers;
    let best: { cost: number; o: CardOut } | null = null;
    const steps = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1, 1.5, -1.5].map((k) => k * it.w);
    // a step's circle and the plain "none" cards stand diagonally off the point instead of straight above or below it
    for (const above of sides) for (const dx of steps) {
      const cx = it.x + dx, x0 = Math.min(Math.max(cx - it.w / 2, view.x0 + 4), view.x1 - it.w - 4), y0 = above ? it.y - gap - it.h : it.y + gap;
      const box: Box = { x0, y0, x1: x0 + it.w, y1: y0 + it.h };
      // (a pair's words claim only themselves: the run to the ring is a thin strip, cardClaims, so the pair's other ring and name are never under a box as wide as the words)
      const reach: Box = it.pair ? box : above ? { x0, y0, x1: box.x1, y1: Math.max(it.y, box.y1) } : { x0, y0: Math.min(it.y, y0), x1: box.x1, y1: box.y1 };
      let cost = Math.abs(dx) * 0.01 + (above === sides[0] ? 0 : 0.5);
      if (!within(box, view)) cost += 1e6;
      for (const b of hold) if (hits(box, b)) cost += 1e4 + overlap(box, b);
      for (const b of placed) if (hits(reach, b)) cost += 1e4 + overlap(reach, b);
      // (nor across an earlier card's leader: Budd-Chiari 8's DIPS words stood on the caudate lobe's leader, 4 Dec)
      for (const l of leads) if (crosses(l[0], l[1], l[2], l[3], box)) cost += 1e4;
      if (vgrid && !it.ring && !it.pair && cost < 1e4) cost += VESSEL_HIT * Math.min(onVessel(box), 6);
      // (the leader from the words to the point is priced too: it crosses no card, no earlier callout and no earlier leader, and as few vessels as it can)
      if (!it.ring && !it.pair) cost += leadCost(leadOf(box, it.x, it.y), hold, placed, leads, segVessels);
      const o: CardOut = { id: it.id, x0, y0, box: reach, ok: cost < 1e6 };
      if (!best || cost < best.cost) best = { cost, o };
      if (cost < 1) break;
    }
    // the sweep's best still has a vessel under its words: the nearest place on a grid that has none, within a leader's reach of the point
    if (vgrid && !it.ring && !it.pair && best!.cost >= VESSEL_HIT && best!.cost < 1e4) {
      const o = placeClear(it, view, blockers, placed, vessels, VESSEL_FAR);
      if (o) best = { cost: 0, o };
    }
    // No clear spot in the sweep above (a talk's cards and the key leave only a pocket far from the point): the nearest clear place anywhere in the view, rather than the one under a card.
    if (best!.cost >= 1e4) {
      const f = freeSpot(it, view, hold, placed, it.ring || it.pair ? [] : leads, it.ring || it.pair ? undefined : segVessels);
      if (f) best = { cost: 0, o: f };
    }
    placed.push(best!.o.box);
    out.push(best!.o);
    keepLead(best!.o, it);
  }
  const at = new Map(out.map((o) => [o.id, o] as const));
  return items.map((it) => at.get(it.id)!);   // (the slide's order back: the callers read the result by position)
}

/** The room the callouts have taken, for every other writer to keep off (callout-claims.ts): each placed card's words and leader run, and each ring's room (a pair's ring takes only its own small disc). */
export function cardClaims(ins: readonly CardIn[], outs: readonly CardOut[]): Box[] {
  const out: Box[] = outs.filter((o) => o.ok).map((o) => o.box);
  for (const i of ins) {
    if (!i.ring) continue;
    if (!i.pair) continue;   // (a ring's own room is cardRings': a wall for names' boxes, never for the dots inside it)
    out.push(ringDisc(i.x, i.y));
    // (the pair's leader: a thin strip from the ring to the words' near edge)
    const w = outs.find((o) => o.id === i.id);
    if (!w?.ok) continue;
    const x1 = Math.min(Math.max(i.x, w.box.x0), w.box.x1);
    out.push({ x0: Math.min(i.x, x1) - 1, y0: Math.min(i.y, w.box.y0), x1: Math.max(i.x, x1) + 1, y1: Math.max(i.y, w.box.y0) });
  }
  return out;
}

/**
 * The room each ring callout's ring takes (a square round it, the ring's radius and its air): the names stand outside it, and the dots of what it rings stand inside it
 * (callout-claims.ts `rings`, solver `encircled`).
 */
export function cardRings(ins: readonly CardIn[]): Box[] {
  return ins.filter((i) => i.ring && !i.pair).map((i) => ({ x0: i.x - i.ring!, y0: i.y - i.ring!, x1: i.x + i.ring!, y1: i.y + i.ring! }));
}

/** The air a callout's words keep from a vessel's centreline (px), tried widest first: the tube is drawn wider than its line and the words' halo
 *  is 3 px; on the smallest phone's zoomed lobule only the tighter ones leave any ground clear (wedge slide, iPhone 375 wide: none at 5 px,
 *  25 places at 0), so the air gives before the words go onto the vessels. */
const COURSE_AIRS = [5, 3, 0] as const;
/** The grid a ring callout's place is looked for on (px), and the farthest its words may stand from the ring's centre (px):
 *  past it the old sweep decides (words on the net, at least near the ring). */
const CLEAR_STEP = 6, CLEAR_FAR = 300;
/** What a vessel under a card's words costs a sweep place (a place with none is always better), and the farthest the grid looks for one (px from the point). */
const VESSEL_HIT = 40, VESSEL_FAR = 160;
/** Where a ring callout's words stand in the clear: the nearest place in the view, on a grid, whose box no course crosses and no card, view edge,
 *  earlier card or the ring itself takes (above its ring is worth a little: 2D's side); null when every place has a vessel under it.
 *  Why a grid and not rings round the ring: on a phone's zoomed lobule the clear brown lies
 *  a hundred pixels off in whatever direction the net leaves it, and a sweep of eight spots found none (wedge slide, iPhone, 25 Nov). */
export function placeClear(it: CardIn, view: Box, blockers: readonly Box[], placed: readonly Box[], courses: readonly CourseLine[], far = CLEAR_FAR): CardOut | null {
  const ring = it.ring ?? 0, hold = [...blockers, ...placed, { x0: it.x - ring, y0: it.y - ring, x1: it.x + ring, y1: it.y + ring }];
  const grid = new LineGrid(courses.map((l) => [l[0], l[1], l[2], l[3]] as const));
  for (const air of COURSE_AIRS) {
    let best: { cost: number; box: Box } | null = null;
    for (let y0 = Math.ceil(view.y0 + 4); y0 + it.h <= view.y1 - 4; y0 += CLEAR_STEP) {
      for (let x0 = Math.ceil(view.x0 + 4); x0 + it.w <= view.x1 - 4; x0 += CLEAR_STEP) {
        const box: Box = { x0, y0, x1: x0 + it.w, y1: y0 + it.h };
        const dx = (box.x0 + box.x1) / 2 - it.x, dy = (box.y0 + box.y1) / 2 - it.y, d = Math.hypot(dx, dy);
        const cost = d + (dy > 0 ? 8 : 0);
        if (d > far || (best && cost >= best.cost)) continue;
        if (hold.some((b) => hits(box, b))) continue;
        if (grid.some(box.x0, box.y0, box.x1, box.y1, air, (l) => onLine(l, box, air))) continue;
        best = { cost, box };
      }
    }
    if (best) return { id: it.id, x0: best.box.x0, y0: best.box.y0, box: best.box, ok: true };
  }
  return null;
}

/** A reading that is still unknown ("…", the 2D VALUE_PENDING) stands nowhere: its tag stays hidden until the number is in (it used to show "…" and then change). */
export const isPending = (text: string | undefined): boolean => text === '…';

/** How far past a caliper's tick its reading's words start, px; and how far under a bracket's line its reading stands. */
export const CAL_GAP = 6;
/** A varix callout's words stand this far (px) past the vessel's wall, so the leader between them has length. */
export const CALLOUT_GAP = 16;
export const SPAN_GAP = 4;
const clearOf = (box: Box, view: Box, hold: readonly Box[], placed: readonly Box[]): boolean => within(box, view) && !hold.some((b) => hits(grow(box, 1), b)) && !placed.some((b) => hits(grow(box, 1), b));

/** The place of a caliper's reading, in line with the caliper: 6 px past its far tick, on the end with room (the one that reads away to the right first). The words are a tag with no leader: the
 *  caliper is the mark. null when neither end has a clear place (then `placeCards` stands the words elsewhere and a leader runs to the nearer tick). */
export function caliperSpot(id: string, e: readonly [number, number, number, number], w: number, h: number, view: Box, hold: readonly Box[], placed: readonly Box[], gap = CAL_GAP): CardOut | null {
  const len = Math.hypot(e[2] - e[0], e[3] - e[1]) || 1, ux = (e[2] - e[0]) / len, uy = (e[3] - e[1]) / len;
  const ends = [{ x: e[2], y: e[3], dx: ux, dy: uy }, { x: e[0], y: e[1], dx: -ux, dy: -uy }].sort((a, b) => b.x - a.x);
  for (const p of ends) {
    // the words' box touches the point CAL_GAP past the tick along the caliper: its centre is that far plus the box's own reach along the same line
    const reach = Math.abs(p.dx) * w / 2 + Math.abs(p.dy) * h / 2, cx = p.x + p.dx * (gap + reach), cy = p.y + p.dy * (gap + reach);
    const box: Box = { x0: cx - w / 2, y0: cy - h / 2, x1: cx + w / 2, y1: cy + h / 2 };
    if (clearOf(box, view, hold, placed)) return { id, x0: box.x0, y0: box.y0, box, ok: true, direct: gap === CAL_GAP };
  }
  return null;
}

/** The place of a bracket's reading: centred 4 px under the middle of its line, no leader (the bracket is the mark). null when that place is taken. */
export function spanSpot(id: string, line: readonly [number, number, number, number], w: number, h: number, view: Box, hold: readonly Box[], placed: readonly Box[]): CardOut | null {
  const cx = (line[0] + line[2]) / 2, cy = Math.max(line[1], line[3]) + SPAN_GAP;
  const box: Box = { x0: cx - w / 2, y0: cy, x1: cx + w / 2, y1: cy + h };
  return clearOf(box, view, hold, placed) ? { id, x0: box.x0, y0: box.y0, box, ok: true, direct: true } : null;
}

/** The farthest a callout's words stand from their point on the free search (px, centre to point) while a nearer clear place exists: past it the leader is a long diagonal across the figure
 *  (review 3 Dec P-07: the search had no reach). Only when the reach holds no clear place does the search take the rest of the view. */
export const FREE_REACH = 240;
/** The clear place nearest a card's point: its box on a grid over the view, clear of every blocker and of the cards placed before it, whose leader to the point crosses no blocker, no earlier
 *  callout and no earlier leader (`leads`); within FREE_REACH where one is. null when the view holds none. */
export function freeSpot(it: CardIn, view: Box, blockers: readonly Box[], placed: readonly Box[], leads: readonly Seg[] = [], vessel?: (seg: Seg) => number): CardOut | null {
  const STEP = 8, AIR = 2;
  // (the nearest place whose leader crosses no vessel, else the nearest that crosses one: UI review 4 Dec, B-03)
  let best: { d: number; x0: number; y0: number } | null = null, crossing: { d: number; x0: number; y0: number } | null = null;
  for (const reach of [FREE_REACH, Infinity]) {
    for (let y0 = view.y0 + 4; y0 + it.h <= view.y1 - 4; y0 += STEP) {
      for (let x0 = view.x0 + 4; x0 + it.w <= view.x1 - 4; x0 += STEP) {
        const box: Box = { x0: x0 - AIR, y0: y0 - AIR, x1: x0 + it.w + AIR, y1: y0 + it.h + AIR };
        const d = Math.hypot(x0 + it.w / 2 - it.x, y0 + it.h / 2 - it.y);
        if (d > reach || (best && d >= best.d)) continue;
        if (blockers.some((b) => hits(box, b)) || placed.some((b) => hits(box, b))) continue;
        const own: Box = { x0, y0, x1: x0 + it.w, y1: y0 + it.h };
        const g = leadOf(own, it.x, it.y);
        if (leadCost(g, blockers, placed, leads) > 0) continue;
        if (vessel && leadCost(g, [], [], [], vessel) > 0) { if (!crossing || d < crossing.d) crossing = { d, x0, y0 }; continue; }
        best = { d, x0, y0 };
      }
    }
    if (best || crossing) break;   // (a near place over a far one: the clear route is preferred within the same reach)
  }
  const pick = best ?? crossing;
  if (!pick) return null;
  const { x0, y0 } = pick, x1 = x0 + it.w, y1 = y0 + it.h, above = y0 + it.h / 2 < it.y;
  const reach: Box = above ? { x0, y0, x1, y1: Math.max(it.y, y1) } : { x0, y0: Math.min(it.y, y0), x1, y1 };
  return { id: it.id, x0, y0, box: reach, ok: true };
}

export interface CardDeps {
  project(p: Vector3, out: { x: number; y: number }): { x: number; y: number };
  cameraMoving(): boolean;
  view(): Box;
  blockers(): Box[];
  vp(): Vp & { w: number; h: number };
  measure: Measure;
  now(): number;
  /** The two poles of an organ's long axis where the organ is drawn now, scene units, into `a` and `b` (the spleen's already grown with its size); false when the organ is not in the figure. */
  organEnds(id: string, a: Vector3, b: Vector3): boolean;
  /** A place of the lobule view (view.ts `calloutSpot`: 'tract', 'sinusoid:mid', 'sinusoid:zone3', 'central'), scene point; null when that view is not the figure now. */
  lobule(name: string, out: Vector3): Vector3 | null;
  /** The point on the ring a lobule callout draws round that place (one ring radius from it, along the plate): its pixels are measured from the camera. */
  lobuleRing(name: string, out: Vector3): Vector3 | null;
  /** The Circuit once it is the figure: pixels one map unit covers, and a map point (units) on the canvas; null while another view is. */
  circuit(): { k: number; project(x: number, y: number, out: { x: number; y: number }): { x: number; y: number } } | null;
  /** The body figure's vessels on the canvas, when it is the figure (a mark's words keep off them); none in another view. */
  vessels?(): readonly CourseLine[];
  /** Whether the figure draws a vessel now (network.ts presenceOf). One it does not draw (the sinusoid beds, which the liver's tissue stands for) is a place, not a tube: a leader to it ends in a dot,
   *  as one to an organ does, never on an edge that is not there. Absent: every vessel is drawn. */
  drawn?(edge: string): boolean;
  /** The hand's view now (rig.handView): a frame whose change is the hand's alone carries every jump, never a cut (hand-watch.ts). Absent: no hand. */
  hand?(): HandView | undefined;
}

/** A solved place carried by its point's drift since the solve (the ride): the words, the box and the leader's run all move with it. */
export function ridden(o: CardOut, dx: number, dy: number): CardOut {
  if (!dx && !dy) return o;
  return { ...o, x0: o.x0 + dx, y0: o.y0 + dy, box: { x0: o.box.x0 + dx, y0: o.box.y0 + dy, x1: o.box.x1 + dx, y1: o.box.y1 + dy } };
}

/** The point along a varix column (0..1) that stands clear of the scope ring and its badge: the middle when it is clear already (the calipers' rule, one for every mark and ruler on the varices). */
export function clearOfRing(curve: { getPointAt(u: number, out: Vector3): Vector3 }, scratch: Vector3): number {
  return clearParam((u, o) => { curve.getPointAt(u, scratch); o.x = scratch.x; o.y = scratch.y; }, { x: x3(RING_REST.x), y: y3(RING_REST.y) }, (RING.r + BADGE_R + 4) / UNITS_PER_SCENE, 0.5);
}

/** Where along a vessel a step's number points (2D stage-label-solve.js: arcMid at 0.5, and for a vein that fades in from its start (TIP_FADE over half its length) the middle of its solid
 *  stretch, which the fade leaves, not the middle of the whole, which is faint). */
export const stepMidOf = (edge: string): number => { const f = TIP_FADE_2D[edge] ?? 0; return f > 0.5 ? (1 + f) / 2 : 0.5; };

/** The point a card names, scene units; null when the 3D figure does not have it. */
export function anchorPoint(a: Anchor, out: Vector3, lobule?: CardDeps['lobule'], at = 0.5): Vector3 | null {
  if ('lobule' in a) return lobule ? lobule(a.lobule, out) : null;
  if ('edge' in a) { const c = curveOf(a.edge); return c ? c.getPointAt(at, out) : null; }
  if ('edges' in a) {
    let n = 0; const sum = { x: 0, y: 0, z: 0 }, q = new Vector3();
    for (const e of a.edges) { const c = curveOf(e); if (!c) continue; c.getPointAt(stepMidOf(e), q); sum.x += q.x; sum.y += q.y; sum.z += q.z; n++; }
    return n ? out.set(sum.x / n, sum.y / n, sum.z / n) : null;
  }
  if ('station' in a) { const s = stationById(a.station); return s ? s.at(0.5, out) : null; }
  if ('at2d' in a) return out.set(x3(a.at2d[0]), y3(a.at2d[1]), a.z);
  // (a node: where the figure draws it now, the approved placement's node when it is on (stations.ts nodeAt). Read from the 2D figure, a slide's card pointed where today's figure had the node,
  //  off the drawn placed anatomy: Circulation deck, 24 Nov)
  try { const p = nodeAt(a.node); return out.set(p[0], p[1], p[2]); } catch { return null; }
}

interface Lead { root: HTMLElement; lines: HTMLElement[]; dots: HTMLElement[]; tx: string[]; /** each leader's presence 0..1, eased: a leader that goes shrinks to nothing, it is never switched off */ k: number[]; kd: number[]; /** the translate and turn, and the length, each line last stood at (it shrinks in place) */ at: string[]; len: number[] }
interface Ring { root: HTMLElement; ring: HTMLElement; line: HTMLElement; tx: string; key: string; ltx: string; /** the leader's presence 0..1, eased */ k: number; /** where the leader last stood (translate and turn), so it shrinks in place */ at: string; len: number }
/** What every tag keeps for its ride: where its point stood when it was solved (`from`), the place it is drawn at this frame (`draw`: the solved place carried by the point's drift),
 *  and the place it must move to once it has faded out (`next`: a placement at rest that could not keep its carried place). */
interface Riding {
  from?: { x: number; y: number } | null; draw?: CardOut | null; next?: CardOut | null; nextFrom?: { x: number; y: number } | null; nextWh?: string | undefined;
  /** its words' size when solved */
  wh?: string | undefined;
}
interface Rec extends Riding {
  card: Tag; spec: FigCard; a: number; box: CardOut | null; sig: string;
  /** the colour the card was last written in */
  look?: string;
  root: HTMLElement; lead?: Lead; co?: Ring;
}
interface SpanRec extends Riding { root: HTMLElement; segs: HTMLElement[]; tx: string[]; card: Tag; lead: TagLead; spec: FigSpan; a: number; box: CardOut | null }
interface CalRec extends Riding {
  root: HTMLElement; line: HTMLElement; ticks: [HTMLElement, HTMLElement]; tickTx: string; card: Tag; lead: TagLead; spec: FigCaliper; a: number; tx: string; box: CardOut | null;
}

export class FigureCards {
  private cards: FigCard[] = [];
  private calipers: FigCaliper[] = [];
  private spans: FigSpan[] = [];
  private readonly recs = new Map<string, Rec>();
  private readonly cals = new Map<string, CalRec>();
  private readonly spanRecs = new Map<string, SpanRec>();
  private t0 = 0;
  private lastMove = -1e9;
  /** When a named place last jumped alone (its key, a span's without its end), ms: its own tag waits FADE.settleMs, as every tag does after a cut. */
  private readonly jumpAt = new Map<string, number>();
  /** When a point last drifted (a glide, a tilt, a follow, the hand): the tags ride it and are placed again FOLLOW_MS after. */
  private lastFollow = -1e9;
  private readonly hand = new HandWatch();
  private last = -1;
  private sig = '';
  private dirty = true;
  /** This frame's step, and whether a leader is still easing (the clock keeps frames coming for it). */
  private dt = 16;
  private easing = false;
  private readonly p = new Vector3();
  private readonly q = new Vector3();
  private readonly pt = { x: 0, y: 0 };
  private readonly pt2 = { x: 0, y: 0 };
  private anchors = new Map<string, { x: number; y: number }>();
  /** A single vessel's screen half width and direction at the point its card names (leaders to a vessel end on its edge). */
  private reach = new Map<string, { half: number; tx: number; ty: number }>();
  /** Where along its vessel each card's point stands this frame (0..1), once slid into view (seenU). */
  private readonly uAt = new Map<string, number>();
  private readonly sv = new Vector3();
  /** The boxes the cards take now (the station names keep clear of them). */
  boxes: Box[] = [];
  /** The leaders the cards draw now, [x0, y0, x1, y1] (the station names never stand across one: callout-claims.ts `leads`). */
  leads: [number, number, number, number][] = [];
  private readonly parent: HTMLElement;
  private readonly deps: CardDeps;
  constructor(parent: HTMLElement, deps: CardDeps) { this.parent = parent; this.deps = deps; }

  /** The slide's cards (replacing the last slide's: what it stood leaves with it). `t0` is when the slide landed (the steps count from it). */
  set(cards: readonly FigCard[], calipers: readonly FigCaliper[] = [], t0 = this.deps.now(), spans: readonly FigSpan[] = []): void {
    this.cards = [...cards]; this.calipers = [...calipers]; this.spans = [...spans]; this.t0 = t0; this.dirty = true;
  }
  markDirty(): void { this.dirty = true; }
  /** Where a card stands now, as solved (its words' or number's own box, not the claim), and the leaders it draws: null until it has a place.
   *  For the node sweeps (tests/figure-leads-sweep.test.ts). */
  placedOf(id: string): { ok: boolean; box: Box; leads: LeadSeg[] } | null {
    const r = this.recs.get(id), o = r?.draw ?? r?.box;
    if (!r || !o) return null;
    const z = cardSize(r.spec, tagType(this.deps.vp()), this.deps.measure);
    const own: Box = { x0: o.x0, y0: o.y0, x1: o.x0 + z.w, y1: o.y0 + z.h };
    return { ok: o.ok, box: own, leads: r.spec.kind === 'step' || isLabelMark(r.spec) ? this.leadSegs(r.spec, o, z.w, z.h) : [] };
  }

  /** How far in a tag is now, 0..1, and the box its words are drawn at this frame (cards by id, a caliper's reading as 'cal:<id>'): for the node sweeps (tests/figure-tags-ride.test.ts). */
  shownOf(id: string): { a: number; at: Box | null; p: { x: number; y: number } | null } | null {
    const r = id.startsWith('cal:') ? this.cals.get(id.slice(4)) : this.recs.get(id);
    if (!r) return null;
    const o = r.draw ?? r.box, z = 'spec' in r && 'kind' in r.spec ? cardSize(r.spec, tagType(this.deps.vp()), this.deps.measure) : this.textSize((r.spec as FigCaliper).text, tagType(this.deps.vp()));
    return { a: r.a, at: o ? { x0: o.x0, y0: o.y0, x1: o.x0 + z.w, y1: o.y0 + z.h } : null, p: this.anchors.get(id) ?? null };
  }

  private make(spec: FigCard): Rec {
    // a tag is its words (a step's number too: bold, with the words' halo, no face; Mohammad picked option 4, 23 Nov): nothing else is built, so there is nothing to hide
    const card = makeTag(this.parent, spec.kind === 'step' ? 'cl cl-step' : 'cl cl-pill cl-fig');
    card.root.dataset.fig = spec.kind;
    const rec: Rec = { card, spec, a: 0, box: null, sig: '', root: card.root };
    if (spec.kind === 'mark' && 'lobule' in spec.anchor) {
      // a slide's pointer at the lesion (2D lobule-zoom.js callEl, callLine, callRing): a thick ring on the place, a leader of the same stroke from the ring to its words, the words in the ring's colour, no card
      card.root.dataset.fig = 'callout';
      const root = document.createElement('div'); root.className = 'lz-co'; this.parent.appendChild(root);
      const ring = document.createElement('i'); ring.className = 'lz-co-ring'; const line = document.createElement('i'); line.className = 'lz-co-line';
      // (clear inside: nothing under the ring is blurred, tinted or covered, Mohammad 23 Nov)
      root.append(line, ring);
      rec.co = { root, ring, line, tx: '', key: '', ltx: '', k: 0, at: 'translate3d(0,0,0)', len: 0 };
    }
    if (spec.kind === 'step' || isLabelMark(spec)) {
      // the leader to the vessel the number names (2D: a dot on the vessel and a thin line to the chip; a group's number a line to each of its vessels)
      const root = document.createElement('div'); root.className = 'cl-lead'; this.parent.appendChild(root);
      rec.lead = { root, lines: [], dots: [], tx: [], k: [], kd: [], at: [], len: [] };
    }
    return rec;
  }

  private makeCaliper(spec: FigCaliper): CalRec {
    const root = document.createElement('div'); root.className = 'cl-cal'; this.parent.appendChild(root);
    const line = document.createElement('i'); line.className = 'cl-cal-line'; root.appendChild(line);
    const ticks: [HTMLElement, HTMLElement] = [document.createElement('i'), document.createElement('i')];
    for (const k of ticks) { k.className = 'cl-cal-tick'; root.appendChild(k); }
    const card = makeTag(this.parent, 'cl cl-pill cl-fig');
    card.root.dataset.fig = 'caliper';
    return { root, line, ticks, tickTx: '', card, lead: new TagLead(this.parent), spec, a: 0, tx: '', box: null };
  }

  private makeSpan(spec: FigSpan): SpanRec {
    const root = document.createElement('div'); root.className = 'cl-span'; this.parent.appendChild(root);
    const segs = [0, 1, 2].map(() => { const k = document.createElement('i'); k.className = 'cl-span-seg'; root.appendChild(k); return k; });
    const card = makeTag(this.parent, 'cl cl-pill cl-fig');
    card.root.dataset.fig = 'span';
    return { root, segs, tx: ['', '', ''], card, lead: new TagLead(this.parent), spec, a: 0, box: null };
  }

  /** A caliper's or a bracket's reading: one line of words in the station labels' own type. */
  private textSize(text: string, t: TagType): { w: number; h: number } {
    return tagSize(t, { kicker: text, value: '', unit: '', tone: 'free' }, this.deps.measure);
  }

  /** One frame (the clock's tags phase). Returns true while cards still need frames (fading, or waiting to return). */
  tick(): boolean {
    const d = this.deps, now = d.now(), dt = this.last < 0 ? 16 : Math.min(clock.hitchCap(100), now - this.last);
    this.last = now; this.dt = dt; this.easing = false;
    const vp = d.vp(), t = tagType(vp), view = d.view();
    // the cards of this slide: made once each, gone with the slide
    const want = new Set(this.cards.map((c) => c.id));
    for (const [id, r] of this.recs) if (!want.has(id) && r.a <= 0) { r.root.remove(); r.lead?.root.remove(); r.co?.root.remove(); this.recs.delete(id); }
    for (const c of this.cards) {
      let r = this.recs.get(c.id);
      if (!r) { r = this.make(c); this.recs.set(c.id, r); }
      r.spec = c;
    }
    const wantCal = new Set(this.calipers.map((c) => c.id));
    for (const [id, r] of this.cals) if (!wantCal.has(id) && r.a <= 0) { takeOut(r); this.cals.delete(id); }
    for (const c of this.calipers) { let r = this.cals.get(c.id); if (!r) { r = this.makeCaliper(c); this.cals.set(c.id, r); } r.spec = c; }

    const wantSpan = new Set(this.spans.map((c) => c.id));
    for (const [id, r] of this.spanRecs) if (!wantSpan.has(id) && r.a <= 0) { takeOut(r); this.spanRecs.delete(id); }
    for (const c of this.spans) { let r = this.spanRecs.get(c.id); if (!r) { r = this.makeSpan(c); this.spanRecs.set(c.id, r); } r.spec = c; }

    // where each named place stands now. A place that drifted (a glide, a tilt, a follow, the hand) carries its tag; one that jumped (a cut) hides the tags until the picture is still;
    // one that comes in is placed once the picture is still, and cuts nothing (the controller's rules for the station names, controller.ts tick)
    const camMoving = d.cameraMoving(), byHand = this.hand.step(d.hand?.(), camMoving);
    let moved = false, following = camMoving, known = 0;
    const anchors = new Map<string, { x: number; y: number }>(), jumps: string[] = [];
    const put = (key: string, a: { x: number; y: number }) => {
      anchors.set(key, a);
      const was = this.anchors.get(key);
      if (!was) { this.dirty = true; return; }
      known++;
      if (isCut(Math.hypot(was.x - a.x, was.y - a.y), FOLLOW_JUMP, byHand)) jumps.push(key);
      else if (Math.abs(was.x - a.x) > 0.35 || Math.abs(was.y - a.y) > 0.35) following = true;
    };
    // (what a card points at must be seen: a point under a card or past the view's edge slides along its vessel to the nearest place in view, as a station's dot does, solver rule 6)
    const seenView = d.view(), seenKeep = d.blockers();
    for (const c of this.cards) {
      // a step's number points at the middle of its vessel's solid stretch (stepMidOf); a group's at the middle of its vessels, with a leader to each (the fans)
      const along = 'edge' in c.anchor && (c.kind === 'step' || isLabelMark(c));
      const u = along ? this.seenU((c.anchor as { edge: string }).edge, this.atOf(c), seenView, seenKeep) : this.atOf(c);
      if (u == null) continue;
      this.uAt.set(c.id, u);
      let at: { x: number; y: number };
      if (c.kind === 'step' && 'edges' in c.anchor) {
        // a group's number: the middle of the members seen (one wholly under a card or out of view has no leader, and does not pull the number under the card)
        let n = 0, sx = 0, sy = 0;
        c.anchor.edges.forEach((e, i) => {
          const key = `${c.id}#${i}`, ue = this.seenU(e, stepMidOf(e), seenView, seenKeep);
          const q = ue == null ? null : anchorPoint({ edge: e }, this.q, d.lobule, ue);
          if (!q) { this.reach.delete(key); return; }
          const m = d.project(q, { x: 0, y: 0 });
          put(key, m); n++; sx += m.x; sy += m.y;
          // (each member vessel's own reach, so a group's lines stop at their vessel's edge too; a vessel the figure does not draw has none: its line ends in a dot)
          const cv = curveOf(e), vs = NETWORK_BY_ID.get(e);
          if (cv && vs && (d.drawn?.(e) ?? true)) {
            cv.getPointAt(ue!, this.p); cv.getPointAt(Math.min(1, ue! + 0.02), this.q);
            const a0 = d.project(this.p, this.pt), b0 = d.project(this.q, this.pt2), n0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, per = n0 / (this.p.distanceTo(this.q) || 1);
            this.reach.set(key, { half: Math.max(2, vs.radius * per), tx: (b0.x - a0.x) / n0, ty: (b0.y - a0.y) / n0 });
          } else this.reach.delete(key);
        });
        if (!n) continue;
        at = { x: sx / n, y: sy / n };
      } else {
        const p = anchorPoint(c.anchor, this.p, d.lobule, u);
        if (!p) continue;
        at = d.project(p, { x: 0, y: 0 });
      }
      put(c.id, at);
      if (along) {
        const edge = (c.anchor as { edge: string }).edge, cv = curveOf(edge), vs = NETWORK_BY_ID.get(edge);
        if (cv && vs && (d.drawn?.(edge) ?? true)) {
          cv.getPointAt(u, this.p); cv.getPointAt(Math.min(1, u + 0.02), this.q);
          const a0 = d.project(this.p, this.pt), b0 = d.project(this.q, this.pt2), n0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1, per = n0 / (this.p.distanceTo(this.q) || 1);
          this.reach.set(c.id, { half: Math.max(2, vs.radius * per), tx: (b0.x - a0.x) / n0, ty: (b0.y - a0.y) / n0 });
        } else this.reach.delete(c.id);
      } else this.reach.delete(c.id);
      // a lobule callout's ring: its radius on the screen, from a point one ring radius off along the plate (it changes only as the camera does, so it hides the card like any other move)
      if ('lobule' in c.anchor && c.anchor.lobule === PAIR_AT) {
        put(c.id + '#r', { x: PAIR_RING_R, y: 0 });
        const ps = d.lobule(PAIR_SIN_AT, this.q);
        if (ps) put(c.id + '#s', d.project(ps, { x: 0, y: 0 }));
      }   // (the pair's ring is the station dot's own, whatever the zoom)
      else if ('lobule' in c.anchor) { const e = d.lobuleRing(c.anchor.lobule, this.q); if (e) { const b = d.project(e, this.pt2); put(c.id + '#r', { x: ringPx(Math.hypot(b.x - at.x, b.y - at.y)), y: 0 }); } }
    }
    // each caliper's two ends on the canvas
    const ends = new Map<string, [number, number, number, number]>();
    for (const c of this.calipers) {
      const e = this.caliperEnds(c);
      if (!e) continue;
      ends.set(c.id, e);
      put('cal:' + c.id, { x: (e[0] + e[2]) / 2, y: (e[1] + e[3]) / 2 });
    }
    // each bracket's three strokes on the canvas (the map's own points, so the turn and the camera carry it), and the middle of its line
    const circ = this.spans.length ? d.circuit() : null;
    const strokes = new Map<string, [number, number, number, number][]>();
    for (const c of this.spans) {
      const at = circ && spanOf(c.from, c.to, circ.k);
      if (!circ || !at) continue;
      const out = spanStrokes(at).map(([p, q]) => { const a = circ.project(p[0], p[1], { x: 0, y: 0 }), b = circ.project(q[0], q[1], { x: 0, y: 0 }); return [a.x, a.y, b.x, b.y] as [number, number, number, number]; });
      strokes.set(c.id, out);
      const l = out[0]!, mid = { x: (l[0] + l[2]) / 2, y: (l[1] + l[3]) / 2 };
      for (const [k, p] of [['m', mid], ['a', { x: l[0], y: l[1] }], ['b', { x: l[2], y: l[3] }]] as const) put(`span:${c.id}:${k}`, p);
    }
    this.anchors = anchors;
    // (a place that jumped is placed again once the picture is still; one that drifted is carried, and placed again once it has been still for FOLLOW_MS: the boxes were solved for where it stood)
    // A cut is the picture jumping: most of the named places jump at once. One place that jumps alone (a step's point re-seated along its vessel as it reaches the view's edge, a follow
    // on a wide screen) hides only its own tag until it is still, and the others ride on (C-01: none fades while its carried place stands clear)
    if (jumps.length) {
      if (jumps.length * 2 >= known) moved = true;
      else { for (const k of jumps) this.jumpAt.set(k.replace(/^span:(.*):[mab]$/, 'span:$1').replace(/#[rs]$/, ''), now); this.dirty = true; }
    }
    if (moved) { this.lastMove = now; this.dirty = true; }
    if (following) { this.lastFollow = now; this.dirty = true; }
    const lone = (key: string) => now - (this.jumpAt.get(key) ?? -1e9) < FADE.settleMs;
    const hold = now - this.lastMove < FADE.settleMs, resting = now - this.lastFollow >= FADE.followMs && ![...this.jumpAt.keys()].some(lone);

    // solve once the picture is still and something changed
    const blockers = cardKeepOut(d.blockers());
    const sig = [this.cards.map((c) => c.id + c.text + (c.value ?? '')).join(','), 
      this.calipers.map((c) => c.id + c.text).join(','), 
      this.spans.map((c) => c.id + c.text + (strokes.has(c.id) ? 1 : 0)).join(','), view.x0, view.y0, view.x1, view.y1,
      blockers.map((b) => `${Math.round(b.x0)},${Math.round(b.y0)},${Math.round(b.x1)},${Math.round(b.y1)}`).join(';'),
      vp.w, vp.h, this.hasRing() ? lobuleLines.key : ''].join('|');
    if (!hold && resting && (this.dirty || sig !== this.sig)) {
      this.sig = sig; this.dirty = false;
      const ins: CardIn[] = [];
      for (const c of this.cards) { const a = anchors.get(c.id); if (!a) continue; const s = cardSize(c, t, d.measure), rg = anchors.get(c.id + '#r'); const pair = 'lobule' in c.anchor && c.anchor.lobule === PAIR_AT, sinAt = pair ? anchors.get(c.id + '#s') : undefined;
        const ring = rg ? { ring: pair ? PAIR_AIR : rg.x + RING_AIR } : null, pairIn = pair ? { pair, avoid: sinAt ? [ringDisc(sinAt.x, sinAt.y)] : [] } : null;
        ins.push({ id: c.id, x: a.x, y: a.y, w: s.w, h: s.h, below: c.below || pair, ...(c.kind === 'step' ? { near: this.stepNear(c) } : null), ...ring, ...pairIn }); }
      // a tag that shows at a carried place still clear keeps it (nothing moves under the reader's eye); the others are placed round them
      const kept = new Map<string, CardOut>(), keptBoxes: Box[] = [];
      for (const it of ins) {
        const r = this.recs.get(it.id), o = r ? this.keepable(r, it.id, `${it.w}x${it.h}`, view, blockers, keptBoxes, anchors) : null;
        if (!o) continue;
        const own = it.ring ? { x0: it.x - it.ring, y0: it.y - it.ring, x1: it.x + it.ring, y1: it.y + it.ring } : null;
        if (own && hits({ x0: o.x0, y0: o.y0, x1: o.x0 + it.w, y1: o.y0 + it.h }, own)) continue;
        kept.set(it.id, o); keptBoxes.push(o.box);
      }
      const outs = [...kept.values(), ...placeCards(ins.filter((it) => !kept.has(it.id)), view, blockers, keptBoxes, lobuleLines.lines, d.vessels?.() ?? [])];
      const taken = outs.filter((o) => o.ok).map((o) => o.box);
      // a caliper's reading stands in line with it, past its far tick; a bracket's under the middle of its line: each with no leader. Only where that place is taken does a reading stand where the
      // sweep finds room, with a leader to the tick (the caliper) or to the middle of the line (the bracket).
      for (const c of this.calipers) {
        const e = ends.get(c.id); if (!e) continue;
        const s = this.textSize(c.text, t), id = 'cal:' + c.id;
        const keep = this.cals.get(c.id), line: [number, number, number, number, number] = [e[0], e[1], e[2], e[3], 0];
        const k = keep ? this.keepable(keep, id, `${s.w}x${s.h}`, view, blockers, taken, anchors, line) : null;
        if (k) { outs.push(k); taken.push(k.box); continue; }
        const mid = { x: (e[0] + e[2]) / 2, y: (e[1] + e[3]) / 2 };
        const item = { id, x: mid.x, y: mid.y, w: s.w, h: s.h };
        // (the words keep off the vessel they measure: its wall-to-wall line, grown, is a keep-out for them)
        const hold = { x0: Math.min(e[0], e[2]) - 10, y0: Math.min(e[1], e[3]) - 10, x1: Math.max(e[0], e[2]) + 10, y1: Math.max(e[1], e[3]) + 10 };
        const beside = isVarixCallout(c) ? caliperSpot(id, e, s.w, s.h, view, blockers, taken, CALLOUT_GAP) : null;
        const fallback = isVarixCallout(c) ? placeCards([item], view, [...blockers, hold], taken, lobuleLines.lines, d.vessels?.() ?? [])[0]! : null;
        const callout = beside ?? fallback;
        const o = callout ?? caliperSpot(id, e, s.w, s.h, view, blockers, taken) ?? placeCards([{ id, x: (e[0] + e[2]) / 2, y: (e[1] + e[3]) / 2, w: s.w, h: s.h }], view, blockers, taken)[0]!;
        outs.push(o); if (o.ok) taken.push(o.box);
      }
      for (const c of this.spans) {
        const l = strokes.get(c.id)?.[0]; if (!l) continue;
        const s = this.textSize(c.text, t), id = 'span:' + c.id;
        const keep = this.spanRecs.get(c.id), k = keep ? this.keepable(keep, id + ':m', `${s.w}x${s.h}`, view, blockers, taken, anchors, [l[0], l[1], l[2], l[3], 0]) : null;
        if (k) { outs.push({ ...k, id }); taken.push(k.box); continue; }
        const o = spanSpot(id, l, s.w, s.h, view, blockers, taken) ?? placeCards([{ id, x: (l[0] + l[2]) / 2, y: (l[1] + l[3]) / 2, w: s.w, h: s.h, below: true }], view, blockers, taken)[0]!;
        outs.push(o); if (o.ok) taken.push(o.box);
      }
      const by = new Map(outs.map((o) => [o.id, o]));
      const sizeOf = new Map<string, string>(ins.map((it) => [it.id, `${it.w}x${it.h}`]));
      for (const [id, r] of this.recs) { this.settle(r, by.get(id) ?? null, anchors.get(id), sizeOf.get(id)); r.sig = ''; }
      for (const [id, r] of this.cals) { const z = this.textSize(r.spec.text, t); this.settle(r, by.get('cal:' + id) ?? null, anchors.get('cal:' + id), `${z.w}x${z.h}`); }
      for (const [id, r] of this.spanRecs) { const z = this.textSize(r.spec.text, t); this.settle(r, by.get('span:' + id) ?? null, anchors.get(`span:${id}:m`), `${z.w}x${z.h}`); }
      this.boxes = cardClaims(ins, outs);
      // (the leaders each placed step and mark will draw, for the names to keep off: the same lines paintLead draws)
      this.leads = [];
      for (const c of this.cards) {
        const o = by.get(c.id);
        if (!o?.ok) continue;
        // (a ring's or a pair's run to its ring: the names keep off it as off any leader, UI review 4 Dec, B-04)
        const ri = ins.find((x) => x.id === c.id && (x.ring || x.pair));
        if (ri) { const g = ringLeadOf(ri, o); if (g) this.leads.push(g); continue; }
        if (!(c.kind === 'step' || isLabelMark(c))) continue;
        const z = cardSize(c, t, d.measure);
        for (const l of this.leadSegs(c, o, z.w, z.h)) if (l.seg) this.leads.push(l.seg);
      }
      // (a caliper's ruler and a bracket's strokes are lines the figure draws as well: the names keep off them as off any leader. Left out, "Spleen" and "Stomach"
      //  stood on the spleen's ruler, NCPH 1 in the printed notes' figure, 13 Dec 2026)
      for (const c of this.calipers) { const e = ends.get(c.id); if (e) this.leads.push([e[0], e[1], e[2], e[3]]); }
      for (const c of this.spans) for (const l of strokes.get(c.id) ?? []) this.leads.push([l[0], l[1], l[2], l[3]]);
      calloutClaims.set(this.boxes, cardRings(ins), this.leads);
    }

    // fades (linear, the label timings) and the paint
    const inn = dt / FADE.inMs, out = dt / FADE.outMs;
    let busy = false;
    const age = now - this.t0;
    // (each tag is drawn at its solved place carried by its point's drift; one carried under a card or out of the view fades out whole and comes back placed again: never seen cut)
    const roomView = view, roomBlk = blockers;
    for (const [id, r] of this.recs) {
      const clear = this.ride(r, anchors.get(id), roomView, roomBlk, cardSize(r.spec, t, d.measure));
      const live = want.has(id) && !!r.box?.ok && !r.next && clear && !hold && !lone(id) && anchors.has(id) && age >= (r.spec.at ?? 0) && !isPending(r.spec.value);
      const next = Math.min(1, Math.max(0, r.a + (live ? inn : -out)));
      if (next !== r.a) busy = true;
      r.a = next;
      if (r.a <= 0 && this.swap(r, anchors.get(id))) busy = true;
      this.paintCard(r, t, anchors.get(id));
    }
    for (const [id, r] of this.cals) {
      const clear = this.ride(r, anchors.get('cal:' + id), roomView, roomBlk, this.textSize(r.spec.text, t));
      const live = wantCal.has(id) && !!r.box?.ok && !r.next && clear && !hold && !lone('cal:' + id) && ends.has(id) && !isPending(r.spec.text);
      const next = Math.min(1, Math.max(0, r.a + (live ? inn : -out)));
      if (next !== r.a) busy = true;
      r.a = next;
      if (r.a <= 0 && this.swap(r, anchors.get('cal:' + id))) busy = true;
      this.paintCaliper(r, t, ends.get(id));
    }
    for (const [id, r] of this.spanRecs) {
      const clear = this.ride(r, anchors.get(`span:${id}:m`), roomView, roomBlk, this.textSize(r.spec.text, t));
      const live = wantSpan.has(id) && !!r.box?.ok && !r.next && clear && !hold && !lone(`span:${id}`) && strokes.has(id) && !isPending(r.spec.text);
      const next = Math.min(1, Math.max(0, r.a + (live ? inn : -out)));
      if (next !== r.a) busy = true;
      r.a = next;
      if (r.a <= 0 && this.swap(r, anchors.get(`span:${id}:m`))) busy = true;
      this.paintSpan(r, t, strokes.get(id));
    }
    // a step that has not come yet keeps frames coming until it does
    for (const c of this.cards) if ((c.at ?? 0) > age) busy = true;
    return busy || hold || this.dirty || this.easing || !resting;
  }

  /** The place a tag is drawn at this frame: its solved place carried by its point's drift since the solve. Returns whether that place still stands in the view and off every card
   *  (one that does not fades out whole, and is placed again once the picture is still). */
  private ride(r: Riding & { box: CardOut | null }, at: { x: number; y: number } | undefined, view: Box, blockers: readonly Box[], z: { w: number; h: number }): boolean {
    if (!r.box) { r.draw = null; return false; }
    const dx = at && r.from ? at.x - r.from.x : 0, dy = at && r.from ? at.y - r.from.y : 0;
    r.draw = ridden(r.box, dx, dy);
    if (!dx && !dy) return true;
    const words: Box = { x0: r.draw.x0, y0: r.draw.y0, x1: r.draw.x0 + z.w, y1: r.draw.y0 + z.h };
    return within(words, view) && !blockers.some((b) => hits(words, b));
  }

  /** A tag that shows at a carried place still clear (in the view, off every card and every tag kept before it, off the line it reads) keeps that place at a placement at rest: its carried place,
   *  or null. */
  private keepable(
    r: Riding & { box: CardOut | null; a: number }, key: string, wh: string, view: Box, blockers: readonly Box[], placed: readonly Box[],
    anchors: ReadonlyMap<string, { x: number; y: number }>, line?: readonly [number, number, number, number, number],
  ): CardOut | null {
    if (r.a <= 0 || !r.box?.ok || r.next || r.wh !== wh || !r.from) return null;
    const at = anchors.get(key);
    if (!at) return null;
    const o = ridden(r.box, at.x - r.from.x, at.y - r.from.y), [w, h] = wh.split('x').map(Number) as [number, number];
    const words: Box = { x0: o.x0, y0: o.y0, x1: o.x0 + w, y1: o.y0 + h };
    if (!within(words, view) || blockers.some((b) => hits(words, b)) || placed.some((b) => hits(o.box, b))) return null;
    if (line && onLine(line, words, 1)) return null;
    return o;
  }

  /** A placement at rest for one tag: a tag that is showing and must move fades out first and comes back at its new place (`next`, taken by `swap`); any other takes it at once. */
  private settle(r: Riding & { box: CardOut | null; a: number }, o: CardOut | null, at: { x: number; y: number } | undefined, wh: string | undefined): void {
    const draw = r.draw ?? r.box;
    const same = !!o && !!draw && Math.abs(o.x0 - draw.x0) <= FADE.movePx && Math.abs(o.y0 - draw.y0) <= FADE.movePx;
    if (r.a > 0 && draw?.ok && o?.ok && !same) { r.next = o; r.nextFrom = at ? { x: at.x, y: at.y } : null; r.nextWh = wh; return; }
    r.box = o; r.next = null; r.from = at ? { x: at.x, y: at.y } : null; r.wh = wh;
    r.draw = o;
  }

  /** A tag that has faded out takes the place waiting for it (`next`), solved for where its point stood then. Returns true when it did (it comes back in at once from there). */
  private swap(r: Riding & { box: CardOut | null }, at: { x: number; y: number } | undefined): boolean {
    if (!r.next) return false;
    r.box = r.next; r.from = r.nextFrom ?? (at ? { x: at.x, y: at.y } : null); r.wh = r.nextWh; r.next = null;
    r.draw = r.box;
    return true;
  }

  /** Where along a vessel a card points: `u0` when that point is in view and clear of every card, else the nearest point along the vessel that is
   *  (a vein that fades in from its start is looked for on its solid stretch only); null when none of it is seen. One rule for every card on a vessel,
   *  the station dots' rule 6: a number or a leader under a card names nothing the reader can see. */
  private seenU(edge: string, u0: number, view: Box, keep: readonly Box[]): number | null {
    const cv = curveOf(edge);
    if (!cv) return u0;
    const f = TIP_FADE_2D[edge] ?? 0, lo = f > 0.5 ? Math.min(u0, f) : 0, d = this.deps, pt = { x: 0, y: 0 };
    const inner: Box = { x0: view.x0 + SEEN_INSET, y0: view.y0 + SEEN_INSET, x1: view.x1 - SEEN_INSET, y1: view.y1 - SEEN_INSET };
    const seen = (u: number): boolean => {
      const a = d.project(cv.getPointAt(u, this.sv), pt);
      if (!Number.isFinite(a.x + a.y) || a.x < inner.x0 || a.x > inner.x1 || a.y < inner.y0 || a.y > inner.y1) return false;
      return !keep.some((b) => a.x > b.x0 - SEEN_INSET && a.x < b.x1 + SEEN_INSET && a.y > b.y0 - SEEN_INSET && a.y < b.y1 + SEEN_INSET);
    };
    if (seen(u0)) return u0;
    let best: number | null = null;
    for (let k = 0; k <= SEEN_SAMPLES; k++) {
      const u = lo + ((1 - lo) * k) / SEEN_SAMPLES;
      if ((best == null || Math.abs(u - u0) < Math.abs(best - u0)) && seen(u)) best = u;
    }
    return best;
  }

  /** How near its point a step's number may stand (2D STEP_LEAD_GAP and 4 + half the vessel's width): room for the dot's ring and a leader to the chip. An organ's, or a group's, stands close (4). */
  private stepNear(c: FigCard): number {
    if (!('edge' in c.anchor)) return 4;
    const curve = curveOf(c.anchor.edge), v = NETWORK_BY_ID.get(c.anchor.edge);
    if (!curve || !v) return 10;
    const at = this.uAt.get(c.id) ?? stepMidOf(c.anchor.edge), d = this.deps;
    curve.getPointAt(at, this.p); curve.getPointAt(Math.min(1, at + 0.02), this.q);
    const a = d.project(this.p, this.pt), b = d.project(this.q, this.pt2), n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const per = n / (this.p.distanceTo(this.q) || 1);
    return Math.max(STEP_LEAD_GAP, 4 + Math.max(2, v.radius * per));
  }

  /** The leader of a step: a dot on each point the number names and a thin line to it from the circle's edge (transform and opacity only). */
  /** A step's or a mark's leaders as they are drawn: for each point it names (a group's member that is not seen has none), the point, the line from the words to it (null: too short to draw)
   *  and whether it ends in a dot. One function for the paint and for the room the names keep off (`leads`). */
  private leadSegs(c: FigCard, box: { x0: number; y0: number }, dia: number, h = dia): LeadSeg[] {
    const mark = isLabelMark(c), keys: string[] = [];
    // (a mark's leader runs to the one place it names, whatever that is: a vessel's middle, an organ's point, a node)
    if (mark || 'edge' in c.anchor) keys.push(c.id);
    else if ('edges' in c.anchor) c.anchor.edges.forEach((_, i) => keys.push(`${c.id}#${i}`));
    const circle = { cx: box.x0 + dia / 2, cy: box.y0 + dia / 2, r: dia / 2 };
    return keys.map((k) => {
      const p = this.anchors.get(k) ?? null, reach = this.reach.get(k), dotted = leadHasDot(c.anchor) || !reach;
      let seg = p ? (mark ? boxLeader({ x: box.x0, y: box.y0, w: dia, h }, p) : stepLeader(circle, p)) : null;
      if (seg && !dotted && reach) seg = leaderToEdge(seg, reach.half, { x: reach.tx, y: reach.ty });
      // (cap: how far from its point a leader to a vessel's wall may end, the rule's own: 3.3 half widths and the air, tag-lead.ts leaderToEdge)
      return { p, seg: seg ? [seg[0], seg[1], seg[2], seg[3]] : null, dotted, cap: reach && !dotted ? reach.half * 3.3 + LEAD_AIR : null };
    });
  }

  private paintLead(r: Rec, box: CardOut, a: number, dia: number, h = dia): void {
    const lead = r.lead; if (!lead) return;
    const c = r.spec, mark = isLabelMark(c);
    const segs = this.leadSegs(c, box, dia, h);
    while (lead.lines.length < segs.length) {
      const l = document.createElement('i'); l.className = 'cl-lead-line'; const dt = document.createElement('i'); dt.className = 'cl-lead-dot';
      lead.root.append(l, dt); lead.lines.push(l); lead.dots.push(dt); lead.tx.push(''); lead.k.push(0); lead.kd.push(0); lead.at.push('translate3d(0,0,0)'); lead.len.push(0);
    }
    lead.lines.forEach((l, i) => {
      const { p, seg, dotted } = segs[i] ?? { p: null, seg: null, dotted: false };
      const on = !!p && r.box?.ok !== false, round = (n: number) => Math.round(n * 100) / 100;
      // (a leader or its dot that is not wanted shrinks to nothing by its scale and is never switched off: it eases out as it came in)
      const kd = (lead.kd[i] = this.ease(lead.kd[i]!, on && dotted)), kl = (lead.k[i] = this.ease(lead.k[i]!, on && !!seg));
      lead.dots[i]!.style.transform = `${p ? `translate3d(${round(p.x)}px,${round(p.y)}px,0)` : 'translate3d(0,0,0)'} scale(${round(kd)})`;
      if (seg) {
        lead.len[i] = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]);
        lead.at[i] = `translate3d(${round(seg[0])}px,${round(seg[1])}px,0) rotate(${Math.atan2(seg[3] - seg[1], seg[2] - seg[0]).toFixed(4)}rad)`;
      }
      const tx = `${lead.at[i]} scaleX(${round(lead.len[i]! * kl)})`;
      if (tx !== lead.tx[i]) { lead.tx[i] = tx; l.style.transform = tx; }
    });
    // (what stands on the screen is what was written last frame: a leader coming in with its words has no old colour to cross over from)
    const was = Number(lead.root.style.opacity) || 0;
    lead.root.style.opacity = String(Math.round(a * 1000) / 1000);
    if (mark) {
      // the leader and its dot wear the words' colour (they cross over to a new one with the words)
      const tone = toneOf(c.tone);
      if (lead.root.dataset.tone !== tone.attr) restyle(lead.root, () => { lead.root.dataset.tone = tone.attr; }, was);
      if (tone.css) lead.root.style.setProperty('--cl-tone', tone.css); else lead.root.style.removeProperty('--cl-tone');
      if (tone.ink) lead.root.style.setProperty('--cl-tone-ink', tone.ink); else lead.root.style.removeProperty('--cl-tone-ink');
    }
  }

  /** A caliper's two ends on the canvas: an organ's poles (the spleen's axis) or a line across a vessel, wall to wall at its middle. */
  /** Where along its vessel a card's point stands (0..1): a step's at the middle of the vessel's solid stretch; a mark on a varix column, while the slide has the scope ring (and no bleed to point at: figure-calls.ts),
   *  stands clear of the ring and its badge, as the varix ruler does, never inside it, where the ring's claim leaves the card no clear box and it fades away. */
  private atOf(c: FigCard): number {
    if (!('edge' in c.anchor)) return 0.5;
    if (c.kind === 'step') return stepMidOf(c.anchor.edge);
    const curve = c.kind === 'mark' && scopeClaims.wantsRing && VARIX_CALIPERS.has(c.anchor.edge) ? curveOf(c.anchor.edge) : null;
    return curve ? clearOfRing(curve, this.q) : 0.5;
  }
  private caliperEnds(c: FigCaliper): [number, number, number, number] | null {
    const d = this.deps;
    if ('organ' in c.line) {
      if (!d.organEnds(c.line.organ, this.p, this.q)) return null;
      const a = d.project(this.p, this.pt), b = d.project(this.q, this.pt2);
      return [a.x, a.y, b.x, b.y];
    }
    const curve = curveOf(c.line.across), v = NETWORK_BY_ID.get(c.line.across);
    if (!curve || !v) return null;
    // (a slide that has the scope ring on the varices: the ruler across them stands above the ring, never inside it or under its badge)
    let t = 0.5;
    if (scopeClaims.wantsRing && VARIX_CALIPERS.has(c.id)) t = clearOfRing(curve, this.q);
    curve.getPointAt(t, this.p); curve.getPointAt(Math.min(1, t + 0.02), this.q);
    const a = d.project(this.p, this.pt), b = d.project(this.q, this.pt2);
    const tx = b.x - a.x, ty = b.y - a.y, n = Math.hypot(tx, ty) || 1;
    // the tube's radius on screen: its scene radius times the pixels one scene unit covers here
    const per = n / this.p.distanceTo(this.q), half = Math.max(2, v.radius * per);
    const nx = -ty / n, ny = tx / n;
    return [a.x - nx * half, a.y - ny * half, a.x + nx * half, a.y + ny * half];
  }

  /** A leader's presence one step toward `on` (linear in time at the labels' own fade, drawn as the scale of its length). */
  private ease(k: number, on: boolean): number {
    const next = on ? Math.min(1, k + this.dt / FADE.inMs) : Math.max(0, k - this.dt / FADE.outMs);
    if (next !== (on ? 1 : 0)) this.easing = true;
    return next;
  }

  private paintCard(r: Rec, t: TagType, a: { x: number; y: number } | undefined): void {
    const c = r.spec, box = r.draw ?? r.box;
    if (r.a <= 0 || !box || !a) { if (r.lead) r.lead.root.style.opacity = '0'; if (r.co) fadeRing(r.co, 0); if (r.root.hasAttribute('data-on')) { show(r.card, false); fadeKids(r.card, 0); } return; }
    show(r.card, true);
    // (opacity lives on a card's children, never on the card: a hidden card used to keep a root opacity of 0 for good, so a number that came back after the picture moved stood invisible beside its leader)
    if (r.root.style.opacity !== '') r.root.style.removeProperty('opacity');
    const sz = cardSize(c, t, this.deps.measure);
    const key = `${c.kind}|${c.text}|${c.value ?? ''}|${c.unit ?? ''}|${c.tone}|${sz.w}`;
    if (r.sig !== key) {
      r.sig = key;
      const tone = toneOf(c.tone), step = c.kind === 'step';
      const k = step ? String(c.n ?? '') : c.text, n = step ? '' : c.value ?? '', u = step ? '' : c.unit ?? '';
      const text = `${k}|${n}|${u}`, look = step ? 'step' : `${tone.attr}|${tone.css ?? ''}`;
      // (a card that is showing crosses over to its new words and colour, one crossing for both. An empty number or unit takes no room: labels.css `:empty`)
      if (r.card.text !== text || r.look !== look) {
        restyle(r.card.root, () => {
          r.card.text = text; r.look = look;
          r.card.k.textContent = k; r.card.n.textContent = n; r.card.u.textContent = u;
          r.card.root.dataset.tone = step ? 'free' : tone.attr;
          if (step) { r.root.style.setProperty('--cl-tone', 'var(--text)'); r.root.style.setProperty('--cl-tone-ink', 'var(--text)'); }
          else if (tone.css) {
            r.card.root.style.setProperty('--cl-tone', tone.css);
            r.card.root.style.setProperty('--cl-tone-ink', tone.ink ?? tone.css);
          } else {
            r.card.root.style.removeProperty('--cl-tone');
            r.card.root.style.removeProperty('--cl-tone-ink');
          }
        }, painted(r.card));
      }
      size(r.card, sz.w, sz.h);
    }
    place(r.card, box.x0, box.y0);
    fade(r.card, r.a);
    if (c.kind === 'step') this.paintLead(r, box, r.a, sz.w);
    else if (isLabelMark(c)) this.paintLead(r, box, r.a, sz.w, sz.h);
    if (r.co) this.paintRing(r, box, a, sz);
  }

  /** A slide's ring callout is on the figure: only then do the lobule's courses decide where its words stand. */
  private hasRing(): boolean { return this.cards.some((c) => c.kind === 'mark' && 'lobule' in c.anchor); }

  /** A slide's ring: it stands on its place at its radius, the leader runs from its edge to the words (both the stroke of 2D's `small.call`, in the callout's colour), and they fade with the words. Moved by
   *  transform and opacity; the radius and the colour are written when they change, which is while the picture is moving and the card hidden. */
  private paintRing(r: Rec, box: CardOut, a: { x: number; y: number }, sz: { w: number; h: number }): void {
    const co = r.co!, rg = this.anchors.get(r.spec.id + '#r');
    if (!rg) { fadeRing(co, 0); return; }
    const rad = rg.x, tone = r.spec.tone === 'block' ? 'danger' : r.spec.tone === 'note' ? 'note' : r.spec.tone === 'wedge' ? 'wedge' : 'accent';
    // (the colour of the ring, its leader and its words changes while they show: they cross over to it)
    // (what stands on the screen is what the ring last wrote: a ring coming in takes its colour without a crossing)
    const was = Number(co.ring.style.opacity) || 0;
    if (co.root.dataset.tone !== tone) restyle(co.root, () => { co.root.dataset.tone = tone; }, was);
    if (r.root.dataset.co !== tone) restyle(r.root, () => { r.root.dataset.co = tone; }, was);
    // (the lower of a pair of readings draws the station dot's own ring and hairline: pair.ts)
    const pair = 'lobule' in r.spec.anchor && r.spec.anchor.lobule === PAIR_AT, sw = pair ? PAIR_STROKE : RING_STROKE;
    const key = `${rad}|${sw}`;
    if (co.key !== key) {
      co.key = key; co.ring.style.width = co.ring.style.height = `${rad * 2 + sw}px`; co.ring.style.margin = `${-(rad + sw / 2)}px 0 0 ${-(rad + sw / 2)}px`;
      if (pair) co.root.style.setProperty('--co-w', `${sw}px`); else co.root.style.removeProperty('--co-w');
    }
    const round = (n: number) => Math.round(n * 100) / 100;
    const tx = `translate3d(${round(a.x)}px,${round(a.y)}px,0)`;
    if (tx !== co.tx) { co.tx = tx; co.ring.style.transform = tx; }
    const seg = ringLeader(a, rad, { x0: box.x0, y0: box.y0, x1: box.x0 + sz.w, y1: box.y0 + sz.h });
    // (no leader, when the words stand too close to the ring for one: it shrinks to nothing by its scale and eases out with the ring, never switched off)
    co.k = this.ease(co.k, !!seg);
    if (seg) {
      co.len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]);
      co.at = `translate3d(${round(seg[0])}px,${round(seg[1])}px,0) rotate(${Math.atan2(seg[3] - seg[1], seg[2] - seg[0]).toFixed(4)}rad)`;
    }
    const ltx = `${co.at} scaleX(${round(co.len * co.k)})`;
    if (ltx !== co.ltx) { co.ltx = ltx; co.line.style.transform = ltx; }
    fadeRing(co, r.a);
  }

  /** A caliper: its line and the tick at each end (the mark), and its reading as plain words (a tag) standing in line with it, 6 px past its far tick on the side with room, so no leader is
   *  needed. Where that spot is taken the words stand where `placeCards` put them, with a thin leader to the nearer tick that stops 1 px short of it (no dot). */
  private paintCaliper(r: CalRec, t: TagType, e: [number, number, number, number] | undefined): void {
    const at = r.draw ?? r.box;
    if (r.a <= 0 || !e || !at) {
      if (r.root.hasAttribute('data-on') || r.card.root.hasAttribute('data-on')) { r.root.removeAttribute('data-on'); r.root.style.opacity = '0'; show(r.card, false); fadeKids(r.card, 0); }
      r.lead.hide();
      return;
    }
    const callout = isVarixCallout(r.spec);
    if (callout) r.root.removeAttribute('data-on'); else r.root.setAttribute('data-on', '');
    const len = Math.hypot(e[2] - e[0], e[3] - e[1]), ang = Math.atan2(e[3] - e[1], e[2] - e[0]);
    const tx = `translate3d(${Math.round(e[0] * 100) / 100}px,${Math.round(e[1] * 100) / 100}px,0) rotate(${ang.toFixed(4)}rad) scaleX(${Math.round(len * 100) / 100})`;
    if (tx !== r.tx) {
      r.tx = tx; r.line.style.transform = tx;
      const at = (x: number, y: number) => `translate3d(${Math.round(x * 100) / 100}px,${Math.round(y * 100) / 100}px,0) rotate(${ang.toFixed(4)}rad)`;
      r.ticks[0].style.transform = at(e[0], e[1]); r.ticks[1].style.transform = at(e[2], e[3]);
    }
    r.root.style.opacity = String(Math.round(r.a * 1000) / 1000);
    show(r.card, true);
    words(r.card, { kicker: r.spec.text, value: '', unit: '', tone: 'note' });   // (a changed caption crosses over: tag-dom.ts words)
    const { w, h } = this.textSize(r.spec.text, t);
    size(r.card, w, h);
    place(r.card, at.x0, at.y0);
    fade(r.card, r.a);
    // the leader (only where the words are not in line with the caliper): from their box to the nearer tick, stopping 1 px short of it
    const wb = { x: at.x0, y: at.y0, w, h }, cx = wb.x + w / 2, cy = wb.y + h / 2;
    const near: [number, number] = Math.hypot(e[0] - cx, e[1] - cy) <= Math.hypot(e[2] - cx, e[3] - cy) ? [e[0], e[1]] : [e[2], e[3]];
    // (a varix's callout: the leader runs from the words to the vessel's wall at the widest place, along the line the ruler stood on, and stops at the near wall)
    const seg = callout ? (() => {
      const mid = { x: (e[0] + e[2]) / 2, y: (e[1] + e[3]) / 2 }, s0 = boxLeader(wb, mid);
      return s0 && leaderToEdge(s0, len / 2, { x: -(e[3] - e[1]) / (len || 1), y: (e[2] - e[0]) / (len || 1) });
    })() : at.direct ? null : (() => { const s0 = boxLeader(wb, { x: near[0], y: near[1] }); return s0 && leaderShort(s0); })();
    this.easing = r.lead.paint(seg, null, r.a, 'note', (k, on) => this.ease(k, on)) || this.easing;
  }

  /** A bracket: its line and the tick at each end (a thin ink line each, moved by transform), and its reading as plain words (a tag) 4 px under the middle of its line, no leader. Where that spot is
   *  taken the words stand where `placeCards` put them, with a thin leader to the middle of the line. */
  private paintSpan(r: SpanRec, t: TagType, st: [number, number, number, number][] | undefined): void {
    const at = r.draw ?? r.box;
    if (r.a <= 0 || !st || !at) {
      if (r.root.hasAttribute('data-on')) { r.root.removeAttribute('data-on'); r.root.style.opacity = '0'; show(r.card, false); fadeKids(r.card, 0); }
      r.lead.hide();
      return;
    }
    r.root.setAttribute('data-on', '');
    st.forEach((e, i) => {
      const len = Math.hypot(e[2] - e[0], e[3] - e[1]), ang = Math.atan2(e[3] - e[1], e[2] - e[0]);
      const tx = `translate3d(${Math.round(e[0] * 100) / 100}px,${Math.round(e[1] * 100) / 100}px,0) rotate(${ang.toFixed(4)}rad) scaleX(${Math.round(len * 100) / 100})`;
      if (tx !== r.tx[i]) { r.tx[i] = tx; r.segs[i]!.style.transform = tx; }
    });
    r.root.style.opacity = String(Math.round(r.a * 1000) / 1000);
    show(r.card, true);
    words(r.card, { kicker: r.spec.text, value: '', unit: '', tone: 'note' });
    const { w, h } = this.textSize(r.spec.text, t);
    size(r.card, w, h);
    place(r.card, at.x0, at.y0);
    fade(r.card, r.a);
    const l = st[0]!, mid = { x: (l[0] + l[2]) / 2, y: (l[1] + l[3]) / 2 };
    const seg = at.direct ? null : (() => { const s0 = boxLeader({ x: at.x0, y: at.y0, w, h }, mid); return s0 && leaderShort(s0); })();
    this.easing = r.lead.paint(seg, null, r.a, 'note', (k, on) => this.ease(k, on)) || this.easing;
  }

  destroy(): void {
    for (const r of this.recs.values()) { r.root.remove(); r.lead?.root.remove(); r.co?.root.remove(); }
    for (const r of this.cals.values()) takeOut(r);
    for (const r of this.spanRecs.values()) takeOut(r);
    this.recs.clear(); this.cals.clear(); this.spanRecs.clear();
    calloutClaims.set([]);
  }
}

const fadeKids = (c: Tag, a: number) => fade(c, a);
/** A ring's opacity, written on its own pieces (the ring and its leader). */
function fadeRing(co: Ring, a: number): void {
  const o = String(Math.round(a * 1000) / 1000);
  if (co.ring.style.opacity !== o) { co.ring.style.opacity = o; co.line.style.opacity = o; }
}

/** A card tone: block is the danger red, treat the accent, note the quiet ink; any other token is a station colour.
 *  `css` is the colour (rings, leaders, glows); `ink` is the same colour as WORDS, its ink twin from the look table
 *  (4.5:1 on every card and the page: scripts/contrast-pairs.mjs walks every twin a tone can take). */
export function toneOf(tone: string): { attr: string; css: string | null; ink: string | null } {
  if (tone === 'block') return { attr: 'danger', css: null, ink: null };
  if (tone === 'note') return { attr: 'note', css: null, ink: null };
  if (tone === 'treat' || tone === 'accent') return { attr: 'custom', css: 'var(--accent)', ink: 'var(--accent-ink)' };
  const css = tone.startsWith('--') ? `var(${tone})` : `var(--tr-${tone})`;
  return { attr: 'custom', css, ink: `var(${tone.startsWith('--') ? tone : `--tr-${tone}`}-ink, ${css})` };
}
