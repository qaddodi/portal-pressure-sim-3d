// The slides that show the liver-function card live in the 3D overlay now (src/decks/overlay/scores.ts, merged onto each slide as its `scores` field). This keeps the old names readable.
export { SCORES as SCORES_ON, type SlideScores } from '../../../decks/overlay/scores.ts';

/** Under a criteria card the Child–Pugh and MELD block (288 px at 12 px type) is left to the tablet and the Mac: on a phone (upright or on its side) the criteria stand alone,
 *  so the card holds its words at 12 px or more instead of being zoomed to half size (Mohammad, 29 Nov: "Table only on phone", Preemptive TIPS). */
export const scoresUnderCriteria = (layout: string, sideways: boolean): boolean => layout !== 'stack' && !sideways;
