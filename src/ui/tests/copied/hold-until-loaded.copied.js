// Copied from the 2D app at b3058ef3 (lazy-pane.js holdUntilLoaded). Kept here since 28 Nov 2026: edit this file directly.
/**
 * For a dock: afterLoad(id, go) calls go() once the instrument for `id` is in its pane, and says whether it is waiting (true) or the
 * instrument is already there (false, go not called: the caller goes on at once). The pane the dock is leaving stays up meanwhile, so no
 * pane shows empty. The latest ask wins: a tab tapped while another is waited for takes its place.
 */
export function holdUntilLoaded(pane) {
  let seq = 0;
  return (id, go) => {
    const mine = ++seq, wait = pane(id)?.need?.();
    if (!wait) return false;
    wait.then(() => { if (mine === seq) go(); });
    return true;
  };
}
