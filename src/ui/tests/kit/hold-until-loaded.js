// @ts-check

/**
 * For a dock: afterLoad(id, go) calls go() once the instrument for `id` is in its pane, and says whether it is waiting (true) or the
 * instrument is already there (false, go not called: the caller goes on at once). The pane the dock is leaving stays up meanwhile, so no
 * pane shows empty. The latest ask wins: a tab tapped while another is waited for takes its place.
 */
/** @template {string} Id */
export function holdUntilLoaded(/** @type {(id: Id) => ({ need?: () => Promise<unknown> | null | undefined } | null | undefined)} */ pane) {
  let seq = 0;
  return (/** @type {Id} */ id, /** @type {() => void} */ go) => {
    const mine = ++seq, wait = pane(id)?.need?.();
    if (!wait) return false;
    wait.then(() => { if (mine === seq) go(); });
    return true;
  };
}
