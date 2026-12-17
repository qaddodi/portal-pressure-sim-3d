// Whether the fonts a card actually shows are in (16 Dec 2026, "slide cards arrive late on iPhone").
// The layer used to ask `document.fonts.status`, which is 'loading' while ANY face is on its way: a face the card never shows (the maths face a later slide's chart is about to draw,
// a Greek or accented range the next slide meets first, a face the background loader is reading) held every card measured in that time as "measured while a font was loading",
// and when the font was slow the cards came in only at the 8 s give-up (arrival.ts NET_MS).
// Circulation 6, the sinusoid wall, iPhone, ?perf: "let in 8112 ms ... let in by a give-up past measure (words card measured while a font was loading)":
// the words card is Inter, which was in; the face on its way was STIX Two Math, drawn only by the data card's equation.
// A measure is not final only when a face THIS card's own text uses is still loading, which `document.fonts.check(font, text)` answers per run of text
// (it is false while a face that covers a character of the text is unloaded or loading, true for a family no face is declared for).
// The walk costs something, so it runs only while the set is loading; when it is 'loaded' the answer is true at once.
import { readStyle } from '../layout-snap.ts';

/** The part of `document.fonts` this reads. */
export interface FontCheck { status: string; check(font: string, text?: string): boolean }
/** One face a card draws, as a CSS font shorthand, and the characters set in it. */
export interface FontRun { font: string; chars: string }

/** Elements walked at most (a data card of many readouts): past it the walk stops and what was found is judged. */
const MAX_ELEMENTS = 400;
/** Characters kept per face: enough to reach every unicode-range file the text meets. */
const MAX_CHARS = 120;

/** The faces the text under `roots` is drawn in, each with its characters (distinct). Text that is not drawn (script, style) is left out. */
export function fontRuns(roots: Iterable<Element>, styleOf: (el: Element) => Pick<CSSStyleDeclaration, 'fontStyle' | 'fontWeight' | 'fontSize' | 'fontFamily'> = readStyle): FontRun[] {
  const runs = new Map<string, Set<string>>(), seen = new Set<Element>();
  for (const root of roots) {
    const walker = root.ownerDocument.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement, text = n.textContent ?? '';
      if (!el || !text.trim() || /^(SCRIPT|STYLE)$/i.test(el.tagName)) continue;
      if (!seen.has(el)) {
        if (seen.size >= MAX_ELEMENTS) return pack(runs);
        seen.add(el);
      }
      const cs = styleOf(el), font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const set = runs.get(font) ?? runs.set(font, new Set()).get(font)!;
      for (const ch of text) if (set.size < MAX_CHARS && ch.trim()) set.add(ch);
    }
  }
  return pack(runs);
}
const pack = (m: Map<string, Set<string>>): FontRun[] => [...m].map(([font, set]) => ({ font, chars: [...set].join('') }));

/** True when no face these runs are drawn in is still loading. A font string the browser refuses (check throws) is judged by the whole set's status, the old rule. */
export function usedFontsLoaded(runs: readonly FontRun[], fonts: FontCheck): boolean {
  try { return runs.every((r) => fonts.check(r.font, r.chars)); } catch { return fonts.status === 'loaded'; }
}

/** The card layer's `f` for a measure of the cards under `roots` (a card's inner element): true when the fonts those cards are set in are in, whatever else the page is loading. */
export function cardFontsLoaded(roots: Iterable<Element>, fonts: FontCheck | undefined = typeof document === 'undefined' ? undefined : document.fonts): boolean {
  if (!fonts || fonts.status === 'loaded') return true;
  return usedFontsLoaded(fontRuns(roots), fonts);
}
