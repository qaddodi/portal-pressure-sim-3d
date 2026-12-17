// The abdomen on paper (the printed lecture notes; owner, 14 Dec 2026: "build the abdomen panel next, code only"). The slide's belly and its pressure scale,
// drawn in the frame app at the slide's own state from the model's numbers as the Ascites card reads them (model.ts abView): the belly's outline, the fluid
// filled to the level the volume gives, the litres in it, and the intra-abdominal pressure on its scale beside it (model.ts dialFrame, the card's own drawing).
// It is a drawing of the abdomen, not an ultrasound. No card around it; the outline is round. Written as an SVG the notes lay as a figure.
import { latest } from '../../../engine/index.ts';
import { paletteOf, type Palette } from '../../charts/palette.ts';
import { paperPalette } from '../../charts/paper-ink.ts';
import { parseColour, withAlpha } from '../../charts/colour.ts';
import { frameSvg } from '../../charts/svg.ts';
import type { Frame, Shape } from '../../charts/scene.ts';
import { metricsOf, paramsNow } from '../frame.ts';
import { abView, dialFrame, type AbView } from './model.ts';

/** The belly's side on the page, CSS px, and the gap between the pressure scale and the belly. */
export const BELLY = 260, GAP = 10, MARGIN = 4;

/** The belly's outline as the card's CSS draws it (border-radius 50% 50% 44% 44% on a square): the points, x y x y,
 *  from the top left round the top first, in a box `b` a side. Pure. */
export function bellyOutline(b: number): number[] {
  const pts: number[] = [], arc = (cx: number, cy: number, r: number, a0: number, a1: number): void => {
    const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * 12));
    for (let i = 0; i <= n; i++) { const t = a0 + ((a1 - a0) * i) / n; pts.push(cx + r * Math.cos(t), cy + r * Math.sin(t)); }
  };
  const rb = 0.44 * b;
  arc(b / 2, b / 2, b / 2, Math.PI, 2 * Math.PI);   // (the top, left over to right)
  arc(b - rb, b - rb, rb, 0, Math.PI / 2);          // (bottom right)
  arc(rb, b - rb, rb, Math.PI / 2, Math.PI);        // (bottom left)
  return pts;
}

/** The part of a closed outline (x y pairs) at or below `y0` (y down): the fluid's polygon. Empty when none is. Pure. */
export function below(pts: readonly number[], y0: number): number[] {
  const n = pts.length / 2, out: number[] = [];
  for (let i = 0; i < n; i++) {
    const [x1, y1] = [pts[2 * i]!, pts[2 * i + 1]!], j = (i + 1) % n, [x2, y2] = [pts[2 * j]!, pts[2 * j + 1]!];
    const in1 = y1 >= y0, in2 = y2 >= y0;
    if (in1) out.push(x1, y1);
    if (in1 !== in2) out.push(x1 + ((x2 - x1) * (y0 - y1)) / (y2 - y1), y0);
  }
  return out;
}

/** The caption, a textbook's: what the drawing is and how to read it; never a reading (the slide's key line gives them). Pure. */
export function abdomenCaption(v: Pick<AbView, 'fluid'>): string {
  return v.fluid
    ? 'Abdomen with ascites: the fluid fills the abdomen to a level that shows its volume (litres), '
      + 'and the scale beside it shows the intra-abdominal pressure (mmHg) against the 12 and 20 mmHg cut-offs.'
    : 'Abdomen with no free fluid: the scale beside it shows the intra-abdominal pressure (mmHg) against the 12 and 20 mmHg cut-offs.';
}

// lint-ok raw-colour: the Ascites token's own value (tokens.css --ascites), for a palette that carries none
const FLUID = '#E0C677';
/** The frame: the pressure scale at the left, the belly at its right, `b` px a side. Pure of the model: it draws the view it is given. */
export function abdomenFrame(v: AbView, pal: Palette, b = BELLY): Frame {
  const dw = Math.round((b * 76) / 128), ox = MARGIN + dw + GAP, oy = MARGIN;
  const dial = dialFrame(v.iap, v.iap, dw, b, pal);
  const shapes: Shape[] = (dial.shapes as readonly Shape[]).map((s) => shift(s, MARGIN, oy));
  const out = bellyOutline(b).map((p, i) => p + (i % 2 ? oy : ox));
  const fluid = v.fluid ? withAlpha(pal.has('ascites') ? pal.tok('ascites') : parseColour(FLUID), 0.85) : null;
  if (fluid) {
    const poly = below(out, oy + b * (1 - v.fill));
    if (poly.length >= 6) shapes.push({ k: 'path', pts: poly, closed: true, fill: fluid, key: 'fluid' });
  }
  shapes.push({ k: 'path', pts: out, closed: true, pen: { color: withAlpha(pal.tok('text-3'), 0.7), w: 2 }, key: 'belly' });
  const cx = ox + b / 2, halo = { color: pal.tok('surface'), w: 3 };
  shapes.push({ k: 'text', x: cx, y: oy + b * 0.46, s: `${v.num} L`, size: b * 0.17, weight: 600, color: pal.tok('text'), anchor: 'middle', baseline: 'middle', halo, key: 'litres' });
  shapes.push({ k: 'text', x: cx, y: oy + b * 0.6, s: v.grade, size: b * 0.065, weight: 600, color: pal.tok('text'), anchor: 'middle', baseline: 'middle', halo, key: 'grade' });
  const label = `Abdomen, ${v.num} liters of fluid, intra-abdominal pressure ${v.iapNum}`;
  return { w: ox + b + MARGIN, h: b + 2 * MARGIN, shapes, label, caption: abdomenCaption(v) };
}

/** A shape moved by (dx, dy): the dial's drawing is laid beside the belly. */
function shift(s: Shape, dx: number, dy: number): Shape {
  switch (s.k) {
    case 'path': return { ...s, pts: s.pts.map((p, i) => p + (i % 2 ? dy : dx)) };
    case 'line': return { ...s, x1: s.x1 + dx, x2: s.x2 + dx, y1: s.y1 + dy, y2: s.y2 + dy };
    case 'circle': return { ...s, cx: s.cx + dx, cy: s.cy + dy };
    case 'text': return { ...s, x: s.x + dx, y: s.y + dy };
    default: return s;
  }
}

/** The abdomen as an SVG for the notes at the state the model is in now (the slide's), or null when the model has no ascites reading. */
export function abdomenPaperSvg(id: string): string | null {
  const v = abView(metricsOf(latest.frame), paramsNow(), null, null);
  if (!v) return null;
  return frameSvg(abdomenFrame(v, paperPalette(paletteOf('light'))), id);
}
