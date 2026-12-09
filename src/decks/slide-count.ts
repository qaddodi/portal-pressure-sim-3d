// A built-in talk's own slide count, as the menu reads it without loading the talk: the one table scripts/gen-slide-counts.mjs counts from the decks (rule 11, one source per number).
import { SLIDE_COUNTS } from './slide-counts.generated.ts';

export function slideCountOf(id: string): number {
  const n = SLIDE_COUNTS[id];
  if (n == null) throw new Error(`no slide count for talk "${id}": run node scripts/gen-slide-counts.mjs`);
  return n;
}
