// A chart's frame (scene.ts: the shapes and words the card's canvas and text layer draw) as one SVG picture, for paper: the speaker notes print each slide's own chart this way
// (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."). The same frame the card shows, from the card's own build: nothing is drawn twice by two hands.
// Pure: no DOM, so node checks it.
import type { Frame, Pen, Shape, TextShape } from './scene.ts';
import type { Rgba } from './colour.ts';
import { DISPLAY_STACK } from '../type-faces.ts';
import { MATH_STACK } from './math-metrics.ts';

const n = (v: number): string => String(Math.round(v * 100) / 100);
const ch = (v: number): number => Math.round(Math.min(1, Math.max(0, v)) * 255);
/** A colour as SVG writes it (the frame's are 0 to 1 a channel). */
export const svgColour = (c: Rgba): string => `rgba(${ch(c[0])},${ch(c[1])},${ch(c[2])},${n(Math.min(1, Math.max(0, c[3])))})`;
const esc = (t: string): string => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function penAttrs(p: Pen | undefined): string {
  if (!p || p.w <= 0) return ' stroke="none"';
  return ` stroke="${svgColour(p.color)}" stroke-width="${n(p.w)}"${p.dash?.length ? ` stroke-dasharray="${p.dash.map(n).join(' ')}"` : ''}`
    + ` stroke-linecap="${p.cap ?? 'butt'}" stroke-linejoin="${p.join ?? 'miter'}"`;
}
const fillAttr = (c: Rgba | undefined): string => (c ? ` fill="${svgColour(c)}"` : ' fill="none"');
const poly = (pts: readonly number[]): string => {
  let d = '';
  for (let i = 0; i + 1 < pts.length; i += 2) d += `${i ? 'L' : 'M'}${n(pts[i]!)} ${n(pts[i + 1]!)}`;
  return d;
};

/** The two families the app sets its words in (the page that holds the picture loads them: the notes page does, from the app's own fonts folder). */
const FACE = { ui: "Inter, system-ui, sans-serif", display: DISPLAY_STACK, math: MATH_STACK.replace(/"/g, "'") } as const;

function textOf(s: TextShape): string {
  // (white-space kept: a unit set apart from its name is its own word, " mmHg", and its leading space is the gap the layout measured)
  const base = ` x="${n(s.x)}" y="${n(s.y)}" xml:space="preserve" style="white-space:pre" font-family="${FACE[s.font ?? 'ui']}" font-size="${n(s.size)}" font-weight="${s.weight ?? 500}"`
    + ` text-anchor="${s.anchor ?? 'start'}" dominant-baseline="${s.baseline === 'middle' ? 'central' : s.baseline === 'top' ? 'hanging' : 'alphabetic'}"`
    + `${s.italic ? ' font-style="italic"' : ''}${s.ls ? ` letter-spacing="${n(s.ls * s.size)}"` : ''}${s.tab ? ' font-variant-numeric="tabular-nums"' : ''}`
    + `${s.alpha != null && s.alpha < 1 ? ` opacity="${n(Math.max(0, s.alpha))}"` : ''}${s.rot ? ` transform="rotate(${n(s.rot)} ${n(s.x)} ${n(s.y)})"` : ''}`;
  const words = esc(s.upper ? s.s.toUpperCase() : s.s);
  // (the halo is a stroke laid under the letters: drawn as its own copy first, as paint-order is not read everywhere a PDF is made)
  const halo = s.halo && s.halo.w > 0
    ? `<text${base} fill="${svgColour(s.halo.color)}" stroke="${svgColour(s.halo.color)}" stroke-width="${n(s.halo.w)}" stroke-linejoin="round">${words}</text>` : '';
  return `${halo}<text${base} fill="${svgColour(s.color)}">${words}</text>`;
}

/** The narrowest column a chart prints in, mm (A4's, its margins and gutter taken off: notes-pages.ts; tests/charts-svg.test.ts holds the two together). A chart's words are sized for it. */
export const PAPER_COL_MM = 87;
/** A chart's words on paper, pt at the printed column (notes critique 13 Dec, rec 5; Nature asks 5 to 7 pt at final size): the smaller words of a chart 6.1, the rest 6.5, never above the
 *  7 pt caption under it. */
export const PAPER_TEXT_PT = { small: 6.1, large: 6.5 } as const;

/** The journal inks of a chart's named parts on paper (linear 0..1): the dividers that replace a zone's tint, the gridlines, the reference line, the one blue of the data line. */
const J_RULE: Rgba = [0.851, 0.831, 0.792, 1], J_GRID: Rgba = [0.922, 0.906, 0.875, 1], J_INK3: Rgba = [0.459, 0.443, 0.416, 1], J_DATA: Rgba = [0.15, 0.33, 0.58, 1];
const J_INK: Rgba = [0.106, 0.102, 0.094, 1];

/**
 * A chart's frame as a journal sets a figure (owner, 13 Dec 2026, on the notes: "Make notes better magazine like ... Need to look professional and beautiful ... Getting better but still not
 * quite"; then the notes critique, rec 5, his "Do it"): square corners (no rounded bar, panel or box), and every word at a figure's size, 6.1 pt for the chart's smaller words and 6.5 pt for
 * the rest in the narrowest printed column (a word already smaller keeps its size). Every word keeps its place and its anchor, so a smaller word never meets what its larger one did not.
 * A chart that names its parts (a shape's `key`) is drawn in the journal's way too: a zone ('zone') loses its tint and is told by thin dashed dividers and its name in spaced capitals
 * ('zone-name'); gridlines ('grid') 0.3 pt in a light grey, the axis ('axis') 0.4 pt ink, the data line ('data') 1.2 pt in one blue with no fill under it ('data-fill'), a reference line
 * ('ref') 0.85 pt dashed grey, a reading on the line ('reading') 6.5 pt 600. Everything else (the marks, their colours and the numbers) is the card's.
 */
export function journalFrame(f: Frame): Frame {
  // (px of the frame to a printed pt: the frame is drawn PAPER_COL_MM wide)
  const pt = (f.w / ((PAPER_COL_MM * 96) / 25.4)) * (96 / 72);
  const all = f.shapes as readonly Shape[];
  const sizes = all.flatMap((s) => (s.k === 'text' ? [s.size] : [])).sort((a, b) => a - b);
  const mid = sizes.length ? sizes[Math.floor(sizes.length / 2)]! : 0;
  const pen = (p: Pen, w: number, color: Rgba, dash?: readonly number[]): Pen => ({ ...p, w: w * pt, color, ...(dash ? { dash } : { dash: undefined }) });
  // (the dividers between the zones: the inner edges of the zone panels, each once)
  const zones = all.filter((s): s is Extract<Shape, { k: 'rect' }> => s.k === 'rect' && s.key === 'zone');
  const edges = [...new Set(zones.flatMap((z) => [z.x, z.x + z.w]).map((x) => Math.round(x * 2) / 2))].sort((a, b) => a - b).slice(1, -1);
  const out: Shape[] = [];
  for (const s of all) {
    if (s.k === 'rect' && s.key === 'zone') continue;
    if (s.k === 'band' && s.key === 'data-fill') continue;
    if ((s.k === 'rect' || s.k === 'clip') && s.r) { out.push({ ...s, r: 0 }); continue; }
    if ((s.k === 'line' || s.k === 'path') && s.pen) {
      if (s.key === 'grid') { out.push({ ...s, pen: pen(s.pen, 0.3, J_GRID) }); continue; }
      if (s.key === 'axis') { out.push({ ...s, pen: pen(s.pen, 0.4, J_INK) }); continue; }
      if (s.key === 'data') { out.push({ ...s, pen: pen(s.pen, 1.2, J_DATA) }); continue; }
      if (s.key === 'ref') { out.push({ ...s, pen: pen(s.pen, 0.85, J_INK3, [2.4 * pt, 1.6 * pt]) }); continue; }
    }
    if (s.k !== 'text') { out.push(s); continue; }
    const want = (s.key === 'reading' ? PAPER_TEXT_PT.large : s.key === 'zone-name' || s.size < mid ? PAPER_TEXT_PT.small : PAPER_TEXT_PT.large) * pt;
    const size = Math.min(s.size, want), k = size / s.size;
    const t: TextShape = { ...s, size, ...(s.halo ? { halo: { ...s.halo, w: s.halo.w * k } } : {}) };
    if (s.key === 'zone-name') Object.assign(t, { upper: true, ls: 0.06, weight: 600, color: J_INK3 });
    if (s.key === 'reading') t.weight = 600;
    out.push(t);
  }
  // (a zone told by thin dashed dividers across the plot, laid first so everything else is over them)
  const top = Math.min(...zones.map((z) => z.y)), bottom = Math.max(...zones.map((z) => z.y + z.h));
  const dividers: Shape[] = edges.map((x) => ({ k: 'line', x1: x, y1: top, x2: x, y2: bottom, pen: { color: J_RULE, w: 0.4 * pt, dash: [1.6 * pt, 1.6 * pt] } }));
  return { ...f, shapes: [...dividers, ...out] };
}

/** One frame as an SVG element, its box the frame's own (w by h px); `id` keeps two pictures' clips and gradients apart on one page. */
export function frameSvg(f: Frame, id = 'c'): string {
  const out: string[] = [];
  let k = 0, open = 0;
  for (const s of f.shapes as readonly Shape[]) {
    switch (s.k) {
      case 'rect': {
        const box = `x="${n(s.x)}" y="${n(s.y)}" width="${n(Math.max(0, s.w))}" height="${n(Math.max(0, s.h))}"${s.r ? ` rx="${n(s.r)}"` : ''}`;
        out.push(`<rect ${box}${fillAttr(s.fill)}${penAttrs(s.pen)}/>`);
        break;
      }
      case 'line': out.push(`<line x1="${n(s.x1)}" y1="${n(s.y1)}" x2="${n(s.x2)}" y2="${n(s.y2)}"${penAttrs(s.pen)}/>`); break;
      case 'path': if (s.pts.length >= 4) out.push(`<path d="${poly(s.pts)}${s.closed ? 'Z' : ''}"${fillAttr(s.fill)}${penAttrs(s.pen)}/>`); break;
      case 'band': {
        const back: number[] = [];
        for (let i = s.bottom.length - 2; i >= 0; i -= 2) back.push(s.bottom[i]!, s.bottom[i + 1]!);
        if (s.top.length >= 4) out.push(`<path d="${poly([...s.top, ...back])}Z"${fillAttr(s.fill)}/>`);
        break;
      }
      case 'circle': out.push(`<circle cx="${n(s.cx)}" cy="${n(s.cy)}" r="${n(Math.max(0, s.r))}"${fillAttr(s.fill)}${penAttrs(s.pen)}/>`); break;
      case 'radial': {
        const r = Math.max(0, ...s.stops.map((x) => x.r));
        if (r <= 0) break;
        const g = `${id}g${k++}`;
        out.push(`<radialGradient id="${g}" cx="${n(s.cx)}" cy="${n(s.cy)}" r="${n(r)}" gradientUnits="userSpaceOnUse">`
          + `${s.stops.map((x) => `<stop offset="${n(x.r / r)}" stop-color="${svgColour(x.c)}"/>`).join('')}</radialGradient><circle cx="${n(s.cx)}" cy="${n(s.cy)}" r="${n(r)}" fill="url(#${g})"/>`);
        break;
      }
      case 'grid': {
        // (on paper each cell of the strip is one flat colour, the mean of its four corners: the GPU's blend, in steps too fine to see at print size)
        const R = s.rows, C = s.xs.length, cs = s.cs;
        const at = (i: number, j: number) => i * R + j;
        for (let i = 0; i + 1 < C; i++) for (let j = 0; j + 1 < R; j++) {
          const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          const m = (e: number) => q.reduce((a, v) => a + cs[v * 4 + e]!, 0) / 4, c: Rgba = [m(0), m(1), m(2), m(3)];
          if (c[3] <= 0.004) continue;
          // (an opaque cell reaches 0.6 px into the next column, so two cells' smoothed edges never leave a light hairline between them on paper; a see-through one would double there)
          const x1 = s.xs[i + 1]! + (c[3] >= 0.999 && i + 2 < C ? 0.6 : 0);
          out.push(`<path d="${poly([s.xs[i]!, s.ys[q[0]!]!, x1, s.ys[q[1]!]!, x1, s.ys[q[2]!]!, s.xs[i]!, s.ys[q[3]!]!])}Z"${fillAttr(c)}/>`);
        }
        break;
      }
      case 'clip': {
        const c = `${id}c${k++}`;
        out.push(`<clipPath id="${c}"><rect x="${n(s.x)}" y="${n(s.y)}" width="${n(s.w)}" height="${n(s.h)}"${s.r ? ` rx="${n(s.r)}"` : ''}/></clipPath><g clip-path="url(#${c})">`);
        open++;
        break;
      }
      case 'unclip': if (open > 0) { out.push('</g>'); open--; } break;
      case 'text': out.push(textOf(s)); break;
    }
  }
  while (open-- > 0) out.push('</g>');
  // (its shape is the frame's own wherever the page sizes it: the box and its aspect ratio say the same, so a picture set to its column's width is never stretched or squashed)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(f.w)} ${n(f.h)}" width="${n(f.w)}" height="${n(f.h)}" style="aspect-ratio: ${n(f.w)} / ${n(f.h)}"`
    + ` role="img" aria-label="${esc(f.label)}">${out.join('')}</svg>`;
}

/** Each slide's pictures on one page name their clips and gradients under the slide's own prefix (React's identifierPrefix, read by Chart's useId), so no two share a name. */
export const idPrefix = (i: number): string => `pn${i}x`;
/** A picture with its slide's prefix taken out: a slide cut into parts carries the same card on each part, and the notes print it once (handout.ts). */
export const samePicture = (svg: string): string => svg.replace(/pn\d+x/g, '');
