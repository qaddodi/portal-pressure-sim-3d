// While the static capture runs, every CSS transition of the page lasts one millisecond, from the moment it is made (a style element the run puts in the page and takes out).
// Why not only the speed-up the capture already gives them (host-lib.ts `speedAsMade`, 100 times): a transition that starts after the still check (a button's colour, a key layer's `--kg-w`)
// still ran for its length divided by the speed and began its own frame, and a picture drawn across it fails its check and is taken again (his eaf2ff76 brief, Kidney 11: a retake of 0.6 s).
// One millisecond, not zero: a transition of zero length fires no `transitionend`, and the Treat card's reduced glide places its piece on that event (seg-glide.copied.ts).
// Animations are left alone on purpose: a loop (a spinner, a pulse) given one millisecond would turn a thousand times a second; the finite ones are finished by the still check (finish-css.ts).
// Never in the page's own stylesheets: a universal rule there would cost every learner's style work. No imports (a Node test reads the rule).
// (the 1 ms is the capture's own pace, not a learner's: a debug-only rule, never shipped)
export const STILL_CSS = ':root *,:root *::before,:root *::after{transition-duration:1ms!important;transition-delay:0s!important}';

/** Puts the rule in the page; the returned function takes it out. Twice in a row is one rule. */
export function holdCssStill(doc: Document = document): () => void {
  const had = doc.getElementById('capture-still-css');
  if (had) return () => { /* (the first caller takes it out) */ };
  const el = doc.createElement('style');
  el.id = 'capture-still-css';
  el.textContent = STILL_CSS;
  (doc.head ?? doc.documentElement).append(el);
  return () => { el.remove(); };
}
