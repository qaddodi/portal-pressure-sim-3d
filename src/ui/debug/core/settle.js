// @ts-check

// "Is the page still busy?", once (19 Nov 2026, DBG-2 of the bible review). Two probes used to answer it and disagreed: the gallery's `probeBusy` (presenter, view change, glide, prep
// classes, fonts, animations; no lobule) and the camera bench's `isBusy` (glide, lobule, presenter; no prep, fonts or animations), so a lobule specimen, a lobule packet replay or the
// Sweep could be read while the lobule camera still glided. Every waiter now asks this module: the gallery API, the packet, the Phone check, the camera bench and the harnesses.
// Reads no layout box (DOM queries and the animation list only; the page hands in layout-snap.js's readAnims, so the layout-read count stays with that file).
//
//   pageBusy(pps, doc, { anims, changing })   true while something is still arriving. `doc` null asks only the motion half (camera, view, lobule, presenter, `changing`): cheap, and
//                                              what a bench may ask every frame. With a document it also asks cards not yet styled, fonts and animations that will end.
//   waitQuiet(busy, opts)                      Promise<{ settled, ms }>: resolves once `busy()` has been false for quietMs (QUIET_MS by default), or after timeoutMs.
//   QUIET_MS, QUIET_LONG_MS, POLL_MS           the one quiet window (300 ms) and polling step; QUIET_LONG_MS (600) is the bug packet's: a replay reads a page that has been still longer.

export const QUIET_MS = 300;        // motion-scale: not a move (a wait's timing). nothing busy for this long counts as settled
export const QUIET_LONG_MS = 600;   // motion-scale: not a move (a wait's timing). the packet's wait before it reads or replays
export const POLL_MS = 100;         // motion-scale: not a move (a wait's timing). how often a wait asks

const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const sleepFor = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));

/** Resolves { settled, ms } once busy() has been false for quietMs, or { settled: false, ms } after timeoutMs. now and sleep are for tests. */
export async function waitQuiet(/** @type {() => unknown} */ busy, { timeoutMs = 30000, quietMs = QUIET_MS, pollMs = POLL_MS, now = nowMs, sleep = sleepFor } = {}) {
  const t0 = now();
  let quiet = -1;
  for (;;) {
    const t = now();
    if (!busy()) { if (quiet < 0) quiet = t; if (t - quiet >= quietMs) return { settled: true, ms: Math.round(t - t0) }; } else quiet = -1;
    if (t - t0 >= timeoutMs) return { settled: false, ms: Math.round(t - t0) };
    await sleep(pollMs);
  }
}
