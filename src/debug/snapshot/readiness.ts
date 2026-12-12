// What may be drawn as it stands and what may not (12 Dec): a picture of a slide whose patient has not arrived is not a picture of the slide. His iPhone run of 5c54086b took TIPS candidacy 11
// in 11.5 s with "Working this out for the patient on screen" on its card and counted it taken: a request that lands its state directly drew whatever was still moving, the missing patient
// with it. Decorative motion (a glide, a fade, a trace that never rests) may be drawn at the moment it stands; DATA that has not come may not. Pure: a Node test drives it.

/** The reasons `arriving` (capture-settle.ts) gives for motion only: the clock's own list of what moves, a CSS animation, a strip that is still filling. The CAMERA still gliding is not one of them:
 *  a picture taken half way along a move is framed wrong, so it is not drawn (the host's direct landing puts the camera at its end; one that did not get there fails and is taken again). */
const DECORATIVE = [/^moving: /, / is running on /, /^a live strip is still filling/];

/** True when the reason is about data (a patient not reached, a number not in, a card not up, a calculation running): the request must not be drawn, and the picture is failed. */
export const blocksCapture = (why: string): boolean => {
  if (!why) return false;
  // (a reason may join several, `a; b`: one that is data blocks it)
  return why.split('; ').some((w) => !DECORATIVE.some((d) => d.test(w)));
};

/** The words a card prints while its numbers are being worked out: a picture carrying one is of a slide that is not ready. */
export const PENDING_WORDS: readonly string[] = ['Working this out for the patient on screen'];
export const pendingWord = (text: string): string => PENDING_WORDS.find((w) => text.includes(w)) ?? '';
