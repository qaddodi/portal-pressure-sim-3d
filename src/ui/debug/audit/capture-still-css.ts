// While the static capture runs, every CSS transition the page starts is finished the moment it runs: the page's own `transitionrun` event (sent before the frame is drawn) ends it, so the frame
// shows the end state, and its `transitionend` is still sent (the Treat card's reduced glide places its piece on that event, seg-glide.copied.ts). A picture is never drawn across a transition:
// a transition that starts after the still check (a button's colour, a key layer's `--kg-w`) ran for its length and began its own frame, and a picture drawn across it fails its check and is taken
// again (his eaf2ff76 brief, Kidney 11: a retake of 0.6 s).
// Why not a style rule that makes every duration 1 ms (a73abc1a6, his 843594ed run: settle_still 33 to 90 ms): a universal `transition-duration` also gives the elements that had NO transition
// (duration 0, property `all`) one, so every label's `transform` and `visibility` written each frame began a transition of its own and the still check waited on them.
// An event only meets the transitions the page asked for.
// Animations are left alone on purpose: a loop (a spinner, a pulse) is never finished; the finite ones are finished by the still check (finish-css.ts).
// Debug only, never in the page's own code. No imports (a Node test reads it).

/** Ends the transition an event of `transitionrun` names (the one on that element for that property); one that is already over or cannot be found is left. Returns how many it ended. */
export function endTransitionOf(e: { target: unknown; propertyName?: string }): number {
  const t = e.target as { getAnimations?: () => Animation[] } | null;
  if (!t || typeof t.getAnimations !== 'function') return 0;
  let n = 0;
  for (const a of t.getAnimations()) {
    const tr = a as CSSTransition;
    if (tr.transitionProperty === undefined || tr.transitionProperty !== e.propertyName || a.playState === 'finished') continue;
    try { a.finish(); n++; } catch { /* (a transition that will not finish stays: the still check waits on it) */ }
  }
  return n;
}

const marks = new WeakSet<object>();

/** Starts ending every transition the page runs; the returned function stops it. Twice on one document is one listener (the first caller stops it). */
export function holdCssStill(doc: Pick<Document, 'addEventListener' | 'removeEventListener'> = document): () => void {
  if (marks.has(doc)) return () => { /* (the first caller stops it) */ };
  marks.add(doc);
  const on = (e: Event): void => { endTransitionOf({ target: e.target, propertyName: (e as TransitionEvent).propertyName }); };
  doc.addEventListener('transitionrun', on, true);
  return () => { doc.removeEventListener('transitionrun', on, true); marks.delete(doc); };
}
