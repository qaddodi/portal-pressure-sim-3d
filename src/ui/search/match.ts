// Search (Ctrl or Cmd K, or /): the matching. Type what you want; a number in the query is the argument ("tips 8", "albumin 2.5"), a time moves the clock ("+3 months", "in 2 weeks").
// Pure: commands in, ranked rows out (docs/approved/search.md). The words of a match are words.ts, shared with the menu's filter; the sheet is SearchSheet.tsx.
import { norm, findable, score, type Findable } from './words.ts';
import { rankSlides, isStop, type SlideIndex } from './rank.ts';
export { norm };

export interface Command {
  group: string; title: string;
  /** lower-cased, accent-free words the query is matched against (title plus keywords) */
  kw: string;
  /** the unit a number in the query is given in ("mm", "%") */
  num: string | null;
  hint: string;
  run(n: number | null): void;
  /** the work behind it exists in the 3D app (an empty field offers only these; typing finds the rest, and running one says it is not here yet) */
  wired?: boolean;
  /** what it is found by: its title's words, keywords and aliases (made on first use) */
  f?: Findable;
  /** the clock's jump: found by a time ("+3 months"), never by words */
  time?: boolean;
  /** a slide of a talk: the talk, the slide's id, its place and kicker */
  slide?: { deck: string; id: string; at: number; kicker: string };
}

export interface Hit { c: Command; num: number | null; score?: number }

/** What an empty field offers: a few of each thing its placeholder names (treatments, structures, patients, time, talks), in that order. */
export const EMPTY_QUOTA: Readonly<Record<string, number>> = { Treat: 3, 'Go to': 2, Patient: 2, Time: 2, Present: 1 };

const DAY: Readonly<Record<string, number>> = {
  d: 1, day: 1, days: 1, w: 7, wk: 7, wks: 7, week: 7, weeks: 7, mo: 30, mos: 30, month: 30, months: 30, y: 365, yr: 365, yrs: 365, year: 365, years: 365,
};
/** The words a typed number is given in: read as the number's, never as words to match. */
const UNIT = /^(mm|l|liters?|litres?|g|dl|gdl|percent|weeks?|wks?)$/;
/** The longest jump the clock takes from Search (ten years: a time course, not a lifetime) */
export const MAX_DAYS = 3650;

export interface Parsed { words: string[]; num: number | null; days: number | null }
/** The query read: its words, its number, and the days it names when it is a time ("+3 months", "in 2 weeks", "6 mo"). */
export function parse(q: string): Parsed {
  const numM = q.match(/-?\d+(\.\d+)?/);
  const num = numM ? parseFloat(numM[0]) : null;
  const t = norm(q).trim().match(/^(?:\+\s*|in\s+)?(\d+(?:\.\d+)?)\s*([a-z]+)$/);
  const days = t && DAY[t[2]!] ? Math.min(MAX_DAYS, Math.max(1, Math.round(parseFloat(t[1]!) * DAY[t[2]!]!))) : null;
  const words = norm(q.replace(/-?\d+(\.\d+)?/g, ' ')).split(/\s+/).filter((w) => w && w !== '+' && !UNIT.test(w));
  return { words, num, days };
}

const fOf = (c: Command): Findable => (c.f ??= findable(c.title, c.kw));

/** Every command the query finds, best first, and whether these are only the closest (a typo forgiven, or nothing answers well).
 *  With the index in, slides are ranked by all their words (rank.ts) and stand after the commands; until then by title and kicker. */
export function find(cmds: readonly Command[], q: string, index: SlideIndex | null = null): { hits: Hit[]; typo: boolean; parsed: Parsed } {
  const parsed = parse(q), { words, num, days } = parsed;
  const out: Hit[] = [];
  const clock = days != null ? cmds.find((c) => c.time) : undefined;
  if (clock) out.push({ c: clock, num: days, score: 100 });
  const ranked = index && days == null && words.length ? rankSlides(index, q) : null;
  const pass = (typos: boolean): Hit[] => {
    const got: Hit[] = [];
    if (!words.length) return got;
    for (const c of cmds) {
      // (a time names the clock: only the other jumps stand beside it, never a row that shares a word like "in")
      if (c.time || (days != null && c.group !== 'Time') || (ranked && c.slide)) continue;
      let s = score(words, fOf(c), typos);
      if (!s) continue;
      if (num != null && days == null) s += c.num ? 6 : c.group === 'Time' ? 0 : -2;
      if (c.slide) s -= 2; else if (c.group === 'Present' || c.group === 'History') s -= 0.5;
      got.push({ c, num: c.num && days == null ? num : null, score: s });
    }
    return got;
  };
  let rest = pass(false), typo = false;
  // (a sentence is a question, not a misspelled command)
  if (!rest.length && !out.length && (!ranked?.hits.length || words.length <= 2)) { rest = pass(true); typo = rest.length > 0; }
  rest.sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || fOf(a.c).title.length - fOf(b.c).title.length);
  if (!ranked) return { hits: [...out, ...rest], typo, parsed };
  const slide = new Map<string, Command>(cmds.flatMap((c) => (c.slide ? [[`${c.slide.deck}/${c.slide.id}`, c] as const] : [])));
  const slides = ranked.hits.flatMap((h) => { const c = slide.get(h.key); return c ? [{ c, num: null, score: h.score }] : []; });
  // (a spelling forgiven inside a sentence needs no note; a short query's does, and so does a weak answer)
  if (!rest.length && !out.length && slides.length) typo = ranked.loose || (ranked.fixed && words.filter((w) => !isStop(w)).length <= 2);
  return { hits: [...out, ...rest, ...slides], typo, parsed };
}

/** The words of a query that say what is wanted: the ones set heavier in a name. */
export const telling = (words: readonly string[]): string[] => words.filter((w) => !isStop(w));

/** The flat ranked list (the first `max`), or for an empty field a few of what works. */
export function search(cmds: readonly Command[], q: string, emptyOrder: readonly string[], max = 12): Hit[] {
  const p = parse(q);
  if (!p.words.length && p.num == null) {
    const left: Record<string, number> = { ...EMPTY_QUOTA }, out: Hit[] = [];
    for (const c of cmds) if (c.wired !== false && !c.time && !c.slide && (left[c.group] ?? 0) > 0) { left[c.group]--; out.push({ c, num: null }); }
    return out.sort((a, b) => emptyOrder.indexOf(a.c.group) - emptyOrder.indexOf(b.c.group));
  }
  return find(cmds, q).hits.slice(0, max);
}

/** A group's name over its rows, said once. */
export const GROUP_NAME: Readonly<Record<string, string>> = {
  Treat: 'Treat', Change: 'Change', 'Go to': 'Go to', Patient: 'Patients', Present: 'Talks', Slide: 'Slides', History: 'Histories', Time: 'Time', Tests: 'Tests', View: 'View', App: 'App',
};
export const groupOf = (c: Command): string => (c.slide ? 'Slide' : c.group);

export type Row =
  | { kind: 'hit'; h: Hit; head: string | null; best?: boolean }
  | { kind: 'more'; group: string; n: number; head: null };
/** The list as the sheet lays it out: the best hit alone on top, then each kind once, in the order its best row ranks, `per` rows each and a row for the rest. */
export function rowsOf(hits: readonly Hit[], per = 3, open: ReadonlySet<string> = new Set()): Row[] {
  if (!hits.length) return [];
  const [best, ...rest] = hits;
  const groups = new Map<string, Hit[]>();
  for (const h of rest) { const g = groupOf(h.c); if (!groups.has(g)) groups.set(g, []); groups.get(g)!.push(h); }
  const out: Row[] = [{ kind: 'hit', h: best!, head: null, best: true }];
  for (const [g, list] of groups) {
    const shown = open.has(g) ? list : list.slice(0, per);
    shown.forEach((h, i) => out.push({ kind: 'hit', h, head: i === 0 ? (GROUP_NAME[g] ?? g) : null }));
    if (shown.length < list.length) out.push({ kind: 'more', group: g, n: list.length - shown.length, head: null });
  }
  return out;
}

/** A command, with its keywords normalised. `when: false` leaves it out (a take-down is offered only for what is in place). */
export function command(group: string, title: string, run: (n: number | null) => void, o: { kw?: string; num?: string | null; hint?: string } = {}): Command {
  return { group, title, run, kw: norm(`${title} ${o.kw ?? ''}`), num: o.num ?? null, hint: o.hint ?? '' };
}
