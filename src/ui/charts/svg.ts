// A chart's frame (scene.ts: the shapes and words the card's canvas and text layer draw) as one SVG picture, for paper: the speaker notes print each slide's own chart this way
// (owner, 1 Dec 2026: "I love the charts and figures in notes. Do it."). The same frame the card shows, from the card's own build: nothing is drawn twice by two hands.
// Pure: no DOM, so node checks it.
import type { BandShape, Frame, Pen, Shape, TextShape } from './scene.ts';
import type { Rgba } from './colour.ts';
import { DISPLAY_STACK } from '../type-faces.ts';
import { MATH_STACK } from './math-metrics.ts';
import { apartWords } from './words-apart.ts';
import { offStrokes } from './words-off-strokes.ts';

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

/** The screen's honesty tag on a name, "HE risk (model)", is not a textbook's word (owner, 14 Dec: no "model" in the notes): paper prints the name alone. */
export const paperWords = (t: string): string => t.replace(/\s*\((?:model|the model)\)/gi, '').replace(/\s*·\s*model\b/gi, '');

/** The small print under a chart on paper: no word of the machine or the slides ("projected by the model at the first year's rate; no slide shows it", cause-treated Fig. 17). */
export const paperFoot = (t: string): string => paperWords(t).replace(/;\s*no slide shows it/i, '').replace(/\bprojected by the model\b/i, 'projected');

function textOf(s: TextShape): string {
  // (white-space kept: a unit set apart from its name is its own word, " mmHg", and its leading space is the gap the layout measured)
  const base = ` x="${n(s.x)}" y="${n(s.y)}" xml:space="preserve" style="white-space:pre" font-family="${FACE[s.font ?? 'ui']}" font-size="${n(s.size)}" font-weight="${s.weight ?? 500}"`
    + ` text-anchor="${s.anchor ?? 'start'}" dominant-baseline="${s.baseline === 'middle' ? 'central' : s.baseline === 'top' ? 'hanging' : 'alphabetic'}"`
    + `${s.italic ? ' font-style="italic"' : ''}${s.ls ? ` letter-spacing="${n(s.ls * s.size)}"` : ''}${s.tab ? ' font-variant-numeric="tabular-nums"' : ''}`
    + `${s.alpha != null && s.alpha < 1 ? ` opacity="${n(Math.max(0, s.alpha))}"` : ''}${s.rot ? ` transform="rotate(${n(s.rot)} ${n(s.x)} ${n(s.y)})"` : ''}${s.reading ? ' data-reading="1"' : ''}`;
  const said = paperWords(s.s), words = esc(s.upper ? said.toUpperCase() : said);
  // (the halo is a stroke laid under the letters: drawn as its own copy first, as paint-order is not read everywhere a PDF is made)
  const halo = s.halo && s.halo.w > 0
    ? `<text${base} fill="${svgColour(s.halo.color)}" stroke="${svgColour(s.halo.color)}" stroke-width="${n(s.halo.w)}" stroke-linejoin="round">${words}</text>` : '';
  return `${halo}<text${base} fill="${svgColour(s.color)}">${words}</text>`;
}

// (on paper a chart is the card's own drawing, its rounded corners and its words at the card's sizes (owner, 13 Dec 2026 evening, on the notes set as a journal's figure: "Why is the
// rectangle on the ladder on the resistance not rounded", "wtf is wrong with the equation and the arrows ... It like even looks better in the app": a word made smaller where it stood
// pulled an equation's subscripts and a value's unit apart). Nothing printed may look worse than the same thing in the app.)

/** The corner a filled box or band takes on paper where the card gave it none (owner, 13 Dec 2026: no sharp-cornered rectangle in a figure or chart): a quarter of its shorter side, 6 px at most;
 *  a hairline (under 4 px) stays as it is. */
export const paperCorner = (w: number, h: number): number => { const m = Math.min(w, h); return m >= 4 ? Math.min(6, m / 4) : 0; };

/** How many bands from `i` on lie edge to edge with one alpha: the spans of one filled line (the pressure profile's fill is one band a span of its colour). */
function bandRun(list: readonly Shape[], i: number): number {
  let m = 1;
  const at = (j: number) => list[j] as BandShape;
  for (; i + m < list.length; m++) {
    const a = at(i + m - 1), b = list[i + m]!;
    if (b.k !== 'band' || a.top.length < 4 || b.top.length < 4 || b.fill[3] !== a.fill[3]) break;
    if (Math.abs(a.top[a.top.length - 2]! - b.top[0]!) > 0.01 || Math.abs(a.bottom[a.bottom.length - 2]! - b.bottom[0]!) > 0.01) break;
  }
  return m;
}

/** A run of bands as one picture: each span opaque in its own colour, reaching 0.6 px into the next so no antialiased seam shows between two, the whole group laid at the run's alpha
 *  and clipped once to the run's box with the paper corner (a seam of the page's colour ran between every two spans, and each span's own rounded clip notched it; owner, 18 Dec 2026). */
function bandRunSvg(run: readonly BandShape[], c: string): string {
  const all = run.flatMap((b) => [...b.top, ...b.bottom]);
  const xs = all.filter((_, i) => !(i % 2)), ys = all.filter((_, i) => i % 2);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0, rr = run[0]!.square ? 0 : paperCorner(bw, bh);
  const reach = (pts: readonly number[], last: boolean): number[] => (last ? [...pts] : pts.map((v, i) => (i === pts.length - 2 ? v + 0.6 : v)));
  const paths = run.map((b, j) => {
    const top = reach(b.top, j === run.length - 1), bottom = reach(b.bottom, j === run.length - 1), back: number[] = [];
    for (let i = bottom.length - 2; i >= 0; i -= 2) back.push(bottom[i]!, bottom[i + 1]!);
    return `<path d="${poly([...top, ...back])}Z"${fillAttr([b.fill[0], b.fill[1], b.fill[2], 1])}/>`;
  }).join('');
  const clip = rr ? `<clipPath id="${c}"><rect x="${n(x0)}" y="${n(y0)}" width="${n(bw)}" height="${n(bh)}" rx="${n(rr)}"/></clipPath>` : '';
  return `${clip}<g opacity="${n(run[0]!.fill[3])}"${rr ? ` clip-path="url(#${c})"` : ''}>${paths}</g>`;
}

/** One frame as an SVG element, its box the frame's own (w by h px); `id` keeps two pictures' clips and gradients apart on one page; `name`, the patient or case a picture is of
 *  where the card names it beside the picture (a ladder's six cells), kept on the picture for the notes to print over it (`data-name`). */
export function frameSvg(f: Frame, id = 'c', name = ''): string {
  const out: string[] = [];
  let k = 0, open = 0;
  // (a picture under the shapes: one raster over its box, the corners the card's own, so no square one is printed)
  if (f.picture) {
    const q = f.picture, c = `${id}p`;
    out.push(`<clipPath id="${c}"><rect x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" rx="${n(q.r ?? 0)}"/></clipPath>`
      + `<image href="${q.href}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" preserveAspectRatio="none" clip-path="url(#${c})"/>`);
  }
  // (no two words on paper stand on each other, and no line runs through one, whatever family placed them: words-apart.ts, words-off-strokes.ts)
  const curve = / against [^"]*, [-\d.]+ to [-\d.]+ /.test(f.label);
  const list = offStrokes(apartWords(f.shapes, f.w, f.h), f.w, f.h, curve);
  for (let i = 0; i < list.length; i++) {
    const s = list[i]!;
    const run = s.k === 'band' ? bandRun(list, i) : 1;
    if (run > 1) { out.push(bandRunSvg(list.slice(i, i + run) as BandShape[], `${id}b${k++}`)); i += run - 1; continue; }
    switch (s.k) {
      case 'rect': {
        const r = s.square ? 0 : s.r || paperCorner(s.w, s.h);
        const box = `x="${n(s.x)}" y="${n(s.y)}" width="${n(Math.max(0, s.w))}" height="${n(Math.max(0, s.h))}"${r ? ` rx="${n(r)}"` : ''}`;
        out.push(`<rect ${box}${s.zone ? ' data-zone="1"' : ''}${s.square ? ' data-square="1"' : ''}${fillAttr(s.fill)}${penAttrs(s.pen)}/>`);
        break;
      }
      case 'line': out.push(`<line x1="${n(s.x1)}" y1="${n(s.y1)}" x2="${n(s.x2)}" y2="${n(s.y2)}"${penAttrs(s.pen)}/>`); break;
      case 'path': if (s.pts.length >= 4) out.push(`<path d="${poly(s.pts)}${s.closed ? 'Z' : ''}"${fillAttr(s.fill)}${penAttrs(s.pen)}/>`); break;
      case 'band': {
        const back: number[] = [];
        for (let i = s.bottom.length - 2; i >= 0; i -= 2) back.push(s.bottom[i]!, s.bottom[i + 1]!);
        if (s.top.length < 4) break;
        // (a band's two ends are cut square by the plot; on paper they are rounded like every other corner: the band is clipped to its own box with the paper corner)
        const ys = [...s.top.filter((_, i) => i % 2), ...s.bottom.filter((_, i) => i % 2)], xs = [...s.top.filter((_, i) => !(i % 2)), ...s.bottom.filter((_, i) => !(i % 2))];
        const x0 = Math.min(...xs), y0 = Math.min(...ys), bw = Math.max(...xs) - x0, bh = Math.max(...ys) - y0, rr = s.square ? 0 : paperCorner(bw, bh), c = `${id}b${k++}`;
        const path = `<path d="${poly([...s.top, ...back])}Z"${fillAttr(s.fill)}/>`;
        out.push(rr ? `<clipPath id="${c}"><rect x="${n(x0)}" y="${n(y0)}" width="${n(bw)}" height="${n(bh)}" rx="${n(rr)}"/></clipPath><g clip-path="url(#${c})">${path}</g>` : path);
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
    + ` role="img" aria-label="${esc(f.label)}"${f.cite ? ` data-cite="${esc(f.cite)}"` : ''}${f.wide ? ` data-wide="${n(f.wide)}"` : ''}${f.row ? ' data-row="1"' : ''}`
    + `${f.caption ? ` data-caption="${esc(f.caption)}"` : ''}${name ? ` data-name="${esc(name)}"` : ''}>${out.join('')}</svg>`;
}

/** Each slide's pictures on one page name their clips and gradients under the slide's own prefix (React's identifierPrefix, read by Chart's useId), so no two share a name. */
export const idPrefix = (i: number): string => `pn${i}x`;
/** A picture with its slide's prefix taken out: a slide cut into parts carries the same card on each part, and the notes print it once (handout.ts). */
export const samePicture = (svg: string): string => svg.replace(/pn\d+x/g, '');
