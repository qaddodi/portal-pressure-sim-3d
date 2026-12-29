// What may be drawn as it stands and what may not (12 Dec): a picture of a slide whose patient has not arrived is not a picture of the slide. His iPhone run of 5c54086b took TIPS candidacy 11
// in 11.5 s with "Working this out for the patient on screen" on its card and counted it taken: a request that lands its state directly drew whatever was still moving, the missing patient
// with it. Decorative motion (a glide, a fade, a trace that never rests) may be drawn at the moment it stands; DATA that has not come may not. Pure: a Node test drives it.
import { whyKind } from '../../ui/debug/audit/settle-why.ts';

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

/** The pressure gradients a slide may print in more than one place (the teaching words and the ladder's own numbers): the same patient has one value of each. Longest name first. */
export const GRADIENTS: readonly string[] = ['EUS-PPG', 'HVPG', 'PPG'];
/** Any gradient's name, as a lookahead alternative: where a name's words end (gradientReads). */
const OTHER_NAME = [...GRADIENTS.map((n) => `(?<![\\w-])${n.replace('-', '\\-')}`), '[Pp]ortal pressure'].join('|');

/** What marks a number as a bound and not a reading: under, below, less than, at most, up to, < (and their opposites). Read at the end of the words before the number. */
/** A gradient named as what a measure can follow, said of any patient and not of this one. */
const GENERAL_BEFORE = /\b(?:track|predict|reflect|follow)(?:s|ing)?\s+(?:an?\s+|the\s+)?$/i;
const BELOW = /(?:\bunder|\bbelow|\bless than|\bfewer than|\bat most|\bup to|\bno more than|[<\u2264])(?:\s+(?:of|about|roughly))?$/i;
const ABOVE = /(?:\bover|\babove|\bmore than|\bgreater than|\bexceeds?|\bat least|\bno less than|[>\u2265])(?:\s+(?:of|about|roughly))?$/i;
/** A study's average is not this patient's reading ("below the trial patients' mean of 14.7", a Model limit line). */
const STUDY = /\b(?:mean|median)(?: of)?$/i;
/** A decimal followed by another unit than mmHg is not a pressure: a varix of 7.3 mm, a stiffness of 22.6 kPa, a percent, a rate. Only a bare number (the ladder's) or one in mmHg reads a gradient.
 *  Next-bleed 10 of the 12 Dec run took "the HVPG, and ten months later it is back at 7.3 mm" for an HVPG of 7.3 beside the ladder's 13.5; Outflow and Prehepatic carry the same words in kPa. */
const NOT_ANOTHER_UNIT = '(?!\\s*(?:mm(?!Hg)|cm|kPa|%|mL|L\\b|mg|g/dL|/min|days?\\b|ms\\b|s\\b|kg|K\\b|bpm))';

/** "... mmHg to 10.9 mmHg": what follows the first value of a chart's reader label (flowTimeLabel), the series' end. */
const SERIES_END = /^\s*mmHg\s+to\s+(\d+\.\d)(?!\d)\s*mmHg/;
/**
 * The numbers each card prints for each gradient (`[teach] The HVPG is 11.2 ... | [ladder] HVPG 3.2`): a reading is printed with one decimal (11.2), a threshold with none (10),
 * so only a figure with a decimal counts, within the same sentence.
 */
export function gradientReads(cards: string): Map<string, Map<string, Set<number>>> {
  const out = new Map<string, Map<string, Set<number>>>();
  // (a word joiner or a no-break space inside a name, "EUS-⁠PPG", is not a break in it)
  const clean = cards.replace(/[⁠ ​]/g, '');
  for (const part of clean.split(' | ')) {
    const m = /^\[([^\]]*)\]\s*([\s\S]*)$/.exec(part);
    const name = m?.[1] ?? '', body = m?.[2] ?? part;
    for (const g of GRADIENTS) {
      // (the words between the name and its number never hold another gradient's name: "HVPG CSPH 5 10 EUS-PPG 13.5" is the EUS-PPG's 13.5, not the HVPG's)
      const re = new RegExp(`(?<![\\w-])${g.replace('-', '\\-')}((?:(?!${OTHER_NAME})[^.?!|]){0,90}?)\\s(\\d+\\.\\d)(?!\\d)${NOT_ANOTHER_UNIT}`, 'g');
      for (const x of body.matchAll(re)) {
        // (a bound, "held under 9.5", is not a reading)
        if (BELOW.test(x[1]!.trimEnd()) || ABOVE.test(x[1]!.trimEnd()) || STUDY.test(x[1]!.trimEnd())) continue;
        const bySection = out.get(g) ?? new Map<string, Set<number>>();
        const set = bySection.get(name) ?? new Set<number>();
        // (a chart's reader label says its series "ppg 11.2 mmHg to 10.9 mmHg": the start is where the line began, the slide's state is where it ends)
        const ends = SERIES_END.exec(body.slice(x.index + x[0].length));
        set.add(Number(ends ? ends[1] : x[2]));
        bySection.set(name, set); out.set(g, bySection);
      }
    }
  }
  return out;
}

/** What disagrees: a gradient that two sections of the slide print, each with one value, and the values differ (by more than a rounding). A section that prints two values of a name (a
 *  comparison of two patients) is left alone. Empty when the slide is of one patient. HVPG 11 of the 12 Dec run: the words said 11.2, 12.2 and 13.1, the ladder 3.2, 15.0 and 15.7.
 *  `elsewhere`: the values the words read at OTHER slides' states (`{ppg@parallel}`, by gradient name): they are the comparison, not this slide's patient. Circuit 8 of the 70e26d70 run:
 *  "the gradient falls from a PPG of 17.5 without a stent to a PSG of 7.6" was refused for printing 17.5 beside the ladder's 7.6. */
export function inconsistentReads(cards: string, elsewhere: Readonly<Record<string, readonly number[]>> = {}): string[] {
  const bad: string[] = [];
  for (const [g, bySection] of gradientReads(cards)) {
    const away = (elsewhere[g] ?? []).map((v) => Math.round(v * 10) / 10);
    const ones = [...bySection].map(([n, s]) => [n, [...s].filter((v) => !away.includes(Math.round(v * 10) / 10))] as const)
      .filter(([, vs]) => vs.length === 1).map(([n, vs]) => [n, vs[0]!] as const);
    if (ones.length < 2) continue;
    const lo = Math.min(...ones.map(([, v]) => v)), hi = Math.max(...ones.map(([, v]) => v));
    if (hi - lo > 0.15) bad.push(`${g} is ${ones.map(([n, v]) => `${v} on the ${n || 'card'}`).join(' but ')}`);
  }
  return bad;
}

const NUMBER_WORDS: Readonly<Record<string, number>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
/** The spans of time a text names ("3 months", "six-month"), as "3 month": the unit is singular so "6 months" and "six months" are one. */
export const timesIn = (t: string): string[] => [...t.matchAll(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[ -](day|week|month|year)s?\b/gi)]
  .map((m) => `${NUMBER_WORDS[m[1]!.toLowerCase()] ?? m[1]} ${m[2]!.toLowerCase()}`);
/** A gradient the question prints with its number: a whole number or a reading, in mmHg or bare (the same rule as the cards'). */
const QUESTION_UNITS = NOT_ANOTHER_UNIT.replace('days?', 'days?\\b|months?|years?|weeks?|hours?');
const QUESTION_READ = new RegExp(`(?<![\\w-])(EUS-PPG|HVPG|PPG)([^.?!|]{0,60}?)[\\s<>\u2264\u2265](\\d+(?:\\.\\d)?)(?!\\d)${QUESTION_UNITS}`, 'g');

/**
 * The question beat and the answer beat are one patient (his reviewer's PVT 4 and PVT 6, 12 Dec): a slide's question card (`question`, `caseQ`) may not name a gradient the slide's own state
 * contradicts (to the figure it prints: a whole number within a half, a reading within a rounding), nor a span of time that the slide's title and words do not name.
 * `own`: the slide's fingerprint (hvpg, ppg, eus). Empty when they agree. Read from the authored words, so it holds at every beat, whichever one the picture is of.
 */
export function questionDisagrees(question: string, own: Readonly<Record<string, number | null | undefined>> | null | undefined, titleAndLine: string): string[] {
  const bad: string[] = [];
  const qt = timesIn(question), at = timesIn(titleAndLine);
  if (qt.length && at.length && !qt.some((x) => at.includes(x))) bad.push(`the question says ${qt.join(', ')}, the slide says ${at.join(', ')}`);
  for (const m of question.replace(/[\u2060\u00a0\u200b]/g, '').matchAll(QUESTION_READ)) {
    const v = Number(m[3]), mine = m[1] === 'HVPG' ? own?.hvpg : m[1] === 'PPG' ? own?.ppg : own?.eus;
    if (typeof mine !== 'number') continue;
    // (what a test can or cannot track, predict or reflect is said of any patient: Stiffness 3 "yet not track an HVPG over 12" over a man at 6.1, 13 Dec audit)
    if (GENERAL_BEFORE.test(question.slice(0, m.index ?? 0))) continue;
    // (a bound is not a reading: "held his HVPG under 10" is met by 9, "an HVPG above 12" by 13; only a bare number or "of 3" is a reading)
    const lead = `${m[2]}${question.slice((m.index ?? 0) + m[0].length - m[3]!.length - 1, (m.index ?? 0) + m[0].length - m[3]!.length)}`.trimEnd();
    const bound = BELOW.test(lead) ? 'below' : ABOVE.test(lead) ? 'above' : null;
    const ok = bound === 'below' ? mine <= v : bound === 'above' ? mine >= v : Math.abs(mine - v) <= (m[3]!.includes('.') ? 0.15 : 0.5);
    if (!ok) bad.push(`the question says ${m[1]} ${bound === 'below' ? 'under' : bound === 'above' ? 'over' : ''} ${v}`.replace('  ', ' ') + `, the slide's own state is ${mine}`);
  }
  return bad;
}

/** The kind of a still check's wait, for its own patience below (12 Dec). */
export type WaitKind = 'data' | 'camera' | 'other';
export const waitKind = (why: string): WaitKind => {
  // (the page's own reasons carry their kind, settle-why.ts WHY; the words below are only for a kit's own reason, such as host.ts "the Tests card is not up yet")
  const own = whyKind(why);
  if (own) return own;
  return /not up yet|not in yet|has not opened/i.test(why) ? 'data' : 'other';
};
/** The longest each kind may be waited for past the direct landing's short cap, ms of real time, before the picture is refused with the reason (12 Dec, the reviewer's budgets: genuine
 *  asynchronous data 10 s, a patient's restoration 2 s, a camera that is asked for frames a few seconds; a cold phone's lobule is the one slow data, 4 s on an iPhone). */
export const WAIT_CAPS: Record<'data' | 'camera' | 'other' | 'none', number> = { data: 15000, camera: 4000, other: 3000, none: 0 };
