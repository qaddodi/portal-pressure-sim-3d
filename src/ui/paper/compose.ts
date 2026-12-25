// The page onto one canvas at 600 dpi: the figures, the leaders, the words in Inter at 7 pt, and the pressure scale.
import { samplerFor } from '../../scene/lenses/model.ts';
import { PRESSURE_TOP } from '../../scene/lenses/pressure-ramp.ts';
import { LINE_MM, PT7, PX_PER_MM, type Page } from './layout.ts';

export interface Box { x: number; y: number; w: number; h: number }
const FONT = 'Inter, system-ui, sans-serif';
// (a printed page: black ink on white paper, whatever the look)
// lint-ok raw-colour: print ink
const INK = '#111111';
// lint-ok raw-colour: paper
const PAPER_WHITE = '#FFFFFF';
const font = (bold: boolean, mm: number): string => `${bold ? 600 : 400} ${mm * PX_PER_MM}px ${FONT}`;

/** The words' own width in mm at 7 pt, with the font the figure is drawn in. */
export async function measurer(): Promise<(s: string) => number> {
  await Promise.all([document.fonts.load(font(false, PT7)), document.fonts.load(font(true, PT7))]);
  const g = document.createElement('canvas').getContext('2d')!;
  g.font = font(false, PT7);
  return (s) => g.measureText(s).width / PX_PER_MM;
}

/** The rectangle of `canvas` that holds everything not white (searched at an eighth of the size, with a little air). */
export function inkBounds(canvas: HTMLCanvasElement): Box {
  const k = 8, w = Math.ceil(canvas.width / k), h = Math.ceil(canvas.height / k);
  const small = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = small.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(canvas, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (px[i]! < 250 || px[i + 1]! < 250 || px[i + 2]! < 250) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 < 0) return { x: 0, y: 0, w: canvas.width, h: canvas.height };
  const bx = Math.max(0, (x0 - 1) * k), by = Math.max(0, (y0 - 1) * k);
  return { x: bx, y: by, w: Math.min(canvas.width, (x1 + 2) * k) - bx, h: Math.min(canvas.height, (y1 + 2) * k) - by };
}

/** The smallest box holding all of them (the panels of a pair are cropped alike, so their scale is one). */
export function union(boxes: readonly Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

export function compose(page: Page, figures: readonly HTMLCanvasElement[], crop: Box): HTMLCanvasElement {
  const S = PX_PER_MM;
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(page.w * S), height: Math.round(page.h * S) });
  const g = out.getContext('2d')!;
  g.fillStyle = PAPER_WHITE;
  g.fillRect(0, 0, out.width, out.height);
  g.imageSmoothingQuality = 'high';
  page.figures.forEach((r, i) => g.drawImage(figures[i]!, crop.x, crop.y, crop.w, crop.h, r.x * S, r.y * S, r.w * S, r.h * S));
  g.lineCap = 'round';
  // (each leader on a white edge, so it reads over a vessel and over an organ)
  for (const [colour, mm] of [[PAPER_WHITE, 0.36], [INK, 0.12]] as const) {
    g.strokeStyle = colour; g.lineWidth = mm * S;
    for (const l of page.leaders) { g.beginPath(); g.moveTo(l.x1 * S, l.y1 * S); g.lineTo(l.x2 * S, l.y2 * S); g.stroke(); }
  }
  for (const d of page.dots) for (const [colour, mm] of [[PAPER_WHITE, 0.6], [INK, 0.4]] as const) {
    g.fillStyle = colour; g.beginPath(); g.arc(d.x * S, d.y * S, mm * S, 0, Math.PI * 2); g.fill();
  }
  g.textBaseline = 'middle';
  g.fillStyle = INK;
  for (const t of page.words) {
    g.font = font(!!t.bold, t.bold ? PT7 * (8 / 7) : PT7);
    g.textAlign = t.align;
    g.fillText(t.text, t.x * S, t.y * S);
  }
  if (page.scale) {
    const { x, y, w, h } = page.scale, ramp = samplerFor('light', 'pressure');
    const steps = Math.round(w * S);
    for (let i = 0; i < steps; i++) {
      const [r, gr, b] = ramp.at((i / (steps - 1)) * PRESSURE_TOP, [0, 0, 0]);
      g.fillStyle = `rgb(${Math.round(r! * 255)},${Math.round(gr! * 255)},${Math.round(b! * 255)})`;
      g.fillRect(x * S + i, y * S, 1.5, h * S);
    }
    g.fillStyle = INK; g.font = font(false, PT7); g.textAlign = 'center';
    for (const v of [0, 10, 20, 30, PRESSURE_TOP]) g.fillText(v === PRESSURE_TOP ? `≥${v}` : String(v), (x + (w * v) / PRESSURE_TOP) * S, (y + h + 0.6 + LINE_MM / 2) * S);
    g.fillText('Pressure, mmHg', (x + w / 2) * S, (y + h + 0.6 + LINE_MM * 1.5) * S);
  }
  return out;
}
