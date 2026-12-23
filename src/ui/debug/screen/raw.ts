// What the page's DOM says about itself, as plain numbers (the only place the screen report touches layout). The readers turn these into the report's parts and the
// rules judge the parts, so a Node test drives readers and rules with hand-made raw reads; the collectors below run on the device and are tried there.
// Debug only: a read of layout per call, never per frame (the recorder's sampler reads the same way, only while it is on).

import { srOnlyStyle } from '../sr-only.ts';
import { cardFontsLoaded } from '../../cards/card-fonts.ts';
import { reducedOn } from '../../a11y/motion.ts';

export interface RawText { role: 'kicker' | 'title' | 'body' | 'data' | 'other'; px: number; text: string; left: number; top: number; right: number; bottom: number }
export interface RawCard {
  id: string; phase: string; x: number; y: number; w: number; h: number; opacity: number;
  /** a card or something in it scrolls up and down */ scrollsY: boolean;
  /** something in it scrolls sideways */ scrollsX: boolean;
  /** the card was given an overflow allowance (CardFrame data-overflow) */ overflowFlag: boolean;
  texts: RawText[];
}
export interface RawLabel { name: string; kind: 'label' | 'callout' | 'key'; x: number; y: number; w: number; h: number; opacity: number; on: boolean; tone: string }
export interface RawCue { el: string; tone: string; text: string; named: boolean }
export interface RawA11y {
  lang: string; live: boolean; figureName: string; figureDescription: string; reduced: boolean; focusable: number; unnamed: string[];
  headings?: { level: number; text: string }[];
}
export interface RawReadout { label: string; value: number | null; sev: string | null }
export interface RawDom { cards: RawCard[]; readouts: RawReadout[]; strip: { x: number; y: number; w: number; h: number; opacity: number } | null; labels: RawLabel[]; cues: RawCue[]; a11y: RawA11y; fontsLoaded: boolean }

const r1 = (v: number) => Math.round(v * 10) / 10;
const num = (s: string) => { const v = parseFloat(s); return Number.isFinite(v) ? v : 0; };

export function roleOf(el: Element): RawText['role'] {
  const c = el.classList;
  if (c.contains('dk-kicker')) return 'kicker';
  // (cards wear the pz-* classes: the title is .pz-h, the words are .pz-line or the case's .pz-case-p; a pill, a chip, a step marker (.pz-step: {#1}) or a sub/superscript is smaller by design)
  if (c.contains('dk-title') || c.contains('pz-h') || c.contains('pz-dtitle')) return 'title';
  if (c.contains('dk-body') || el.closest('.dk-body, .dk-obj, .dk-q-text, .dk-a')) return 'body';
  // (the words under a trial's big numbers have their own size by design: docs/approved/trial-card.md)
  if (el.closest('.pz-tm ~ *')) return 'data';
  if (el.closest('.pz-line, .pz-case-p') && !el.closest('[class*="pill"], [class*="chip"], .pz-step, sub, sup, small, .pz-eq')) return 'body';
  if (el.closest('.dk-ladder, .dk-gap, .dk-data, .dk-pill')) return 'data';
  return 'other';
}

/** A box that holds words only for a reader: a 2 px box (or less) that clips its overflow (`.sr-only`, `.lb-sr`). Its text is laid out whole, from the box's corner, so its range reaches far past the card
 *  (every cell of the summary table carries one): the screen report called a line "past the card's edge" and "off the screen" on an iPhone's last table slide (21 Nov) for words nobody sees. */
export const clipsAway = (w: number, h: number, overflow: string): boolean => w <= 2 && h <= 2 && overflow !== 'visible';
function hiddenFromEyes(win: Window, el: Element, card: Element): boolean {
  for (let e: Element | null = el; e && e !== card; e = e.parentElement) {
    const b = e.getBoundingClientRect();
    const cs = win.getComputedStyle(e);
    if (srOnlyStyle(cs) || (b.width <= 2 && b.height <= 2 && clipsAway(b.width, b.height, cs.overflow))) return true;
  }
  return false;
}

/** A card's texts: every visible run of words with its size and the box it stands in. */
function textsOf(win: Window, card: Element): RawText[] {
  const doc = card.ownerDocument;
  const out: RawText[] = [];
  const walker = doc.createTreeWalker(card, 4 /* SHOW_TEXT */);
  const range = doc.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const text = (n.nodeValue ?? '').replace(/\s+/g, ' ').trim();
    const p = n.parentElement;
    if (!text || !p) continue;
    const cs = win.getComputedStyle(p);
    if (cs.visibility === 'hidden' || cs.display === 'none' || p.closest('[aria-hidden="true"], .dk-roll-sizer, .dk-roll-out') || hiddenFromEyes(win, p, card)) continue;
    range.selectNodeContents(n);
    const rects = Array.from(range.getClientRects()).filter((r) => r.width > 0 && r.height > 0);
    if (!rects.length) continue;
    out.push({
      role: roleOf(p), px: r1(num(cs.fontSize)), text: text.slice(0, 200),
      left: r1(Math.min(...rects.map((r) => r.left))), top: r1(Math.min(...rects.map((r) => r.top))), right: r1(Math.max(...rects.map((r) => r.right))), bottom: r1(Math.max(...rects.map((r) => r.bottom))),
    });
  }
  return out;
}

function scrolls(win: Window, card: Element): { y: boolean; x: boolean } {
  let y = false, x = false;
  const all = [card, ...Array.from(card.querySelectorAll('*'))];
  for (const e of all) {
    const el = e as HTMLElement;
    if (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1) continue;
    const cs = win.getComputedStyle(el);
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(cs.overflowY)) y = true;
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(cs.overflowX)) x = true;
  }
  return { y, x };
}

export function collectCards(doc: Document, win: Window): RawCard[] {
  return Array.from(doc.querySelectorAll<HTMLElement>('.dk-card')).map((el) => {
    const b = el.getBoundingClientRect(), cs = win.getComputedStyle(el), sc = scrolls(win, el);
    return { id: el.dataset.card ?? 'card', phase: el.dataset.phase ?? '', x: r1(b.left), y: r1(b.top), w: r1(b.width), h: r1(b.height), opacity: r1(num(cs.opacity) * 100) / 100, scrollsY: sc.y, scrollsX: sc.x, overflowFlag: el.dataset.overflow !== undefined, texts: textsOf(win, el) };
  });
}

/** How visible a label or callout is. A label that is not on (no data-on) is gone, whatever its element's opacity says; a callout's own element is never faded (cath-dom.ts fades the pieces inside it), so its alpha is the strongest of those pieces'. */
export function labelAlpha(on: boolean, own: number, inner: number[]): number {
  if (!on) return 0;
  return inner.length ? Math.max(...inner) : own;
}

type Edges = { left: number; top: number; right: number; bottom: number };
/** The box round the drawn pieces of a column of readings (its own box, and its brace's, keep room for rows that are not up), or its own when none is. */
export function drawnBox(own: Edges, pieces: readonly Edges[]): Edges {
  const up = pieces.filter((b) => b.right > b.left && b.bottom > b.top);
  if (!up.length) return own;
  return { left: Math.min(...up.map((b) => b.left)), top: Math.min(...up.map((b) => b.top)), right: Math.max(...up.map((b) => b.right)), bottom: Math.max(...up.map((b) => b.bottom)) };
}

export function collectLabels(doc: Document, win: Window): RawLabel[] {
  const out: RawLabel[] = [];
  const read = (el: HTMLElement, kind: RawLabel['kind'], name: string) => {
    // lint-ok layout-read: the audit reads the page once, on request, never in a frame
    const own = num(win.getComputedStyle(el).opacity);
    const parts = el.matches('.cl-sum') ? Array.from(el.querySelectorAll(':scope > .cl-row, :scope > .cl-brace path')) : [];
    // lint-ok layout-read: the same one read
    const drawn = parts.filter((c) => { const cs = win.getComputedStyle(c); return cs.visibility !== 'hidden' && cs.display !== 'none' && num(cs.opacity) > 0.02; });
    // lint-ok layout-read: the same one read
    const b = drawnBox(el.getBoundingClientRect(), drawn.map((c) => c.getBoundingClientRect()));
    const inner = kind === 'callout' ? Array.from(el.querySelectorAll<HTMLElement>('[style*="opacity"]')).map((c) => num(win.getComputedStyle(c).opacity)) : [];
    const op = kind === 'key' ? own : labelAlpha(el.hasAttribute('data-on'), own, inner);
    out.push({ name, kind, x: r1(b.left), y: r1(b.top), w: r1(b.right - b.left), h: r1(b.bottom - b.top),
      opacity: Math.round(op * 100) / 100, on: el.hasAttribute('data-on'), tone: el.dataset.tone ?? '' });
  };
  doc.querySelectorAll<HTMLElement>('.lb').forEach((el) => read(el, 'label', (el.querySelector('.lb-name')?.textContent ?? '').trim()));
  doc.querySelectorAll<HTMLElement>('.cl-pill, .cl-sum').forEach((el) => read(el, 'callout', `callout ${el.dataset.k ?? ''}`.trim()));
  const key = doc.querySelector<HTMLElement>('.lb-key');
  if (key) read(key, 'key', 'colour key');
  return out;
}

/** Every element that wears a colour meaning (data-tone, data-sev) and what else says the same thing: words or a number, a name for a reader, or a mark with a shape. */
export function collectCues(doc: Document): RawCue[] {
  return Array.from(doc.querySelectorAll<HTMLElement>('[data-tone], [data-sev]')).filter((el) => !el.closest('[aria-hidden="true"]') && !el.matches('.sh-toast')).map((el) => ({
    el: `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : ''}`,
    tone: el.dataset.tone || el.dataset.sev || '',
    text: (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60),
    named: !!(el.getAttribute('aria-label') || el.getAttribute('aria-description') || el.hasAttribute('data-cue') || el.closest('[role="img"][aria-label]')),   // (a fill inside a picture that is named by its words is named by them)
  }));
}

/** The two headline readouts of the play bar (HVPG, PPG): the number printed and the severity its colour wears. */
export function collectReadouts(doc: Document): RawReadout[] {
  return Array.from(doc.querySelectorAll<HTMLElement>('.sh-read')).map((el) => {
    const t = (el.querySelector('span')?.textContent ?? '').replace('−', '-').trim();
    const v = parseFloat(t);
    return { label: (el.querySelector('b')?.textContent ?? '').trim(), value: Number.isFinite(v) ? v : null, sev: el.dataset.sev ?? null };
  });
}

export function collectA11y(doc: Document, win: Window): RawA11y {
  const canvas = doc.querySelector('canvas');
  const unnamed: string[] = [];
  doc.querySelectorAll<HTMLElement>('button, [role="button"], a[href], input, select, textarea').forEach((el) => {
    if (el.closest('[aria-hidden="true"], [hidden]')) return;
    const name = (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent || (el as HTMLInputElement).placeholder || el.getAttribute('title') || '').trim();
    if (!name) unnamed.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/)[0]}` : ''}`);
  });
  // (the outline a reader can reach now: what is drawn or only read, never what is hidden, inert or display: none; a native h2 may carry its own aria-level)
  const headings = Array.from(doc.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]'))
    .filter((el) => !el.closest('[aria-hidden="true"], [hidden], [inert]') && el.getClientRects().length > 0)
    .map((el) => ({ level: Number(el.getAttribute('aria-level')) || Number(/^H([1-6])$/.exec(el.tagName)?.[1]) || 0, text: (el.textContent ?? '').replace(/\s+/g, ' ').trim() }));
  return {
    headings,
    lang: doc.documentElement.lang || '', live: !!doc.getElementById('live'), figureName: canvas?.getAttribute('aria-label') ?? '', figureDescription: canvas?.getAttribute('aria-description') ?? '',
    reduced: reducedOn(win),
    focusable: doc.querySelectorAll('button, [role="button"], a[href], input, select, textarea, [tabindex]').length, unnamed,
  };
}

export function collectDom(doc: Document = document, win: Window = window): RawDom {
  const strip = doc.querySelector<HTMLElement>('.dk-strip');
  const sb = strip?.getBoundingClientRect();
  return {
    cards: collectCards(doc, win), readouts: collectReadouts(doc), labels: collectLabels(doc, win), cues: collectCues(doc), a11y: collectA11y(doc, win), 
    fontsLoaded: cardFontsLoaded(Array.from(doc.querySelectorAll('.dk-card')), doc.fonts),
    strip: strip && sb ? { x: r1(sb.left), y: r1(sb.top), w: r1(sb.width), h: r1(sb.height), opacity: num(win.getComputedStyle(strip).opacity) } : null,
  };
}
