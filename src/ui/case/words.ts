// What the case bar, the stop card and the card on the way say (docs/approved/play-the-case.md, the mock's words). Pure: the stops, the day and the story's chapters in, words out.
import type { Stop } from './types.ts';
import { measure } from '../charts/measure.ts';
import { COL_INSET, PHONE_EDGE } from '../layout/column.ts';
import { HVPG_WORDS, PSG_WORDS, hvpgSev, psgSev } from '../../engine/hales/portal/pressure-cuts.js';

export const CASE = {
  prev: 'Previous stop',
  next: 'Next stop',
  play: 'Play',
  pause: 'Pause',
  leave: 'Leave the case',
  leaveShort: 'Leave',
  look: 'Look closer here',
  back: 'Back to this view',
  waits: 'The case waits',
  onTheWay: 'On the way',
  end: 'The end of the case',
  strip: 'The case along its days: drag to a stop',
  tests: 'Tests',
  pullUp: (n: number) => `Pull up: look closer here (${n})`,
  pullDown: 'Pull down for less',
} as const;

const day = (d: number): string => `Day ${Math.round(d)}`;
/** A stop's day with its course's own clock beside it when it has one: "Day 114 · 18 weeks" (when.ts). */
const dayOf = (s: Stop): string => [day(s.day), s.when].filter(Boolean).join(' · ');

/** The chapter a day is in (its name), or '' with none named. */
export function chapterAt(chapters: readonly { from: number; label: string }[], d: number): string {
  let label = '';
  for (const c of chapters) if (d >= c.from) label = c.label;
  return label;
}

export interface BarIn { phase: string; stops: readonly Stop[]; at: number; to: number | null; day: number }
/** The bar's two lines: the day (the one the days have reached on the way) and under it where the case is ("Stop 6 of 8", "to Day 70", or "The case waits" while a Tests card is open at a stop). */
export function barWords(s: BarIn, exploring = false): { day: string; small: string } {
  const to = s.to != null ? s.stops[s.to] : null;
  if (s.phase === 'travel' && to) return { day: day(s.day), small: `to ${day(to.day)}` };
  return { day: day(s.day), small: exploring ? CASE.waits : `Stop ${s.at + 1} of ${s.stops.length}` };
}

/** The playhead let go of over `stop` (while it is dragged): the day it stands on, and the stop it would go to. */
export function dragWords(d: number, stops: readonly Stop[], i: number): { day: string; small: string } {
  return { day: day(d), small: `Stop ${i + 1} of ${stops.length}` };
}

/** The stop card's kicker: "Day 70 · The bleed" (the chapter the stop is in, when one is named; a pregnancy says its week after the day: "Day 114 · 18 weeks"). The stop's count is
 *  the case bar's to say ("Stop 6 of 9"), never the card's too (his pick 1, 4 Dec 2026, docs/approved/case-stop-card.md). */
export function kickerWords(stops: readonly Stop[], at: number, chapter: string): string {
  const s = stops[at];
  if (!s) return '';
  return [dayOf(s), chapter].filter(Boolean).join(' · ');
}
/** The stop card's title: the first stop says where the case starts, never the case's name again (the case pill says it over the card). */
export const START_TITLE = 'Where the case starts';
export const stopTitle = (s: Pick<Stop, 'type' | 'title'>): string => (s.type === 'start' ? START_TITLE : s.title);
/** The next stop, named in full over Continue: "Day 19 · Clinically significant portal hypertension" (it wraps; the button only says Continue), null at the last stop. */
export function nextStopWords(stops: readonly Stop[], at: number): string | null {
  const n = stops[at + 1];
  return n ? `${dayOf(n)} · ${nextName(n)}` : null;
}
export const NEXT_STOP = 'Next stop';
export const CONTINUE = 'Continue';
/** A reading's Baveno VIII word on the card's ruled row (the engine's own words, pressure-cuts.js): the HVPG's level, the PSG beside a stent against its target; other readings have none.
 *  The word carries the rating, never the number's colour (L13). */
export function rowRate(r: { k: string; name: string; b: number }): { word: string; sev: string } | null {
  if (r.k === 'hvpg') { const sev = hvpgSev(r.b); return { word: HVPG_WORDS[sev][1], sev }; }
  if (r.k === 'ppg' && r.name === 'PSG') { const sev = psgSev(r.b); return { word: PSG_WORDS[sev][1], sev }; }
  return null;
}

/** A stop's name after Continue: today's is "today", the rest their title. */
const nextName = (s: Stop): string => (s.type === 'today' ? 'today' : s.title);
/** The room Continue's words have, in px: the button is its card's one primary across the card's width (surface/button.css: 16 px each side, a 1 px edge each side, the 16 px chevron
 *  after an 8 px gap). `inner` is the card's width inside its own padding and edge. */
export const goRoom = (inner: number): number => inner - 2 * 16 - 2 - 8 - 16;
/** Continue's words' size, px: --t-body (tokens.css: 14 px at a 390 px short side, growing .00392 px a px, at most 16). */
export const goPx = (vw: number, vh: number): number => Math.min(16, Math.max(14, 14 + (Math.min(vw, vh) - 390) * 0.00392));
/** Which card Continue stands in: a Mac's (and a sideways iPad's or phone's) card at the left, its folded card, an upright iPad's sheet, an iPhone's sheet (case.css). */
export type GoCard = 'card' | 'fold' | 'pad' | 'phone';
/** The card's width inside its padding and its 1 px edge (case.css: the card 400 px with 18 px sides, folded 16; an upright iPad's sheet the middle 70 % with 24 px sides; an iPhone's sheet
 *  the screen less the 8 px phone edge and the safe insets, 16 px sides). */
export function goInner(card: GoCard, vp: { w: number; safe: { left: number; right: number } }): number {
  if (card === 'card') return 400 - 2 - 2 * 18;
  if (card === 'fold') return 400 - 2 - 2 * 16;
  if (card === 'pad') return vp.w * (1 - 2 * COL_INSET) - 2 - 2 * 24;
  return vp.w - vp.safe.left - vp.safe.right - 2 * PHONE_EDGE - 2 - 2 * 16;
}
/** Continue's room at a card on a screen. */
export const goRoomAt = (card: GoCard, vp: { w: number; h: number; safe: { left: number; right: number } }): { w: number; px: number } => ({ w: goRoom(goInner(card, vp)), px: goPx(vp.w, vp.h) });
/** An iPhone 18 Pro's sheet, the narrowest screen the case is played on (his target phones, 2 Dec). */
const PHONE_ROOM = goRoomAt('phone', { w: 402, h: 874, safe: { left: 0, right: 0 } });
/** How wide Continue's words are set (Inter 600, as .ui-b sets them). */
export const goWidth = (words: string, px: number): number => measure(words, px, 600);
/** Continue's words at stop `at`, null at the last stop. The card says as much of the next stop as fits its one line (never cut, never scrolled: rule 12):
 *  "Continue to Day 73 · TIPS 8 mm", else the moment's standard short name ("Continue to Day 19 · CSPH", the strip's own, SHORT), else its day ("Continue to Day 114 · 18 weeks",
 *  "Continue to Day 19"). `short` (a phone's sheet and the folded card) says the day only, as it always has. With no room given, the whole words. */
export function continueWords(stops: readonly Stop[], at: number, short = false, room?: { w: number; px: number }): string | null {
  const n = stops[at + 1];
  if (!n) return null;
  // (a short name only where the moment has a standard one, CSPH, EVL, Bleed: a title cut at a pause, "Maximum diuretic", says less than the day alone)
  const known = n.type === 'today' ? 'today' : standardShort(n.title);
  const tries = [
    ...(short ? [] : [`Continue to ${dayOf(n)} · ${nextName(n)}`, ...(known ? [`Continue to ${dayOf(n)} · ${known}`, `Continue to ${day(n.day)} · ${known}`] : [])]),
    `Continue to ${dayOf(n)}`, `Continue to ${day(n.day)}`,
  ];
  if (!room) { if (!short) return tries[0]!; room = PHONE_ROOM; }
  return tries.find((w) => goWidth(w, room.px) <= room.w) ?? tries[tries.length - 1]!;
}

/** The days left to the next stop, in words ("in 18 days", "in a day", "now"). */
export const inDays = (n: number): string => (n <= 0 ? 'now' : n === 1 ? 'in a day' : `in ${n} days`);
/** What the next stop is called on the way: the chapter that starts on its day ("The bleed"), else its own title. */
export function stopName(s: Stop, chapters: readonly { from: number; label: string }[], first = true): string {
  // (a chapter begins at the first stop of its day: the second of a day, what is done about a bleed, is named by its own title)
  const c = first ? chapters.find((x) => Math.round(x.from) === Math.round(s.day) && x.label) : undefined;
  return c ? c.label : s.type === 'today' ? 'Today' : s.title;
}
/** The card on the way: "Next stop: Day 70", "The bleed, in 18 days"; on a phone one line, "Next stop: Day 70 · The bleed". */
export function travelWords(stops: readonly Stop[], to: number, d: number, chapters: readonly { from: number; label: string }[]): { kicker: string; head: string; sub: string; line: string } {
  const s = stops[to];
  if (!s) return { kicker: CASE.onTheWay, head: '', sub: '', line: '' };
  const name = stopName(s, chapters, !(to > 0 && stops[to - 1]!.day === s.day)), chapter = chapterAt(chapters, d);
  return {
    kicker: [CASE.onTheWay, chapter].filter(Boolean).join(' · '),
    head: `Next stop: ${dayOf(s)}`,
    sub: `${name}, ${inDays(Math.round(s.day - d))}`,
    line: `Next stop: ${day(s.day)} · ${name}`,
  };
}

/** A view's name, in words. */
const VIEW_WORDS: Record<string, string> = { anatomic: 'Anatomy', circuit: 'Circuit', lobule: 'Lobule', sinusoid: 'Sinusoid' };
/** A Look closer item's word at the right: a view's name, or "Tests" for a Tests card. */
export const lookSide = (tool: string): string => (tool === 'chart' ? 'Chart' : VIEW_WORDS[tool] ?? CASE.tests);

/** The longest a stop's name is, in letters (the strip leaves out a name that would touch the one beside it, strip.ts placeNames, so a longer name costs a neighbour). */
export const SHORT_MAX = 18;
/** A stop's short name over its line on the strip: the start and today; a known moment by its standard short form; else the title's head, cut where the title itself pauses (a comma,
 *  colon, bracket, dash, "and", "after", "with" ...), else at a word that fits in SHORT_MAX letters. It never ends on punctuation, a bare number or unit, or a joining word. */
const SHORT: readonly [RegExp, string][] = [
  [/clinically significant portal hypertension/i, 'CSPH'],
  [/varix ruptured|variceal bleed|bleed(ing)? (again|recurred)|rebleed/i, 'Bleed'],
  [/bleeding more likely/i, 'Bleed risk'],
  [/intra-abdominal hypertension/i, 'IAH'],
  [/^TIPS\b/, 'TIPS'],
  [/red wale/i, 'Red wale'],
  [/paracentesis/i, 'Paracentesis'],
  [/band(ing)?\b.*\(EVL\)|^band/i, 'EVL'],
  [/coils and glue|\bglue\b/i, 'Glue'],
];
const PAUSE = /\s*[,:;(]\s*|\s+[-\u2013\u2014]\s+|\s+(?:and|after|with|from|shows|before|\+)\s+/i;
const DANGLING = /^(?:a|an|the|of|to|in|on|at|for|and|or|with|after|before|from|by|than|is|are|\d[\d.,]*|mm|ml|l|cm|%|weeks?|days?)$/i;
/** A moment's standard short form (CSPH, EVL, Bleed ...), or null where it has none. */
export const standardShort = (title: string): string | null => SHORT.find(([re]) => re.test(title))?.[1] ?? null;
export function shortName(s: Pick<Stop, 'type' | 'title'>): string {
  if (s.type === 'start') return 'Start';
  if (s.type === 'today') return 'Today';
  for (const [re, w] of SHORT) if (re.test(s.title)) return w;
  const out: string[] = [];
  for (const w of (s.title.split(PAUSE)[0] ?? s.title).trim().split(/\s+/)) {
    if (out.length && (out.join(' ') + ' ' + w).length > SHORT_MAX) break;
    out.push(w);
  }
  while (out.length > 1 && DANGLING.test(out[out.length - 1]!)) out.pop();
  return out.join(' ').replace(/[\s,:;.(\-\u2013\u2014]+$/, '') || s.title;
}

/** A smaller event passed on the way (the story's quiet lines): its day and its words. */
export interface PassNote { day: number; title: string }
/** The notes the card on the way shows: the latest `n` passed after `from` up to the day the days have reached, oldest first. */
export function passedNotes(notes: readonly PassNote[], from: number, d: number, n = 2): PassNote[] {
  return notes.filter((x) => x.day > from && x.day <= d).slice(-n);
}
