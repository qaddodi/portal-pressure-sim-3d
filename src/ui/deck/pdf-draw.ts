// A drawing surface that writes a PDF page (the notes' PDF, notes-pdf.ts). The sheet painter (notes-paint.ts) draws a laid-out sheet as steps against the small set of canvas calls in `Draw`:
// a canvas is one surface that takes them, this is the other. Rectangles, rounded boxes, rules and gradients become vector shapes; each letter the layout placed becomes text in the page's own font
// (pdf-fonts.ts) at the place the layout gave it, joined into words and lines so the PDF's text reads, selects and searches as text; a figure's picture becomes an image.
import { n3 } from './pdf-file.ts';
import { PdfFonts, typeOf, type Link } from './pdf-fonts.ts';
import { EQ_STROKE_EM } from '../type-faces.ts';

/** A gradient: what `createLinearGradient` gives, for `fillStyle`. */
export interface Gradient { addColorStop(offset: number, color: string): void }
/** A picture as pixels, for a figure: RGBA, row by row. */
export interface Pixels { w: number; h: number; rgba: Uint8ClampedArray }
/** A picture already encoded as a JPEG, written into the PDF as it is (DCTDecode: never decoded or encoded again): its bytes, size and colour components (1 grey, 3 colour). */
export interface Jpeg { bytes: Uint8Array; w: number; h: number; comps: 1 | 3 }
/** A picture on a page: pixels (written lossless or as a JPEG, pdf-page.ts), or a JPEG as it is with its transparency (`mask`, one byte a pixel, any size: the PDF stretches it over the picture). */
export interface PageImage { name: string; px?: Pixels; jpeg?: Jpeg; mask?: Pixels | null }

/** The size and colour components of a JPEG, read from its frame header, or null when the bytes are not a JPEG this PDF can carry as it is (baseline or progressive, grey or colour). Pure. */
export function jpegInfo(b: Uint8Array): { w: number; h: number; comps: 1 | 3 } | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1]!, len = (b[i + 2]! << 8) | b[i + 3]!;
    // (SOF0 baseline, SOF1 extended, SOF2 progressive: the frame's height, width and components)
    if (m === 0xc0 || m === 0xc1 || m === 0xc2) {
      const h = (b[i + 5]! << 8) | b[i + 6]!, w = (b[i + 7]! << 8) | b[i + 8]!, c = b[i + 9]!;
      return w > 0 && h > 0 && (c === 1 || c === 3) ? { w, h, comps: c } : null;
    }
    if (m === 0xd9 || m === 0xda) return null;
    i += 2 + len;
  }
  return null;
}
/** The calls the sheet painter makes: a canvas's the original context has them all, and so does PdfDraw. */
export interface Draw {
  font: string; fillStyle: string | Gradient | CanvasPattern; globalAlpha: number; textBaseline: CanvasTextBaseline;
  /** the CSS `font-variation-settings` and the layout features of the type being drawn, which a canvas's font string cannot say (a canvas ignores them) */
  variation?: string; features?: string;
  /** the type's letter-spacing in px: letters further apart than that and a space are a space between two words */
  spacing?: number;
  fillRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void; arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void; closePath(): void;
  fill(): void; clip(): void; save(): void; restore(): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): Pick<TextMetrics, 'width' | 'fontBoundingBoxAscent' | 'fontBoundingBoxDescent'>;
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient;
  drawImage(img: CanvasImageSource, x: number, y: number, w: number, h: number): void;
}

export interface Rgba { r: number; g: number; b: number; a: number }
/** A CSS colour as the browser gives a computed style back (`rgb(…)`, `rgba(…)`, `rgb(r g b / a)`, `color(srgb r g b / a)`, `#rrggbb`), or null for one not read. Pure. */
export function parseColor(v: string): Rgba | null {
  const s = v.trim().toLowerCase();
  if (s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    const h = m[1]!, f = h.length <= 4 ? [...h].map((c) => c + c).join('') : h;
    if (f.length !== 6 && f.length !== 8) return null;
    return { r: parseInt(f.slice(0, 2), 16), g: parseInt(f.slice(2, 4), 16), b: parseInt(f.slice(4, 6), 16), a: f.length === 8 ? parseInt(f.slice(6, 8), 16) / 255 : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)(%?)[\s,]+([\d.]+)(%?)[\s,]+([\d.]+)(%?)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(s);
  if (m) {
    const c = (x: string, pc: string): number => Math.min(255, Math.max(0, pc ? (Number(x) * 255) / 100 : Number(x)));
    return { r: c(m[1]!, m[2]!), g: c(m[3]!, m[4]!), b: c(m[5]!, m[6]!), a: m[7] == null ? 1 : Math.min(1, m[8] ? Number(m[7]) / 100 : Number(m[7])) };
  }
  m = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/.exec(s);
  if (m) return { r: Number(m[1]) * 255, g: Number(m[2]) * 255, b: Number(m[3]) * 255, a: m[4] == null ? 1 : m[5] ? Number(m[4]) / 100 : Number(m[4]) };
  return null;
}
/** The sheets of paper a page is set on, in pt: Letter and A4. */
export const PAPERS_PT = [{ w: 612, h: 792 }, { w: 595.276, h: 841.89 }] as const;
/** A sheet of w x h pt is the paper it is within a rounding (the layout's sheet is a few hundredths of an inch short of the paper's height), else its own size. Pure. */
export function paperFor(w: number, h: number): { w: number; h: number } {
  return PAPERS_PT.find((p) => Math.abs(p.w - w) < 2 && Math.abs(p.h - h) < 6 && h <= p.h + 0.01) ?? { w, h };
}
const rgb3 = (c: Rgba): string => `${n3(c.r / 255)} ${n3(c.g / 255)} ${n3(c.b / 255)}`;

class Grad implements Gradient {
  stops: [number, Rgba][] = [];
  readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number;
  constructor(x0: number, y0: number, x1: number, y1: number) { this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; }
  addColorStop(offset: number, color: string): void { const c = parseColor(color); if (!c) throw new Error('a color not read'); this.stops.push([offset, c]); }
}

interface Paint { rgb: string; alpha: number }
interface Run {
  key: string; chain: Link[]; link: Link; size: number; slant: number; y: number; paint: Paint; items: { x: number; gid: number; adv: number }[]; pen: number; spaced: boolean;
  /** letters drawn as their outline (a name's halo, under its letters): the stroke's width and join */
  stroke?: number; join?: number;
  /** the letters are filled AND outlined in their own colour (render mode 2): an equation's weight, when the face has only one (EQ_WEIGHT) */
  heavy?: boolean;
}

/** One page being drawn: the content stream's text, and the images, shadings and transparencies it names. */
export class PdfDraw {
  font = ''; variation = ''; features = ''; spacing = 0; globalAlpha = 1;
  /** the size the font string names is drawn this many times as large: 1 for every sheet, and for a figure's word whose style the browser reported at a size other
   *  than the one it laid the letters out at (notes-svg-pdf.ts layoutScale) */
  sizeScale = 1; textBaseline: CanvasTextBaseline = 'alphabetic';
  // (black until a step sets its colour, as a canvas's first state)
  fillStyle: string | Gradient | CanvasPattern = 'rgb(0, 0, 0)'; // lint-ok raw-colour: a drawing surface's own default, no look
  // (the stroke, for a figure's lines and names drawn as shapes, notes-svg-pdf.ts)
  strokeStyle = 'rgb(0, 0, 0)'; // lint-ok raw-colour: a drawing surface's own default, no look
  lineWidth = 1; lineCap: CanvasLineCap = 'butt'; lineJoin: CanvasLineJoin = 'miter'; miterLimit = 4; dash: number[] = []; dashOffset = 0;
  /** fillText draws the letters' outline in strokeStyle at lineWidth instead of filling them (a halo) */
  textStroke = false;
  /** what could not be drawn, for the report */
  readonly warnings = new Set<string>();
  /** letters set as text, and letters no face had a glyph for */
  letters = 0; lost = 0;
  private out: string[] = [];
  private path = '';
  private cur: [number, number] | null = null;
  private stack: { rgb: string; alpha: number }[] = [];
  private painted: { rgb: string; alpha: number } = { rgb: '', alpha: -1 };
  private run: Run | null = null;
  private gs = new Map<string, string>();
  readonly shadings: { name: string; dict: string; fn: string }[] = [];
  readonly images: PageImage[] = [];
  /** the fonts this page used, by resource name */
  readonly fontRes = new Map<string, number>();
  private depth = 0;
  /** a run on this page was drawn as letters' outline (render mode 1): the runs after it say their own mode */
  private outlined = false;

  /** `box` is the sheet's place on the page's document, in CSS px; the page is 3/4 pt to a px,
   *  or `paper` (pt) when the sheet is the size of a sheet of paper to within a rounding: the sheet is at its top. */
  private fonts: PdfFonts;
  readonly box: { left: number; top: number; width: number; height: number };
  readonly widthPt: number;
  readonly heightPt: number;
  private raster: (img: CanvasImageSource, w: number, h: number) => Pixels | null;
  constructor(fonts: PdfFonts, box: { left: number; top: number; width: number; height: number }, raster: (img: CanvasImageSource, w: number, h: number) => Pixels | null) {
    this.fonts = fonts; this.box = box; this.raster = raster;
    const paper = paperFor(box.width * 0.75, box.height * 0.75);
    this.widthPt = paper.w; this.heightPt = paper.h;
    this.out.push(`0.75 0 0 -0.75 ${n3(-box.left * 0.75)} ${n3(paper.h + box.top * 0.75)} cm`);
  }

  // paint state ------------------------------------------------------------------------------------------------------------------------------------------------------
  private colour(): Rgba | null { return typeof this.fillStyle === 'string' ? parseColor(this.fillStyle) : null; }
  private alphaName(a: number): string {
    const k = String(Math.round(a * 1000) / 1000);
    let n = this.gs.get(k);
    if (!n) { n = `G${this.gs.size + 1}`; this.gs.set(k, n); }
    return n;
  }
  /** emits the colour and transparency the next shape or text is drawn with, only where they changed */
  private apply(rgb: string, alpha0: number): void {
    // (a transparency that is not a number would write /ca NaN, which a strict reader refuses: paint it solid, and say so)
    const alpha = Number.isFinite(alpha0) ? alpha0 : 1;
    if (alpha !== alpha0) this.warnings.add('a transparency was not a number');
    if (this.painted.alpha !== alpha) { this.out.push(`/${this.alphaName(alpha)} gs`); this.painted.alpha = alpha; }
    if (this.painted.rgb !== rgb) { this.out.push(`${rgb} rg`); this.painted.rgb = rgb; }
  }
  get alphas(): ReadonlyMap<string, string> { return this.gs; }

  // shapes ------------------------------------------------------------------------------------------------------------------------------------------------------
  private flush(): void {
    const r = this.run;
    if (!r) return;
    this.run = null;
    if (!r.items.length) return;
    const res = this.fonts.resource(r.link.id);
    this.fontRes.set(res.name, res.obj);
    const first = r.items[0]!, tj: string[] = [];
    let pen = first.x;
    for (const it of r.items) {
      if (it !== first) tj.push(n3(((pen - it.x) / r.size) * 1000));
      tj.push(`<${it.gid.toString(16).padStart(4, '0').toUpperCase()}>`);
      pen = it.x + it.adv;
    }
    this.apply(r.paint.rgb, r.paint.alpha);
    // (the render mode is part of the graphics state and outlives the text object: once a page has drawn an outline, every run says which it is)
    const how = r.stroke ? ` ${n3(r.stroke)} w ${r.join ?? 0} j ${r.paint.rgb} RG ${r.heavy ? 2 : 1} Tr` : this.outlined ? ' 0 Tr' : '';
    if (r.stroke) this.outlined = true;
    this.out.push(`BT /${res.name} ${n3(r.size)} Tf${how} 1 0 ${n3(r.slant)} -1 ${n3(first.x)} ${n3(r.y)} Tm [${tj.join(' ')}] TJ ET`);
  }

  private fillPath(path: string, op = 'f'): void {
    this.flush();
    const c = this.colour();
    if (typeof this.fillStyle !== 'string') {
      const g: unknown = this.fillStyle;
      if (!(g instanceof Grad) || g.stops.length < 2) { this.warnings.add('a gradient with fewer than two colors is not drawn'); return; }
      this.out.push('q', `${path} W n`, `/${this.shading(g)} sh`, 'Q');
      return;
    }
    if (!c) { this.warnings.add(`a color not read: ${String(this.fillStyle).slice(0, 40)}`); return; }
    if (c.a * this.globalAlpha <= 0) return;
    this.apply(rgb3(c), Math.min(1, Math.max(0, c.a * this.globalAlpha)));
    this.out.push(`${path} ${op}`);
  }
  private shading(g: Grad): string {
    const stops = [...g.stops].sort((a, b) => a[0] - b[0]);
    const fn = (a: Rgba, b: Rgba): string => `<< /FunctionType 2 /Domain [0 1] /C0 [${rgb3(a)}] /C1 [${rgb3(b)}] /N 1 >>`;
    let f: string;
    if (stops.length === 2) f = fn(stops[0]![1], stops[1]![1]);
    else {
      const bounds = stops.slice(1, -1).map((s) => n3(s[0])).join(' '), encode = stops.slice(1).map(() => '0 1').join(' ');
      f = `<< /FunctionType 3 /Domain [0 1] /Functions [${stops.slice(1).map((s, i) => fn(stops[i]![1], s[1])).join(' ')}] /Bounds [${bounds}] /Encode [${encode}] >>`;
    }
    const name = `S${this.shadings.length + 1}`;
    this.shadings.push({ name, dict: `<< /ShadingType 2 /ColorSpace /DeviceRGB /Coords [${n3(g.x0)} ${n3(g.y0)} ${n3(g.x1)} ${n3(g.y1)}] /Extend [true true] /Function ${f} >>`, fn: f });
    return name;
  }

  fillRect(x: number, y: number, w: number, h: number): void { this.fillPath(`${n3(x)} ${n3(y)} ${n3(w)} ${n3(h)} re`); }
  beginPath(): void { this.path = ''; this.cur = null; }
  moveTo(x: number, y: number): void { this.path += `${n3(x)} ${n3(y)} m `; this.cur = [x, y]; }
  lineTo(x: number, y: number): void { this.path += this.cur ? `${n3(x)} ${n3(y)} l ` : `${n3(x)} ${n3(y)} m `; this.cur = [x, y]; }
  closePath(): void { this.path += 'h '; }
  /** the canvas's arcTo: a line to where a circle of radius r, tangent to the two lines, touches the first, then the arc to where it touches the second (drawn as one cubic curve) */
  arcTo(x1: number, y1: number, x2: number, y2: number, r: number): void {
    const p0 = this.cur;
    if (!p0) { this.moveTo(x1, y1); return; }
    const ax = p0[0] - x1, ay = p0[1] - y1, bx = x2 - x1, by = y2 - y1, la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    const cross = ax * by - ay * bx;
    if (r <= 0 || la === 0 || lb === 0 || Math.abs(cross) < 1e-9) { this.lineTo(x1, y1); return; }
    const ux = ax / la, uy = ay / la, vx = bx / lb, vy = by / lb;
    const cos = Math.min(1, Math.max(-1, ux * vx + uy * vy)), theta = Math.acos(cos), d = r / Math.tan(theta / 2);
    const t1: [number, number] = [x1 + ux * d, y1 + uy * d], t2: [number, number] = [x1 + vx * d, y1 + vy * d];
    const k = (4 / 3) * Math.tan((Math.PI - theta) / 4) * r;
    this.lineTo(t1[0], t1[1]);
    this.path += `${n3(t1[0] - ux * k)} ${n3(t1[1] - uy * k)} ${n3(t2[0] - vx * k)} ${n3(t2[1] - vy * k)} ${n3(t2[0])} ${n3(t2[1])} c `;
    this.cur = t2;
  }
  fill(rule?: CanvasFillRule): void { if (this.path) this.fillPath(this.path.trim(), rule === 'evenodd' ? 'f*' : 'f'); }
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void {
    if (!this.cur) this.moveTo(c1x, c1y);
    this.path += `${n3(c1x)} ${n3(c1y)} ${n3(c2x)} ${n3(c2y)} ${n3(x)} ${n3(y)} c `; this.cur = [x, y];
  }
  /** the path drawn as a line in strokeStyle, lineWidth, lineCap, lineJoin and dash (the state is the stroke's own: nothing after it is drawn in it) */
  stroke(): void {
    this.flush();
    const c = parseColor(this.strokeStyle), path = this.path.trim();
    if (!path || this.lineWidth <= 0) return;
    if (!c) { this.warnings.add(`a color not read: ${this.strokeStyle.slice(0, 40)}`); return; }
    const a = Math.min(1, Math.max(0, c.a * this.globalAlpha));
    if (a <= 0) return;
    const cap = { butt: 0, round: 1, square: 2 }[this.lineCap] ?? 0, join = { miter: 0, round: 1, bevel: 2 }[this.lineJoin] ?? 0;
    const dash = this.dash.length ? `[${this.dash.map(n3).join(' ')}] ${n3(this.dashOffset)} d ` : '';
    this.out.push(`q /${this.alphaName(a)} gs ${rgb3(c)} RG ${n3(this.lineWidth)} w ${cap} J ${join} j ${n3(this.miterLimit)} M ${dash}${path} S Q`);
  }
  /** a change of coordinates for what follows, until the restore that matches the save before it (a figure drawn in its own units) */
  transform(a: number, b: number, c: number, d: number, e: number, f: number): void { this.flush(); this.out.push(`${[a, b, c, d, e, f].map(n3).join(' ')} cm`); }
  clip(): void { this.flush(); if (this.path) this.out.push(`${this.path.trim()} W n`); }
  save(): void { this.flush(); this.stack.push({ ...this.painted }); this.out.push('q'); this.depth++; }
  restore(): void {
    this.flush();
    const p = this.stack.pop();
    if (!p) return;
    this.painted = p; this.out.push('Q'); this.depth--;
  }
  createLinearGradient(x0: number, y0: number, x1: number, y1: number): Gradient { return new Grad(x0, y0, x1, y1); }

  // pictures ----------------------------------------------------------------------------------------------------------------------------------------------------
  drawImage(img: CanvasImageSource, x: number, y: number, w: number, h: number): void {
    this.flush();
    const px = this.raster(img, w, h);
    if (!px) { this.warnings.add('a picture couldn\u2019t be read'); return; }
    const name = `I${this.images.length + 1}`;
    this.images.push({ name, px });
    if (this.globalAlpha < 1) { this.out.push('q', `/${this.alphaName(this.globalAlpha)} gs`); this.painted.alpha = this.globalAlpha; }
    this.out.push(`q ${n3(w)} 0 0 ${n3(-h)} ${n3(x)} ${n3(y + h)} cm /${name} Do Q`);
    if (this.globalAlpha < 1) { this.out.push('Q'); this.painted.alpha = -1; }
  }

  /** a JPEG drawn as it is in the box (x, y, w, h) of the units drawn in now, with its transparency `mask` where it has one: never decoded or encoded again */
  drawJpeg(jpeg: Jpeg, x: number, y: number, w: number, h: number, mask: Pixels | null = null): void {
    this.flush();
    const name = `I${this.images.length + 1}`;
    this.images.push({ name, jpeg, mask });
    if (this.globalAlpha < 1) { this.out.push('q', `/${this.alphaName(this.globalAlpha)} gs`); this.painted.alpha = this.globalAlpha; }
    this.out.push(`q ${n3(w)} 0 0 ${n3(-h)} ${n3(x)} ${n3(y + h)} cm /${name} Do Q`);
    if (this.globalAlpha < 1) { this.out.push('Q'); this.painted.alpha = -1; }
  }

  // text --------------------------------------------------------------------------------------------------------------------------------------------------------
  private key(): string { return PdfFonts.key(this.font, this.variation, this.features); }
  /** the font's size and metrics at the font set now (a canvas's measureText: the box of a line of letters is the face's ascent and descent) */
  measureText(text: string): Pick<TextMetrics, 'width' | 'fontBoundingBoxAscent' | 'fontBoundingBoxDescent'> {
    const t = typeOf(this.font, this.variation, this.features), chain = this.fonts.chain(this.key());
    if (!t || !chain) return { width: 0, fontBoundingBoxAscent: 0, fontBoundingBoxDescent: 0 };
    const d = this.fonts.face(chain[0]!.id), s = (t.size * this.sizeScale * chain[0]!.adj) / d.upem;
    let width = 0;
    for (const ch of text) { const f = this.fonts.find(chain, ch.codePointAt(0)!, t.features); if (f) width += (f.adv * t.size * this.sizeScale * f.link.adj) / this.fonts.face(f.link.id).upem; }
    return { width, fontBoundingBoxAscent: d.asc * s, fontBoundingBoxDescent: d.desc * s };
  }
  /** a letter, or a word, with its baseline at y: set as text in the face the font names, joined to the letters beside it */
  fillText(text: string, x: number, y: number): void {
    const t = typeOf(this.font, this.variation, this.features), chain = this.fonts.chain(this.key()), c = this.textStroke ? parseColor(this.strokeStyle) : this.colour();
    if (!t || !chain || !c) { this.warnings.add(!c ? 'text in a color not read' : 'text in a font not prepared'); return; }
    // (an equation is set at EQ_WEIGHT and the maths face has one weight: its letters are outlined in their own colour, as a browser's synthetic bold thickens them)
    const heavy = !this.textStroke && chain[0]!.id.startsWith('math') && t.weight >= 600;
    const stroke = this.textStroke ? this.lineWidth : heavy ? t.size * EQ_STROKE_EM : 0, join = heavy ? 1 : ({ miter: 0, round: 1, bevel: 2 }[this.lineJoin] ?? 0);
    const alpha = Math.min(1, Math.max(0, c.a * this.globalAlpha)), rgb = rgb3(c);
    let pen = x;
    for (const ch of text) {
      this.letters++;
      const found = this.fonts.find(chain, ch.codePointAt(0)!, t.features);
      if (!found) { this.lost++; continue; }
      const size = t.size * this.sizeScale * found.link.adj, adv = (found.adv * size) / this.fonts.face(found.link.id).upem;
      const r = this.run, slant = t.italic || found.slant ? 0.2 : 0;
      const near = !!r && r.key === this.key() && Math.abs(r.y - y) < 0.05 && r.paint.rgb === rgb && Math.abs(r.paint.alpha - alpha) < 1e-6 && r.slant === slant
        && (r.stroke ?? 0) === stroke && (r.join ?? 0) === (stroke ? join : 0) && !!r.heavy === heavy;
      const gap = r ? pen - r.pen : 0, joined = near && gap > -1 && gap < size * 1.5;
      // (a gap the width of a space is the space between two words: it is written as one, in the face of the word before it or of the one after, so the text reads "word word", not "wordword")
      const spaced = !!r && joined && gap - this.spacing > size * 0.12;
      const spaceIn = (c: readonly Link[], at: Link): { gid: number; adv: number } | null => {
        const f = this.fonts.find(c, 32, t.features);
        return f && f.link.id === at.id ? { gid: f.gid, adv: (f.adv * size) / this.fonts.face(f.link.id).upem } : null;
      };
      if (r && spaced) {
        const sp = spaceIn(r.chain, r.link);
        if (sp) { r.items.push({ x: r.pen, gid: sp.gid, adv: sp.adv }); r.pen += sp.adv; r.spaced = true; }
      }
      if (r && joined && r.link.id === found.link.id) {
        r.items.push({ x: pen, gid: found.gid, adv }); r.pen = pen + adv; r.spaced = false;
      } else {
        // (a face that has no space, the arrows' and signs', leaves the space to the face after it)
        const lead = r && spaced && !r.spaced ? spaceIn(chain, found.link) : null;
        this.flush();
        const items = lead ? [{ x: pen - lead.adv, gid: lead.gid, adv: lead.adv }, { x: pen, gid: found.gid, adv }] : [{ x: pen, gid: found.gid, adv }];
        const outline = stroke ? { stroke, join } : {};
        this.run = { key: this.key(), chain, link: found.link, size, slant, y, paint: { rgb, alpha }, items, pen: pen + adv, spaced: false, ...outline, ...(heavy ? { heavy } : {}) };
      }
      pen += adv;
    }
  }

  /** the page's content, finished: every shape and run written, every q closed */
  content(): string {
    this.flush();
    while (this.depth-- > 0) this.out.push('Q');
    this.depth = 0;
    return this.out.join('\n');
  }
}
