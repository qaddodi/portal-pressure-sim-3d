// ?audit and the captures: FIGURE FAULTS, the four things the card checks (card-boxes.ts, collide.ts) cannot see because they are about what stands ON the figure, not on a card.
// The 13 Dec review of e97a66f2 read all 55 pictures and found a stent still drawn under "No stent", names piled on names in the sinusoid, a probe cut by the screen's edge and a lymph flow
// said two ways on one slide, while the audit reported 0 findings. The four checks:
//   1. names do not overlap: every name, number and callout the figure's label layers show is held against every other (their drawn words, not their padded boxes);
//   2. names and devices are whole and clear: not past the screen or its safe edges, not under a bar, the footer or a card; the FibroScan probe's body held to the same screen;
//   3. the figure shows what the slide says: a stent drawn while the slide's patient has none (a claim is the scene's state against the page's state, one pair at a time);
//   4. one number, one value: the same quantity (its name and its unit) said twice on one picture, in a card and in a label or in two cards, with two values.
// This file is pure (plain boxes, plain strings, plain claims in; faults out: tests/figure-faults.test.ts). figure-read.ts is the page's side, one read per picture, never in a frame.
import type { Box } from './judge.ts';
import type { Obstacle } from './collide.ts';

export type FigCheck = 'overlap' | 'edge' | 'scene' | 'number';
/** One name on the figure: the words it says, where its letters stand (a box a line, trimmed to the letters), and how opaque it is. */
export interface FigLabel { text: string; boxes: Box[]; alpha: number }
/** A device drawn on the figure that has a body on the screen (the FibroScan probe's). */
export interface FigDevice { name: string; box: Box }
/** The scene's state of one thing against the page's: `drawn` (the figure shows it, settled), `wanted` (the slide's patient and the model's frame have it), and what each side says. */
export interface SceneClaim { name: string; drawn: boolean; wanted: boolean; drawnSays: string; wantedSays: string }
/** Some words of the picture with where they are: a card ("card teach") or a name on the figure ("label"). */
export interface Place { place: string; text: string }
export interface FigureRead {
  vw: number; vh: number; safe: readonly [number, number, number, number];
  obstacles: Obstacle[]; labels: FigLabel[]; devices: FigDevice[]; claims: SceneClaim[]; places: Place[];
}
export interface Fault {
  check: FigCheck;
  /** the thing at fault */
  what: string;
  /** what it meets, or what is wrong with it */
  by: string;
  /** how deep, px (0 where it is not a length) */
  px: number;
  /** the share of it involved, 0 to 1 */
  share: number;
}

/** Overlap deeper than this (px) is a collision; under it is rounding or two lines touching. */
export const OVERLAP_PX = 3;
/** The share of the smaller of two names that must be under the other before it counts. */
export const OVERLAP_SHARE = 0.15;
/** A name is cut or covered past this many px (the card check's own DEPTH_PX). */
export const CUT_PX = 2;
/** The share of a name a bar, the footer or a card must hide before it counts. */
export const COVER_SHARE = 0.3;
/** A name or a device under this opacity is leaving or arriving, not shown. */
export const SHOWN_ALPHA = 0.5;
/** Faults kept per check. */
export const MAX_FAULTS = 12;

const r1 = (v: number): number => Math.round(v * 10) / 10;
const area = (b: Box): number => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
const meet = (a: Box, b: Box): Box => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
const depthOf = (b: Box): number => Math.min(b[2] - b[0], b[3] - b[1]);
const pastBy = (b: Box, outer: Box): number => Math.max(0, outer[0] - b[0], outer[1] - b[1], b[2] - outer[2], b[3] - outer[3]);
const words = (s: string): string => s.replace(/\s+/g, ' ').trim().slice(0, 48);
const unionOf = (bs: readonly Box[]): Box => bs.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] as Box);

/** How much of `a` stands under `b`: the deepest overlap of a line of one with a line of the other, and the share of the smaller name's letters it covers. */
function overlapOf(a: FigLabel, b: FigLabel): { px: number; share: number } | null {
  let px = 0, hit = 0;
  for (const p of a.boxes) for (const q of b.boxes) {
    const m = meet(p, q), s = area(m);
    if (s <= 0 || depthOf(m) < OVERLAP_PX) continue;
    px = Math.max(px, depthOf(m)); hit += s;
  }
  const smaller = Math.min(a.boxes.reduce((n, x) => n + area(x), 0), b.boxes.reduce((n, x) => n + area(x), 0));
  return smaller > 0 && hit / smaller >= OVERLAP_SHARE ? { px, share: Math.min(1, hit / smaller) } : null;
}

/** 1. Names that stand on other names. Each pair once; the same two words twice are one fault with the deeper px. */
export function judgeOverlap(labels: readonly FigLabel[]): Fault[] {
  const out: Fault[] = [], seen = new Map<string, Fault>(), shown = labels.filter((l) => l.alpha >= SHOWN_ALPHA && l.boxes.length && l.text);
  for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
    const a = shown[i]!, b = shown[j]!, o = overlapOf(a, b);
    if (!o) continue;
    const [x, y] = [words(a.text), words(b.text)].sort() as [string, string], key = `${x}|${y}`, had = seen.get(key);
    if (had) { had.px = Math.max(had.px, r1(o.px)); had.share = Math.max(had.share, r1(o.share * 100) / 100); continue; }
    const f: Fault = { check: 'overlap', what: words(a.text), by: words(b.text), px: r1(o.px), share: r1(o.share * 100) / 100 };
    seen.set(key, f); out.push(f);
  }
  return out.slice(0, MAX_FAULTS);
}

/** 2. Names and devices that the screen, its safe edges, a bar, the footer or a card cuts or covers. A thing wholly off the screen is parked, not cut. */
export function judgeEdges(r: Pick<FigureRead, 'vw' | 'vh' | 'safe' | 'obstacles' | 'labels' | 'devices'>): Fault[] {
  const out: Fault[] = [], screen: Box = [0, 0, r.vw, r.vh], safe: Box = [r.safe[3], r.safe[0], r.vw - r.safe[1], r.vh - r.safe[2]];
  const seen = new Set<string>();
  const add = (what: string, by: string, px: number, share: number): void => {
    const key = `${what}|${by}`;
    if (!seen.has(key)) { seen.add(key); out.push({ check: 'edge', what, by, px: r1(px), share: r1(share * 100) / 100 }); }
  };
  const judge = (what: string, boxes: readonly Box[], covers: boolean): void => {
    if (!boxes.length) return;
    const box = unionOf(boxes), whole = boxes.reduce((n, b) => n + area(b), 0);
    if (whole <= 0 || area(meet(box, screen)) <= 0) return;
    const offScreen = pastBy(box, screen), offSafe = pastBy(box, safe);
    if (offScreen > CUT_PX) add(what, 'the screen edge', offScreen, 1 - boxes.reduce((n, b) => n + area(meet(b, screen)), 0) / whole);
    else if (offSafe > CUT_PX) add(what, 'the safe area', offSafe, 1 - boxes.reduce((n, b) => n + area(meet(b, safe)), 0) / whole);
    if (!covers) return;
    for (const o of r.obstacles) {
      const under = boxes.reduce((n, b) => n + area(meet(b, o.box)), 0), deep = Math.max(...boxes.map((b) => depthOf(meet(b, o.box))));
      if (under > 0 && deep >= OVERLAP_PX && under / whole >= COVER_SHARE) add(what, o.kind === 'card' ? `the card ${o.id}` : `the ${o.id}`, deep, under / whole);
    }
  };
  for (const l of r.labels) if (l.alpha >= SHOWN_ALPHA && l.text) judge(words(l.text), l.boxes, true);
  for (const d of r.devices) judge(d.name, [d.box], false);
  return out.slice(0, MAX_FAULTS);
}

/** 3. The figure against the slide. A thing drawn that the slide's patient does not have (or not drawn though it has it). */
export function judgeClaims(claims: readonly SceneClaim[]): Fault[] {
  return claims.filter((c) => c.drawn !== c.wanted).slice(0, MAX_FAULTS)
    .map((c) => ({ check: 'scene' as const, what: c.name, by: c.drawn ? `drawn, but ${c.wantedSays}` : `not drawn, but ${c.drawnSays}`, px: 0, share: 1 }));
}

// ── one number, one value ──

/** One quantity said in words: what it is (the words before it), its unit, its value as written and how many decimals it was written with. */
/** `tile`: a chart tile prints its reading twice ("PPG 4.1 4.1 mmHg"); the other numbers of a chart (a cut-off line's "PPG 5 mmHg", an axis value) are not readings. */
export interface Mention { place: string; subject: string; unit: string; value: number; shown: string; decimals: number; tile?: boolean }

const UNITS = ['mL/day', 'mL/min', 'L/min', 'L/day', 'mmHg', 'cm/s', 'kPa', 'mg/dL', 'g/dL', 'mEq/L', 'mmol/L', 'µmol/L', 'umol/L', 'mL/kg', 'mL', 'kg', 'cm', 'mm', 'µm', 'days', 'day', '%'];
const UNIT_RE = UNITS.map((u) => u.replace(/[/.]/g, '\\$&')).join('|');
// a number (commas as thousands), then its unit with nothing glued after it
const MENTION = new RegExp(`(?<![\\w.])([+\\-−–]?)(\\d{1,3}(?:,\\d{3})+|\\d+)(\\.\\d+)?\\s?(${UNIT_RE})(?![A-Za-z0-9/])`, 'g');
/** Words that name nothing, left out of the name a number carries ("the PPG is 16.6" is "ppg"). */
const FILLER = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'of', 'at', 'to', 'in', 'on', 'by', 'for', 'and', 'or', 'with', 'without',
  'its', 'his', 'her', 'their', 'this', 'that', 'it', 'now', 'then',
  'about', 'around', 'near', 'only', 'just', 'still', 'also', 'has', 'have', 'had', 'reads', 'read', 'shows', 'show', 'says', 'rises', 'falls', 'reaches', 'stays',
  'as', 'from', 'than', 'so', 'if', 'when', 'while', 'per', 'each', 'lower', 'higher', 'less', 'more', 'over', 'under', 'above', 'below',
]);
/** What stands before a number to make it a limit, a change or a comparison rather than a reading: not the same quantity as a reading elsewhere. */
const LIMIT_BEFORE = /(?:[≥≤><≈~±]|\b(?:above|below|over|under|least|most|than|from|to|between|vs\.?|versus|against|compared (?:with|to)|up to|down to|by|target|goal|cutoff|threshold|limit)\s*)$/i;
/** "only at an HVPG of about 15.5 mmHg", "only above 15": the number is the point where something changes, not this patient's reading. */
const POINT_BEFORE = /\bonly\s+(?:at|above|below|over|under|when|if|once|after|from|beyond|past)\b[^.;:]*$/i;
const RANGE_AFTER = /^\s*(?:to|–|—|-|→|->|vs\.?|versus|or|and)\s*[+\-−–]?\d/i;
/** "12 mmHg or less", "5 mmHg or higher": a bound said after the number is a limit just as "≥" before it is. */
const LIMIT_AFTER = /^\s*(?:or|and)\s+(?:less|lower|fewer|smaller|below|under|more|higher|greater|larger|above|over|worse|better)\b/i;
/** The words of a unit are not a name ("0.0 L 3.2 mm" on a chart names nothing before the 3.2): a number with only these before it is left out. */
const UNIT_WORDS = new Set(UNITS.map((u) => u.toLowerCase()).concat(['l', 'g', 'm', 's', 'h', 'd']));
/** A chart or a table card prints one name at several points (a curve's start and end, a row per stage):
 *  two of its own values are never one quantity said twice. Against another card or a label it still counts. */
const DATA_PLACE = /^card (?:ladder|table)$/;
/** Words that put a quantity at another moment ("Hb after equilibration", "baseline HVPG", "Hemoglobin to come", "PV once settled"). A name that continues a bare name with one of them is the same
 *  quantity at a later or earlier time, not the same quantity said again: Hb 9.3 now and Hb 7.8 after equilibration are both right (13 Dec review, three false warnings). */
const TIME_WORDS = new RegExp(`^(?:${[
  'after', 'afterwards?', 'before', 'post\\w*', 'pre\\w*', 'later', 'earlier', 'then', 'once', 'settl\\w*', 'equilibrat\\w*', 'equilibrium', 'baseline', 'initial\\w*',
  'immediate\\w*', 'final\\w*', 'eventual\\w*', 'ultimate\\w*', 'peak', 'nadir', 'follow-?up', 'next', 'previous', 'prior', 'last', 'first', 'come', 'coming', 'will',
  'expected', 'predicted', 'projected', 'hours?', 'days?', 'weeks?', 'months?', 'years?', 'minutes?', 'overnight', 'today', 'tomorrow', 'yesterday',
].join('|')})$`);
/** True when the words that follow a bare name say when ("after equilibration", "to come"): the longer name is the quantity at another time. */
export const namesAnotherTime = (rest: string): boolean => rest.split(' ').some((w) => TIME_WORDS.test(w));
const LADDER_PLACE = /^card ladder$/;

/** The quantities a text says: number, unit and the words before the number. A limit ("≥10 mmHg", "above 5 mmHg"), a change ("+11.5"), a range or a comparison
 *  ("10 to 5 mmHg", "from 14 to 9") is not a reading and is left out. */
export function mentionsOf(place: string, text: string): Mention[] {
  const out: Mention[] = [];
  for (const m of text.matchAll(MENTION)) {
    const at = m.index ?? 0, sign = m[1] ?? '', whole = m[2]!, frac = m[3] ?? '', unit = m[4]!;
    if (sign) continue;
    const after = text.slice(at + m[0].length);
    // (a tile prints its value twice, "PPG 4.1 4.1 mmHg": the first copy is not a number that ends the name)
    const twice = new RegExp(`\\b${`${whole}${frac}`.replace('.', '\\.')}\\s+$`);
    const raw = text.slice(Math.max(0, at - 60), at), before = raw.replace(twice, ''), tile = before !== raw;
    if (LIMIT_BEFORE.test(before.trimEnd()) || POINT_BEFORE.test(before) || RANGE_AFTER.test(after) || LIMIT_AFTER.test(after)) continue;
    // the words directly before the number: back to the last mark that ends a thought, or a digit
    // (an earlier quantity in the same run ends the words: "formed 5,060 mL/day, lymph returned 3,760" names "lymph returned", not "day lymph returned")
    const run = before.replace(MENTION, '.').replace(/^[\s\S]*[.;,!?|•·()\d]/, ' ').replace(/[:=]\s*$/, ' ');
    const tokens = (run.match(/[A-Za-zµ][A-Za-zµ'’-]*/g) ?? []).slice(-4).map((t) => t.toLowerCase())
      .filter((t) => !FILLER.has(t) && !UNIT_WORDS.has(t));
    if (!tokens.length) continue;
    const subject = tokens.slice(-3).join(' '), v = Number(`${whole.replace(/,/g, '')}${frac}`);
    const norm = unit === 'umol/L' ? 'µmol/L' : unit === 'day' ? 'days' : unit;
    if (Number.isFinite(v)) out.push({ place, subject, unit: norm, value: v, shown: `${whole}${frac} ${unit}`, decimals: frac ? frac.length - 1 : 0, ...(tile ? { tile } : {}) });
  }
  return out;
}

/** Two values are the same number when they agree at the fewer decimals either was written with ("14" and "14.3" agree; "5,060" and "3,760" do not). */
export function sameNumber(a: Pick<Mention, 'value' | 'decimals'>, b: Pick<Mention, 'value' | 'decimals'>): boolean {
  const d = Math.min(a.decimals, b.decimals), k = 10 ** d;
  return Math.round(a.value * k) === Math.round(b.value * k) || Math.abs(a.value - b.value) <= 1e-9;
}

/** 4. The same quantity said with two values. A quantity is its unit and its name (the words before the number). Two mentions of the same name disagree; a bare name ("Lymph") is also held
 *  against the longer names that begin with it ("Lymph formed"): its value must be one of theirs. Sentences that compare ("from 14 to 9", "10 vs 5") never made a mention. */
export function judgeNumbers(ms: readonly Mention[]): Fault[] {
  const out: Fault[] = [], seen = new Set<string>();
  const add = (a: Mention, b: Mention): void => {
    // (a chart's values are one side: a reading that none of them matches is one fault, not one per value)
    const side = (m: Mention): string => (DATA_PLACE.test(m.place) ? `${m.subject}|${m.place}` : `${m.subject}|${m.shown}`);
    const key = [side(a), side(b)].sort().join('~');
    if (seen.has(key)) return;
    seen.add(key);
    const named = a.subject === b.subject ? a.subject : `${a.subject} / ${b.subject}`;
    out.push({ check: 'number', what: `${named} (${a.unit})`, by: `${a.shown} in ${a.place}, ${b.shown} in ${b.place}`, px: 0, share: 1 });
  };
  const byUnit = new Map<string, Mention[]>();
  for (const m of ms) { const l = byUnit.get(m.unit) ?? []; l.push(m); byUnit.set(m.unit, l); }
  for (const list of byUnit.values()) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i]!, b = list[j]!;
      if (a.subject !== b.subject || sameNumber(a, b)) continue;
      if (a.place === b.place && DATA_PLACE.test(a.place)) continue;
      // (a ladder's cut-off lines say "PPG 5 mmHg" and "PPG 10 mmHg" beside the patient's 17.5 in the words: a line is not a reading, only a tile is held against the other cards)
      if ((LADDER_PLACE.test(a.place) && !a.tile) || (LADDER_PLACE.test(b.place) && !b.tile)) continue;
      // (a chart that prints several values of one name, the patient's reading beside a cut-off line, says each of them: the other card agrees with any one of them)
      const agrees = (chart: Mention, other: Mention): boolean => DATA_PLACE.test(chart.place) && list.some((x) => x.place === chart.place && x.subject === chart.subject && sameNumber(x, other));
      if (agrees(a, b) || agrees(b, a)) continue;
      add(a, b);
    }
    for (const bare of list.filter((m) => !m.subject.includes(' '))) {
      // (a longer name that only says when is the same quantity at another time: "Hb" now and "Hb after equilibration")
      const longer = list.filter((m) => m.subject.startsWith(`${bare.subject} `) && !namesAnotherTime(m.subject.slice(bare.subject.length + 1)));
      const same = list.filter((m) => m.subject === bare.subject);
      if (longer.length && !longer.some((m) => sameNumber(m, bare)) && !same.some((m) => m !== bare && longer.some((q) => sameNumber(q, m)))) add(bare, longer[0]!);
    }
  }
  return out.slice(0, MAX_FAULTS);
}

/** Every fault of a picture's figure, the four checks in order. */
export function judgeFigure(r: FigureRead): Fault[] {
  return [...judgeOverlap(r.labels), ...judgeEdges(r), ...judgeClaims(r.claims), ...judgeNumbers(r.places.flatMap((p) => mentionsOf(p.place, p.text)))];
}

// ── how they are said ──

/** One line a person can act on. */
export function faultText(f: Fault): string {
  const px = f.px ? ` by ${Math.round(f.px)} px (${Math.round(f.share * 100)}% of it)` : '';
  switch (f.check) {
    case 'overlap': return `the name "${f.what}" stands on the name "${f.by}"${px}`;
    case 'edge': return `"${f.what}" is cut or covered by ${f.by}${px}`;
    case 'scene': return `${f.what} is ${f.by}`;
    default: return `${f.what} is said two ways: ${f.by}`;
  }
}

export interface FigureCheck { name: string; ok: boolean; detail?: string }
/** The four checks a picture's faults give. `faults` absent (a state file from an older build) gives none: no false pass. */
export function figureChecks(faults: readonly Fault[] | undefined): FigureCheck[] {
  if (!faults) return [];
  const row = (check: FigCheck, name: string, clear: string): FigureCheck => {
    const mine = faults.filter((f) => f.check === check);
    return { name, ok: mine.length === 0, detail: mine.length ? mine.map(faultText).join('; ') : clear };
  };
  return [
    row('overlap', 'figure names do not stand on one another', 'no name on the figure stands on another'),
    row('edge', 'figure names and devices are whole and clear', 'no name or device is cut by the screen or its safe edges, or covered by a bar, the footer or a card'),
    row('scene', 'the figure shows what the slide says', 'what is drawn agrees with the slide\'s patient'),
    row('number', 'one number, one value', 'no quantity is said with two values on this picture'),
  ];
}
export const FIGURE_CHECK_NAMES = [
  'figure names do not stand on one another', 'figure names and devices are whole and clear', 'the figure shows what the slide says', 'one number, one value',
] as const;
