// The vessel band over the Tests > Pressure chart (Mohammad, 3 Dec 2026: R2a with outline O1, docs/approved/tests-pressure-chart.md): one vessel, one way, gut to right atrium,
// each part over its own station's column. Gut capillaries gather into the portal vein, the sinusoids part into five lanes in a spindle and join again, the hepatic vein and the
// cava widen, and the cava swells into a round right atrium. The vessel wears the chart line's pressure colours along its length, lit on its upper side and shaded on its lower,
// and one light outline runs round the whole branching shape. Pure: the stations' places and pressures in, grid shapes out (the GPU blends the colours between the vertices).
import type { Rgba } from '../colour.ts';
import type { GridShape, Shape } from '../scene.ts';
import { pressureColour } from './pressure-colour.ts';
import type { LookId } from '../../../looks/looks.ts';

/** Where the band stands and how large it draws. */
export interface VesselBox {
  /** the eight stations' x (gut, portal vein, portal venule, sinusoid, central vein, hepatic vein, IVC, right atrium) and their spacing */
  xs: readonly number[]; slot: number;
  /** the band's top and height, px (the zone names take the band's top 30 px; the vessel is centred in the rest) */
  y0: number; h: number;
  /** the vessel's scale: 1.3 on a Mac pane, about 1.05 on a phone */
  k: number;
}
/** The room above the vessel for the zone names, px. */
export const NAME_ROOM = 30;
/** The outline's width outside the vessel's edge, px (O1). */
export const OUTLINE = 1.7;
/** The band's height a scale needs: the names' room and the vessel's tallest part (the sinusoids' spindle or the atrium) with air above and below. */
export const bandNeed = (k: number) => Math.ceil(NAME_ROOM + 2 * (Math.max(2 * 12.5 * k + 2.9 * k, 22 * k) + 6));
/** The vessel's scale for a band this wide (a Mac pane's 568 px chart draws at 1.3, a phone's 408 at about 1.05). */
export const vesselScale = (w: number) => Math.min(1.3, Math.max(0.9, 0.4 + w * 0.0016));

// each station's width at k = 1: gut venules, portal vein, portal venules, sinusoid, central veins, hepatic vein, IVC, right atrium
const WIDTH = [10, 28, 16, 7, 11, 20, 30, 30];
const STEP = 1.5;
/** the rows of each column, as fractions across the vessel at that column: closer at the edges, where the light and the shade turn */
const ROWS = [0, 0.08, 0.22, 0.5, 0.78, 0.92, 1];
const sm = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

interface Tube { xa: number; xb: number; yc(x: number): number; hw(x: number): number }

/** The light and the shade across a vessel, as SVG's lit/shade gradient on the vessel's own box: white 30 % at its top easing to none by 40 %, black from 66 % to 30 % at its foot. */
function lightAt(fb: number): { c: number; a: number } {
  if (fb < 0.4) return { c: 1, a: 0.3 * (1 - fb / 0.4) };
  if (fb > 0.66) return { c: 0, a: 0.3 * Math.min(1, (fb - 0.66) / 0.34) };
  return { c: 0, a: 0 };
}

function columns(xa: number, xb: number): number[] {
  const out: number[] = [];
  const n = Math.max(1, Math.ceil((xb - xa) / STEP));
  for (let i = 0; i <= n; i++) out.push(xa + ((xb - xa) * i) / n);
  return out;
}

/** A tube's outline as a tube of its own: the edge taken `d` px further out all round (round at the ends), from the samples of its top and foot. */
function grown(t: Tube, d: number): { xs: number[]; top: number[]; bot: number[] } {
  const xs = columns(t.xa - d, t.xb + d), top: number[] = [], bot: number[] = [];
  const DX = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((u) => u * d);
  for (const x of xs) {
    let lo = Infinity, hi = -Infinity;
    for (const dx of DX) {
      const q = x + dx;
      if (q < t.xa || q > t.xb) continue;
      const r = Math.sqrt(Math.max(0, d * d - dx * dx)), c = t.yc(q), h = t.hw(q);
      lo = Math.min(lo, c - h - r); hi = Math.max(hi, c + h + r);
    }
    if (!Number.isFinite(lo)) { const q = Math.min(t.xb, Math.max(t.xa, x)); lo = hi = t.yc(q); }
    top.push(lo); bot.push(hi);
  }
  return { xs, top, bot };
}

/** A grid of columns from x, the top and the foot at each, each vertex coloured by `col(x, y)`. */
function grid(xs: readonly number[], top: readonly number[], bot: readonly number[], col: (x: number, y: number) => Rgba): GridShape {
  const ys: number[] = [], cs: number[] = [];
  xs.forEach((x, i) => {
    for (const f of ROWS) {
      const y = top[i]! + (bot[i]! - top[i]!) * f, c = col(x, y);
      ys.push(y); cs.push(c[0], c[1], c[2], c[3]);
    }
  });
  return { k: 'grid', rows: ROWS.length, xs, ys, cs };
}

/** The vessel's shapes: the outline under everything (one light line round the branching shape, no seam where branches meet), then the branches, then the vein over them. */
export function vesselShapes(v: readonly number[], b: VesselBox, look: LookId, outline: Rgba): Shape[] {
  const { xs, slot, k } = b, cy = b.y0 + NAME_ROOM + (b.h - NAME_ROOM) / 2;
  const W = WIDTH.map((x) => x * k);
  const xc0 = xs[0]! - slot * 0.55;
  const PX = [xs[0]! + slot * 0.05, ...xs.slice(1)], PW = [7 * k, ...W.slice(1)];
  const rr = 22 * k, xe = xs[7]! + 2 * k, xa = xs[7]! - slot * 0.32, x0 = PX[0]!, nub = 14 * k;
  const wAt = (x: number) => {
    if (x <= PX[0]!) return PW[0]!;
    for (let i = 0; i < 7; i++) if (x <= PX[i + 1]!) return PW[i]! + (PW[i + 1]! - PW[i]!) * sm((x - PX[i]!) / (PX[i + 1]! - PX[i]!));
    return PW[7]!;
  };
  const wFin = (x: number) => (x < xa ? wAt(x) : PW[7]! + (2 * rr - PW[7]!) * sm((x - xa) / (xe - xa)));
  // the vein: a round nub where the capillaries gather, the stations' widths, and the atrium's round end
  const main: Tube = {
    xa: x0 - nub, xb: xe + rr, yc: () => cy,
    hw: (x) => (x < x0 ? (wFin(x0) / 2) * Math.sqrt(Math.max(0.02, 1 - ((x0 - x) / nub) ** 2)) : x <= xe ? wFin(x) / 2 : Math.sqrt(Math.max(0, rr * rr - (x - xe) ** 2))),
  };
  // the sinusoids: four lanes beside the vein's own channel, each leaving and rejoining it along one curve
  const la = xs[2]! - slot * 0.18, lb = xs[4]! + slot * 0.18, sp = 12.5 * k, lw = 4.4 * k;
  const lanes: Tube[] = [-2, -1, 1, 2].map((j) => {
    const off = j * sp * (Math.abs(j) === 2 ? 1 : 1.04);
    return {
      xa: la, xb: lb, yc: (x) => cy + off * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - la) / (lb - la)))) ** 1.3,
      hw: (x) => (lw / 2) * (1 + 0.35 * Math.abs(1 - 2 * Math.min(1, Math.max(0, (x - la) / (lb - la)))) ** 6),
    };
  });
  // the gut's capillaries: five fine vessels that rise out of nothing on the left and gather into the vein
  const gx1 = xs[0]! + slot * 0.32, cw = 3.4 * k;
  const caps: Tube[] = [-2, -1, 0, 1, 2].map((j) => ({ xa: xc0, xb: gx1, yc: (x) => cy + j * 12 * k * (1 - sm((x - xc0) / (gx1 - xc0))), hw: () => cw / 2 }));

  // the pressure's colour along the vessel: the gut's at the capillaries' open ends, each station's at its own column, the atrium's at the far end; mixed in sRGB as the chart's line is
  const stopX = [xc0, ...xs, xe + rr], stopC = [v[0]!, ...v, v[7]!].map((p) => pressureColour(look, p));
  const colAt = (x: number): Rgba => {
    if (x <= stopX[0]!) return stopC[0]!;
    for (let i = 0; i + 1 < stopX.length; i++) if (x <= stopX[i + 1]!) {
      const u = (x - stopX[i]!) / ((stopX[i + 1]! - stopX[i]!) || 1), a = stopC[i]!, c = stopC[i + 1]!;
      return [a[0] + (c[0] - a[0]) * u, a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u, 1];
    }
    return stopC[stopC.length - 1]!;
  };
  // the open ends at the gut fade to nothing
  const fade = (x: number) => Math.min(1, Math.max(0, (x - xc0) / (slot * 0.28)));

  const body = (t: Tube): GridShape => {
    const cx = columns(t.xa, t.xb), top = cx.map((x) => t.yc(x) - t.hw(x)), bot = cx.map((x) => t.yc(x) + t.hw(x));
    const y0 = Math.min(...top), y1 = Math.max(...bot), span = Math.max(1e-6, y1 - y0);
    return grid(cx, top, bot, (x, y) => {
      const c = colAt(x), l = lightAt((y - y0) / span);
      return [c[0] * (1 - l.a) + l.c * l.a, c[1] * (1 - l.a) + l.c * l.a, c[2] * (1 - l.a) + l.c * l.a, fade(x)];
    });
  };
  const edge = (t: Tube): GridShape => { const g = grown(t, OUTLINE); return grid(g.xs, g.top, g.bot, (x) => [outline[0], outline[1], outline[2], outline[3] * fade(x)]); };
  const branches = [...lanes, ...caps];
  return [...[main, ...branches].map(edge), ...branches.map(body), body(main)];
}
