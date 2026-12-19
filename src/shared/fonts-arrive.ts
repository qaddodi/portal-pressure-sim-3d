// Something is measured again whenever a batch of fonts has arrived: a card (13 Dec 2026), and every label layer (19 Dec review C-1: Lobule, Sinusoid and Circuit listened once, at `fonts.ready`).
// The layer does not let a card in on a height taken while a font was loading (CardLayer onHeight records `f`; arrival-gate.ts says "measured while a font was loading").
// Until 13 Dec the one re-measure for that was armed once, when the card's effect ran, and only if the fonts were already loading at that moment. A font that began to load LATER (a chart's
// words, a numeral face, the figure's labels: any face the page meets for the first time) turned `document.fonts.status` to 'loading' for a while, every measure taken then was marked
// "not final", and when the font arrived the card's box usually stayed the same size, so the observer stayed silent and nothing measured again: the cards stood out of sight until the
// 8 s give-up (arrival.ts NET_MS). `loadingdone` is the event for "a batch of fonts has finished loading", whenever it began (TableCard and LabelLayer already listen for it).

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

/** Calls `again` once the fonts that are loading now have arrived, and again on each batch that begins later; returns the remover (a call after it is not made). The way a label layer measures its words. */
export function onFontsArrive(again: () => void, fonts: (FontSetLike & { ready?: Promise<unknown> }) | undefined = typeof document !== 'undefined' ? document.fonts : undefined): () => void {
  let live = true;
  const go = () => { if (live) again(); };
  void fonts?.ready?.then(go);
  const off = onFontsLoaded(fonts, go);
  return () => { live = false; off(); };
}
