// The Kidney card's one rule for words in a row under a bar (Sodium's names, Fluid's split); tests/kidney-words-in-bar.test.ts.
/** Words in a row under a bar, `W` px wide: each wants to start at its part's left edge (`x`, a share) and is `w` px wide. Left to right each is pushed past the one before (`gap`), then
 *  right to left each is pulled back so it ends inside the bar and before the next, never past the bar's left end: so no word runs off the card whatever the parts' shares (Mohammad,
 *  9 Dec 2026: a healthy patient's split, its first part nearly the whole bar, pushed "Interstitial" and "Ascites" off the right edge). Returns each word's left as a share of W. */
export function placeRow(items: readonly { x: number; w: number }[], W: number, gap: number): number[] {
  const at: number[] = [];
  items.forEach((it, i) => { at.push(Math.max(it.x * W, i ? at[i - 1]! + items[i - 1]!.w + gap : 0)); });
  for (let i = items.length - 1; i >= 0; i--) at[i] = Math.max(0, Math.min(at[i]!, (i === items.length - 1 ? W : at[i + 1]! - gap) - items[i]!.w));
  return at.map((px) => px / W);
}
