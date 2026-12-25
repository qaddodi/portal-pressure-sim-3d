// @ts-check

// The event labels of the talk-so-far chart (presenter-tools.js talkTrace): what was measured or done at each time
// point, written at 45° along the top of the chart. The chart makes room for them: a pad above the plot, and a right
// edge pulled in until the last label ends inside the picture, so nothing is clipped on any screen.

/** The time point under a state: its days so far, unless the state sits on the same day as the one before (a slide that changes
 *  the patient at the same visit, as a drug does): that one is `same`, or the slide's own words. */
export function traceWhen(/** @type {string | null | undefined} */ own, /** @type {string} */ whenNow, /** @type {string | null | undefined} */ whenBefore, same = 'Same day') {
  return own || (whenBefore != null && whenNow === whenBefore ? same : whenNow);
}

