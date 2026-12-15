// The fonts of the notes' PDF (notes-pdf.ts): which static file stands for a piece of CSS type, which glyph a character is, and the font objects of the PDF itself.
// The app's own faces are variable woff2 files a PDF cannot carry, so public/fonts/pdf/ holds static instances of them (scripts/gen-pdf-fonts.py): Inter at four weights, the display face
// at the weights and optical sizes the notes use, the mono face, and the arrows and signs of Inter's symbols file. Each file is embedded whole as a CID TrueType font with a
// ToUnicode table, so the text of the PDF is real text: it can be selected, searched and copied.
import type { PdfFile } from './pdf-file.ts';
import { DISPLAY_FAMILY, DISPLAY_GREEK_ADJUST } from '../type-faces.ts';

/** What a font's JSON beside its file says (scripts/gen-pdf-fonts.py). */
export interface FontData {
  upem: number; asc: number; desc: number; bbox: [number, number, number, number];
  cmap: Record<string, number>; feat: Record<string, Record<string, number>>; adv: number[];
}
/** Where the font files are read from: the page fetches them, node's tests read the folder. */
export interface FontFiles { data(id: string): Promise<FontData>; file(id: string): Promise<Uint8Array> }

/** The type a piece of text is set in, as the page's styles give it. */
export interface Type { family: string; weight: number; size: number; italic: boolean; opsz: number | null; features: readonly string[] }
/** One face of a type's fallback chain: the font file, and how much its size is adjusted (the display face is drawn at 93%, type-faces.ts). */
export interface Link { id: string; adj: number }

const nearest = (v: number, of: readonly number[], log = false): number => of.reduce((a, b) => (Math.abs((log ? Math.log(b / v) : b - v)) < Math.abs((log ? Math.log(a / v) : a - v)) ? b : a));
const INTER_W = [400, 500, 600, 700] as const, DISPLAY_OPSZ = [10, 12, 24, 72] as const;
/** The display face's size-adjust in the notes' @font-face (type-faces.ts DISPLAY_SIZE_ADJUST), and the symbols' beside it. */
export const DISPLAY_ADJUST = 0.93;

/** The files that stand for `t`, first choice first: the display face for the display face, the mono face for the mono face, STIX Two Math for an equation,
 *  Inter for everything else; each followed by the faces
 *  the page falls to for a
 *  character it lacks (the arrows and signs, then Inter for the Greek the display face does not carry). Pure. */
export function chainOf(t: Type): Link[] {
  const fam = t.family.split(',')[0]!.replace(/["']/g, '').trim().toLowerCase();
  const inter = (adj: number): Link => {
    const w = nearest(t.weight, INTER_W), big = w === 600 && (t.opsz ?? t.size) >= 22;
    return { id: `inter-${w}-${big ? 32 : 14}`, adj };
  };
  const symbols = (adj: number): Link => ({ id: `symbols-${t.weight >= 600 ? 600 : 400}-14`, adj });
  if (fam === DISPLAY_FAMILY.toLowerCase()) {
    const w = t.weight >= 550 ? 600 : 400, o = nearest(Math.max(9, t.opsz ?? t.size), DISPLAY_OPSZ, true);
    return [{ id: `display-${w}-${o}`, adj: DISPLAY_ADJUST }, symbols(DISPLAY_ADJUST), inter(1)];
  }
  // (an equation's letters: the one maths exception, STIX Two Math, cut down to what an equation uses; the faces after it are the page's own fall-back for a character it lacks)
  if (fam === 'stix two math' || fam === 'cambria math') return [{ id: 'math-400', adj: 1 }, inter(1), symbols(1)];
  if (fam.includes('jetbrains') || fam === 'monospace' || fam === 'ui-monospace') return [{ id: 'mono-500', adj: 1 }, inter(1), symbols(1)];
  return [inter(1), symbols(1)];
}

/** The type a CSS font string and its variation and feature settings name: `italic 600 13.3px Inter, system-ui`. Null when the string is not one the painter writes. Pure. */
export function typeOf(font: string, variation = '', features = ''): Type | null {
  const m = /^(?:(italic|oblique)\s+)?(\d{3}|normal|bold)\s+([\d.]+)px\s+(.+)$/.exec(font.trim());
  if (!m) return null;
  const weight = m[2] === 'normal' ? 400 : m[2] === 'bold' ? 700 : Number(m[2]);
  const o = /["']?opsz["']?\s+([\d.]+)/.exec(variation);
  const feats = new Set<string>();
  for (const t of /\btabular-nums\b/.test(features) ? ['tnum'] : []) feats.add(t);
  for (const x of features.matchAll(/["']([a-z0-9]{4})["'](?:\s+(\d+|on))?/g)) if (x[2] !== '0') feats.add(x[1]!);
  return { family: m[4]!, weight, size: Number(m[3]), italic: !!m[1], opsz: o ? Number(o[1]) : null, features: [...feats] };
}

/** A glyph found for a character: which face, which glyph, its advance in font units, and the face's size-adjust; `slant` when it stands for an italic letter the faces do not have. */
export interface Found { link: Link; gid: number; adv: number; slant: boolean }

/** A character none of the app's faces carries (the browser sets it from a system font), as the nearest the PDF's faces have: the dot operator as the middle dot, a mathematical italic letter
 *  as the letter, slanted. Null for any other. Pure. */
export function substitute(cp: number): { cp: number; slant: boolean } | null {
  if (cp === 0x22c5) return { cp: 0xb7, slant: false };
  // (the hyphen and the no-break hyphen, which the page's type pass sets to hold "HRS‑AKI" on one line (notes-type.ts glue), are the hyphen-minus glyph in the app's faces, as the browser draws them;
  // 15 Dec 2026: with no glyph for U+2011 every sheet that held one was refused and 8 of the 43 talks made no PDF)
  if (cp === 0x2010 || cp === 0x2011) return { cp: 0x2d, slant: false };
  if (cp === 0x210e) return { cp: 0x68, slant: true };
  if (cp >= 0x1d434 && cp <= 0x1d467) { const i = cp - 0x1d434; return { cp: i < 26 ? 65 + i : 97 + (i - 26), slant: true }; }
  return null;
}

/** The size-adjust a character is drawn at when the display face's chain finds it in Inter: Inter's Greek stands in for the display face's,
 *  as the page's @font-face rules draw it (fonts.css, handout.ts):
 *  the lowercase at DISPLAY_GREEK_ADJUST (its x-height on the serif's), the capitals at the display face's own size-adjust. Any other character of the link keeps the link's. Pure. */
export function greekAdjust(chain: readonly Link[], link: Link, cp: number): number {
  if (!chain[0]!.id.startsWith('display') || !link.id.startsWith('inter') || cp < 0x370 || cp > 0x3ff) return link.adj;
  const caps = cp === 0x386 || (cp >= 0x388 && cp <= 0x38a) || cp === 0x38c || cp === 0x38e || cp === 0x38f || (cp >= 0x391 && cp <= 0x3a1) || (cp >= 0x3a3 && cp <= 0x3ab);
  return caps ? DISPLAY_ADJUST : DISPLAY_GREEK_ADJUST;
}

/** The fonts of one PDF: loads the files a page's type needs, finds glyphs, remembers which glyphs were used and writes the font objects once every page is drawn. */
export class PdfFonts {
  private data = new Map<string, FontData>();
  private chains = new Map<string, Link[]>();
  private used = new Map<string, Map<number, number>>();
  private objs = new Map<string, number>();
  private names = new Map<string, string>();
  /** characters no face had a glyph for, for the report */
  readonly missing = new Map<string, number>();
  private files: FontFiles;
  private pdf: PdfFile;
  constructor(files: FontFiles, pdf: PdfFile) { this.files = files; this.pdf = pdf; }

  /** The key a type is looked up by once it is prepared. */
  static key(font: string, variation: string, features: string): string { return `${font}\u0001${variation}\u0001${features}`; }
  /** Reads the files the types (as keys) need, before any sheet is drawn; the drawing itself is sync. */
  async prepare(keys: Iterable<string>): Promise<void> {
    const need = new Set<string>();
    for (const k of keys) {
      if (this.chains.has(k)) continue;
      const [font = '', variation = '', features = ''] = k.split('\u0001'), t = typeOf(font, variation, features);
      const chain = chainOf(t ?? { family: 'Inter', weight: 400, size: 12, italic: false, opsz: null, features: [] });
      this.chains.set(k, chain);
      for (const l of chain) need.add(l.id);
    }
    await Promise.all([...need].filter((id) => !this.data.has(id)).map(async (id) => { this.data.set(id, await this.files.data(id)); }));
  }
  chain(key: string): Link[] | null { return this.chains.get(key) ?? null; }
  face(id: string): FontData { const d = this.data.get(id); if (!d) throw new Error(`font ${id} was not prepared`); return d; }

  /** The glyph for a character in a chain, with the type's features applied (tabular figures: a figure's own wider-set glyph); null when no face has one. */
  find(chain: readonly Link[], cp: number, features: readonly string[], slant = false): Found | null {
    for (const link of chain) {
      const d = this.face(link.id), c = String(cp);
      let gid = d.cmap[c];
      if (gid == null) continue;
      for (const f of features) { const g = d.feat[f]?.[c]; if (g != null) gid = g; }
      const adj = greekAdjust(chain, link, cp);
      let u = this.used.get(link.id);
      if (!u) { u = new Map(); this.used.set(link.id, u); }
      u.set(gid, cp);
      return { link: adj === link.adj ? link : { id: link.id, adj }, gid, adv: d.adv[gid] ?? 0, slant };
    }
    const sub = slant ? null : substitute(cp);
    if (sub) return this.find(chain, sub.cp, features, sub.slant);
    const ch = String.fromCodePoint(cp);
    this.missing.set(ch, (this.missing.get(ch) ?? 0) + 1);
    return null;
  }

  /** The resource name of a font (F1, F2, …) and its object number, made when first used. */
  resource(id: string): { name: string; obj: number } {
    let obj = this.objs.get(id);
    if (obj == null) { obj = this.pdf.reserve(); this.objs.set(id, obj); this.names.set(id, `F${this.objs.size}`); }
    return { name: this.names.get(id)!, obj };
  }

  /** Writes every used font: the file whole, its descriptor, the widths of the glyphs used and the table that says which character each glyph is. */
  async embed(): Promise<void> {
    for (const [id, obj] of this.objs) {
      const d = this.face(id), gids = [...(this.used.get(id) ?? new Map<number, number>())].sort((a, b) => a[0] - b[0]);
      const file = await this.files.file(id), k = 1000 / d.upem, base = id.replace(/[^A-Za-z0-9-]/g, '');
      const ff = await this.pdf.addPacked(`/Length1 ${file.length}`, file);
      const desc = this.pdf.add(`<< /Type /FontDescriptor /FontName /${base} /Flags 4 /FontBBox [${d.bbox.map((v) => Math.round(v * k)).join(' ')}] /ItalicAngle 0 `
        + `/Ascent ${Math.round(d.asc * k)} /Descent ${-Math.round(d.desc * k)} /CapHeight ${Math.round(d.asc * k * 0.7)} /StemV 80 /FontFile2 ${ff} 0 R >>`);
      const widths = gids.map(([g]) => `${g} [${Math.round((d.adv[g] ?? 0) * k)}]`).join(' ');
      const cid = this.pdf.add(`<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${base} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> `
        + `/FontDescriptor ${desc} 0 R /DW 0 /W [${widths}] /CIDToGIDMap /Identity >>`);
      const uni = await this.pdf.addPacked('', toUnicode(gids));
      this.pdf.write(obj, `<< /Type /Font /Subtype /Type0 /BaseFont /${base} /Encoding /Identity-H /DescendantFonts [${cid} 0 R] /ToUnicode ${uni} 0 R >>`);
    }
  }
}

const hexcp = (cp: number): string => {
  if (cp <= 0xffff) return cp.toString(16).padStart(4, '0').toUpperCase();
  const v = cp - 0x10000;
  return (0xd800 + (v >> 10)).toString(16).toUpperCase() + (0xdc00 + (v & 0x3ff)).toString(16).toUpperCase();
};
/** The ToUnicode table of a font's used glyphs: what makes selecting, searching and copying the PDF's text give the characters, not glyph numbers. Pure. */
export function toUnicode(gids: readonly (readonly [number, number])[]): Uint8Array {
  let s = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
    + '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n'
    + '1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  for (let i = 0; i < gids.length; i += 100) {
    const part = gids.slice(i, i + 100);
    s += `${part.length} beginbfchar\n${part.map(([g, cp]) => `<${g.toString(16).padStart(4, '0').toUpperCase()}> <${hexcp(cp)}>`).join('\n')}\nendbfchar\n`;
  }
  s += 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
  return new TextEncoder().encode(s);
}
