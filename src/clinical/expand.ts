// {fact:key} in a deck's words, filled in once when the deck loads (decks/source.ts loadSource, say/index.ts), so everything downstream (the cards, the notes, the handout, the tests, the
// lecture export) reads the finished words and nothing else knows the token exists.
//   {fact:csph.hvpg}        the fact as running words:  ≥10 mmHg
//   {fact:csph.hvpg|pill}   the same as the outlined cut-off the card draws:  {≥10 mmHg}  (the existing brace, parsed by ui/text/tokens.ts)
// A key that is not in the table is an error at load, never a blank. The walk copies only what it changes, so a deck with no token is returned as it is.
import { factPill, factText, isFactKey } from './facts.ts';

const TOKEN = /\{fact:([\w.-]+)(\|pill)?\}/g;

/** A fact's words at the start of a sentence begin with a capital ("a fall of 20%" after a full stop reads "A fall of 20%"); a fact that begins with a symbol, a number or a unit is left as it is. */
const sentenceStart = (s: string, at: number): boolean => at === 0 || /(?:^|[.?!]["”)]?)\s+$/.test(s.slice(0, at));
const capital = (t: string): string => (/^[a-z][a-z]* /.test(t) ? t[0]!.toUpperCase() + t.slice(1) : t);

/** A string with its fact tokens filled in. */
export function expandFactText(s: string): string {
  if (!s.includes('{fact:')) return s;
  return s.replace(TOKEN, (m, key: string, pill: string | undefined, at: number) => {
    if (!isFactKey(key)) throw new Error(`{fact:${key}} is not in the clinical facts table (src/clinical/facts.ts)`);
    if (pill) return factPill(key);
    const t = factText(key);
    return sentenceStart(s, at) ? capital(t) : t;
  });
}

const plain = (v: object): boolean => { const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null; };

/** Any plain data (a deck, a table of say lines) with every fact token in every string filled in; unchanged parts are shared with the input. */
export function expandFactsIn<T>(v: T): T {
  if (typeof v === 'string') return expandFactText(v) as T;
  if (Array.isArray(v)) {
    let out: unknown[] | null = null;
    v.forEach((x, i) => { const y = expandFactsIn(x); if (y !== x) (out ??= v.slice())[i] = y; });
    return (out ?? v) as T;
  }
  if (v && typeof v === 'object' && plain(v)) {
    let out: Record<string, unknown> | null = null;
    for (const [k, x] of Object.entries(v)) { const y = expandFactsIn(x); if (y !== x) (out ??= { ...(v as Record<string, unknown>) })[k] = y; }
    return (out ?? v) as T;
  }
  return v;
}
