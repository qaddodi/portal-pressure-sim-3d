// The subway band over the Tests > Pressure chart (Mohammad, 3 Dec 2026: round 12 V1, the branching subway line, docs/approved/tests-pressure-chart.md): one line, one way, gut to
// right atrium, each station a round stop over its own station's column. Three gut tracks fade in from nothing on the left and join the line at 45 degrees at the gut's stop; the line
// parts into three tracks through the liver at 45 degrees (after the portal vein) and joins again (after the central vein); the right atrium is the end of the line, a larger ring.
// The line wears the chart line's pressure colours along its length, flat (no light or shade). Pure: the stations' places and pressures in, shapes out (the GPU blends the colours
// between the vertices of each track's grid).
import type { Rgba } from '../colour.ts';
import type { GridShape, Shape } from '../scene.ts';
import { pressureColour } from './pressure-colour.ts';
import type { LookId } from '../../../looks/looks.ts';

/** Where the band stands and how large it draws. */
export interface VesselBox {
  /** the eight stations' x (gut, portal vein, portal venule, sinusoid, central vein, hepatic vein, IVC, right atrium) and their spacing */
  xs: readonly number[]; slot: number;
  /** the band's top and height, px (the zone names take the band's top 30 px; the line is centred in the rest) */
  y0: number; h: number;
  /** the line's scale: 1.3 on a Mac pane, about 1.05 on a phone */
  k: number;
}
/** The room above the line for the zone names, px. */
export const NAME_ROOM = 30;
/** The band's height a scale needs: the names' room and the three tracks with air above and below. */
export const bandNeed = (k: number) => Math.round(NAME_ROOM + 2 * (19 * k + 8));
/** The line's scale for a band this wide (a Mac pane's 568 px chart draws at 1.3, a phone's 408 at about 1.05). */
export const vesselScale = (w: number) => Math.min(1.3, Math.max(0.9, 0.4 + w * 0.0016));

const STEP = 1.5;
/** the rows of each track's grid: its top and its foot (the colour is flat across) */
const ROWS = [0, 1];

/** A track: a polyline of runs and 45 degree steps, x ascending, drawn `lw` px wide. */
function track(pts: readonly [number, number][], lw: number, col: (x: number) => Rgba): GridShape {
  const xa = pts[0]![0], xb = pts[pts.length - 1]![0], n = Math.max(1, Math.ceil((xb - xa) / STEP));
  const xs: number[] = [], ys: number[] = [], cs: number[] = [];
  // (each column cuts the track where it stands: its centre on the polyline, its half height the half width over the cosine of the slope there)
  const at = (x: number): { y: number; s: number } => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i]!, [x1, y1] = pts[i + 1]!;
      if (x <= x1 + 1e-9) { const s = x1 > x0 ? (y1 - y0) / (x1 - x0) : 0; return { y: y0 + s * (x - x0), s }; }
    }
    return { y: pts[pts.length - 1]![1], s: 0 };
  };
  for (let i = 0; i <= n; i++) {
    const x = xa + ((xb - xa) * i) / n, { y, s } = at(x), hw = (lw / 2) * Math.sqrt(1 + s * s), c = col(x);
    xs.push(x); ys.push(y - hw, y + hw);
    cs.push(c[0], c[1], c[2], c[3], c[0], c[1], c[2], c[3]);
  }
  return { k: 'grid', rows: ROWS.length, xs, ys, cs };
}

/** The band's shapes: the tracks (gut feeders, the liver's side tracks, the main line), then a stop at every station. `ink` rings the stops, `glass` fills them. */
export function vesselShapes(v: readonly number[], b: VesselBox, look: LookId, ink: Rgba, glass: Rgba): Shape[] {
  const { xs, slot, k } = b, cy = b.y0 + NAME_ROOM + (b.h - NAME_ROOM) / 2 - 2, LW = 7 * k, d = 12 * k, lw = LW * 0.72;
  const xc0 = xs[0]! - slot * 0.55, xEnd = xs[7]!;
  // the pressure's colour along the line: the gut's from the feeders' open ends to the gut's stop, then each station's at its own column; mixed in sRGB as the chart's line is
  const stopX = [xc0, ...xs], stopC = [v[0]!, ...v].map((p) => pressureColour(look, p));
  const fadeIn = slot * 0.3;
  const col = (x: number): Rgba => {
    // (the feeders' open ends fade to nothing)
    const a = Math.min(1, Math.max(0, (x - xc0) / fadeIn));
    if (x <= stopX[0]!) return [stopC[0]![0], stopC[0]![1], stopC[0]![2], a];
    for (let i = 0; i + 1 < stopX.length; i++) if (x <= stopX[i + 1]!) {
      const u = (x - stopX[i]!) / ((stopX[i + 1]! - stopX[i]!) || 1), p = stopC[i]!, q = stopC[i + 1]!;
      return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u, a];
    }
    const z = stopC[stopC.length - 1]!;
    return [z[0], z[1], z[2], 1];
  };
  const shapes: Shape[] = [];
  // the gut: three tracks join at 45 degrees into the gut's stop
  const g1 = xs[0]! - slot * 0.06;
  for (const j of [-1, 0, 1]) shapes.push(track([[xc0, cy + j * d], [g1 - Math.abs(j) * d, cy + j * d], [g1, cy]], lw, col));
  // the liver: the line parts into three tracks at 45 degrees after the portal vein and joins again after the central vein
  const a = xs[1]! + slot * 0.42, e = xs[4]! + slot * 0.58;
  for (const j of [-1, 1]) shapes.push(track([[a, cy], [a + d, cy + j * d], [e - d, cy + j * d], [e, cy]], lw, col));
  // the main line, gut to the right atrium
  shapes.push(track([[g1, cy], [xEnd, cy]], LW, col));
  // a round stop at every station, the right atrium the end of the line
  xs.forEach((x, i) => {
    const end = i === 7, r = end ? LW * 1.05 : LW * 0.6, w = end ? LW * 0.42 : LW * 0.3;
    shapes.push({ k: 'circle', cx: x, cy, r, fill: glass, pen: { color: ink, w } });
  });
  return shapes;
}
