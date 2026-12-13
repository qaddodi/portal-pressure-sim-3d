// A slide's figure for the Lecture notes as one SVG: the figure drawn by the app (the only raster, a JPEG) with the app's own names laid over it as real text, their halo, leaders and
// rings as SVG lines and shapes (recs.md section 4, choice 5). Real text stays sharp at any zoom and is found by a search in the PDF. Pure: the items are the capture's reading of the
// label layer (ui/capture/capture-dom.ts readLayers), in the page's CSS px; node tests every kind (tests/notes-figures.test.ts).
import { figureItems, type Box, type Item, type Paint } from '../../shell/figure-image.ts';
import { wrapAttr } from './wrap.ts';

const esc = (t: unknown): string => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const n = (v: number): string => String(Math.round(v * 10) / 10);

/** A CSS font shorthand as the capture writes it (`style weight size family`): its parts, or null when it is not in that form. */
export function fontParts(font: string): { style: string; weight: string; size: number; family: string } | null {
  const m = /^\s*(\S+)\s+(\S+)\s+([\d.]+)px\s+(.+?)\s*$/.exec(font);
  return m ? { style: m[1]!, weight: m[2]!, size: Number(m[3]), family: m[4]! } : null;
}

const alphaAttr = (a: number): string => (a < 0.999 ? ` opacity="${n(a)}"` : '');

/** One item as SVG, moved so the stage's corner is the origin. Gradients are added to `defs`. */
function itemSvg(i: Item, at: { x: number; y: number }, defs: string[]): string {
  const op = alphaAttr(i.alpha);
  if (i.k === 'text') {
    const f = fontParts(i.font);
    const font = f ? `font-style="${esc(f.style)}" font-weight="${esc(f.weight)}" font-size="${n(f.size)}" font-family="${esc(f.family)}"` : `style="font: ${esc(i.font)}"`;
    const x = i.x - at.x, y = i.y - at.y;
    // (a halo is a stroke of the look's halo colour laid under the letters: the labels' own -webkit-text-stroke with paint-order: stroke fill)
    const halo = i.halo && i.haloW > 0 ? ` stroke="${esc(i.halo)}" stroke-width="${n(i.haloW)}" stroke-linejoin="round" paint-order="stroke"` : '';
    const sp = i.spacing ? ` letter-spacing="${n(i.spacing)}"` : '';
    const rot = i.rot ? ` transform="rotate(${n((i.rot * 180) / Math.PI)} ${n(x + i.w / 2)} ${n(y)})"` : '';
    return `<text x="${n(x)}" y="${n(y)}" dominant-baseline="central" ${font} fill="${esc(i.fill)}"${halo}${sp}${rot}${op}>${esc(i.text)}</text>`;
  }
  if (i.k === 'line') {
    return `<line x1="${n(i.x1 - at.x)}" y1="${n(i.y1 - at.y)}" x2="${n(i.x2 - at.x)}" y2="${n(i.y2 - at.y)}" stroke="${esc(i.color)}" stroke-width="${n(i.w)}" stroke-linecap="round"${op}/>`;
  }
  if (i.k === 'path') {
    const [a, b, c, d, e, f] = i.m;
    const stroke = i.stroke && i.sw > 0 ? ` stroke="${esc(i.stroke)}" stroke-width="${n(i.sw)}" stroke-linejoin="${esc(i.join)}" stroke-linecap="${esc(i.cap)}"` : '';
    const paint = `fill="${esc(i.fill ?? 'none')}"${stroke}`;
    return `<path d="${esc(i.d)}" transform="translate(${n(-at.x)} ${n(-at.y)}) matrix(${[a, b, c, d, e, f].map((v) => +v.toFixed(4)).join(' ')})" ${paint}${op}/>`;
  }
  const fill = paintAttr(i.fill, defs);
  const border = i.bw > 0 && i.bc ? ` stroke="${esc(i.bc)}" stroke-width="${n(i.bw)}"` : '';
  return `<rect x="${n(i.x - at.x)}" y="${n(i.y - at.y)}" width="${n(i.w)}" height="${n(i.h)}"${i.r > 0 ? ` rx="${n(i.r)}"` : ''} fill="${fill}"${border}${op}/>`;
}

/** A box's paint: a colour as it is, a gradient as a linearGradient in `defs` (CSS angle: 0 up, 90 right). */
function paintAttr(p: Paint | null, defs: string[]): string {
  if (!p) return 'none';
  if (typeof p === 'string') return esc(p);
  const id = `g${defs.length}`, rad = (p.angle * Math.PI) / 180, dx = Math.sin(rad) / 2, dy = -Math.cos(rad) / 2;
  defs.push(`<linearGradient id="${id}" x1="${n(0.5 - dx)}" y1="${n(0.5 - dy)}" x2="${n(0.5 + dx)}" y2="${n(0.5 + dy)}">${
    p.stops.map(([at, c]) => `<stop offset="${n(Math.max(0, Math.min(1, at)))}" stop-color="${esc(c)}"/>`).join('')}</linearGradient>`);
  return `url(#${id})`;
}

export interface FigureIn {
  /** the stage where the picture was read, page CSS px: its size is the paper box */
  stage: Box;
  /** the figure as drawn, a data URL (image/jpeg) */
  picture: string;
  /** the label layer's items (capture-dom.ts readLayers) */
  items: Item[];
  /** words for a screen reader: what the figure shows */
  label: string;
  /** the wrap design (wrap.ts): the figure's own alpha as a small PNG (data URL, white with the alpha in its alpha channel) that melts the picture's edge into the paper, with no box, and the
   *  outline the notes' lines follow; `id` is unique among the figures of one page (a mask is found by its id in the whole document) */
  wrap?: { id: string; mask: string; rows: readonly number[] };
}

/** The figure as one SVG of the stage's size: the picture under, the settled names on the stage over it (figure-image.ts figureItems: faded and off-stage ones are left out). */
export function figureSvg(f: FigureIn): string {
  const defs: string[] = [];
  const body = figureItems(f.items, f.stage).map((i) => itemSvg(i, f.stage, defs)).join('');
  const w = n(f.stage.w), h = n(f.stage.h);
  // (the wrap design: only the picture is masked, so the names over it stay real text; a mask laid on the whole figure would make a PDF of its names a picture)
  const wid = f.wrap ? `fm-${f.wrap.id.replace(/[^\w-]/g, '')}` : '';
  if (f.wrap) {
    defs.push(`<mask id="${wid}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" style="mask-type: alpha">`
      + `<image href="${esc(f.wrap.mask)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"/></mask>`);
  }
  const wrapAt = f.wrap ? ` data-wrap="${wrapAttr(f.wrap.rows)}"` : '';
  const picture = `<image href="${esc(f.picture)}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none"${f.wrap ? ` mask="url(#${wid})"` : ''}/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(f.label)}"${wrapAt}>`
    + `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${picture}${body}</svg>`;
}

/** The names a figure carries, for its screen reader words: each settled text on the stage once, in order. */
export function figureWords(items: Item[], stage: Box): string {
  const seen = new Set<string>();
  for (const i of figureItems(items, stage)) if (i.k === 'text') seen.add(i.text.trim());
  return [...seen].join(', ');
}
