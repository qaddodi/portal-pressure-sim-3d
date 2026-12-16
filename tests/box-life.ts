// The walk behind tests/card-box-sequences.test.ts "every beat ... lives its card's whole life", as a function of the reducer so tests/guards-bite.test.ts can hand it a reducer that does NOT lock the box and see it fail.
// What is real in the walk: each beat's own compare buttons, slider stops and readings (they decide how many measures the card gets). What is invented: the heights (Node cannot measure a card): the box lock
// (cards/box-lock.ts) is a pure reducer that does not depend on any height, so an invented one is enough to judge the reducer, and says nothing about whether a real card fits its room.
import { boxOf, BOX_START, type BoxEvent, type BoxState } from '../src/ui/cards/box-lock.ts';
import { sliderStops } from '../src/decks/controls.ts';
import type { Beat } from './core-walk.ts';

export type BoxReducer = typeof boxOf;
const m = (key: string, h: number, o: { fresh?: boolean; shown?: boolean } = {}): BoxEvent => ({ t: 'measure', key, h, fresh: !!o.fresh, shown: o.shown ?? true });

/** Plays events through the reducer the way CardFrame does; the height drawn after each, and what grew. */
function play(reducer: BoxReducer, events: BoxEvent[]) {
  let s: BoxState = BOX_START, drawn = 0;
  const drawnAfter: number[] = [], grew: number[] = [];
  for (const ev of events) {
    const out = reducer(s, ev);
    s = out.state;
    if (out.report && ev.t === 'measure') drawn = ev.h;
    if (out.grew) grew.push(out.grew);
    drawnAfter.push(drawn);
  }
  return { drawnAfter, grew };
}

/** Every beat with words: its card lands, then lives (readings tick, a compare button swaps the words, a slider drags, a font swaps) and must stay the height it landed at. Returns how many lives were walked and what broke. */
export function boxLifeProblems(beats: readonly Beat[], reducer: BoxReducer = boxOf): { lives: number; problems: string[] } {
  let lives = 0;
  const problems: string[] = [];
  for (const b of beats) {
    const sl = b.view.slide;
    if (!sl || !b.view.words) continue;
    const base = 300 + (b.stop * 7) % 120, key = `${b.deck}:${sl.id}|390|${b.beat}`;
    const compare = sl.controls?.compare?.opts.length ?? 0, slider = sl.controls?.whatIf ? sliderStops(sl.controls.whatIf).length : 0, reads = sl.tiles ? 40 : 4;
    const live: BoxEvent[] = [
      ...Array.from({ length: reads }, (_, i) => m(key, i % 2 ? base - 26 : base)),
      ...Array.from({ length: compare }, (_, i) => m(key, base - 20 * (i + 1))), m(key, base),
      ...Array.from({ length: slider * 6 }, (_, i) => m(key, base - (i % 3) * 8)), m(key, base),
      m(key, base + 14),   // a taller measure than the box (a late font): never grows the box
      m(key, base),
    ];
    const r = play(reducer, [m(key, base - 40, { fresh: true, shown: false }), m(key, base, { shown: false }), { t: 'show', key }, ...live]);
    const after = r.drawnAfter.slice(3);
    lives++;
    if (!after.every((h) => h === base)) problems.push(`${b.where}: drawn heights after landing: ${[...new Set(after)]}`);
    if (!r.grew.every((px) => px === 14)) problems.push(`${b.where}: grew ${r.grew}`);
  }
  return { lives, problems };
}
