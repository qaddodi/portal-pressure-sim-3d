// The size of a teaching card's words (Settings › Text size). The stylesheet reads html[data-words]; the screen cuts and the card models read this.
/** How much bigger Large sets the words (titles and data cards keep their size). app-04 `--words-k` is the same number (tests/screen-cuts.test.ts). */
export const WORDS_LARGE = 1.2;
let large = false;
const heard = new Set<() => void>();
export const wordsLarge = (): boolean => large;
/** What the words' size multiplies by now. */
export const wordsK = (): number => (large ? WORDS_LARGE : 1);
export function setWordsLarge(on: boolean): void {
  if (on === large) return;
  large = on;
  for (const fn of heard) fn();
}
/** Told each time the size changes (the deck registry cuts its talks again). */
export const onWordsSize = (fn: () => void): void => { heard.add(fn); };
