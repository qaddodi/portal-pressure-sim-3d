// What the learner's notes say twice inside one slide's block (owner, 1 Dec 2026: "The pDF notes have repetitions? Why? NO repetitions. At all."): the block's key line (the
// card's own line), the rest of what is on the slide (the case, later cards' lines, the caveat, the readings) and the background, as handout.ts prints them, cut into sentences
// and the clauses a semicolon or colon divides. Two pieces repeat when they share a fact (the same quantity with its unit, or the same share in words: "three quarters") or say
// the same thing in other words (most of the shorter one's content words are in the longer one). The title, the question with its answer and the sources are left out: a
// heading names the slide and a question checks it. Used by tests/notes-no-repeats.test.ts and, for one talk, by `node tests/notes-repeats.ts <talk>`
// (`--blocks` prints each block's pieces too).
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { readFileSync } from 'node:fs';
import { chartsFile, type BakedDeck } from '../src/ui/charts/baked/store.ts';
import { copiedOf } from '../src/decks/hp/deck.ts';
import type { Deck } from '../src/decks/schema.ts';
import type { Fp } from '../src/ui/talk/slide-states.ts';

export type Where = 'key' | 'screen' | 'readings' | 'background';
export interface Piece { where: Where; text: string }
export interface Repeat { slide: string; a: Piece; b: Piece; why: string }

const STOP = new Set(`the a an and or nor of to in on at by for with from is are was were be been being it its this that these those as into than then so but not no each
which who whom whose what when where while about more less most only also can may might will would should could has have had do does did their there they them we you your our
his her he she if out up down over under through same just very here now both all any such own other another how why still even once yet per via upon onto off too much many
some few must shall either neither whether because although though unless until since after before between among against during without within whose one
mmhg kpa cm mm ml dl mg min µl second seconds minute minutes hour hours day days week weeks month months year years percent`.split(/\s+/));
/** A content word, roughly stemmed (veins/vein, raised/raise/raising, pressures/pressure). */
const stem = (w: string): string => w.replace(/ies$/, 'y').replace(/(?:ing|ed|es|s)$/, '').replace(/e$/, '');
const contentWords = (t: string): string[] => t.toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\s-]/g, ' ').split(/[\s-]+/)
  .filter((w) => w.length > 1 && !STOP.has(w)).map(stem).filter(Boolean);
export const wordsOf = (t: string): Set<string> => new Set(contentWords(t));
/** Content words that follow each other ("mesenteric vein", "static column"): what tells "the inferior mesenteric vein joins the splenic vein" from "the splenic and superior
 *  mesenteric veins join", which share their words but not their pairs. */
const pairsOf = (t: string): Set<string> => { const w = contentWords(t); return new Set(w.slice(1).map((x, i) => `${w[i]} ${x}`)); };

/** A quantity with its unit ("2 to 4 cm" gives 2 cm and 4 cm), a share in words, or a percent. */
const QTY = /(?<![\w.])(\d+(?:\.\d+)?)(?:\s*(?:to|–|-|and)\s*(\d+(?:\.\d+)?))?\s?(mmHg|kPa|cm\/s|L\/min|mL\/min|mL|L|cm|mm|g\/dL|mg\/dL|mg|µL|%|minutes?|min|hours?|days?|weeks?|months?|years?)(?![\w/])/g;
const SHARE = /\b(three quarters|two thirds|one third|a third|a quarter|one quarter|half|twice|double|tenfold|threefold|fourfold|twofold)\b/gi;
export function factsOf(t: string): Set<string> {
  const out = new Set<string>();
  const plain = t.replace(/,(?=\d{3})/g, '');
  for (const m of plain.matchAll(QTY)) {
    const u = m[3]!.replace(/^(minute|hour|day|week|month|year)s$/, '$1').replace(/^minute$/, 'min');
    // (the side of a cut-off is part of the fact: her "<75%" is not the rule's "≥75%", an LSM "<10 kPa" not one "≥10 kPa")
    const before = plain.slice(Math.max(0, m.index! - 14), m.index), after = plain.slice(m.index! + m[0].length, m.index! + m[0].length + 9);
    const side = /(?:[<≤]|under|below|less than|up to)\s*(?:about\s*)?$/i.test(before) ? '<' : /(?:[>≥]|above|over|more than|at least|beyond|exceeds?)\s*(?:about\s*)?$/i.test(before) || /^\s*or (?:more|higher|above)/i.test(after) ? '>' : '';
    out.add(`${side}${m[1]} ${u}`);
    if (m[2]) out.add(`${m[2]} ${u}`);
  }
  for (const m of t.matchAll(SHARE)) out.add(m[1]!.toLowerCase().replace(/^(a|one) /, 'one '));
  return out;
}

/** Sentences, then the clauses a semicolon or a colon divides (the colon of a time, "3:1", is not one). */
export const piecesOf = (t: string): string[] => t.split(/(?<=[.?!])\s+(?=[A-Z(“"])/).flatMap((s) => s.split(/;\s+|:\s+(?=[a-zA-Z])/)).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));

const piecesOfClauses = (t: string): string[] => piecesOf(t);

/** How much of the shorter piece the longer one says: the share of its content words found in the other, and how many. */
export const SAME_WORDS = 0.6, MIN_SHARED = 4, SAME_PAIRS = 0.25, MIN_PAIRS = 1;
/** A quantity both pieces give repeats only when they give it about the same thing: a threshold that two different facts share ("HVPG 1 to 5 mmHg is normal", "from 10 mmHg
 *  varices form") is not a repeat. */
export const SAME_SUBJECT = 0.3, MIN_SUBJECT = 2;
const shareOf = (x: Set<string>, y: Set<string>): { share: number; n: number } => {
  const [s, l] = x.size <= y.size ? [x, y] : [y, x];
  let n = 0;
  for (const w of s) if (l.has(w)) n++;
  return { share: s.size ? n / s.size : 0, n };
};
export function overlap(a: string, b: string): { share: number; n: number; pairs: number; np: number } {
  const w = shareOf(wordsOf(a), wordsOf(b)), p = shareOf(pairsOf(a), pairsOf(b));
  return { ...w, pairs: p.share, np: p.n };
}

const text = (h: string): string => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** The sentences of a text, whole (a semicolon or colon does not cut them). */
export const sentencesOf = (t: string): string[] => t.split(/(?<=[.?!])\s+(?=[A-Z(“"])/).map((s) => s.trim()).filter((s) => /[a-z]/i.test(s));

/** The pieces of one printed slide block, in the order they print: clauses, or with `whole` the sentences. */
export function blockPieces(block: string, whole = false): Piece[] {
  const cut = whole ? sentencesOf : piecesOfClauses;
  const out: Piece[] = [];
  const key = /<div class="line-say">([\s\S]*?)<\/div>/.exec(block)?.[1];
  if (key) for (const p of cut(text(key))) out.push({ where: 'key', text: p });
  const screen = /<div class="screen">([\s\S]*?)<\/div>/.exec(block)?.[1];
  if (screen) for (const m of screen.matchAll(/<p( class="rd[^"]*")?[^>]*>([\s\S]*?)<\/p>/g)) {
    if (m[1]) for (const r of text(m[2]!).split(' · ')) out.push({ where: 'readings', text: r.trim() });
    else for (const p of cut(text(m[2]!))) out.push({ where: 'screen', text: p });
  }
  const bg = /<div class="say">([\s\S]*?)<\/div>/.exec(block)?.[1];
  if (bg) for (const m of bg.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)) for (const p of cut(text(m[1]!))) out.push({ where: 'background', text: p });
  return out;
}

/** Every pair of pieces of a block that say one thing twice. The slide's own card (its key line, case and other lines) is what the room sees and is printed as it is: within
 *  it only the same words twice count (a cut slide's cards that carry one line). What the notes add, the background and the readings, must say nothing the card or each other
 *  already says. A question ("Will his flow reverse?") is not a fact. */
export function repeatsOf(slide: string, pieces: Piece[]): Repeat[] {
  const out: Repeat[] = [];
  const card = (p: Piece) => p.where === 'key' || p.where === 'screen';
  for (let i = 0; i < pieces.length; i++) for (let j = i + 1; j < pieces.length; j++) {
    const a = pieces[i]!, b = pieces[j]!;
    if (a.text.endsWith('?') || b.text.endsWith('?')) continue;
    if (card(a) && card(b)) { if (a.text === b.text) out.push({ slide, a, b, why: 'the same words twice' }); continue; }
    const fa = factsOf(a.text), shared = [...factsOf(b.text)].filter((f) => fa.has(f));
    const o = overlap(a.text, b.text);
    if (o.n >= MIN_SHARED && o.share >= SAME_WORDS && o.np >= MIN_PAIRS && o.pairs >= SAME_PAIRS) out.push({ slide, a, b, why: `${Math.round(o.share * 100)}% the same words` });
    else if (shared.length && o.n >= MIN_SUBJECT && o.share >= SAME_SUBJECT) out.push({ slide, a, b, why: `the same ${shared.join(', ')} about the same thing` });
  }
  return out;
}

/** Each slide's numbers, as the build baked them (the readings the notes print). Read from the baked file whatever words it was baked from: the numbers do not move with a
 *  note's words, so a note edited since the bake is still checked against its readings. */
export function fpsOf(d: Deck): Fp[] {
  const copied = copiedOf(d.id);
  let baked: BakedDeck | null = null;
  try { baked = JSON.parse(readFileSync(new URL(`../public/${chartsFile(d.id)}`, import.meta.url), 'utf8')) as BakedDeck; } catch { /* not baked */ }
  const at = new Map((copied?.slides ?? []).map((s, i) => [s.id, i]));
  return d.slides.map((s) => {
    const i = at.get(s.id) ?? at.get(s.id.replace(/-\d+$/, ''));
    return ((i == null ? null : baked?.states[i]?.fp) ?? {}) as Fp;
  });
}

/** A talk's printed slide blocks, each with its number and title. */
export function blocksOfDeck(d: Deck, whole = false): { slide: string; pieces: Piece[] }[] {
  const html = handoutHTML(d, fpsOf(d));
  const blocks = html.split('<section class="slide">').slice(1).map((b) => b.slice(0, b.indexOf('</section>')));
  return blocks.map((b) => {
    const m = /<span class="hn n">([^<]*)<\/span>([^<]*)<\/h2>/.exec(b);
    return { slide: m ? `${m[1]} ${text(m[2]!)}` : '?', pieces: blockPieces(b, whole) };
  });
}

/** Every repeat of a talk's printed notes, by slide. */
export const repeatsOfDeck = (d: Deck): Repeat[] => blocksOfDeck(d).flatMap((b) => repeatsOf(b.slide, b.pieces));

/** A background sentence that retells an earlier slide's sentence of the same talk: two or more of the same quantities and most of the same content words (HVPG 7, 11 and 12 each gave the PPG
 *  rule, 16 Dec). The slide's own card is printed as it is; only a background that comes later is judged, and a rule a later slide applies to its own patient is allowed with its reason. */
export interface Across { a: Piece; b: Piece; from: string; to: string }
export function repeatsAcross(d: Deck): Across[] {
  const bl = blocksOfDeck(d, true), out: Across[] = [];
  for (let i = 0; i < bl.length; i++) for (let j = i + 1; j < bl.length; j++) for (const b of bl[j]!.pieces) {
    if (b.where !== 'background' || b.text.endsWith('?')) continue;
    for (const a of bl[i]!.pieces) {
      if (a.text.endsWith('?') || a.where === 'readings') continue;
      const fa = factsOf(a.text), shared = [...factsOf(b.text)].filter((f) => fa.has(f)), o = overlap(a.text, b.text);
      if (shared.length >= 2 && o.n >= 3 && o.share >= 0.6) out.push({ a, b, from: bl[i]!.slide, to: bl[j]!.slide });
    }
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { loadBuiltin, deckOrder } = await import('../src/decks/registry.ts');
  // (no bake here: fpsOf reads the baked files whatever words they were baked from, so editing a note never waits on a bake)
  const show = process.argv.includes('--blocks'), want = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  let n = 0;
  for (const id of want.length ? want : deckOrder()) {
    const d = await loadBuiltin(id);
    if (!d) { console.log(`${id}: no such talk`); continue; }
    if (show) for (const b of blocksOfDeck(d)) console.log(`\n${id} · slide ${b.slide}\n${b.pieces.map((p) => `   [${p.where}] ${p.text}`).join('\n')}`);
    const r = repeatsOfDeck(d);
    n += r.length;
    for (const x of r) console.log(`${id} · slide ${x.slide} · ${x.why}\n   [${x.a.where}] ${x.a.text}\n   [${x.b.where}] ${x.b.text}`);
  }
  console.log(`${n} repeats`);
}
