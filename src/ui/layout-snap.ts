// The one place a one-off layout read may live (lint rule `layout-read`, scripts/lint-rules.mjs). The Capture walks the whole page once, on a tap, never in a frame:
// it reads each element's box and computed style here, so the page's own files keep their read allowance falling.

/** An element's box on the page, in CSS px (transforms included). */
// (the one readBox: the base sheet's and the Tests dock's helpers re-export it, 12-prong review P10-11; a missing element throws, as it always did)
export const readBox = (el: Element | null | undefined): DOMRect => el!.getBoundingClientRect();
/** The boxes of an element, one for each line it covers (an inline element that wraps has several; its one bounding box would cover the words between). */
export const readLineBoxes = (el: Element): DOMRect[] => [...el.getClientRects()];
/** The box of anything that has one (an element, or the stand-in a test gives the card zoom): the read, written once here. */
export const readRect = <R>(el: { getBoundingClientRect(): R }): R => el.getBoundingClientRect();
/** An element's computed style. */
export const readStyle = (el: Element, pseudo?: string): CSSStyleDeclaration => getComputedStyle(el, pseudo);
/** The box of a run of text inside a text node, or of one word of it: one rect per line the run covers. */
export function readTextRects(node: Text, from: number, to: number): DOMRect[] {
  // (the node's own document: a page inside an iframe is read through its own range)
  const range = (node.ownerDocument ?? document).createRange();
  range.setStart(node, from); range.setEnd(node, to);
  return [...range.getClientRects()];
}
/** The box a letter is drawn in, of the boxes its one-letter range gives. A letter that opens a line where no space broke it (after a soft hyphen the line broke at, or a hyphen) starts
 *  at a place that is both the end of the line before and the start of its own, and the browser gives a box on the line before first, then the letter's own: a caret's box, no wider than a hair
 *  (the first box drew the letter there: "hepatom-egaly", the next line opening on a blank where the "m" was, Sites p6, 14 Dec), or the hyphen the line ended with, as wide as a hyphen
 *  (the first box wide enough drew the letter beside the hyphen: "transj-" with "ugular" opening the next line, 6 breaks in Varices alone, 16 Dec). The letter is on the LATER line, so it is
 *  the wide box that stands lowest; a letter with one box keeps it. A soft hyphen, which has none where the line did not break, keeps the first box that has any size. */
export const glyphRect = <R extends { width: number; height: number; top?: number }>(rs: readonly R[], soft: boolean): R | undefined =>
  (soft ? undefined : rs.reduce<R | undefined>((best, r) => (r.width > 0.5 && (!best || (r.top ?? 0) >= (best.top ?? 0)) ? r : best), undefined)) ?? rs.find((r) => r.width > 0 || r.height > 0);
/** A layout metric of an element in layout px (offsetHeight, clientWidth, …): the size before any transform, as the card's own fit zoom leaves it. */
export const readMetric = (el: HTMLElement, k: 'offsetHeight' | 'offsetWidth' | 'clientHeight' | 'clientWidth' | 'scrollHeight' | 'scrollTop' | 'offsetTop'): number => el[k];
/** An element's layout place and size (no transform in them), in CSS px, and the box it is placed in: offsetLeft/offsetTop are from `parent`'s padding edge. */
export function readPlace(el: HTMLElement): { left: number; top: number; width: number; height: number; parent: Element | null } {
  return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, parent: el.offsetParent };
}
