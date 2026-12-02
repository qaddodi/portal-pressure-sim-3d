// {fact:key} in a deck's words, filled in once when the deck loads (decks/source.ts loadSource, say/index.ts), so everything downstream (the cards, the notes, the handout, the tests, the
// lecture export) reads the finished words and nothing else knows the token exists.
//   {fact:csph.hvpg}        the fact as running words:  ≥10 mmHg
//   {fact:csph.hvpg|pill}   the same as the outlined cut-off the card draws:  {≥10 mmHg}  (the existing brace, parsed by ui/text/tokens.ts)
// A key that is not in the table is an error at load, never a blank. The walk copies only what it changes, so a deck with no token is returned as it is.
import { factPill, factText, isFactKey } from './facts.ts';

const TOKEN = /\{fact:([\w.-]+)(\|pill)?\}/g;

/** A string with its fact tokens filled in. */
export function expandFactText(s: string): string {
  if (!s.includes('{fact:')) return s;
  return s.replace(TOKEN, (_, key: string, pill?: string) => {
    if (!isFactKey(key)) throw new Error(`{fact:${key}} is not in the clinical facts table (src/clinical/facts.ts)`);
    return pill ? factPill(key) : factText(key);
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
