// The Gut to Heart chart as the Tests > Pressure pane draws it (Mohammad, 3 Dec 2026: D, then the vessel band R2a with outline O1, docs/approved/tests-pressure-chart.md):
// the slide card's chart with the HVPG and PPG brackets inside the plot at its foot (the 2D layout's own placeBrackets), no red block, and the vessel band on top in the same
// panel: the zone tints run from the band's top down through the chart, and the zone names stand at the band's top.
import type { ChartCtx } from '../Chart.tsx';
import type { Frame, Shape } from '../scene.ts';
import { placeBrackets, BR_PAD, BR_GAP, ZONE_SECOND } from './layout.generated.js';
import { profileGeo, numberSides, placePills, placeLineNames, clearOfReadings, twAt, ZONES, type Goal, type Prof, type ProfilePlan, type Span } from './model.ts';
import { profileFrame } from './frame.ts';
import type { View } from './glide.ts';
import { vesselShapes, vesselScale, bandNeed, NAME_ROOM } from './vessel.ts';

/** The outline's strength on the card's ink (O1: a soft light line on the dark glass, a soft dark one on paper). */
export const OUTLINE_ALPHA = 0.62;

/** The chart with its brackets inside the plot, for a box w x h (type f), or null where the box is too short for it. The brackets stand as low as they can, clear of every line, number and
 *  name: on the plot's floor unless the line comes down to it (Mohammad's iPhone, 3 Dec: rows kept from an earlier state left them floating over the healthy line, the PPG on a gridline).
 *  `under`: the chart stands under a band that carries its zone names, so the room the names took over the plot is given back (`lift`, px: the chart is laid out that much taller and drawn
 *  that much higher, under the band), keeping a line of type over the plot's top for its highest number. */
export function planInside(w: number, h: number, f: number, goal: Goal, hl: Prof | null, bf: Prof | null, spans: Span[], bfName: string, under = false): ProfilePlan | null {
  const tw = twAt(f);
  const lift = under ? Math.max(0, Math.floor(profileGeo(w, h, f, tw, true, spans).T - 1.4 * f)) : 0;
  h += lift;
  const G0 = profileGeo(w, h, f, tw, true, spans);
  if (h < G0.need) return null;
  const sides = numberSides(G0, tw, goal), pills = placePills(G0, tw, goal, hl, bf, sides) || [];
  const rows = spans.length ? placeRows(G0, tw, goal, hl, bf, sides, null, pills) : null;
  // (no clear place for a pair: they stand on the plot's floor, the PPG lowest, each a row above the next)
  const half = G0.brMode.map((m: string) => (m === 'stack' ? 0.91 : 0.36) * f + 1);
  const floor: number[] = [];
  for (let r = spans.length - 1, y = G0.Z - BR_PAD; r >= 0; r--) { y -= half[r] ?? half[0] ?? 0; floor[r] = y; y -= (half[r] ?? 0) + BR_GAP; }
  const at = rows ?? floor;
  const G = { ...G0, brY: (k: number) => at[k] ?? G0.brY(k) };
  const names = clearOfReadings(placeLineNames(G, tw, goal, hl, bf, sides, null, bfName, pills), G, goal, hl, bf, sides);
  const size = `${Math.round(w)}x${Math.round(h)}|${f.toFixed(3)}|${spans.map(([k]) => k).join()}|inside`;
  return { size, w, h, f, tw, G, goal, hl, bf, spans, sides, pills: null, names, bfName, rows: at, lift } as ProfilePlan & { rows: number[]; lift: number };
}

/** The room a plan under a band gives back over its plot, px. */
export const liftOf = (p: ProfilePlan): number => (p as ProfilePlan & { lift?: number }).lift ?? 0;

/** The band's height for a chart box of this height and width: about 18 % of the pane, never under what the vessel needs, never over 118 px. */
export function bandHeight(w: number, h: number): number {
  return Math.round(Math.max(bandNeed(vesselScale(w)), Math.min(118, h * 0.18)));
}

// (the 2D layout's placer, its `prev` typed as the rows it takes)
const placeRows = placeBrackets as (G: unknown, tw: unknown, goal: Goal, hl: Prof | null, bf: Prof | null, sides: unknown, prev: number[] | null, pills: unknown) => number[] | null;
const ZONE_WORDS = new Set([...ZONES.flatMap((z) => [z.one, z.top]), ZONE_SECOND]);
const isZone = (t: string) => ZONE_WORDS.has(t.replace(/[^A-Z]/gi, '').toUpperCase());
const down = (s: Shape, dy: number): Shape => {
  switch (s.k) {
    case 'rect': case 'clip': return { ...s, y: s.y + dy };
    case 'line': return { ...s, y1: s.y1 + dy, y2: s.y2 + dy };
    case 'path': return { ...s, pts: s.pts.map((v, i) => (i % 2 ? v + dy : v)) };
    case 'band': return { ...s, top: s.top.map((v, i) => (i % 2 ? v + dy : v)), bottom: s.bottom.map((v, i) => (i % 2 ? v + dy : v)) };
    case 'circle': case 'radial': return { ...s, cy: s.cy + dy };
    case 'grid': return { ...s, ys: s.ys.map((v) => v + dy) };
    case 'text': return { ...s, y: s.y + dy };
    case 'unclip': return s;
  }
};

/** One moment of the pane's chart: the vessel band `band` px tall over the chart (no red blocks, no pills), one panel. */
export function vesselFrame(plan: ProfilePlan, view: View, c: ChartCtx, band: number): Frame {
  const fr = profileFrame(plan, { ...view, blk: view.blk.map(() => 0), pills: null, pillA: 0 }, c);
  const dy = band - (band ? liftOf(plan) : 0), shapes = fr.shapes.map((s) => down(s, dy));
  const clipAt = shapes.findIndex((s) => s.k === 'clip'), unclipAt = shapes.findIndex((s) => s.k === 'unclip');
  if (clipAt < 0 || unclipAt < clipAt) return { ...fr, shapes, h: fr.h + dy };
  const clip = shapes[clipAt] as Extract<Shape, { k: 'clip' }>;
  // (the panel starts at the band's top: the clip and the zones' tints reach up to it)
  shapes[clipAt] = { ...clip, y: 0, h: clip.y + clip.h };
  for (let i = clipAt + 1; i < unclipAt; i++) { const s = shapes[i]!; if (s.k === 'rect') shapes[i] = { ...s, y: 0, h: s.y + s.h }; }
  // (the zone names move up to the band's top, the last line's baseline 20 px down)
  const names = shapes.map((s, i) => (s.k === 'text' && isZone(s.s) && s.y < dy + plan.G.T ? i : -1)).filter((i) => i >= 0);
  const up = names.length ? NAME_ROOM * 0.67 - Math.max(...names.map((i) => (shapes[i] as Extract<Shape, { k: 'text' }>).y)) : 0;
  for (const i of names) { const s = shapes[i] as Extract<Shape, { k: 'text' }>; shapes[i] = { ...s, y: s.y + up }; }
  const { G } = plan, xs = Array.from({ length: 8 }, (_, i) => G.x(i));
  const ink = c.pal.tok('text');
  const vessel = vesselShapes(view.shown.v, { xs, slot: G.slot, y0: 0, h: band, k: vesselScale(plan.w) }, c.look, [ink[0], ink[1], ink[2], OUTLINE_ALPHA]);
  shapes.splice(unclipAt, 0, ...vessel);
  return { ...fr, h: fr.h + dy, shapes };
}
