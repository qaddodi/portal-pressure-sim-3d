// A trial pair cut one trial a part: which sentence stands beside which trial (screen-cuts.ts PAIR_WORDS), and where the source goes.
import type { ToolPart } from '../screen-cuts.ts';

/** The 0-based sentences of a trial pair's words that describe each trial (by "deck/slide", then trial id), so a pair cut one trial a part keeps them beside their own;
 *  a trial with none has a bare part (title and card alone), a sentence naming no trial goes with the one it follows. */
export const PAIR_WORDS: Readonly<Record<string, Readonly<Record<string, readonly number[]>>>> = {
  'landmark-trials/groszmann': { groszmann: [0, 1], predesci: [] },
  'landmark-trials/lvtips': { earlytips: [], lvtips: [0, 1] },
  'landmark-trials/monescillo': { monescillo: [0, 1], earlytips: [] },
  'albumin/trials': { answer: [0], attire: [1, 2] },
  'encephalopathy/prevent': { sharma: [0], bass: [1] },
  'tips-candidacy/trials': { earlytips: [0], gavaprosec: [1] },
  'varices/primary': { tripathi: [0, 1], shah: [] },
};

/** A trial pair's parts with the ones that carry no sentence marked bare, as PAIR_WORDS says (a pair it does not name is left as it is). */
export const alignedParts = (key: string, parts: readonly ToolPart[]): readonly ToolPart[] => {
  const own = PAIR_WORDS[key];
  return !own ? parts : parts.map((t) => (t.kind === 'trial' && !own[t.id]?.length ? { ...t, bare: true as const } : t));
};

/** The pair's table when every part of this cut is one trial of it, else undefined (the slide is shared out evenly as before). */
export const pairOf = (key: string, parts: readonly ToolPart[] | undefined, n: number) =>
  parts?.length === n && parts.every((x) => x.kind === 'trial') ? PAIR_WORDS[key] : undefined;

/** Part `i`'s words: its trial's own sentences on the first part that draws that trial, nothing on a later one. */
export function pairLine(pair: Readonly<Record<string, readonly number[]>>, parts: readonly ToolPart[], i: number, said: readonly string[]): string {
  const id = (x: ToolPart | undefined) => (x?.kind === 'trial' ? x.id : '');
  if (parts.findIndex((x) => id(x) === id(parts[i])) !== i) return '';
  return (pair[id(parts[i])] ?? []).map((k) => said[k]).filter((x) => x).join(' ');
}
