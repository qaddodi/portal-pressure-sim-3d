// The one place a one-off layout read may live (lint rule `layout-read`, scripts/lint-rules.mjs). The Capture walks the whole page once, on a tap, never in a frame:
// it reads each element's box and computed style here, so the page's own files keep their read allowance falling.

/** An element's box on the page, in CSS px (transforms included). */
// (the one readBox: the 2D sheet's and the Tests dock's helpers re-export it, 12-prong review P10-11; a missing element throws, as it always did)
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
/** A layout metric of an element in layout px (offsetHeight, clientWidth, …): the size before any transform, as the card's own fit zoom leaves it. */
export const readMetric = (el: HTMLElement, k: 'offsetHeight' | 'offsetWidth' | 'clientHeight' | 'clientWidth' | 'scrollHeight' | 'offsetTop'): number => el[k];
/** An element's layout place and size (no transform in them), in CSS px, and the box it is placed in: offsetLeft/offsetTop are from `parent`'s padding edge. */
export function readPlace(el: HTMLElement): { left: number; top: number; width: number; height: number; parent: Element | null } {
  return { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, parent: el.offsetParent };
}
