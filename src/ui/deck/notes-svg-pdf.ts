// A figure or chart of the notes drawn into the PDF as what it is (owner, 15 Dec 2026: "the app freezes while the printing is preparing?", "trying to print still crashes the phone"; plan
// /mnt/project-files/plans/notes-pdf-instant/round2.md, idea 1). Before, every SVG on a sheet was copied with its fonts inlined, serialized, base64-encoded, decoded as a picture of its own,
// drawn at three pixels to a CSS px and encoded as a JPEG again: on Lobule about 1.4 GB and 50 s of the 60 s the PDF took, and the names and charts came out as pictures.
// Here the figure is read from the page as it is laid out: its picture's JPEG goes into the PDF as it is (DCTDecode, never decoded or encoded again; its wrap mask becomes the soft mask),
// and its names, leaders, rings and every chart's lines, shapes and words become PDF shapes and text in the PDF's own fonts, at the places the browser laid them out (each element's
// screen matrix). Only what this file knows is drawn so: an SVG with anything else (a filter, a pattern, a marker, a picture that is not a JPEG...) returns null, and the painter draws it
// as a picture, as before. Never lays anything out: it only reads.
import type { Draw, Pixels } from './pdf-draw.ts';
import { PdfDraw, jpegInfo } from './pdf-draw.ts';
import { pathSteps, type PathStep } from './svg-path.ts';
import { readStyle } from '../layout-snap.ts';

type Op = (g: Draw) => void;
/** What the painter lends: its type helpers (notes-paint.ts), so a word here is set exactly as a word of the sheet is. */
export interface TypeKit {
  fontOf(cs: CSSStyleDeclaration): string;
  faceKey(font: string, cs: CSSStyleDeclaration): string;
  setType(g: Draw, font: string, cs: CSSStyleDeclaration): void;
  metrics(g: Draw): { asc: number; desc: number };
  transformed(text: string, how: string, prev?: string): string;
}
/** A figure drawn as shapes, text and pictures: the steps, the fonts its words need, the pictures to wait for, and its letters. */
export interface SvgDrawn { ops: Op[]; fonts: string[]; faces: string[]; imgs: Promise<void>[]; pics: HTMLImageElement[]; letters: number }

const SKIP = new Set(['defs', 'mask', 'clipPath', 'linearGradient', 'radialGradient', 'stop', 'title', 'desc', 'metadata', 'style']);
const GROUPS = new Set(['svg', 'g', 'a']);
const SHAPES = new Set(['rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path']);

class Unsupported extends Error {}
const no = (why: string): never => { throw new Unsupported(why); };
const num = (v: string | null | undefined, d = 0): number => { const x = parseFloat(v ?? ''); return Number.isFinite(x) ? x : d; };
// (a computed paint may name its reference with the page's whole address before the #)
const urlId = (v: string): string | null => /url\(\s*["']?[^"'#)]*#([^"')]+)["']?\s*\)/.exec(v)?.[1] ?? null;
const none = (v: string): boolean => !v || v === 'none';
type M = { a: number; b: number; c: number; d: number; e: number; f: number };
const mat = (m: DOMMatrix | SVGMatrix): M => ({ a: m.a, b: m.b, c: m.c, d: m.d, e: m.e, f: m.f });
const inverse = (m: M): M | null => {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-12) return null;
  return { a: m.d / det, b: -m.b / det, c: -m.c / det, d: m.a / det, e: (m.c * m.f - m.d * m.e) / det, f: (m.b * m.e - m.a * m.f) / det };
};
const ctm = (el: SVGGraphicsElement): M => { const m = el.getScreenCTM(); return m ? mat(m) : no('an element with no place on the page'); };

/** The path steps of a basic shape, in its own units. */
function shapeSteps(el: Element): PathStep[] {
  const a = (n: string, d = 0): number => num(el.getAttribute(n), d);
  switch (el.localName) {
    case 'path': return pathSteps(el.getAttribute('d') ?? '') ?? no('a path that couldn\u2019t be read');
    case 'line': return [{ k: 'M', x: a('x1'), y: a('y1') }, { k: 'L', x: a('x2'), y: a('y2') }];
    case 'polyline': case 'polygon': {
      const p = (el.getAttribute('points') ?? '').trim().split(/[\s,]+/).map(Number);
      const out: PathStep[] = [];
      for (let i = 0; i + 1 < p.length; i += 2) out.push({ k: i ? 'L' : 'M', x: p[i]!, y: p[i + 1]! });
      if (el.localName === 'polygon' && out.length) out.push({ k: 'Z' });
      return out;
    }
    case 'circle': case 'ellipse': {
      const cx = a('cx'), cy = a('cy'), rx = el.localName === 'circle' ? a('r') : a('rx'), ry = el.localName === 'circle' ? a('r') : a('ry');
      if (rx <= 0 || ry <= 0) return [];
      return pathSteps(`M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`) ?? [];
    }
    case 'rect': {
      const x = a('x'), y = a('y'), w = a('width'), h = a('height');
      if (w <= 0 || h <= 0) return [];
      let rx = el.hasAttribute('rx') ? a('rx') : a('ry'), ry = el.hasAttribute('ry') ? a('ry') : rx;
      rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
      if (rx <= 0 || ry <= 0) return [{ k: 'M', x, y }, { k: 'L', x: x + w, y }, { k: 'L', x: x + w, y: y + h }, { k: 'L', x, y: y + h }, { k: 'Z' }];
      return pathSteps(`M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}`
        + `H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z`) ?? [];
    }
    default: return no(`a <${el.localName}>`);
  }
}
const trace = (g: PdfDraw, steps: readonly PathStep[]): void => {
  g.beginPath();
  for (const s of steps) {
    if (s.k === 'M') g.moveTo(s.x, s.y); else if (s.k === 'L') g.lineTo(s.x, s.y); else if (s.k === 'C') g.bezierCurveTo(s.x1, s.y1, s.x2, s.y2, s.x, s.y); else g.closePath();
  }
};

/** A clipPath's outline, in the units of the element that wears it (shapes with no transform of their own). */
function clipSteps(doc: Document, v: string): PathStep[] | null {
  const id = urlId(v);
  if (!id) return null;
  const cp = doc.getElementById(id);
  if (!cp || cp.localName !== 'clipPath' || (cp.getAttribute('clipPathUnits') ?? 'userSpaceOnUse') !== 'userSpaceOnUse') return no('a clip this cannot read');
  const out: PathStep[] = [];
  for (const k of cp.children) { if (k.hasAttribute('transform') || !SHAPES.has(k.localName)) no('a clip shape this cannot read'); out.push(...shapeSteps(k)); }
  return out;
}

/** A linear gradient fill as the drawing's gradient over `box` (its units), or null when the fill is a colour. */
function gradientOf(doc: Document, fill: string, box: { x: number; y: number; width: number; height: number }) {
  const id = urlId(fill);
  if (!id) return null;
  const lg = doc.getElementById(id);
  if (!lg || lg.localName !== 'linearGradient' || lg.hasAttribute('gradientTransform') || lg.hasAttribute('href') || lg.hasAttribute('xlink:href')) return no('a paint this cannot read');
  const user = lg.getAttribute('gradientUnits') === 'userSpaceOnUse';
  const f = (n: string, d: number): number => { const v = lg.getAttribute(n); if (v == null) return d; return v.endsWith('%') ? num(v) / 100 : num(v); };
  const [x1, y1, x2, y2] = [f('x1', 0), f('y1', 0), f('x2', 1), f('y2', 0)];
  const at = (u: number, v: number): [number, number] => (user ? [u, v] : [box.x + u * box.width, box.y + v * box.height]);
  const stops = [...lg.children].filter((s) => s.localName === 'stop').map((s) => {
    const cs = readStyle(s), o = s.getAttribute('offset') ?? '0';
    return [Math.min(1, Math.max(0, o.endsWith('%') ? num(o) / 100 : num(o))), cs.stopColor] as const;
  });
  if (stops.length < 2) return no('a gradient with fewer than two colors');
  return { from: at(x1, y1), to: at(x2, y2), stops };
}

/** An image's transparency from its alpha mask (`mask-type: alpha`, one picture filling the mask): the picture to wait for, or null for no mask. */
function maskImage(doc: Document, v: string): HTMLImageElement | null {
  const id = urlId(v);
  if (!id) return null;
  const mk = doc.getElementById(id), im = mk?.querySelector('image');
  if (!mk || mk.localName !== 'mask' || mk.children.length !== 1 || !im) return no('a mask this cannot read');
  const type = readStyle(mk).getPropertyValue('mask-type') || mk.getAttribute('mask-type') || 'luminance';
  if (type.trim() !== 'alpha') return no('a luminance mask');
  const href = im.getAttribute('href') ?? im.getAttribute('xlink:href') ?? '';
  if (!href) return null;
  const img = doc.createElement('img');
  img.src = href;
  return img;
}
/** A picture's alpha read back as pixels (the mask is small: a coarse alpha the PDF stretches smoothly over the figure). */
function alphaOf(doc: Document, img: HTMLImageElement): Pixels | null {
  const w = img.naturalWidth, h = img.naturalHeight;
  if (!w || !h) return null;
  const c = Object.assign(doc.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  try { g.drawImage(img, 0, 0); return { w, h, rgba: g.getImageData(0, 0, w, h).data }; } catch { return null; } finally { c.width = 0; c.height = 0; }
}
/** The pixels to an inch of paper a figure's picture is written at, at most: what a printer shows. */
export const PRINT_PPI = 300;
/** A picture is made smaller only when it is more than this much sharper than PRINT_PPI on its box (a little extra is cheaper kept than decoded and encoded again). */
export const OVER_SHARP = 1.35;

/** A picture made `w` x `h` and encoded as a JPEG again (a figure far sharper than its printed box), or null when it cannot be. */
async function resample(doc: Document, href: string, w: number, h: number): Promise<{ bytes: Uint8Array; info: { w: number; h: number; comps: 1 | 3 } } | null> {
  const img = doc.createElement('img');
  const c = Object.assign(doc.createElement('canvas'), { width: w, height: h });
  try {
    img.src = href;
    await img.decode();
    const g = c.getContext('2d');
    if (!g) return null;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((ok) => { try { c.toBlob(ok, 'image/jpeg', 0.9); } catch { ok(null); } });
    if (!blob) return null;
    const bytes = new Uint8Array(await blob.arrayBuffer()), info = jpegInfo(bytes);
    return info ? { bytes, info } : null;
  } catch { return null; } finally { c.width = 0; c.height = 0; img.removeAttribute('src'); }
}

/** The style properties a letter of a figure is painted with, each read from the letter's own element (a <tspan> or its <text>): its fill, its outline (a name's halo) and the outline's
 *  width, join, transparency and paint order. tests/notes-svg-letters.test.ts holds every attribute a figure's name is written with to this list or to LETTER_PLACE. */
export const LETTER_PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linejoin', 'paint-order', 'opacity',
  'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-caps', 'font-variation-settings', 'font-feature-settings', 'letter-spacing', 'text-transform'] as const;
/** The attributes that say where a letter is: the browser lays them out, and each letter is drawn where it put it (getExtentOfChar), so none is read here. */
export const LETTER_PLACE = ['x', 'y', 'dx', 'dy', 'transform', 'text-anchor', 'dominant-baseline', 'alignment-baseline', 'xml:space'] as const;

/** How much larger or smaller than the computed style says a letter is drawn: the height of the box the browser laid the letter out in (`boxH`, getExtentOfChar)
 *  against the height of the font's box at the size the style names (`fontH`). A browser rounds a font's ascent and descent, so a box within SIZE_SLACK of the
 *  font's is the style's own size (1); a box further off is a letter laid out at another size than the style reports, and it is drawn at the size it was laid out at. Pure. */
export const SIZE_SLACK = 0.08;
export function layoutScale(boxH: number, fontH: number): number {
  if (!(boxH > 0 && fontH > 0 && Number.isFinite(boxH) && Number.isFinite(fontH))) return 1;
  const k = boxH / fontH;
  return Math.abs(k - 1) <= SIZE_SLACK ? 1 : Math.round(k * 100) / 100;
}

/** How a letter is painted: its fill and its outline, or null for none. Pure: it reads only the computed style it is given. */
export function letterPaint(cs: Pick<CSSStyleDeclaration, 'fill' | 'fillOpacity' | 'stroke' | 'strokeWidth' | 'strokeOpacity' | 'strokeLinejoin' | 'paintOrder'>, alpha: number): {
  fill: { colour: string; alpha: number } | null; stroke: { colour: string; alpha: number; width: number; join: CanvasLineJoin; under: boolean } | null;
} {
  const fillA = alpha * num(cs.fillOpacity, 1), strokeA = alpha * num(cs.strokeOpacity, 1), w = num(cs.strokeWidth, 1);
  // (the paint order: whichever of fill and stroke it names first is painted first; 'normal' is fill, then stroke)
  const order = (cs.paintOrder || 'normal').trim().split(/\s+/), fi = order.indexOf('fill'), si = order.indexOf('stroke');
  const under = si >= 0 && (fi < 0 || si < fi);
  const join = (['miter', 'round', 'bevel'] as const).find((j) => j === cs.strokeLinejoin) ?? 'miter';
  return {
    fill: none(cs.fill) || /^url\(/.test(cs.fill.trim()) || fillA <= 0 ? null : { colour: cs.fill, alpha: fillA },
    stroke: none(cs.stroke) || /^url\(/.test(cs.stroke.trim()) || w <= 0 || strokeA <= 0 ? null : { colour: cs.stroke, alpha: strokeA, width: w, join, under },
  };
}

/** A data address's bytes. */
function bytesOf(href: string): Uint8Array | null {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/s.exec(href);
  if (!m || !m[2]) return null;
  const s = atob(m[3]!), b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return b;
}

/** Figure or chart `svg`, laid out on the sheet, drawn as what it is; null (with the reason in `why`) when it holds anything this cannot draw so. `alpha` is its parents' opacity. */
export function svgPdf(svg: SVGSVGElement, alpha: number, kit: TypeKit, why?: (w: string) => void): SvgDrawn | null {
  const doc = svg.ownerDocument;
  const out: SvgDrawn = { ops: [], fonts: [], faces: [], imgs: [], pics: [], letters: 0 };
  const pdf = (fn: (g: PdfDraw) => void): Op => (g) => { if (g instanceof PdfDraw) fn(g); };

  const paintOf = (cs: CSSStyleDeclaration, a: number) => ({
    fill: cs.fill, fillA: a * num(cs.fillOpacity, 1), rule: cs.fillRule === 'evenodd' ? 'evenodd' as const : 'nonzero' as const,
    stroke: cs.stroke, strokeA: a * num(cs.strokeOpacity, 1), sw: num(cs.strokeWidth, 1), cap: cs.strokeLinecap as CanvasLineCap, join: cs.strokeLinejoin as CanvasLineJoin,
    miter: num(cs.strokeMiterlimit, 4), dash: none(cs.strokeDasharray) ? [] : cs.strokeDasharray.split(/[\s,]+/).map((x) => num(x)), dashOff: num(cs.strokeDashoffset),
  });
  const check = (cs: CSSStyleDeclaration): void => {
    if (!none(cs.filter)) no('a filter');
    if (cs.mixBlendMode && cs.mixBlendMode !== 'normal') no('a blend mode');
    if (!none(cs.getPropertyValue('marker-start')) || !none(cs.getPropertyValue('marker-mid')) || !none(cs.getPropertyValue('marker-end'))) no('a marker');
    if (cs.getPropertyValue('vector-effect').trim() && cs.getPropertyValue('vector-effect').trim() !== 'none') no('a stroke that does not scale');
    for (const p of [cs.fill, cs.stroke]) if (/url\(/.test(p) && !/^url\(/.test(p.trim())) no('a paint with a fallback');
  };

  const shape = (el: SVGGraphicsElement, cs: CSSStyleDeclaration, a: number): void => {
    const steps = shapeSteps(el), m = ctm(el), p = paintOf(cs, a);
    if (!steps.length) return;
    const grad = /^url\(/.test(p.fill.trim()) ? gradientOf(doc, p.fill, el.getBBox()) : null;
    if (/^url\(/.test(p.stroke.trim())) no('a gradient stroke');
    out.ops.push(pdf((g) => {
      g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      if (grad) {
        const lg = g.createLinearGradient(grad.from[0], grad.from[1], grad.to[0], grad.to[1]);
        for (const [o, c] of grad.stops) lg.addColorStop(o, c);
        g.fillStyle = lg; g.globalAlpha = p.fillA; trace(g, steps); g.fill(p.rule);
      } else if (!none(p.fill)) { g.fillStyle = p.fill; g.globalAlpha = p.fillA; trace(g, steps); g.fill(p.rule); }
      if (!none(p.stroke) && p.sw > 0) {
        Object.assign(g, { strokeStyle: p.stroke, lineWidth: p.sw, lineCap: p.cap, lineJoin: p.join, miterLimit: p.miter, dash: p.dash, dashOffset: p.dashOff, globalAlpha: p.strokeA });
        trace(g, steps); g.stroke();
      }
      g.restore();
    }));
  };

  const image = (el: SVGImageElement, cs: CSSStyleDeclaration, a: number): void => {
    const href = el.getAttribute('href') ?? el.getAttribute('xlink:href') ?? '';
    if (!/^data:image\/jpeg;base64,/.test(href)) no('a picture that is not a JPEG');
    const par = (el.getAttribute('preserveAspectRatio') ?? '').trim();
    const x = num(el.getAttribute('x')), y = num(el.getAttribute('y')), w = num(el.getAttribute('width')), h = num(el.getAttribute('height'));
    if (w <= 0 || h <= 0) return;
    let bytes = bytesOf(href), info = bytes ? jpegInfo(bytes) : null;
    if (!bytes || !info) return no('a JPEG that couldn\u2019t be read');
    // (a picture drawn into a box of another shape is fitted only when told to stretch: the figures' pictures are always written to their own box)
    if (par !== 'none' && Math.abs(info.w / info.h - w / h) > 0.02) no('a picture whose shape is not its box\'s');
    const m = ctm(el), mk = none(cs.mask) ? null : maskImage(doc, cs.mask), clip = none(cs.clipPath) ? null : clipSteps(doc, cs.clipPath);
    if (mk) { out.pics.push(mk); out.imgs.push(new Promise<void>((ok) => { mk.onload = () => ok(); mk.onerror = () => ok(); if (mk.complete) ok(); })); }
    // (a picture far sharper than the paper needs is made PRINT_PPI on its box as printed, once, so the PDF carries no pixels the paper cannot show)
    const cssW = Math.hypot(m.a, m.b) * w, cssH = Math.hypot(m.c, m.d) * h, tw = Math.ceil((cssW / 96) * PRINT_PPI), th = Math.ceil((cssH / 96) * PRINT_PPI);
    if (info.w > tw * OVER_SHARP && tw > 16 && th > 16) {
      out.imgs.push(resample(doc, href, tw, th).then((made) => { if (made) { bytes = made.bytes; info = made.info; } }));
    }
    out.ops.push(pdf((g) => {
      const alphaPx = mk ? alphaOf(doc, mk) : null;
      if (mk && !alphaPx) throw new Error('a figure\'s mask couldn\u2019t be read');
      g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      if (clip) { trace(g, clip); g.clip(); }
      g.globalAlpha = a;
      g.drawJpeg({ bytes: bytes!, ...info! }, x, y, w, h, alphaPx);
      g.restore();
      bytes = null;
    }));
  };

  const text = (el: SVGTextElement, a: number): void => {
    if (el.hasAttribute('rotate') || el.querySelector('[rotate], textPath')) no('letters turned one by one');
    const n = el.getNumberOfChars();
    // (the letters as the browser counts them: every text node's characters, each with the style of the element it is in; white space the browser drops makes the count differ)
    const chars: { ch: string; cs: CSSStyleDeclaration }[] = [];
    const walker = doc.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const cs = readStyle(t.parentElement!);
      for (const ch of (t as Text).data) for (let k = 0; k < ch.length; k++) chars.push({ ch: k ? '' : ch, cs });
    }
    if (chars.length !== n) no('words whose white space the browser folds');
    const m = ctm(el), letters: { ch: string; cs: CSSStyleDeclaration; x: number; top: number; h: number; prev: string }[] = [];
    for (let i = 0; i < n; i++) {
      const c = chars[i]!;
      if (!c.ch || !/\S/.test(c.ch)) continue;
      const r = el.getExtentOfChar(i);
      letters.push({ ch: kit.transformed(c.ch, c.cs.textTransform, i ? chars[i - 1]!.ch || ' ' : ' '), cs: c.cs, x: r.x, top: r.y, h: r.height, prev: '' });
    }
    if (!letters.length) return;
    // (each letter is painted with its OWN element's style: a figure's name is one <text> a line with a <tspan> a run (figures/names-dom.ts oneTextPerLine), and the halo's stroke, its
    //  width, its join and its paint order are on the tspans, not on the text: read from the text, every name lost its halo, 15 Dec 2026)
    const paints = letters.map((l) => letterPaint(l.cs, a));
    for (const l of letters) { const font = kit.fontOf(l.cs); out.fonts.push(font); out.faces.push(kit.faceKey(font, l.cs)); out.letters++; }
    out.ops.push(pdf((g) => {
      g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
      // (the outlines laid under the letters first (paint-order: stroke), then the letters, then the outlines laid over them (paint-order normal))
      const pass = (what: 'under' | 'fill' | 'over'): void => {
        letters.forEach((l, k) => {
          const p = paints[k]!;
          if (what === 'fill' ? !p.fill : !p.stroke || p.stroke.under !== (what === 'under')) return;
          kit.setType(g, kit.fontOf(l.cs), l.cs); g.textBaseline = 'alphabetic'; g.sizeScale = 1;
          if (what === 'fill') { g.textStroke = false; g.fillStyle = p.fill!.colour; g.globalAlpha = p.fill!.alpha; }
          else Object.assign(g, { textStroke: true, strokeStyle: p.stroke!.colour, lineWidth: p.stroke!.width, lineJoin: p.stroke!.join, globalAlpha: p.stroke!.alpha });
          // (the size the letter is drawn at is the size the browser laid it out at, read from the height of its box: Safari reports a figure's type, in its computed style, 11 to 22 % larger
          //  than the size it set the letters at, so the same letters at the same places came out too big for them, "tracking lost", words touching, spaces dropped, 16 Dec 2026)
          const m = kit.metrics(g), scale = layoutScale(l.h, m.asc + m.desc);
          g.sizeScale = scale; g.spacing = (g.spacing ?? 0) * scale;
          g.fillText(l.ch, l.x, l.top + m.asc * scale);
          g.sizeScale = 1;
        });
        g.textStroke = false;
      };
      pass('under'); pass('fill'); pass('over');
      g.restore();
    }));
  };

  const walk = (el: Element, a0: number): void => {
    const name = el.localName;
    if (SKIP.has(name)) return;
    const cs = readStyle(el);
    if (cs.display === 'none') return;
    check(cs);
    const a = a0 * num(cs.opacity, 1);
    if (a <= 0) return;
    if (GROUPS.has(name)) {
      const clip = !none(cs.clipPath) ? clipSteps(doc, cs.clipPath) : null;
      if (!none(cs.mask)) no('a masked group');
      let inv: M | null = null, m: M | null = null;
      if (clip) {
        m = ctm(el as SVGGraphicsElement); inv = inverse(m);
        if (!inv) no('a clip with no size');
        const mm = m, ii = inv!;
        out.ops.push(pdf((g) => { g.save(); g.transform(mm.a, mm.b, mm.c, mm.d, mm.e, mm.f); trace(g, clip); g.clip(); g.transform(ii.a, ii.b, ii.c, ii.d, ii.e, ii.f); }));
      }
      for (const k of el.children) walk(k, a);
      if (clip) out.ops.push(pdf((g) => { g.restore(); }));
      return;
    }
    if (cs.visibility === 'hidden' || cs.visibility === 'collapse') return;
    if (SHAPES.has(name)) {
      if (!none(cs.mask)) no('a masked shape');
      const clip = !none(cs.clipPath) ? clipSteps(doc, cs.clipPath) : null;
      if (clip) {
        const m = ctm(el as SVGGraphicsElement);
        out.ops.push(pdf((g) => { g.save(); g.transform(m.a, m.b, m.c, m.d, m.e, m.f); trace(g, clip); g.clip(); const i = inverse(m)!; g.transform(i.a, i.b, i.c, i.d, i.e, i.f); }));
      }
      shape(el as SVGGraphicsElement, cs, a);
      if (clip) out.ops.push(pdf((g) => { g.restore(); }));
      return;
    }
    if (name === 'image') { image(el as SVGImageElement, cs, a); return; }
    if (name === 'text') { text(el as SVGTextElement, a); return; }
    no(`a <${name}>`);
  };

  try {
    const cs = readStyle(svg);
    if (!none(cs.getPropertyValue('mask-image')) || !none(cs.clipPath) || !none(cs.filter)) no('a figure the page masks, clips or filters');
    for (const k of svg.children) walk(k, alpha * num(cs.opacity, 1));
  } catch (e) {
    if (e instanceof Unsupported) { why?.(e.message); return null; }
    throw e;
  }
  return out;
}
