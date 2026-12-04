// What a card's Roll shows next when its text changes (Roll.tsx). Pure, so a node test reads it.
export interface RollState { cur: string; prev: string | null; n: number }
/** The next state for a new text. A value that comes while a roll runs joins it: the coming number takes the newest text where it stands and the leaver goes on fading.
 *  A new roll there remounted the half-arrived number as a leaver at full opacity, so a drag flickered (4 Dec M-07). */
export const rollNext = (s: RollState, text: string): RollState => (s.cur === text ? s : s.prev !== null ? { ...s, cur: text } : { cur: text, prev: s.cur, n: s.n + 1 });
