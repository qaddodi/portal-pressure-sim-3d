// One notes model for every slide of a talk, read by the printed notes (handout.ts: the full notes) and by the Presenter view (presenter-link.ts), so the two
// cannot say different things (owner, 1 Dec 2026: print notes recommendations 1 to 4, all A; docs/approved/print-notes.md). A slide cut into several cards (overlay.ts SPLIT_PAGES)
// is one block, its note and question once. Per block: where it falls (number, minute, the outline part it is in), the title, the say line, the background (the note without the
// sentences that only name sources), the sources, the question for the room (asked aloud on the two or three picked slides of a talk, src/decks/say/asked.ts; the others are
// "Questions you may get", answered after the talk), and the Do line: what the speaker presses beyond one Next, read from the slide itself, never written by hand.
import type { Deck, Slide } from '../../decks/schema.ts';
import { caseOf } from '../../decks/schema.ts';
import { splitPages, partId } from '../../decks/overlay.ts';
import { copiedOf } from '../../decks/hp/copied-of.ts';
import { procPlanOf, stepsOfPlan } from './procs-plan.ts';
import { stepsOf as hvpgFollows, HVPG_STEPS } from '../talk/hvpg-plan.ts';
import { ASKED } from '../../decks/say/asked.ts';

/** The labels both the paper and the Presenter view print (one place, so they never drift: "Discussion question" was the Presenter view's own word for "Ask the room"). */
export const NOTE_WORDS = {
  say: 'Say', background: 'Background', notes: 'Notes', do: 'Do', ask: 'Ask the room', later: 'Questions you may get', sources: 'Sources',
} as const;

/** The slides of a deck as the notes print them: one block per slide the author wrote, a slide that was cut into several cards (its parts `<id>-2`, `<id>-3`) gathered back into one. */
export function blocksOf(d: Pick<Deck, 'id' | 'slides'>): { at: number; parts: Slide[] }[] {
  const out: { at: number; parts: Slide[] }[] = [];
  d.slides.forEach((s, i) => {
    const last = out.at(-1), base = last?.parts[0];
    const n = base ? splitPages()[`${d.id}/${base.id}`] ?? 0 : 0;
    if (base && n > 1 && last!.parts.length < n && s.id === partId(base.id, last!.parts.length)) last!.parts.push(s);
    else out.push({ at: i, parts: [s] });
  });
  return out;
}

/** Where a slide falls in the talk's time: the minute it starts at, the talk's minutes shared evenly over its slides. */
export function minuteAt(d: Pick<Deck, 'minutes' | 'slides'>, at: number): number | null {
  return d.minutes && d.slides.length ? Math.floor((d.minutes * at) / d.slides.length) : null;
}

/** The outline part a slide is in, as the outline names it (outline.ts outlineOf): the deck's own sections, else its kicker groups when there are three to five; none when the outline
 *  is the slide titles themselves. */
export function sectionOf(d: Pick<Deck, 'slides' | 'sections'>, s: Slide): string | null {
  if (d.sections) {
    for (const [name, keys] of d.sections) if (keys.includes(s.id) || keys.includes(s.kicker)) return name;
    return null;
  }
  const groups = [...new Set(d.slides.map((x) => x.kicker).filter((k) => k && k !== 'Summary'))];
  return groups.length >= 3 && groups.length <= 5 && s.kicker && s.kicker !== 'Summary' ? s.kicker : null;
}

/** A note's own sentences and the ones that only name its sources ("Source: Baveno VIII 4.6; AASLD 2024."), which print apart, small, at the foot of the block. */
export function splitSources(notes: string): { say: string; sources: string[] } {
  const parts = notes.split(/(?<=[.?!])\s+(?=[A-Z(])/);
  const sources: string[] = [], say: string[] = [];
  for (const p of parts) {
    const m = /^Sources?:\s*(.+?)\.?$/.exec(p.trim());
    if (m) sources.push(m[1]!); else say.push(p);
  }
  return { say: say.join(' ').trim(), sources };
}

/** One source line from a block's several (the slide's cite and the note's "Sources:" sentence often name the same guideline, so "Baveno VIII 5.4; PMID 23281973; Baveno VIII
 *  5.3, 5.4" printed twice over; editorial review, 15 Dec 2026). Each item is one citation; the items that name the same document with statement numbers ("Baveno VIII 5.3",
 *  "AASLD 2024 statements 7, 12", "PMID 1, 2") become one, their numbers in order, each once, a number a range already covers left out. Anything else keeps its words, once. */
const LOC = String.raw`(?:RA)?\d+(?:\.\d+)?[a-z]?`;
const LOCS = new RegExp(String.raw`^(.*?)\s+(${LOC}(?:(?:,\s*|\s+(?:to|and)\s+)${LOC})*)$`);
export function mergeSources(list: readonly string[]): string[] {
  const out: (string | { doc: string; locs: string[] })[] = [], docs = new Map<string, { doc: string; locs: string[] }>();
  const key = (l: string): number[] => (/^(RA)?(\d+)(?:\.(\d+))?([a-z]?)/.exec(l) ?? []).slice(1).map((x, i) => (i === 0 ? (x ? 1 : 0) : i === 3 ? (x ? x.charCodeAt(0) : 0) : Number(x ?? 0)));
  const cmp = (a: string, b: string): number => { const x = key(a), y = key(b); for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i]! - y[i]!; return 0; };
  for (const item of list.flatMap((s) => s.split(/;\s*/)).map((s) => s.trim().replace(/\.$/, '')).filter(Boolean)) {
    const m = LOCS.exec(item);
    // (a document is named by words: "Baveno VIII", "AASLD 2024 statements", "PMID"; a bare number list, or a page or figure locator, keeps its own words)
    if (!m || !/[A-Za-z]/.test(m[1]!) || /\b(?:Fig|Table|p)\.?$|\b(?:Figs?|Tables?)$/.test(m[1]!) || !/^(?:Baveno|AASLD|EASL|PMIDs?\b)/.test(m[1]!)) {
      if (!out.includes(item)) out.push(item);
      continue;
    }
    const doc = m[1]!.replace(/\bstatement\b/, 'statements').replace(/^PMID$/, 'PMID');
    const locs = m[2]!.split(/,\s*|\s+and\s+/);
    let g = docs.get(doc);
    if (!g) { g = { doc, locs: [] }; docs.set(doc, g); out.push(g); }
    for (const l of locs) if (!g.locs.includes(l)) g.locs.push(l);
  }
  return out.map((x) => {
    if (typeof x === 'string') return x;
    const ranges = x.locs.filter((l) => / to /.test(l)).map((l) => l.split(' to ') as [string, string]);
    const locs = x.locs.filter((l) => / to /.test(l) || !ranges.some(([a, b]) => cmp(a, l) <= 0 && cmp(l, b) <= 0));
    // (one statement is "statement 12", not "statements 12": Lowering portal pressure p11)
    const doc = locs.length === 1 && !/ to /.test(locs[0]!) ? x.doc.replace(/\bstatements$/, 'statement') : x.doc;
    return `${doc} ${locs.sort((a, b) => cmp(a, b)).join(', ')}`;
  });
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What the speaker does on one slide beyond a single Next, in the order it happens, read from the slide as the talk plays it (presenter-machine.ts beats, procs-link.ts, the HVPG
 *  card's own steps, the teaching card's controls). Empty when one Next is all the slide takes. */
export function doOf(deck: Pick<Deck, 'id' | 'slides'>, s: Slide): string[] {
  const out: string[] = [];
  const i = deck.slides.findIndex((x) => x.id === s.id);
  const cs = (i < 0 ? null : copiedOf(deck.id)?.slides[i]) as { tool?: { kind?: unknown; catheter?: unknown }; cath?: unknown; procedure?: unknown } | null;
  const c = caseOf(s);
  if (c) out.push(`${c.kicker} card first, then Next for the slide`);
  const ix = s.interact?.commit;
  if (ix?.kind === 'choose') out.push(`The room picks one of ${ix.options.length} on the card`);
  else if (ix?.kind === 'predict') out.push('Slide to the room\'s guess on the card');
  const plan = cs ? procPlanOf(cs) : null;
  const steps = plan ? stepsOfPlan(plan).length : 0;
  if (steps === 1) out.push(plan!.auto ? 'The procedure plays by itself' : 'Next plays the procedure');
  else if (steps) out.push(plan!.auto ? `The procedure starts by itself, then one Next a step (${steps} steps)` : `The procedure: one Next a step (${steps} steps)`);
  // (the HVPG card that does not follow a catheter on the figure takes its readings one Next at a time: free, wedged, then the HVPG; HvpgTool.tsx setToolStep)
  if (cs?.tool?.kind === 'hvpg' && !hvpgFollows(cs.tool as Record<string, unknown>, cs.cath)) out.push(`${HVPG_STEPS.length - 1} Nexts take the wedged pressure, then the HVPG`);
  const beats = s.beats?.length ?? 0;
  if (beats) out.push(`${plural(beats, 'more Next', 'more Nexts')} turn${beats === 1 ? 's' : ''} the figure`);
  if (s.lapse?.plays) out.push('The time-lapse plays by itself');
  const cmp = s.controls?.compare?.opts;
  if (cmp?.length) out.push(`Buttons: ${cmp.map((o) => o.label).join(' / ')}`);
  if (s.controls?.whatIf) out.push(`Slider: ${s.controls.whatIf.label}`);
  if (s.controls?.strain) out.push(`Hold: ${s.controls.strain.label}`);
  return out;
}

export interface NoteBlock {
  /** the block's first slide, its index in the deck, its printed number (and the last part's, for a cut slide) */
  at: number; n: number; m: number;
  parts: Slide[];
  kicker: string; title: string;
  section: string | null;
  minute: number | null;
  /** the say line, empty for a slide that has none */
  say: string;
  /** the note's sentences, the sources taken out; `text` turns the note's braces into the slide's readings ({hvpg}), or leaves it as written */
  background: string[];
  sources: string[];
  /** the slide's questions for the room, each with its answer */
  asks: [string, string][];
  /** the question is asked aloud (a pick of the talk's, src/decks/say/asked.ts); otherwise it waits for after the talk */
  asked: boolean;
  /** what the speaker presses beyond one Next, over all the block's parts */
  do: string[];
}

/** Every block of a talk as the notes print it. `sayOf` is the say line (src/decks/say, loaded with the notes); `text` reads a note's braces at its slide. */
export function notesOf(d: Deck, sayOf: (deck: string, slide: string) => string = () => '', text: (t: string, at: number) => string = (t) => t): NoteBlock[] {
  const picks = new Set(ASKED[d.id] ?? []);
  return blocksOf(d).map((b) => {
    const first = b.parts[0]!, n = b.at + 1;
    // (a slide cut into cards carries one note and one question: the first card's, printed once; a later card's own, if it ever has one, follows it)
    const notes = [...new Set(b.parts.map((s) => s.notes).filter(Boolean))];
    // (a question and its answer read the model like the slide's words: "His LSM is {lsm}" prints the slide's number, never a brace and never a number typed apart from the figure, H1)
    const asks = b.parts.map((s) => s.ask).filter((a): a is [string, string] => !!a && !!a[0]).filter((a, i, all) => all.findIndex((x) => x[0] === a[0]) === i)
      .map(([q, a]): [string, string] => [text(q, b.at), a ? text(a, b.at) : a]);
    const background: string[] = [], sources: string[] = [];
    for (const t of notes) {
      const r = splitSources(text(t, b.at));
      if (r.say) background.push(r.say);
      sources.push(...r.sources);
    }
    if (first.cite) sources.push(first.cite);
    return {
      at: b.at, n, m: n + b.parts.length - 1, parts: b.parts, kicker: first.kicker, title: first.title || 'Slide', section: sectionOf(d, first), minute: minuteAt(d, b.at),
      say: sayOf(d.id, first.id), background, sources: mergeSources(sources), asks, asked: b.parts.some((s) => picks.has(s.id)), do: [...new Set(b.parts.flatMap((s) => doOf(d, s)))],
    };
  });
}
