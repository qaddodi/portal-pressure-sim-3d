// Measure again whenever a batch of fonts has arrived, however late it began: a card (13 Dec 2026) and every label layer (19 Dec review C-1).
// `loadingdone` is the event for a finished batch; `fonts.ready` alone is heard once, so a later face was never measured.

/** The part of `document.fonts` this needs (a FontFaceSet is an event target). */
export interface FontSetLike {
  addEventListener?(type: 'loadingdone', fn: () => void): void;
  removeEventListener?(type: 'loadingdone', fn: () => void): void;
}

/** Calls `again` each time a batch of fonts has arrived; returns the remover. No fonts API (a test, an old browser): nothing to hear, nothing to remove. */
export function onFontsLoaded(fonts: FontSetLike | undefined, again: () => void): () => void {
  if (!fonts?.addEventListener) return () => undefined;
  fonts.addEventListener('loadingdone', again);
  return () => fonts.removeEventListener?.('loadingdone', again);
}

type Fonts = FontSetLike & { ready?: Promise<unknown> };
const pageFonts = (): Fonts | undefined => (typeof document !== 'undefined' ? document.fonts : undefined);
/** Calls `again` once the fonts loading now have arrived, and on each later batch; returns the remover (no call after it). */
export function onFontsArrive(again: () => void, fonts: Fonts | undefined = pageFonts()): () => void {
  let live = true;
  const go = () => { if (live) again(); };
  void fonts?.ready?.then(go);
  const off = onFontsLoaded(fonts, go);
  return () => { live = false; off(); };
}
