// Plain words to a slide (docs/approved/search.md): BM25 over every slide's words, with what a trainee says mapped to what the slides say (ideas.ts). Pure, no model.
// The index is made at build time from the decks (scripts/search-index.mjs), so a changed word is searchable with the next build and nothing is committed to go stale.
import { norm, expand, editDistance } from './words.ts';
import { IDEAS, REWORD } from './ideas.ts';

/** Every slide ("talk/slide") and, per word, the slides that hold it: two base-36 digits for the slide, two for how strongly it holds it. */
export interface SlideIndex { keys: readonly string[]; words: Readonly<Record<string, string>> }

const STOP = new Set((
  'a an and are as at be been being but by can could did do does for from had has have he her hers him his how i if in into is it its may me might my of ' +
  'on or our she should so than that the their them then there these they this those to too was we were what when where which while who whom whose why ' +
  'will with would you your patient patients someone somebody happens happen mean means get gets got getting give given gives tell about after before ' +
  'thing things want need needs use used using one still even also any some more most much many not no don t s up').split(' '));
export const isStop = (w: string): boolean => STOP.has(w);

/** Plurals and endings dropped, so "bleeds", "bleeding" and "bleed" are one word. */
export function stem(w: string): string {
  if (w.length <= 3 || /\d/.test(w)) return w;
  let s = w;
  if (s.endsWith('ies')) s = `${s.slice(0, -3)}y`;
  else if (/(ches|shes|xes|zes)$/.test(s)) s = s.slice(0, -2);
  else if (s.endsWith('s') && !/(ss|us|is|as)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 5 && s.endsWith('ing')) s = s.slice(0, -3); else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
  if (s.length > 3 && /([bdgmnprt])\1$/.test(s)) s = s.slice(0, -1);
  if (s.length > 4 && s.endsWith('e')) s = s.slice(0, -1);
  return s;
}
const plain = (s: string): string[] => norm(s).replace(/\+/g, ' ').split(/\s+/).filter(Boolean);
export const terms = (s: string): string[] => plain(s).filter((w) => !STOP.has(w)).map(stem);

/** One thing asked for: the word typed and its other names, each with how much it counts. */
type Group = { w: string; k: number }[];
const OTHER = 0.7, PART = 0.8;

/** The word as the index knows it: itself, the words it starts (the last one, still being typed), or the nearest spelling. */
function known(raw: string, has: (w: string) => boolean, vocab: readonly string[], typing: boolean): { list: Group; fixed: boolean } {
  const w = stem(raw);
  if (has(w)) return { list: [{ w, k: 1 }], fixed: false };
  if (typing && raw.length >= 3) {
    const starts = vocab.filter((v) => v.startsWith(raw));
    if (starts.length) return { list: starts.map((v) => ({ w: v, k: PART })), fixed: false };
  }
  if (raw.length < 4 || IDEAS.some((i) => i.from.some((p) => p.split(' ').includes(raw)))) return { list: [{ w, k: 1 }], fixed: false };
  let best = '', at = raw.length >= 7 ? 3 : 2;
  for (const v of vocab) {
    if (Math.abs(v.length - w.length) >= at) continue;
    const d = editDistance(w, v);
    if (d < at) { best = v; at = d; }
  }
  return best ? { list: [{ w: best, k: 1 }], fixed: true } : { list: [{ w, k: 1 }], fixed: false };
}

function groupsOf(q: string, has: (w: string) => boolean, vocab: readonly string[]): { groups: Group[]; fixed: boolean } {
  const raw = plain(REWORD.reduce((s, [re, to]) => s.replace(re, to), q)), open = !/\s$/.test(q);
  let groups: Group[] = [], fixed = false;
  raw.forEach((r, i) => {
    if (STOP.has(r)) return;
    const k = known(r, has, vocab, open && i === raw.length - 1);
    fixed ||= k.fixed;
    for (const x of expand([r]) ?? []) if (!STOP.has(x) && stem(x) !== k.list[0]!.w) k.list.push({ w: stem(x), k: PART });
    if (!groups.some((g) => g[0]!.w === k.list[0]!.w)) groups.push(k.list);
  });
  // (HE in capitals is encephalopathy, "he" is a man)
  const said = ` ${raw.join(' ')}${/\bHE\b/.test(q) ? ' confusion' : ''} `;
  for (const idea of IDEAS) {
    const hit = idea.from.filter((p) => said.includes(` ${p} `));
    if (!hit.length) continue;
    const own = new Set(hit.flatMap((p) => p.split(' ').map(stem)));
    const extra = [...new Set(idea.to.flatMap(terms))].filter((w) => !own.has(w)).map((w) => ({ w, k: OTHER }));
    // the words that named the idea and its other names are one thing asked for: it counts once, by the best of them
    const named = groups.filter((g) => own.has(g[0]!.w));
    groups = groups.filter((g) => !named.includes(g));
    const one = [...named.flat(), ...extra];
    if (one.length) groups.push(one);
  }
  return { groups, fixed };
}

export interface Ranked { hits: { key: string; score: number }[]; /** nothing answers well: say these are the closest */ loose: boolean; /** a spelling was forgiven */ fixed: boolean }
/** A row under the best is shown while it scores this much of it, and no more than `MOST`. */
const NEAR = 0.45, MOST = 12;
/** How much of the question (rarer words count more) the best slide holds: under NONE nothing is shown, under LOOSE it is only the closest. */
const NONE = 0.2, LOOSE = 0.45;

export function rankSlides(index: SlideIndex, q: string): Ranked {
  const has = (w: string): boolean => Object.hasOwn(index.words, w), n = index.keys.length;
  const { groups, fixed } = groupsOf(q, has, Object.keys(index.words));
  const score = new Float64Array(n), met = new Uint16Array(n), weight: number[] = [], holds: Set<number>[] = [];
  for (const g of groups) {
    const best = new Map<number, number>();
    let rare = 0;
    for (const { w, k } of g) {
      const list = has(w) ? index.words[w]! : '', df = list.length / 4, idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
      rare = Math.max(rare, k * idf);
      for (let i = 0; i < list.length; i += 4) {
        const d = parseInt(list.slice(i, i + 2), 36), v = k * idf * (parseInt(list.slice(i + 2, i + 4), 36) / 1295);
        if (v > (best.get(d) ?? 0)) best.set(d, v);
      }
    }
    for (const [d, v] of best) { score[d]! += v; met[d]!++; }
    weight.push(rare);
    holds.push(new Set(best.keys()));
  }
  const all: { d: number; score: number }[] = [];
  for (let d = 0; d < n; d++) if (score[d]! > 0) all.push({ d, score: score[d]! * Math.pow(met[d]! / groups.length, 0.3) });
  all.sort((a, b) => b.score - a.score || a.d - b.d);
  if (!all.length) return { hits: [], loose: false, fixed };
  const total = weight.reduce((a, v) => a + v, 0) || 1;
  const cover = weight.reduce((a, v, i) => a + (holds[i]!.has(all[0]!.d) ? v : 0), 0) / total;
  if (cover < NONE) return { hits: [], loose: false, fixed };
  const hits = all.filter((h) => h.score >= NEAR * all[0]!.score).slice(0, MOST).map((h) => ({ key: index.keys[h.d]!, score: h.score }));
  return { hits, loose: cover < LOOSE, fixed };
}
