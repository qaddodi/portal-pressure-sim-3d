// A missing reading means the solve failed, was cancelled, or this request is ineligible.
export function canSkipHold(before: string | undefined, awake: boolean, fonts: string | undefined,
  stale: () => number, read: () => string): boolean {
  return !!before && !awake && fonts === 'loaded' && stale() === 0 && before === read();
}

/** The commit's second page frame (the first one placed the cards and names; the second let a name that frame moved be laid out before the quiet look) is not needed when the first left the
 *  layout exactly as the settle step's solve read it: no chip missing from the claims, fonts loaded, the same reading. Anything else, and the second frame runs as it always did. */
export function canSkipSecondFrame(solved: string | undefined, fonts: string | undefined, stale: () => number, read: () => string): boolean {
  return !!solved && fonts === 'loaded' && stale() === 0 && solved === read();
}

/** The layout solve that ran in the same frames as the settle step's still check stands only when it converged, the page was still when the check ended, nothing of the Lobule was painted since
 *  (the plate or the fine fibres' window moves the names) and the layout reads exactly as the solve left it with no chip missing from the claims.
 *  Anything else: solved again after the check, as before. */
export function earlySolveStands(e: { converged: boolean; reading: string } | null, moving: string, painted: boolean, now: string, stale: number): boolean {
  return !!e && e.converged && !moving && !painted && stale === 0 && e.reading === now;
}
