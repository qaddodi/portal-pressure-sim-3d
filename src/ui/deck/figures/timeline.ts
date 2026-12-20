// A slide that runs over time (a time-lapse: weeks of anticoagulation, a year off alcohol, six years of ascites, a meal) prints two figures in the notes, its beginning and its end, set as a pair with
// a caption each (owner, 14 Dec 2026: "Timeline slides should get two figures beginning and end and should look nice"). This file is the pure part, judged over every talk in node: which slides are
// timelines, which two rests are drawn (the app's own, decks/hp/lapse-view.ts: day 0 and the days done, no day is ever played) and the words under each. The drawing is in-app.ts (reachRest).
import type { Deck, Slide } from '../../../decks/schema.ts';
import { blocksOf } from '../notes-model.ts';
import type { FigureAsk } from './blocks.ts';
import { showsFigure } from './shows-figure.ts';
import { figKey, LABEL_MAX } from './group.ts';

/** The two rests of a time-lapse the page can show without playing a day (decks/hp/lapse-view.ts LapseView). */
export type Rest = 'start' | 'end';
export const RESTS: readonly Rest[] = ['start', 'end'];

/** A slide that plays days on the live figure: the app's own test of a timeline (decks/hp/lapse.ts playsLapse), read from the deck's slide. */
export const isTimeline = (s: Slide): boolean => !!s.lapse?.plays && s.lapse.days > 0;

const plural = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;
/** A span of days as a person says it: whole years, whole months of 30 days, whole weeks under two months, else days ("6 months", "4 years", "2 weeks", "8 days"). */
export function spanWords(days: number): string {
  if (days >= 365 && days % 365 === 0) return plural(days / 365, 'year');
  if (days >= 30 && days % 30 === 0) return plural(days / 30, 'month');
  if (days >= 14 && days < 60 && days % 7 === 0) return plural(days / 7, 'week');
  return plural(days, 'day');
}

/** The words under a timeline's figure at one of its rests: the start is the state the days begin from where the slide names it ("Varices banded", else "Day 0"), the end is the slide's own
 *  words for it ("10 months later") or the span ("6 months later"). */
export function restWords(s: Slide, rest: Rest): string {
  const l = s.lapse;
  if (!l) return '';
  // (the start says the state the days begin from in the slide's own words, never "Day 0:" in front of it: a state that names its own time ("Two years on", "Fasting")
  // contradicted it, and a talk timed in minutes has no day 0; with no state named, it is the start of the days)
  return rest === 'start' ? l.from ?? 'Day 0' : l.to ?? `${spanWords(l.days)} later`;
}

/** The two figures a timeline slide prints, in reading order, each with its words; none for a slide that plays no days. */
export function restsOf(s: Slide): { rest: Rest; words: string }[] {
  return isTimeline(s) ? RESTS.map((rest) => ({ rest, words: restWords(s, rest) })) : [];
}

/** A timeline step's own names, short enough for a panel's label, best first: its kicker where no other timeline of the talk shares it, its title's first clause ("Open the vein" of
 *  "Open the vein and leave the heart as it is"), its title where it fits LABEL_MAX, its kicker. */
export function stepWords(s: Slide, timelines: readonly Slide[]): string[] {
  const k = (s.kicker ?? '').trim(), t = (s.title ?? '').trim(), clause = /^(.{8,}?)(?: and | without | with | in |: |, | \()/.exec(t)?.[1] ?? '';
  const own = k && timelines.filter((o) => (o.kicker ?? '').trim() === k).length === 1 ? k : '';
  return [own, clause, t, k].filter((w, i, all) => !!w && w.length <= LABEL_MAX && all.indexOf(w) === i);
}

const ofBlock = (key: string): string => key.replace(/#\d+$/, '');
/** The asks of a talk with its timelines' groups put in: the block of a slide that plays days is asked for as a group, its day 0 first (the key `<block>`) and then the days done (`<block>#2`),
 *  whether or not the plan judged its picture news (a timeline's start and end are two asks by the owner's word, never collapsed into the block before). A block whose slide also has compare
 *  buttons (states.ts) keeps its buttons' figures, each drawn at the days' end, behind the day 0 (`#2`, `#3` ...): the start is the one picture every button begins from. Every other ask stands
 *  as it was, in the talk's order. */
export function withDays(d: Pick<Deck, 'id' | 'slides'>, asks: readonly FigureAsk[]): FigureAsk[] {
  const by = new Map<string, FigureAsk[]>();
  for (const a of asks) by.set(a.of, [...(by.get(a.of) ?? []), a]);
  const out: FigureAsk[] = [], said: string[] = [], tls = blocksOf(d).flatMap((b) => [...b.parts].reverse().find(isTimeline) ?? []);
  for (const b of blocksOf(d)) {
    const id = b.parts[0]!.id, mine = by.get(id) ?? [], s = [...b.parts].reverse().find(isTimeline);
    if (!s || !showsFigure(b.parts.at(-1)!)) { out.push(...mine); continue; }
    const [start, end] = restsOf(s), lens = s.scene?.lens ?? null;
    // (a talk never prints one pair of panel words for two steps (two-lesions Fig. 9 repeated "a Day 0 b 3 months later" for the next step, 15 Dec 2026): the later step's start says
    // which step it is, in the slide's own words (stepWords))
    if (said.includes(`${start!.words}|${end!.words}`)) start!.words = stepWords(s, tls).find((w) => !said.includes(`${w}|${end!.words}`)) ?? start!.words;
    said.push(`${start!.words}|${end!.words}`);
    const ask = (k: number, at: FigureAsk['at'], words: string, slide = s.id): FigureAsk => ({ block: figKey(id, k), of: id, slide, lens, at, label: words });
    out.push(ask(1, { k: 'rest', rest: 'start' }, start!.words));
    const buttons = mine.filter((a) => a.button), tail = b.parts.at(-1)!;
    // (a slide cut into cards plays its days on one of them: the days done are the last card as it ends, which the days left standing)
    if (buttons.length) out.push(...buttons.map((a) => ({ ...a, block: figKey(id, (a.button?.k ?? 0) + 2) })));
    else out.push(tail.id === s.id ? ask(2, { k: 'rest', rest: 'end' }, end!.words) : ask(2, { k: 'end' }, end!.words, tail.id));
  }
  return out;
}

/** The order the walk draws `asks` in (their indexes), which is not always the order they print: a timeline's day 0 is drawn after the figures of its slide's days done. The snapshot host shows a slide's
 *  tiles at day 0 until its days are done, so a days-done picture taken after day 0 on the same slide found the cards still at their first readings and was refused as two values for one patient
 *  (Two lesions, clot and both: 14 Dec headless run); the capture itself takes the days done first and day 0 after (capture-fast-plan.ts lapseStartOf). */
export function walkOrder(asks: readonly Pick<FigureAsk, 'of' | 'slide' | 'at' | 'button'>[]): number[] {
  const order: number[] = [];
  for (let i = 0; i < asks.length;) {
    let j = i;
    while (j < asks.length && asks[j]!.of === asks[i]!.of) j++;
    const block = Array.from({ length: j - i }, (_, k) => i + k);
    // (a slide's own button is drawn before the pressed ones: drawn after a press the engine settles a little off the slide's own state, Carvedilol 3 "12" under "11")
    const early = block.filter((k) => !isStart(asks[k]!)), own = early.filter((k) => asks[k]!.button?.own);
    order.push(...own, ...early.filter((k) => !own.includes(k)), ...block.filter((k) => isStart(asks[k]!)));
    i = j;
  }
  return order;
}
const isStart = (a: Pick<FigureAsk, 'at'>): boolean => a.at.k === 'rest' && a.at.rest === 'start';
