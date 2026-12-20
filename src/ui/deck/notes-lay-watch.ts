// What the notes' loading sheet says while the talk is laid out as sheets, and how long the layings that only make the pages fuller may go on
// (owner, 20 Dec 2026: the notes "gets stuck 94% forever. Need better transparency about what's happening"; docs/decisions.md).
import type { LayWatch } from './notes-pages.ts';

/** How long, ms of real time from the first sheet, a fuller laying may still be begun (LayWatch.spare); past it the best laying so far is kept. */
export const LAY_SPARE_MS = 15000;
/** The words on the sheet's line for each step of the laying (plain, a person's: HUMANIZED-DESIGN.md). */
export const LAY_WORDS = {
  numbers: 'Working out the numbers',
  page: (n: number) => `Laying out page ${n}`,
  better: (k: number, n: number) => `Fitting the pages tighter, try ${k}: page ${n}`,
} as const;
/** The bar's share of the laying that the first laying fills, at most: the fuller layings fill the rest, by the time they may take. */
const FIRST_SHARE = 0.7;

/** A watch over one laying: says each sheet as it is kept (`heard`, a share of the laying 0 to 1 and the words), lets fuller layings begin only within `spareMs`, and stops the laying
 *  (it throws) once `stopped` says so, so a laying given up on never goes on under the page that replaced it. */
export function layWatch(heard: (done: number, words: string) => void, now: () => number, o: { spareMs?: number; stopped?(): boolean } = {}): LayWatch {
  const spareMs = o.spareMs ?? LAY_SPARE_MS;
  let t0 = -1, k = 0, high = 0, page = 1;
  const say = (done: number, words: string): void => {
    if (o.stopped?.()) throw new Error('the notes stopped being laid out');
    high = Math.max(high, Math.min(0.98, done));
    heard(high, words);
  };
  return {
    laying: (n) => { if (t0 < 0) t0 = now(); k = n; say(k ? FIRST_SHARE : 0, k ? LAY_WORDS.better(k, 1) : LAY_WORDS.page(1)); },
    sheet: (n) => {
      if (t0 < 0) t0 = now();
      // (the page named never goes back: the last sheets laid again tighter say the furthest page reached)
      page = Math.max(page, n + 1);
      // (the first laying's share creeps toward its part, its page count unknown until it ends; a fuller laying's share is the time it has had of the time it may take)
      if (!k) say(FIRST_SHARE * (n / (n + 6)), LAY_WORDS.page(page));
      else say(FIRST_SHARE + (1 - FIRST_SHARE) * Math.min(1, (now() - t0) / spareMs), LAY_WORDS.better(k, n + 1));
    },
    spare: () => t0 < 0 || now() - t0 < spareMs,
  };
}
