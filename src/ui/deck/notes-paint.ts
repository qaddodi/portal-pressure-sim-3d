// ?audit, Notes pages: one printed sheet drawn as a picture from the page the notes engine laid out, not laid out a second time.
// (14 Dec, after the first version's pictures came out corrupted: that one put the sheet's markup in an SVG `foreignObject`, which makes the browser lay the page out again in a second
// document, with its own fonts and its own width, and the laid-out wrap, the figures' room and the questions did not come out the same. This one never lays anything out again.)
// The notes page is already laid out, in the document the engine laid it out in. Every word, box and figure on the sheet is read back from that layout (the box of each letter, the box and
// style of each element, the box of each figure) and drawn at the place the browser put it, on a canvas of that same document (so the fonts the page loaded are the fonts drawn). A figure is an
// inline SVG: it is drawn as one picture at its measured box. The drawing is then checked against the layout it came from (each letter drawn, each figure drawn, ink where each line of words is),
// and a sheet that does not pass is not written as a picture: a wrong picture is worse than none.
import { inTurns, turns, type Turn } from '../../clock/slice.ts';
import { glyphRect, readBox, readLineBoxes, readStyle, readTextRects } from '../layout-snap.ts';
import { base64 } from './notes-sheets.ts';
import { PdfDraw, type Draw, type Pixels } from './pdf-draw.ts';
import { PdfFonts } from './pdf-fonts.ts';
import { svgPdf, type TypeKit } from './notes-svg-pdf.ts';

/** A PDF page is written only when at least this share of its letters were found a box and at most this share had no glyph: a reader finds a missing letter (owner, 14 Dec 2026: "letters missing"). */
export const PDF_LETTERS_FOUND = 0.998, PDF_LETTERS_LOST = 0.001;

/** What the check of a drawing found. `ok` is false when the picture must not be written; `reasons` says why, `warnings` are faults of the page's own layout that the picture shows faithfully. */
export interface PaintReport {
  ok: boolean; reasons: string[]; warnings: string[];
  letters: number; drawn: number; lines: number; inked: number; figures: number; figuresDrawn: number;
  /** a PDF page's letters that had no glyph in its fonts, and the drawing steps (a letter, a box, a figure) that threw and so left something out of the page */
  lost?: number; failed?: number;
  /** a PDF page's figures drawn as what they are (notes-svg-pdf.ts), why the others were drawn as pictures, and whether a step of one threw */
  native?: number; asPicture?: string[]; nativeFailed?: boolean;
}

/** The words of a computed `content` value (`"Q"`, `'\00b7'` as the browser gives it), or null when it is not a string (none, normal, a picture, a counter). Pure. */
export function contentText(v: string): string | null {
  const t = v.trim();
  if (!t || t === 'none' || t === 'normal') return null;
  const m = /^(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')$/.exec(t);
  if (!m) return null;
  const raw = m[1] ?? m[2] ?? '';
  return raw.replace(/\\([0-9a-fA-F]{1,6})\s?|\\(.)/g, (_a, hex: string | undefined, ch: string | undefined) => (hex ? String.fromCodePoint(parseInt(hex, 16)) : (ch ?? '')));
}

/** The @font-face rules of a stylesheet's text, as one text (a figure drawn as a picture takes its fonts only from inside itself). With `families`, only the rules of those families
 *  (a figure with words in one face does not carry every font of the page). Names are compared without quotes and in lower case. Pure. */
export function fontFaces(css: string, families?: ReadonlySet<string>): string {
  const rules = css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
  if (!families) return rules.join('\n');
  const want = new Set([...families].map((n) => n.replace(/["']/g, '').trim().toLowerCase()));
  return rules.filter((r) => want.has((/font-family\s*:\s*([^;}]+)/.exec(r)?.[1] ?? '').replace(/["']/g, '').trim().toLowerCase())).join('\n');
}

/** A text with its letters changed as `text-transform` says. `prev` is the letter before the text's first (a capitalized word starts after anything that is not a letter or digit). Pure. */
export function transformed(text: string, how: string, prev = ' '): string {
  if (how === 'uppercase') return text.toUpperCase();
  if (how === 'lowercase') return text.toLowerCase();
  if (how !== 'capitalize') return text;
  let out = '', before = prev;
  for (const ch of text) { out += /[\p{L}\p{N}'’]/u.test(before) ? ch : ch.toUpperCase(); before = ch; }
  return out;
}

/** The comma-separated parts of a CSS value, not splitting inside brackets. Pure. */
export function splitTop(v: string): string[] {
  const out: string[] = []; let depth = 0, cur = '';
  for (const ch of v) {
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/** A linear gradient as the browser gives it back (`linear-gradient(90deg, rgb(…) 0%, rgb(…) 100%)`): its angle in degrees (CSS: 0 is up, 90 is right)
 *  and its stops (offset 0 to 1, colour), or null for anything else. Stops without a place are spread evenly. Pure. */
export function readGradient(v: string): { angle: number; stops: { at: number; colour: string }[] } | null {
  const m = /^linear-gradient\((.*)\)$/s.exec(v.trim());
  if (!m) return null;
  const parts = splitTop(m[1]!);
  let angle = 180;
  const head = parts[0] ?? '';
  const deg = /^(-?[\d.]+)deg$/.exec(head), to = /^to\s+(.+)$/.exec(head);
  if (deg) { angle = parseFloat(deg[1]!); parts.shift(); } else if (to) {
    const w = to[1]!.split(/\s+/), has = (s: string): boolean => w.includes(s);
    angle = has('top') ? (has('right') ? 45 : has('left') ? 315 : 0) : has('bottom') ? (has('right') ? 135 : has('left') ? 225 : 180) : has('right') ? 90 : 270;
    parts.shift();
  }
  const raw = parts.map((p) => {
    const at = /\s(-?[\d.]+)%$/.exec(p);
    return { at: at ? parseFloat(at[1]!) / 100 : null, colour: at ? p.slice(0, at.index).trim() : p };
  });
  if (raw.length < 2) return null;
  const n = raw.length;
  const stops = raw.map((s, i) => ({ at: s.at ?? (i === 0 ? 0 : i === n - 1 ? 1 : i / (n - 1)), colour: s.colour }));
  return { angle, stops };
}

/** A box's four corner radii in px from its computed style (a percentage is of the box side). Pure. */
export function radiiOf(cs: { borderTopLeftRadius: string; borderTopRightRadius: string; borderBottomRightRadius: string; borderBottomLeftRadius: string }, w: number, h: number): number[] {
  const one = (v: string): number => {
    const x = parseFloat(v);
    if (!Number.isFinite(x) || x <= 0) return 0;
    return v.includes('%') ? (x / 100) * Math.min(w, h) : x;
  };
  const r = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(one);
  const k = Math.min(1, w / Math.max(1e-6, r[0]! + r[1]!), w / Math.max(1e-6, r[2]! + r[3]!), h / Math.max(1e-6, r[0]! + r[3]!), h / Math.max(1e-6, r[1]! + r[2]!));
  return r.map((x) => x * k);
}

const px = (v: string): number => { const x = parseFloat(v); return Number.isFinite(x) ? x : 0; };
const clear = (c: string): boolean => !c || c === 'transparent' || /^rgba\([^)]*,\s*0\)$/.test(c) || /\/\s*0\s*\)$/.test(c);
const SVG_NS = 'http://www.w3.org/2000/svg';
/** The style an SVG shape or word carries from the page's own rules, put on each element of a figure's copy, since a picture of the figure is drawn without the page's rules. */
const SVG_KEEP = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'text-transform', 'font-variant-caps', 'paint-order'];
const SVG_QUIET: [string, string][] = [['opacity', '1'], ['display', 'inline'], ['visibility', 'visible'], ['mix-blend-mode', 'normal'], ['filter', 'none'], ['clip-path', 'none'], ['mask', 'none']];

type Op = (g: Draw) => void;
interface Sink {
  first: Map<Text, NonNullable<ReturnType<typeof firstLetter>>>; ops: Op[]; fonts: Set<string>; faces: Set<string>; text: string[]; imgs: Promise<void>[];
  /** the figures' pictures, let go once the sheet is drawn (each holds its decoded image: kept, they added about 65 MB a page on Lobule, 15 Dec 2026) */
  pics: HTMLImageElement[];
  letters: number; drawn: number; figures: number; figuresDrawn: number; warnings: string[]; lines: DOMRect[]; figBoxes: DOMRect[];
  /** drawing a PDF: a figure or chart is drawn as what it is (notes-svg-pdf.ts), its picture's JPEG as it is and its words as text, not as a picture of itself */
  pdf: boolean;
  /** figures drawn as what they are, and the reasons the others were drawn as pictures; whether a step of one threw (the sheet is then drawn again with every figure a picture) */
  native: number; asPicture: string[]; nativeFailed: boolean;
}

function rrPath(g: Draw, x: number, y: number, w: number, h: number, r: number[]): void {
  const [a, b, c, d] = r as [number, number, number, number];
  g.beginPath();
  g.moveTo(x + a, y);
  g.lineTo(x + w - b, y); if (b) g.arcTo(x + w, y, x + w, y + b, b);
  g.lineTo(x + w, y + h - c); if (c) g.arcTo(x + w, y + h, x + w - c, y + h, c);
  g.lineTo(x + d, y + h); if (d) g.arcTo(x, y + h, x, y + h - d, d);
  g.lineTo(x, y + a); if (a) g.arcTo(x, y, x + a, y, a);
  g.closePath();
}

export const fontOf = (cs: CSSStyleDeclaration): string => `${cs.fontStyle === 'italic' || cs.fontStyle === 'oblique' ? 'italic ' : ''}${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
/** The variation and layout settings of a type, which a canvas's font string cannot carry (a canvas ignores them; the PDF's fonts do not:
 *  the notes set their body in the display face at optical size 10). */
const variationOf = (cs: CSSStyleDeclaration): string => (cs.fontVariationSettings && cs.fontVariationSettings !== 'normal' ? cs.fontVariationSettings : '');
const clearOf = (v: string): string => (v && v !== 'normal' ? v : '');
const featuresOf = (cs: CSSStyleDeclaration): string => `${clearOf(cs.fontVariantNumeric)} ${clearOf(cs.fontFeatureSettings)}`.trim();
export const faceKey = (font: string, cs: CSSStyleDeclaration): string => PdfFonts.key(font, variationOf(cs), featuresOf(cs));
/** Sets the type of `cs` on a surface: its font string, and what that string cannot say. */
export function setType(g: Draw, font: string, cs: CSSStyleDeclaration): void { g.font = font; g.variation = variationOf(cs); g.features = featuresOf(cs); g.spacing = px(cs.letterSpacing) || 0; }
const ascents = new Map<string, number>();
/** The font's ascent and descent in px at the font set on `g` (the same numbers the page's layout used for the box of a line of letters). */
export function metrics(g: Draw): { asc: number; desc: number } {
  const key = g.font + (g.variation ?? ''), hit = ascents.get(key);
  if (hit != null) return { asc: hit, desc: ascents.get(`${key}|d`) ?? 0 };
  const m = g.measureText('Hxg');
  const size = parseFloat(/(\d+(?:\.\d+)?)px/.exec(g.font)?.[1] ?? '12');
  const asc = m.fontBoundingBoxAscent ?? size * 0.8, desc = m.fontBoundingBoxDescent ?? size * 0.2;
  ascents.set(key, asc); ascents.set(`${key}|d`, desc);
  return { asc, desc };
}

/** The first letter's ::first-letter style when this block gives one, and which characters of which text node it covers. */
function firstLetter(el: HTMLElement, cs: CSSStyleDeclaration): { node: Text; from: number; to: number; style: CSSStyleDeclaration } | null {
  if (cs.display.startsWith('inline')) return null;
  let fl: CSSStyleDeclaration;
  try { fl = readStyle(el, '::first-letter'); } catch { return null; }
  if (!fl.fontSize) return null;
  const same = fl.fontSize === cs.fontSize && fl.float === 'none' && fl.color === cs.color && fl.fontFamily === cs.fontFamily && fl.fontWeight === cs.fontWeight && fl.fontStyle === cs.fontStyle;
  if (same) return null;
  const w = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) {
    const t = n.data, i = t.search(/\S/);
    if (i < 0) continue;
    let from = i, to = i;
    while (to < t.length && /[\p{P}\p{S}]/u.test(t[to]!) && !/[\p{L}\p{N}]/u.test(t[to]!)) to++;
    if (to < t.length) to += t.codePointAt(to)! > 0xffff ? 2 : 1;
    from = i;
    return { node: n, from, to, style: fl };
  }
  return null;
}

/** What a soft hyphen (U+00AD) prints, from the boxes the page gave the letter before it (`before`), the soft hyphen itself (`own`) and the letter after it (`after`): nothing unless
 *  the line broke at it (the next letter is on a later line), whatever box the browser gave it. Safari gives a soft hyphen that did not break a box with width and Chromium none,
 *  and a hyphen drawn on that box put a stray mark across "hyper-tension" in the middle of a line (15 Dec). Where it did break, the hyphen follows the letter before it on that line,
 *  not the soft hyphen's own box. Pure. */
export function softHyphen(before: Box4 | undefined, own: Box4, after: Box4 | undefined): { left: number; follows: boolean } | null {
  if (!after || !(after.top > own.top + own.height * 0.5)) return null;
  const same = before && before.top > own.top - own.height * 0.5 && before.top < own.top + own.height * 0.5;
  return same ? { left: before!.left, follows: true } : { left: own.left, follows: false };
}
/** Where a hyphen that ends a line is drawn: right after the letter before it, that letter's left edge and its own advance in the face it is drawn in. Never that letter's box's right edge:
 *  in Safari the box of the last letter of a hyphenated line takes in the hyphen the browser adds, so a hyphen drawn at its right edge stood a hyphen's width off the word, out in the margin
 *  ("portal pres -", 15 Dec). Pure. */
export const hyphenX = (letterLeft: number, advance: number): number => letterLeft + advance;
interface Box4 { left: number; right: number; top: number; height: number }
/** Where a letter of a text node prints, settled before anything is drawn: a real letter at its own box; a soft hyphen only where the line broke at it, after the letter before it on that line
 *  (`after`, whose advance the drawing adds) or at its own place; null when it prints nothing (a soft hyphen the line did not break at, 15 Dec 2026: a drawing step read the place of such a hyphen,
 *  found none and threw, every page with one was refused, and Print notes made no PDF at all). Pure. */
export function letterAt(real: boolean, own: Box4, before: { text: string; r: Box4 } | undefined, after: Box4 | undefined): { left: number; after: string } | null {
  if (real) return { left: own.left, after: '' };
  const hy = softHyphen(before?.r, own, after);
  return hy ? { left: hy.left, after: hy.follows ? before!.text : '' } : null;
}

/** The letters of one text node: its box per letter, as the page laid them out. */
interface Letter { at: number; text: string; r: DOMRect }
function lettersOf(node: Text): Letter[] {
  const out: Letter[] = [], d = node.data;
  for (let i = 0; i < d.length;) {
    let j = i + (d.codePointAt(i)! > 0xffff ? 2 : 1);
    while (j < d.length && /[̀-ͯ‍️]/.test(d[j]!)) j++;
    const ch = d.slice(i, j);
    if (/\S/.test(ch) || ch === '­') {
      const r = glyphRect(readTextRects(node, i, j), ch === '\u00ad');
      if (r) out.push({ at: i, text: ch, r });
    }
    i = j;
  }
  return out;
}

/** Draws the letters of a text node at the boxes the page gave them. */
function textOps(s: Sink, node: Text, el: HTMLElement, cs: CSSStyleDeclaration, alpha: number): void {
  if (!/\S/.test(node.data)) return;
  const letters = lettersOf(node);
  if (!letters.length) { s.letters += node.data.replace(/\s/g, '').length; return; }
  s.text.push(node.data);
  const flHere = s.first.get(node) ?? null;
  const hyphened = cs.hyphens !== 'none';
  const under = underlineOf(el);
  letters.forEach((l, n) => {
    const real = l.text !== '­';
    if (real) s.letters++;
    const mine = flHere && l.at >= flHere.from && l.at < flHere.to ? flHere.style : cs;
    const size = px(mine.fontSize);
    if (size <= 0) { if (real) s.drawn++; return; }
    const font = fontOf(mine);
    s.fonts.add(font); s.faces.add(faceKey(font, mine));
    const next = letters[n + 1];
    const broken = next && next.r.top > l.r.top + l.r.height * 0.5 && next.at === l.at + l.text.length;
    const how = cs.textTransform, prev = l.at > 0 ? node.data[l.at - 1]! : ' ';
    let shown = real ? transformed(l.text, how, prev) : '';
    const at = letterAt(real, l.r, letters[n - 1], next?.r);
    if (!real) { if (at) shown = '-'; } else if (broken && hyphened && /[\p{L}\p{N}]/u.test(l.text) && /[\p{L}\p{N}]/u.test(next!.text)) {
      s.ops.push((g) => {
        setType(g, font, mine); g.fillStyle = mine.color; g.globalAlpha = alpha; g.textBaseline = 'alphabetic';
        g.fillText('-', hyphenX(l.r.left, g.measureText(l.text).width), l.r.top + metrics(g).asc);
      });
    }
    const box = l.r;
    // (only a letter that prints is drawn: the place is settled here, so a drawing step never meets a letter that has none, such as a soft hyphen the line did not break at)
    if (shown && at) {
      s.ops.push((g) => {
        setType(g, font, mine); g.fillStyle = mine.color; g.globalAlpha = alpha; g.textBaseline = 'alphabetic';
        const caps = mine.fontVariantCaps;
        if (caps && 'fontVariantCaps' in g) Object.assign(g, { fontVariantCaps: caps });
        g.fillText(shown, hyphenX(at.left, at.after ? g.measureText(at.after).width : 0), box.top + metrics(g).asc);
      });
    }
    if (real) s.drawn++;
    if (under) s.ops.push((g) => { g.fillStyle = mine.color; g.globalAlpha = alpha; g.fillRect(box.left, box.bottom - size * 0.12, box.width, Math.max(0.5, size * 0.06)); });
  });
  const lines = new Map<number, DOMRect>();
  for (const l of letters) {
    const key = Math.round(l.r.top / 2), cur = lines.get(key);
    lines.set(key, cur ? new DOMRect(Math.min(cur.left, l.r.left), cur.top, Math.max(cur.right, l.r.right) - Math.min(cur.left, l.r.left), cur.height) : l.r);
  }
  s.lines.push(...lines.values());
}

function underlineOf(el: Element): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const cs = readStyle(e);
    if (cs.textDecorationLine.includes('underline')) return true;
    if (!cs.display.startsWith('inline')) return false;
  }
  return false;
}

/** The last letter's box inside an element, or null. */
function lastLetter(el: Element): DOMRect | null {
  const w = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let last: Text | null = null;
  for (let n = w.nextNode() as Text | null; n; n = w.nextNode() as Text | null) if (/\S/.test(n.data)) last = n;
  if (!last) return null;
  const ls = lettersOf(last).filter((l) => l.text !== '­');
  return ls.length ? ls[ls.length - 1]!.r : null;
}

function positionedParent(el: Element): Element | null {
  for (let e: Element | null = el.parentElement; e; e = e.parentElement) if (readStyle(e).position !== 'static') return e;
  return null;
}

/** A ::before or ::after of an element: its box, its background and its words (the page never gave it a box of its own to read, so it is put where the layout rules put it). */
function pseudoOps(s: Sink, el: HTMLElement, cs: CSSStyleDeclaration, which: '::before' | '::after', alpha: number): void {
  let ps: CSSStyleDeclaration;
  try { ps = readStyle(el, which); } catch { return; }
  if (ps.display === 'none' || !ps.content || ps.content === 'none' || ps.content === 'normal') return;
  const words = contentText(ps.content);
  if (words == null) return;
  const font = fontOf(ps), size = px(ps.fontSize), text = transformed(words, ps.textTransform);
  s.fonts.add(font); s.faces.add(faceKey(font, ps));
  const eb = readBox(el), bl = px(cs.borderLeftWidth), bt = px(cs.borderTopWidth);
  const absolute = ps.position === 'absolute' || ps.position === 'fixed';
  const w0 = ps.width.endsWith('px') ? px(ps.width) : -1, h0 = ps.height.endsWith('px') ? px(ps.height) : -1;
  let left = 0, top = 0;
  const fallback = (g: Draw): number => { setType(g, font, ps); return g.measureText(text).width + px(ps.paddingLeft) + px(ps.paddingRight); };
  const widthOf = (g: Draw): number => (w0 >= 0 ? w0 : fallback(g));
  if (absolute) {
    const host = cs.position !== 'static' ? el : positionedParent(el), cb = host ? readBox(host) : eb, hs = host ? readStyle(host) : cs;
    left = cb.left + px(hs.borderLeftWidth) + px(ps.left) + px(ps.marginLeft);
    top = cb.top + px(hs.borderTopWidth) + px(ps.top) + px(ps.marginTop);
  } else if (which === '::before') {
    left = eb.left + bl + px(cs.paddingLeft) + px(ps.marginLeft);
    top = eb.top + bt + px(cs.paddingTop) + px(ps.marginTop);
  } else {
    const last = lastLetter(el);
    left = (last ? last.right : eb.left + bl + px(cs.paddingLeft)) + px(ps.marginLeft);
    top = last ? last.top : eb.top + bt + px(cs.paddingTop);
    if (ps.display === 'inline-block' && h0 >= 0) {
      s.ops.push((g) => { setType(g, fontOf(cs), cs); top = (last ? last.top : top) + metrics(g).asc - h0 - px(ps.marginBottom); });
    }
  }
  const radii = radiiOf(ps, Math.max(w0, 0), Math.max(h0, 0));
  s.ops.push((g) => {
    g.globalAlpha = alpha;
    const w = widthOf(g);
    const h = h0 >= 0 ? h0 : px(ps.lineHeight) || size * 1.2;
    if (!clear(ps.backgroundColor) && w > 0 && h > 0) { g.fillStyle = ps.backgroundColor; rrPath(g, left, top, w, h, radii); g.fill(); }
    if (!text || size <= 0) return;
    setType(g, font, ps); g.fillStyle = ps.color; g.textBaseline = 'alphabetic';
    const m = metrics(g), lh = px(ps.lineHeight) || m.asc + m.desc;
    g.fillText(text, left + px(ps.paddingLeft), top + px(ps.paddingTop) + (lh - (m.asc + m.desc)) / 2 + m.asc);
  });
}

/** A figure's own SVG as a picture, from a copy that carries the page's style on each element and its fonts inside it. */
function figureImage(s: Sink, svg: Element, box: DOMRect, css: string): { img: HTMLImageElement } | null {
  const doc = svg.ownerDocument, copy = svg.cloneNode(true) as Element;
  const from = [svg, ...svg.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((e, i) => {
    const t = to[i] as (Element & ElementCSSInlineStyle) | undefined;
    if (!t?.style) return;
    const cs = readStyle(e);
    for (const p of SVG_KEEP) { const v = cs.getPropertyValue(p); if (v) t.style.setProperty(p, v); }
    for (const [p, quiet] of SVG_QUIET) { const v = cs.getPropertyValue(p); if (v && v !== quiet) t.style.setProperty(p, v); }
  });
  const families = new Set<string>();
  for (const e of svg.querySelectorAll('text, tspan, textPath')) for (const n of readStyle(e).fontFamily.split(',')) families.add(n);
  const fontCss = fontFaces(css, families);
  copy.setAttribute('xmlns', SVG_NS); copy.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  copy.setAttribute('width', String(box.width)); copy.setAttribute('height', String(box.height));
  (copy as Element & ElementCSSInlineStyle).style.removeProperty('width'); (copy as Element & ElementCSSInlineStyle).style.removeProperty('height');
  if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${px(svg.getAttribute('width') ?? '') || box.width} ${px(svg.getAttribute('height') ?? '') || box.height}`);
  if (fontCss) {
    const st = doc.createElementNS(SVG_NS, 'style');
    st.textContent = fontCss;
    copy.insertBefore(st, copy.firstChild);
  }
  const text = new XMLSerializer().serializeToString(copy);
  const img = doc.createElement('img');
  s.pics.push(img);
  s.imgs.push(new Promise<void>((ok) => {
    img.onload = () => { ok(); };
    img.onerror = () => { s.warnings.push('a figure couldn\u2019t be drawn as a picture'); ok(); };
  }));
  img.src = `data:image/svg+xml;base64,${base64(new TextEncoder().encode(text))}`;
  return { img };
}

const SIDES = [['Top', 0], ['Right', 1], ['Bottom', 2], ['Left', 3]] as const;

function boxOps(s: Sink, el: HTMLElement, cs: CSSStyleDeclaration, box: DOMRect, alpha: number): void {
  const r = radiiOf(cs, box.width, box.height);
  const X = box.left, Y = box.top, W = box.width, H = box.height;
  if (!clear(cs.backgroundColor)) s.ops.push((g) => { g.globalAlpha = alpha; g.fillStyle = cs.backgroundColor; rrPath(g, X, Y, W, H, r); g.fill(); });
  const grad = cs.backgroundImage !== 'none' ? readGradient(cs.backgroundImage) : null;
  if (grad) {
    s.ops.push((g) => {
      g.globalAlpha = alpha;
      const a = (grad.angle * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a), len = Math.abs(W * dx) + Math.abs(H * dy), cx = X + W / 2, cy = Y + H / 2;
      const gr = g.createLinearGradient(cx - (dx * len) / 2, cy - (dy * len) / 2, cx + (dx * len) / 2, cy + (dy * len) / 2);
      for (const st of grad.stops) { try { gr.addColorStop(Math.min(1, Math.max(0, st.at)), st.colour); } catch { /* a colour the canvas cannot read */ } }
      g.fillStyle = gr; rrPath(g, X, Y, W, H, r); g.fill();
    });
  } else if (cs.backgroundImage !== 'none') s.warnings.push(`a background picture on <${el.localName}> is not drawn`);
  const bw = SIDES.map(([n]) => px(cs.getPropertyValue(`border-${n.toLowerCase()}-width`)));
  if (bw.some((v) => v > 0)) {
    s.ops.push((g) => {
      g.globalAlpha = alpha;
      SIDES.forEach(([n, i]) => {
        const w = bw[i]!, st = cs.getPropertyValue(`border-${n.toLowerCase()}-style`), c = cs.getPropertyValue(`border-${n.toLowerCase()}-color`);
        if (w <= 0 || st === 'none' || st === 'hidden' || clear(c)) return;
        g.fillStyle = c;
        const dash = st === 'dashed' || st === 'dotted';
        const run = (i % 2 === 0 ? W : H), step = dash ? w * (st === 'dotted' ? 2 : 4) : run;
        for (let p = 0; p < run; p += step) {
          const len = Math.min(dash ? step / 2 : run, run - p);
          if (i === 0) g.fillRect(X + p, Y, len, w); else if (i === 2) g.fillRect(X + p, Y + H - w, len, w);
          else if (i === 1) g.fillRect(X + W - w, Y + p, w, len); else g.fillRect(X, Y + p, w, len);
        }
      });
    });
  }
}

/** Where a piece of an element's content stands in CSS's paint order: under the element's own words (`neg`, a positioned child with a negative z-index),
 *  with them in the page's order (`flow`: its words and
 *  its boxes that are not positioned), or over them (`pos`, a positioned child or pseudo-element, by z-index, the page's order between equals). Pure. */
export type StackLayer = 'neg' | 'flow' | 'pos';
export function stackLayer(position: string | null | undefined, zIndex: string | null | undefined): { layer: StackLayer; z: number } {
  if (!position || position === 'static') return { layer: 'flow', z: 0 };
  const z = parseInt(zIndex ?? '', 10), n = Number.isFinite(z) ? z : 0;
  return { layer: n < 0 ? 'neg' : 'pos', z: n };
}
export interface StackPiece { layer: StackLayer; z: number; at: number; run(): Iterable<void> | void }
/** The pieces in paint order: the negative ones by z-index, then the flow in the page's order, then the positive ones by z-index (the page's order between equals). Pure. */
export function stackOrder<T extends { layer: StackLayer; z: number; at: number }>(pieces: readonly T[]): T[] {
  const rank = (p: T): number => (p.layer === 'neg' ? 0 : p.layer === 'flow' ? 1 : 2);
  return [...pieces].sort((a, b) => rank(a) - rank(b) || (a.layer === 'flow' ? 0 : a.z - b.z) || a.at - b.at);
}

/** One element child of a block, drawn: a figure as its picture, an image or canvas as it is, anything else as a block of its own. */
function* child(s: Sink, ce: HTMLElement, a: number, fontCss: string, hidden: boolean): Generator<void, void, void> {
  const name = ce.localName;
  if (name === 'svg') { drawFigure(s, ce, a, fontCss, hidden); return; }
  if (name === 'img' || name === 'canvas') {
    const ccs = readStyle(ce), b = readBox(ce);
    if (ccs.display !== 'none' && ccs.visibility !== 'hidden' && b.width > 0) {
      s.figures++; s.figuresDrawn++; s.figBoxes.push(b);
      s.ops.push((g) => { g.globalAlpha = a; try { g.drawImage(ce as HTMLImageElement, b.left, b.top, b.width, b.height); } catch { s.warnings.push(`a <${name}> couldn\u2019t be drawn`); } });
    }
    return;
  }
  yield* walk(s, ce, a, fontCss);
}

/** The sheet walked in paint order, reading each element's style and boxes into drawing steps. A generator: each element is a point where the walk may rest (clock/slice.ts), so a sheet of
 *  three thousand elements is never one long task on the app's main thread (owner, 15 Dec: "the app freezes while the printing is preparing?"). */
function* walk(s: Sink, el: HTMLElement, alpha: number, fontCss: string): Generator<void, void, void> {
  yield;
  const cs = readStyle(el);
  if (cs.display === 'none') return;
  const hidden = cs.visibility === 'hidden' || cs.visibility === 'collapse', a = alpha * (Number.isFinite(parseFloat(cs.opacity)) ? parseFloat(cs.opacity) : 1);
  if (a <= 0) return;
  const box = readBox(el);
  // (an inline element that wraps is painted in each line's piece, not as the one box round all of them)
  if (!hidden) { for (const b of cs.display === 'inline' ? readLineBoxes(el) : [box]) boxOps(s, el, cs, b, a); }
  // (an element that holds its picture in, rounds it or cuts it: what is drawn inside stays inside)
  const clips = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
  if (clips) {
    const r = radiiOf(cs, box.width, box.height);
    s.ops.push((g) => { g.save(); rrPath(g, box.left, box.top, box.width, box.height, r); g.clip(); });
  }
  const fl = firstLetter(el, cs);
  if (fl) s.first.set(fl.node, fl);
  // (painted in the order CSS paints, not the order of the page: a child laid under its parent's words by a negative z-index is drawn first, the words and the in-flow boxes next, and what is
  //  positioned over them last, so a drop cap that stands over a figure is drawn after the figure's paper-white picture, never under it: the missing "P", 15 Dec; stackLayers)
  const pieces: StackPiece[] = [];
  const pseudo = (which: '::before' | '::after', at: number): void => {
    if (hidden) return;
    let ps: CSSStyleDeclaration;
    try { ps = readStyle(el, which); } catch { return; }
    pieces.push({ ...stackLayer(ps.position, ps.zIndex), at, run: () => { pseudoOps(s, el, cs, which, a); } });
  };
  pseudo('::before', -1);
  [...el.childNodes].forEach((c, at) => {
    if (c.nodeType === Node.TEXT_NODE) { pieces.push({ layer: 'flow', z: 0, at, run: () => { if (!hidden) textOps(s, c as Text, el, cs, a); } }); return; }
    if (c.nodeType !== Node.ELEMENT_NODE) return;
    const ce = c as HTMLElement, name = ce.localName;
    if (name === 'style' || name === 'script' || name === 'br') return;
    const ccs = readStyle(ce);
    pieces.push({ ...stackLayer(ccs.position, ccs.zIndex), at, run: () => child(s, ce, a, fontCss, hidden) });
  });
  pseudo('::after', Number.MAX_SAFE_INTEGER);
  for (const piece of stackOrder(pieces)) { const steps = piece.run(); if (steps) yield* steps; }
  if (clips) s.ops.push((g) => { g.restore(); });
}

function drawFigure(s: Sink, svg: Element, alpha: number, fontCss: string, hidden: boolean): void {
  const cs = readStyle(svg), box = readBox(svg);
  if (hidden || cs.display === 'none' || cs.visibility === 'hidden' || box.width <= 0 || box.height <= 0) return;
  const a = alpha * (Number.isFinite(parseFloat(cs.opacity)) ? parseFloat(cs.opacity) : 1);
  s.figures++; s.figBoxes.push(box);
  if (s.pdf && s.native >= 0) {
    let reason = '';
    const d = svgPdf(svg as SVGSVGElement, a, KIT, (w) => { reason = w; });
    if (d) {
      s.native++;
      for (const f of d.fonts) s.fonts.add(f);
      for (const f of d.faces) s.faces.add(f);
      s.imgs.push(...d.imgs); s.pics.push(...d.pics); s.letters += d.letters; s.drawn += d.letters;
      const tagged = d.ops.map((op): Op => (g) => { try { op(g); } catch (e) { s.nativeFailed = true; throw e; } });
      s.ops.push(...tagged, () => { s.figuresDrawn++; });
      return;
    }
    s.asPicture.push(reason);
  }
  const made = figureImage(s, svg, box, fontCss);
  if (!made) return;
  s.ops.push((g) => {
    if (!made.img.naturalWidth) return;
    g.globalAlpha = a;
    g.drawImage(made.img, box.left, box.top, box.width, box.height);
    s.figuresDrawn++;
  });
}

/** The ink share inside a rectangle of a canvas: the fraction of its pixels that are not paper-white. */
function inkIn(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): number {
  const X = Math.max(0, Math.floor(x)), Y = Math.max(0, Math.floor(y)), W = Math.max(1, Math.min(g.canvas.width - X, Math.ceil(w))), H = Math.max(1, Math.min(g.canvas.height - Y, Math.ceil(h)));
  if (X >= g.canvas.width || Y >= g.canvas.height) return 0;
  const d = g.getImageData(X, Y, W, H).data;
  let ink = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i]! < 235 || d[i + 1]! < 235 || d[i + 2]! < 235) ink++;
  return ink / (W * H);
}

/** Text that lies under a figure, in the page's own layout (read back from the same boxes the drawing uses): a fault of the notes' layout, reported so it is not mistaken for the picture's. */
function overlapsOf(s: Sink): string[] {
  const out: string[] = [];
  for (const b of s.figBoxes) {
    let n = 0;
    for (const l of s.lines) {
      const w = Math.min(l.right, b.right) - Math.max(l.left, b.left), h = Math.min(l.bottom, b.bottom) - Math.max(l.top, b.top);
      if (w > 4 && h > l.height * 0.4) n++;
    }
    if (n) out.push(`${n} line${n === 1 ? '' : 's'} of words lie under a figure at x ${Math.round(b.left)}, y ${Math.round(b.top)}, ${Math.round(b.width)} x ${Math.round(b.height)} px`);
  }
  return out;
}

/** The painter's type helpers, lent to the figure painter so a figure's words are set as the sheet's are. */
const KIT: TypeKit = { fontOf, faceKey, setType, metrics, transformed };

const newSink = (pdf = false): Sink => ({
  pdf, native: 0, asPicture: [], nativeFailed: false,
  first: new Map(), ops: [], fonts: new Set(), faces: new Set(), text: [], imgs: [], pics: [], letters: 0, drawn: 0, figures: 0, figuresDrawn: 0, warnings: [], lines: [], figBoxes: [],
});

/** The figures' pictures of a drawn sheet let go: their pixels are in the drawing now, and a picture kept holds its decoded image until the page's garbage collector happens to run. */
function letGo(s: Sink): void { for (const im of s.pics) im.removeAttribute('src'); s.pics.length = 0; }

/** A sheet drawn on a canvas of its own document from the layout the page already has, and checked against that layout. `fontCss` is the page's @font-face text with the files inlined.
 *  Never lays anything out: it only reads boxes and styles. The canvas is returned either way, with a report that says whether the picture may be written. */
export async function paintSheet(sheet: HTMLElement, o: { scale: number; fontCss: string; turn?: Turn }): Promise<{ canvas: HTMLCanvasElement; report: PaintReport }> {
  const doc = sheet.ownerDocument, root = readBox(sheet), k = o.scale, turn = o.turn ?? turns();
  const s = newSink();
  await inTurns(walk(s, sheet, 1, o.fontCss), turn);
  const cv = doc.createElement('canvas');
  cv.width = Math.round(root.width * k); cv.height = Math.round(root.height * k);
  const g = cv.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('no canvas to draw the sheet on');
  // (every font the sheet's words use is loaded before a letter is drawn, so no word is drawn in a stand-in face)
  const sample = [...new Set(s.text.join(''))].join('').slice(0, 3000);
  const missing: string[] = [];
  for (const font of s.fonts) {
    try { await doc.fonts.load(font, sample || 'Aa'); } catch { /* checked below */ }
    if (!doc.fonts.check(font, sample || 'Aa')) missing.push(font);
  }
  await Promise.all(s.imgs);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  // (everything is drawn in the page's own CSS px: the sheet's corner is the canvas's, and one CSS px is `scale` canvas pixels)
  g.setTransform(k, 0, 0, k, -root.left * k, -root.top * k);
  for (const op of s.ops) {
    // (a rest leaves the canvas's transform and alpha as they are: nothing else draws on this canvas)
    if (turn.due()) await turn.rest();
    try { op(g); } catch (e) { s.warnings.push(`a drawing step failed: ${String((e as Error)?.message ?? e).slice(0, 80)}`); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  letGo(s);
  const reasons: string[] = [];
  if (s.letters && s.drawn / s.letters < 0.98) reasons.push(`only ${s.drawn} of ${s.letters} letters of the page were found a box to be drawn in`);
  if (s.figuresDrawn < s.figures) reasons.push(`${s.figures - s.figuresDrawn} of ${s.figures} figures couldn\u2019t be drawn`);
  if (missing.length) reasons.push(`the page's fonts were not loaded for ${missing.slice(0, 2).join('; ')}`);
  // (the check against the page's own lines of words: each line the layout holds has ink where it lies)
  const pick = s.lines.filter((l) => l.width > 6 && l.height > 4);
  const stride = Math.max(1, Math.floor(pick.length / 60));
  let tested = 0, inked = 0;
  for (let i = 0; i < pick.length; i += stride) {
    const l = pick[i]!;
    tested++;
    if (inkIn(g, (l.left - root.left) * k, (l.top - root.top) * k, l.width * k, l.height * k) > 0.005) inked++;
  }
  if (tested >= 3 && inked / tested < 0.9) reasons.push(`${tested - inked} of ${tested} lines of words checked have no ink where the page lays them`);
  const warnings = [...new Set([...s.warnings, ...overlapsOf(s)])];
  return { canvas: cv, report: { ok: !reasons.length, reasons, warnings, letters: s.letters, drawn: s.drawn, lines: tested, inked, figures: s.figures, figuresDrawn: s.figuresDrawn } };
}

/** A sheet drawn as one page of a PDF, from the layout the page already has (never laid out again): every letter is set as text in the PDF's own font at the box the layout gave it, every box,
 *  rule and gradient is a shape, every figure a picture (`raster` reads one as pixels). Checked against that layout like the canvas drawing: a page with letters missing is refused, not written. */
type Raster = (img: CanvasImageSource, w: number, h: number) => Pixels | null;
export async function paintSheetPdf(
  sheet: HTMLElement, o: { fonts: PdfFonts; fontCss: string; raster: Raster; turn?: Turn; asPictures?: boolean },
): Promise<{ draw: PdfDraw; report: PaintReport }> {
  const root = readBox(sheet), s = newSink(true), turn = o.turn ?? turns();
  // (every figure as a picture, as before: the second try of a sheet whose figure drawn as what it is threw)
  if (o.asPictures) s.native = -1;
  await inTurns(walk(s, sheet, 1, o.fontCss), turn);
  await o.fonts.prepare(s.faces);
  await Promise.all(s.imgs);
  const draw = new PdfDraw(o.fonts, { left: root.left, top: root.top, width: root.width, height: root.height }, o.raster);
  // (the paper, then everything the layout put on it, in the order the painter walked the page)
  // lint-ok raw-colour: the paper under the sheet is white whatever the app's look, as the printed page is (PAPER_VARS --paper)
  draw.fillStyle = 'rgb(255, 255, 255)'; draw.fillRect(root.left, root.top, root.width, root.height);
  let failed = 0;
  for (const op of s.ops) {
    if (turn.due()) await turn.rest();
    try { op(draw); } catch (e) { failed++; s.warnings.push(`a drawing step failed: ${String((e as Error)?.message ?? e).slice(0, 80)}`); }
  }
  letGo(s);
  const reasons: string[] = [];
  if (s.letters && s.drawn / s.letters < PDF_LETTERS_FOUND) reasons.push(`only ${s.drawn} of ${s.letters} letters of the page were found a box to be drawn in`);
  if (s.figuresDrawn < s.figures) reasons.push(`${s.figures - s.figuresDrawn} of ${s.figures} figures couldn\u2019t be drawn`);
  // (a step that threw left its letters or figure out of the page, and a page with something left out is not written: the reader would find the letters missing)
  if (failed) {
    reasons.push(`${failed} drawing step${failed === 1 ? '' : 's'} failed (${s.warnings.find((w) => w.startsWith('a drawing step failed')) ?? ''})`);
  }
  if (draw.letters && draw.lost / draw.letters > PDF_LETTERS_LOST) {
    reasons.push(`${draw.lost} of ${draw.letters} letters have no glyph in the PDF's fonts (${[...o.fonts.missing.keys()].slice(0, 8).join(' ')})`);
  }
  const warnings = [...new Set([...s.warnings, ...overlapsOf(s), ...draw.warnings])];
  const report: PaintReport = {
    ok: !reasons.length, reasons, warnings, letters: s.letters, drawn: s.drawn, lines: 0, inked: 0, figures: s.figures, figuresDrawn: s.figuresDrawn, lost: draw.lost, failed,
    native: Math.max(0, s.native), asPicture: s.asPicture, nativeFailed: s.nativeFailed,
  };
  return { draw, report };
}
