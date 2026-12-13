// The static method puts every CSS transition and animation that has an end at its end (a card's glide, a name's fade): nobody sees the page, and the picture is of the state they end on.
// layout-once.ts did it at the start of each layout pass; the still checks before it (the model step's and the settle step's) waited for each fade to end in its own time instead, one
// frame or more a fade (his d34fa43a brief: settle_still 33 to 36 ms, "still check waits: opacity is running on div.dk-in"). Now the still check finishes them first, the same way.
// Light on purpose (no page imports): host-lib.ts and layout-once.ts both read it, and a Node test drives it.

/** The CSS transitions and animations that have an end are put at their end now; one that never ends (a loop) is left. */
export function finishCssNow(doc: Document = document): number {
  let n = 0;
  try {
    for (const a of doc.getAnimations()) {
      const end = a.effect?.getComputedTiming().endTime;
      if (typeof end === 'number' && Number.isFinite(end) && a.playState !== 'finished') { a.finish(); n++; }
    }
  } catch { /* an animation that will not finish: left to run */ }
  return n;
}

/** Whether a still check finishes the page's fades first: on only while the static method runs (layout-once.ts `setStaticLayout`). */
const finishing = { on: false };
export const setFinishFades = (on: boolean): void => { finishing.on = on; };
export const finishFadesOn = (): boolean => finishing.on;
