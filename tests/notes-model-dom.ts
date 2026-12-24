// A model of a real talk's printed notes in node, with no browser (the layout lane, 15 Dec 2026): every talk's notes page as handout.ts writes it, its figures and charts as stand-ins of
// their real shapes, read into the fake document of tests/notes-wrap-dom.ts, where each box is as tall as its words are at the width it is set at (letters a line by the type it is set in,
// lines by its leading), a figure as tall as its shape at its width, and a sheet's columns hold what its bands leave. Then the sheets are laid by the app's own page maker (notes-pages.ts
// paginate) on Letter, and each sheet's blank is measured: columns short of their region, paper beside a figure its words did not reach, air beside a
// figure set narrower than its column, paper under the last row. The numbers are the model's, not a printed page's: type is measured by its letters' average width, not shaped.
import { Doc, El } from './notes-wrap-dom.ts';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { stampState } from '../src/ui/deck/figures/states.ts';
import { tagPanel } from '../src/ui/deck/figures/group.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { isExaggerated } from '../src/decks/exaggerated.ts';
import { paginate, sheetBox, type Box } from '../src/ui/deck/notes-pages.ts';
import type { SheetsOf } from '../src/ui/deck/notes-lay-base.ts';
import { sheetBlank } from '../src/ui/deck/notes-blank.ts';
import { AIR_MM, colOf, roomOf } from '../src/ui/deck/notes-wrap.ts';
import { CAPTION_GAP_MM, LINE_MM } from '../src/ui/deck/notes-type.ts';
import { ROWS } from '../src/ui/deck/figures/wrap.ts';
import { PRINT_CHART_W, STRETCH, STRETCH_MAX_RATIO, TIME_AXIS_KINDS } from '../src/ui/deck/chart-widths.ts';
import type { Deck } from '../src/decks/schema.ts';
import type { Fp } from '../src/ui/talk/slide-states.ts';

// The model reads no baked file from public/, so a plan is the same on every machine (a talk's summary table came only where its bake was on disk).
process.env.PPS_NO_BAKED = '1';

export const PX = 96 / 25.4;
const PT = 25.4 / 72;
/** Every talk the notes print. */
export const TALKS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
/** The sheet judged: Letter, the notes' only paper. */
export const PAPERS = { letter: sheetBox() } as const;
export type PaperName = keyof typeof PAPERS;

// ---------- reading the page's markup into the fake document ----------
const VOID = new Set(['br', 'img', 'meta', 'link', 'input', 'hr', 'col', 'source', 'wbr', 'area', 'base', 'embed', 'param', 'track']);
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '­', thinsp: ' ', minus: '−', times: '×', middot: '·' };
const code = (k: string): string => String.fromCodePoint(k[1] === 'x' || k[1] === 'X' ? parseInt(k.slice(2), 16) : Number(k.slice(1)));
const decode = (t: string): string => t.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, k: string) => (k[0] === '#' ? code(k) : ENT[k] ?? m));
/** Reads markup into the fake document: elements, their attributes, classes and inline style (each declaration a style value), their words; comments and style and script left out. */
export function parse(doc: Doc, html: string): El {
  const root = doc.createElement('div');
  const stack: El[] = [root];
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*(\/?)>|([^<]+)/gi;
  let skip: string | null = null;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    const top = stack.at(-1)!;
    if (m[5] != null) { if (!skip) top.text += decode(m[5]); continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (skip) { if (m[1] && tag === skip) skip = null; continue; }
    if (m[1]) {
      const at = stack.map((e) => e.tagName).lastIndexOf(tag);
      if (at > 0) stack.length = at;
      continue;
    }
    if (tag === 'style' || tag === 'script' || tag === 'title') { skip = tag; continue; }
    const e = doc.createElement(tag);
    for (const a of (m[3] ?? '').matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
      const k = a[1]!, v = decode(a[2] ?? a[3] ?? a[4] ?? '');
      if (k === 'class') e.className = v.trim().replace(/\s+/g, ' ');
      else if (k === 'style') for (const d of v.split(';')) { const i = d.indexOf(':'); if (i > 0) e.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); }
      else e.setAttribute(k, v);
    }
    top.append(e);
    if (!VOID.has(tag) && !m[4]) stack.push(e);
  }
  return root;
}
/** The words a paragraph says, as one text: its inline markup let go (a paragraph is cut between sentences or words, notes-pages.ts split, which sets its text). Never a caption's
 *  number or name, which the page numbers and reads. */
const KEEP = ['fk-no', 'tk-no', 'fk-name', 'fk-same', 'fk-title', 'hn'];
function flatten(e: El): void {
  const inline = (x: El): boolean => INLINE.has(x.tagName) && !KEEP.some((k) => x.classList.contains(k)) && x.children.every(inline);
  if (e.tagName === 'p' && e.children.length && e.children.every(inline)) { e.textContent = e.textContent; return; }
  for (const k of e.children) flatten(k);
}
const INLINE = new Set(['b', 'i', 'em', 'strong', 'span', 'a', 'sub', 'sup', 'br', 'small', 'abbr', 'code', 's', 'u', 'mark', 'time', 'q', 'cite', 'var', 'wbr']);
const find = (e: El, id: string): El | null => (e.getAttribute('id') === id ? e : e.children.reduce<El | null>((a, k) => a ?? find(k, id), null));

// ---------- the type and the boxes ----------
/** A box's letters (mm of advance each, the face's average with its spaces) and its leading (mm), by what it is (handout.ts paper and SHEETS, notes-type.ts). */
interface Face { cw: number; lead: number }
const face = (size: number, lead: number, em = 0.5): Face => ({ cw: em * size * PT, lead: lead * PT });
const BODY = face(9.3, 13.2, 0.49), SMALL = face(9, 12.6, 0.53), NOTE = face(8, 10.4, 0.5), FINE = face(7.6, 10.2, 0.5), CAPS = face(6.8, 8.2, 0.68);
const has = (e: El, c: string): boolean => e.hasClass(c);
const within = (e: El, c: string): boolean => { for (let x: El | null = e; x; x = x.parentElement) if (has(x, c)) return true; return false; };
function faceOf(e: El): Face {
  const t = e.tagName;
  if (t === 'h1') return face(58, 60.3, 0.52);
  if (t === 'h2') return within(e, 'check') ? face(20, 22.4, 0.53) : face(19, 21.3, 0.53);
  if (has(e, 'sum')) return face(13.3, 17.4, 0.47);
  if (['eyebrow', 'meta', 'kick', 'lbl', 'from'].some((c) => has(e, c))) return CAPS;
  if (has(e, 'by')) return face(8, 10.6);
  if (within(e, 'line-say')) return face(10.6, 15.4, 0.53);
  if (within(e, 'fig-key') || within(e, 'pic-cap') || has(e, 'pic-name') || t === 'caption') return NOTE;
  if (has(e, 'src') || has(e, 'colophon') || has(e, 'foot')) return FINE;
  if (within(e, 'check')) { const k = endOf(e).e; return has(e, 'q') ? face(9.8 * k, 13 * k, 0.55) : face(9.3 * k, 13.2 * k, 0.49); }
  if (within(e, 'ask')) return has(e, 'q') ? SMALL : face(9, 12.6, 0.49);
  if (within(e, 'screen') || within(e, 'rail')) return t === 'td' || t === 'th' ? NOTE : SMALL;
  if (within(e, 'aims')) return face(9.3, 12.6, 0.49);
  if (t === 'td' || t === 'th') return NOTE;
  if (within(e, 'say')) return BODY;
  return face(8.8, 12.5);
}
const L = (13.2 * PT), H = L / 2, T = L / 4;
/** The review's type is one size (e is 1); the air between its questions is --g on its sheet (notes-end.ts fitEnd). */
const endOf = (e: El): { e: number; g: number } => { const sh = e.closest('.sheet'); return { e: 1, g: Number(sh?.vars['--g']) || 1 }; };
/** A box's air (mm): its margins over and under it, its padding at its left, over and under it (its margins are outside its own height, as offsetHeight reads it; its padding inside). */
type Air = [number, number, number, number, number];
const airs = new WeakMap<El, { v: number; a: Air }>();
/** airOf, kept while the document does not change. */
function airOf(e: El): Air {
  const v = e.ownerDocument.version, k = airs.get(e);
  if (k && k.v === v) return k.a;
  const a = airNow(e);
  airs.set(e, { v, a });
  return a;
}
/** A figure or a chart that prints its caption in its column (not a plate's own figure). */
const captioned = (x: El | undefined): boolean => !!x && x.tagName === 'figure' && (has(x, 'fig') || has(x, 'pic')) && !(x.parentElement && has(x.parentElement, 'plate-body'));
/** handout.ts SHEETS, L2: whatever follows a caption in a block starts CAPTION_GAP_MM under it (its margin; its padding as before). */
function airNow(e: El): Air {
  const a = airBase(e), p = e.parentElement, prev = p ? p.children[p.children.indexOf(e) - 1] : undefined;
  const ends = (x: El | undefined): boolean => captioned(x) || (!!x && (has(x, 'top') || has(x, 'screen')) && captioned(x.children.at(-1)));
  const inBlock = !!p && within(p, 'slide') && ends(prev);
  const underBlock = !!p && has(p, 'col') && has(e, 'cont') && !!prev && has(prev, 'slide') && ends(prev.children.at(-1));
  const b: Air = inBlock || underBlock ? [CAPTION_GAP_MM, a[1], a[2], a[3], a[4]] : a;
  // (a block's first child's top margin collapses with its parent's, as in a browser, where the parent has no padding or rule above it: the two print as the larger, not their sum)
  if (p && !prev && COLLAPSE.some((c) => has(p, c)) && airOf(p)[3] === 0 && !has(p, 'ask') && !has(p, 'case')) return [Math.max(0, b[0] - airOf(p)[0]), b[1], b[2], b[3], b[4]];
  return b;
}
/** Boxes in the flow whose first child's top margin collapses through them (block boxes; never a column, a flex or grid box, or one with padding or a rule at its top). */
const COLLAPSE = ['screen', 'top', 'say', 'slide', 'check', 'rd'];
function airBase(e: El): Air {
  const t = e.tagName, p = e.parentElement, cont = has(e, 'cont'), prev = p ? p.children[p.children.indexOf(e) - 1] : undefined;
  const inPlate = !!p && has(p, 'plate-text'), first = inPlate && (!prev || has(prev, 'plate-sp'));
  const m = (top: number, bottom = 0): Air => [top, bottom, 0, 0, 0];
  if (t === 'section' && has(e, 'slide')) return has(e, 'plate') ? [0, 0, 0, LINE_MM, 0] : [0, 0, 0, cont ? 0 : L, has(e, 'open') ? 0 : H];
  if (t === 'section' && has(e, 'check')) return [0, 0, 0, cont ? 0 : Math.max(CAPTION_GAP_MM, 4.4 * endOf(e).e), 0];
  if (has(e, 'say')) return m(cont || inPlate ? 0 : L);
  if (has(e, 'ask')) return [first || cont ? 0 : inPlate ? 3 : L, 0, 5, cont ? 0 : H, 0];
  if (has(e, 'src')) return m(H);
  if (has(e, 'screen')) return m(first ? 0 : cont ? T : L);
  if (has(e, 'case')) return [0, 0, 0, H, H];
  if (t === 'figure' && has(e, 'pic')) return m(first ? 0 : prev && t === prev.tagName && has(prev, 'pic') ? 1.6 : L);
  if (t === 'figure' && has(e, 'fig')) return m(p && has(p, 'plate-body') ? 0 : 2.2);
  if (has(e, 'fig-key') || has(e, 'pic-cap')) return m(has(e, 'fig-scale') ? 1 : H);
  if (has(e, 'line-say')) return m(p && has(p, 'plate-head') ? 3 : H);
  if (has(e, 'kick') || has(e, 'lbl')) return m(0, H);
  if (has(e, 'eqs')) return m(L);
  if (t === 'li' && within(e, 'check')) {
    const { e: k, g } = endOf(e);
    return [0, 0, 8.6 * k, has(e, 'cont') ? 0 : p && p.parentElement && has(p.parentElement, 'qhead') ? 1.6 * k : 3.2 * k * g, 3 * k * g];
  }
  if (t === 'ol' && within(e, 'check')) return m(cont ? 0 : H);
  if (has(e, 'plate-body')) return m(3.1, 3.1);
  if (has(e, 'rail')) return [5, 0, 0, 3, 0];
  if (has(e, 'aims')) return [p && has(p, 'plate-band') ? 3 : 0, 0, 0, 4, 0];
  if (has(e, 'colophon')) return [4, 0, 0, 2, 0];
  if (t === 'p' && p && has(p, 'screen') && prev) return m(T);
  return m(0);
}
const mmOf = (v: string | undefined, col: number): number | null => {
  if (!v) return null;
  const m = /^([\d.]+)mm$/.exec(v);
  if (m) return Number(m[1]);
  const c = /calc\(var\(--col\)\s*\*\s*([\d.]+)\)/.exec(v);
  return c ? col * Number(c[1]) : null;
};
const vbOf = (e: El): [number, number] | null => {
  const v = (e.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  return v.length === 4 && v[2]! > 0 && v[3]! > 0 ? [v[2]!, v[3]!] : null;
};

/** The model: what each box measures, laid on a sheet of `box`. Heights, widths and tops in px, as a browser gives them. */
export function modelOf(box: Box, doc: Doc): NonNullable<Doc['model']> {
  const page = roomOf(box), col = colOf(page.w);
  // (what was measured, kept while the document does not change)
  let at = -1;
  const hs = new Map<El, number>(), ws = new Map<El, number>();
  const fresh = (): void => { if (doc.version !== at) { at = doc.version; hs.clear(); ws.clear(); } };
  const widthMm = (e: El): number => { fresh(); let v = ws.get(e); if (v == null) { v = widthOf(e); ws.set(e, v); } return v; };
  const heightMm = (e: El): number => { fresh(); let v = hs.get(e); if (v == null) { v = heightOf(e); hs.set(e, v); } return v; };
  const widthOf = (e: El): number => {
    const own = mmOf(e.vars.width, col);
    if (own != null) return own;
    const p = e.parentElement;
    if (has(e, 'col')) return col;
    if (has(e, 'sheet') || has(e, 'band') || has(e, 'cols') || has(e, 'plate-body')) return page.w;
    if (!p) return col;
    if (has(e, 'plate-text')) return page.w - (Number(e.children.find((k) => has(k, 'plate-sp'))?.getAttribute('data-w')) || 0);
    if (has(e, 'fig') && has(p, 'plate-body')) return parseFloat(p.vars['--fw'] ?? '') || page.w;
    if (has(e, 'fig-pic') && p.getAttribute('data-bleed-side')) return widthMm(p) + (parseFloat(p.vars['--bl'] ?? '') || 0);
    const pw = widthMm(p) - airOf(p)[2];
    if (e.tagName === 'figure' && has(e, 'wide') && within(e, 'wide-band')) return Math.min(page.w, (Number(e.vars['--wide']) || 880) * 0.2646);
    if (e.tagName === 'figure' && has(e, 'pic') && has(p, 'plate-text')) return Math.min(pw, col);
    return pw;
  };
  const heightOf = (e: El): number => {
    if (has(e, 'plate-sp') || has(e, 'sheet-head') || has(e, 'sheet-foot')) return 0;
    const [, , , mt, mb] = airOf(e), t = e.tagName;
    // (a child's margins count in its parent's height, never in its own)
    const sum = (ks: El[]): number => ks.reduce((a, c) => { const x = airOf(c); return a + x[0] + heightMm(c) + x[1]; }, 0);
    if (t === 'svg') { const vb = vbOf(e); return vb ? (widthMm(e) * vb[1]) / vb[0] : 0; }
    if (has(e, 'cols') && e.parentElement) return Math.max(e.clientHeight / PX, ...e.children.map(heightMm));
    if (has(e, 'plate-body')) {
      const fh = parseFloat(e.vars['--fh'] ?? '0') || 0;
      return mt + mb + Math.max(fh, sum(e.children.filter((c) => !has(c, 'fig'))));
    }
    if (t === 'figure' && has(e, 'group')) {
      const ar = Number(e.getAttribute('data-aspect')) || 1.5, inCol = within(e, 'col');
      const grid = (widthMm(e) / ar) * (inCol ? 1.5 : 1);
      return mt + mb + grid + sum(e.children.filter((c) => !has(c, 'gp-grid')));
    }
    if (t === 'tr') {
      const cells = e.children, w = widthMm(e) / Math.max(1, cells.length), f = faceOf(cells[0] ?? e);
      return 1.2 + f.lead * Math.max(1, ...cells.map((c) => Math.ceil(((c.textContent.length || 1) * f.cw) / Math.max(8, w - 2))));
    }
    const text = !e.children.length || e.children.every((c) => INLINE.has(c.tagName));
    if (text && t !== 'div' && t !== 'section' && t !== 'figure') {
      // (a page number in a running-order line's own slot (`pg`) takes no room from its words: the slot is fixed, notes-end.ts)
      const own = (x: El): string => (x.hasClass('pg') ? '' : x.text + x.children.map(own).join(''));
      const words = own(e).replace(/\s+/g, ' ').trim();
      if (!words) return mt + mb;
      const f = faceOf(e), w = Math.max(10, widthMm(e) - airOf(e)[2]);
      return mt + mb + f.lead * Math.ceil((words.length * f.cw) / w);
    }
    return mt + mb + sum(e.children);
  };
  return {
    height: (e) => heightMm(e) * PX,
    width: (e) => widthMm(e) * PX,
    top: (e) => {
      const p = e.parentElement;
      if (!p) return 0;
      let at = airOf(p)[3];
      for (const k of p.children) { const x = airOf(k); at += x[0]; if (k === e) break; at += heightMm(k) + x[1]; }
      return at * PX;
    },
    room: (e) => {
      const sheet = e.closest('.sheet') ?? (e.parentElement && has(e.parentElement, 'sheet') ? e.parentElement : null);
      if (!sheet || e === sheet) return page.h * PX;
      let taken = 0;
      for (const c of sheet.children) {
        if (c === e) continue;
        if (has(c, 'band')) taken += heightMm(c);
        else if (has(c, 'cols') && c.vars.height) taken += parseFloat(c.vars.height);
        else if (has(c, 'sheet-foot')) taken += c.children.filter((k) => has(k, 'colophon')).reduce((a, k) => a + heightMm(k), 0);
      }
      return Math.max(0, page.h - taken) * PX;
    },
  };
}

// ---------- the stand-ins ----------
const rowsOf = (v: number): string => Array.from({ length: ROWS }, () => v).join(',');
/** A figure as the app draws one, in its real box (figures/blocks.ts BOX): its outline, three names on one side (alternating), a number on it. */
function figSvg(i: number): string {
  const w = 340, h = 280, right = i % 2 === 0;
  const names = [0, 1, 2].map((k) => { const x = right ? 250 : 20, y = 40 + 80 * k; return `<g data-name="${x} ${y} 70 12 11"><text x="${x}" y="${y + 10}">PV 2${k}</text></g>`; }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Portal vein: PV 21 mmHg" `
    + `data-wrap="${rowsOf(0.94)}" data-wrap-l="${rowsOf(0.94)}"><image x="10" y="5" width="320" height="270"/>${names}</svg>`;
}
/** The talk's figures as stand-ins of the app's (each ask's picture, a panel stamped as the app stamps it). */
function figuresOf(d: Deck): Map<string, string> {
  const out = new Map<string, string>();
  figureAsks(d).forEach((a, i) => {
    const svg = figSvg(i);
    out.set(a.block, a.button ? stampState(tagPanel(svg, { label: a.button.label, lens: a.lens }), a) : a.label ? tagPanel(svg, { label: a.label, lens: a.lens }) : svg);
  });
  return out;
}
/** The drawings a chart of `kind`, `h` px tall at 420 px, carries taller (notes-charts.ts withTall): the stretching families drawn taller at the same width, words kept. */
function tallOf(kind: string, h: number): string[] {
  const box = (w: number, hh: number): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}" width="${w}" height="${hh}" role="img" aria-label="${kind}"></svg>`;
  // (a chart of time is a record that reads longer, not a taller picture)
  if (TIME_AXIS_KINDS.includes(kind) || !STRETCHING.has(kind)) return [];
  const w = PRINT_CHART_W, ratio = h / w;
  return STRETCH.map((k) => Math.round(h * k)).filter((x) => x / w > ratio + 0.02 && x / w <= STRETCH_MAX_RATIO).map((x) => box(w, x));
}
const STRETCHING = new Set(['profile', 'curve', 'course', 'menu', 'evgraph', 'flowtime', 'shift', 'flows']);
/** A chart's height in its 420 px card, by its kind; the kinds that keep their height when wider carry a strip of themselves (notes-charts.ts STRIP_KINDS). */
const CHART_H: Record<string, number> = { trace: 170, reading: 170, doppler: 210, hvpg: 230 };
const STRIP = new Set(['trace', 'reading']);
/** `algorithms`: a guideline path map (kind `path`) is a stand-in drawn wider than a column (data-wide), which the page sets across both columns in a band, as the real one is. */
function chartsOf(d: Deck, algorithms = false): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const s of d.slides) {
    const kind = (s as { tool?: { kind?: string } }).tool?.kind;
    if (!kind || isExaggerated(s)) continue;
    const h = CHART_H[kind] ?? 250, label = `${kind}: ${s.title ?? ''}`;
    const svg = (w: number): string => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}"></svg>`;
    if (algorithms && kind === 'path') { out.set(s.id, [svg(640).replace('<svg ', '<svg data-wide="640" ')]); continue; }
    const esc = (x: string): string => x.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let one = STRIP.has(kind) ? svg(420).replace('<svg ', `<svg data-strip="${esc(svg(880))}" `) : svg(420);
    // (the real chart, in the stretching families, carries itself drawn taller: notes-charts.ts withTall)
    const talls = tallOf(kind, h);
    if (talls.length) one = one.replace('<svg ', `<svg data-tall="${esc(JSON.stringify(talls))}"`);
    out.set(s.id, [one]);
  }
  return out;
}

/** The numbers at each slide as stand-ins (the model's own need the engine's run, which node does not make here): every reading reads 12.3, so each slide prints its readings and tables. */
const fpsOf = (d: Deck): Fp[] => d.slides.map(() => new Proxy({}, { get: (_t, k) => (typeof k === 'string' && k !== 'then' ? 12.3 : undefined), has: () => true }) as Fp);

// ---------- laying a talk and measuring its sheets ----------
/** The figures and charts under `e` (a picture and its caption, laid or not yet). */
export const countFigs = (e: El): number => (e.tagName === 'figure' && (e.hasClass('fig') || e.hasClass('pic')) && !e.hasClass('cap-row') ? 1 : 0) + e.children.reduce((a, k) => a + countFigs(k), 0);
export interface Laid { id: string; paper: PaperName; sheets: El[]; blank: number[]; lastFill: number; why: Record<string, number>[]; figsIn: number; saidIn: Said[] }
/** A paragraph the notes carry: its letters, and its block's heading when it is the first of the block's words. */
export interface Said { p: string; head: string | null }
/** Text as its letters alone (a broken line, a soft hyphen or a space the setting changed is no difference). */
export const letters = (t: string): string => t.replace(/[\s\u00ad\u2060\u00a0]+/g, '');
const saidOf = (full: El): Said[] => full.children.flatMap((sec) => {
  const under = (e: El): El[] => [e, ...e.children.flatMap(under)], es = under(sec);
  const h = es.find((e) => e.tagName === 'h2'), first = es.find((e) => e.matches('div.say'))?.children[0];
  // (a caption is numbered anew as it prints)
  return es.filter((e) => e.tagName === 'p').map((e) => ({ p: letters(e.textContent), head: h && e === first ? letters(h.textContent) : null }))
    .filter((x) => x.p.length > 20 && !/^Fig\.\d/.test(x.p));
});
const decks = new Map<string, Deck>();
/** A talk's notes laid on a paper by the app's page maker, in the model; each sheet's blank share (the last measured down to where the notes end) and how much of its page the last fills. */
/** `once`: the talk's first full laying only, none of the fuller layings after it (LayWatch.spare), as a device short of time prints it: for a rule every laid sheet keeps. */
export async function layTalk(id: string, paper: PaperName, algorithms = false, o: { once?: boolean } & Pick<SheetsOf, 'replay' | 'chosen' | 'recipe'> = {}): Promise<Laid> {
  const d = decks.get(id) ?? (await loadBuiltin(id))!;
  decks.set(id, d);
  const box = PAPERS[paper], doc = new Doc();
  const html = handoutHTML(d, fpsOf(d), '', chartsOf(d, algorithms), figuresOf(d));
  const full = find(parse(doc, html), 'full')!;
  flatten(full);
  const figsIn = countFigs(full), saidIn = saidOf(full);
  doc.parseInto = (e, html): void => e.replaceChildren(...parse(doc, html).children);
  doc.model = modelOf(box, doc);
  doc.body.append(full);
  // (a page maker takes a record only where there is a layout: a test that hands one in stands for the browser)
  if (o.recipe) Object.assign(full, { getBoundingClientRect: () => ({}) });
  // (the page maker reads a line's height to count the lines of a key line it breaks, as the browser gives it: the model's leading for the box)
  const g = globalThis as { getComputedStyle?: unknown }, had = g.getComputedStyle;
  g.getComputedStyle = (e: El) => ({ lineHeight: `${faceOf(e).lead * PX}px`, marginTop: '0px' });
  const watch = o.once ? { spare: () => false } : undefined;
  try { paginate(doc as unknown as Document, full as unknown as HTMLElement, { box, head: d.title, label: 'Lecture notes', watch, replay: o.replay, chosen: o.chosen, recipe: o.recipe }); } finally { g.getComputedStyle = had; }
  const sheets = full.children[0]!.children;
  const m = sheets.map((s, i) => measure(s, box, i === sheets.length - 1));
  return { id, paper, sheets, blank: m.map((x) => x.blank), lastFill: m.at(-1)?.fill ?? 0, why: m.map((x) => x.why), figsIn, saidIn };
}

/** The blank of one sheet, as a share of its type area (the page inside its margins less its head and foot): columns short of their region, paper beside a plate's figure its words did not
 *  reach, air beside a figure or a table set narrower than its column or band, and paper under the last row. On the notes' last sheet the area ends where the notes do; `fill`, the share of
 *  the page down to there. */
export function measure(sheet: El, box: Box, last: boolean): { blank: number; fill: number; why: Record<string, number> } {
  const b = sheetBlank(sheet as unknown as HTMLElement, box, last, (e, k) => (e as unknown as El)[k]);
  return { blank: b.blank, fill: b.fill, why: b.why };
}
