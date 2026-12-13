// The words a card prints, read from its text nodes with a space wherever one element ends and the next begins.
// 13 Dec, Mohammad's 5ee9e342 review: the same-patient check read the CSPH cut-off 10 and the patient's HVPG 16.6 as "1016.6".
// `innerText` puts no break between two inline elements that sit side by side, and a ladder's tick, tag and value are such neighbours.
// What is not drawn is still left out as `innerText` leaves it: under `display: none` or `visibility: hidden`, `checkVisibility` is false.


/** The part of a node the walk needs; a test hands it one built by hand. */
export interface WordNode { nodeType: number; nodeValue: string | null; parentElement: WordParent | null }
export interface WordParent { checkVisibility?: (o?: { visibilityProperty?: boolean }) => boolean }
interface Walkable { ownerDocument: { createTreeWalker(root: unknown, what: number): { nextNode(): WordNode | null } } | null }

/** Is the element drawn (a browser without `checkVisibility` counts every part, as the card-open check does: card-want.ts isDrawn)? */
const drawn = (el: WordParent | null): boolean => !el || typeof el.checkVisibility !== 'function' || el.checkVisibility({ visibilityProperty: true });

/** The text nodes of `nodes` that are drawn, in order, as one string: a space between the text of one element and the next, none inside one element's own run of text nodes
 *  ("16" "." "6" set as three pieces in one span is one number). White space is folded. */
export function wordsOfNodes(nodes: Iterable<WordNode>): string {
  const out: string[] = [];
  let was: WordParent | null | undefined;
  for (const n of nodes) {
    const v = n.nodeValue ?? '';
    if (!v) continue;
    if (!drawn(n.parentElement)) continue;
    if (was !== undefined && n.parentElement !== was) out.push(' ');
    out.push(v);
    was = n.parentElement;
  }
  // (a stop or a bracket held beside its pill is its own element, "2.2 g/dL" and ".", but it is written against its word)
  return out.join('').replace(/\s+/g, ' ').replace(/ (?=[,.;:)])/g, '').replace(/(?<=\() /g, '').trim();
}

/** The words of one card as it is drawn now. */
export function renderedWords(root: Walkable & Node): string {
  const doc = root.ownerDocument;
  if (!doc) return '';
  const walker = doc.createTreeWalker(root, 4 /* SHOW_TEXT */);
  const nodes: WordNode[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  return wordsOfNodes(nodes);
}
