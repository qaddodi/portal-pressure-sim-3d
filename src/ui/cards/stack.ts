// The cards that are on screen in one place (a slot): the one that is in, and any that are still leaving. A new card entering marks the
// one before it as leaving (it drops and fades while the new one rises), so nothing pops out and nothing pops in. Pure, so a test can walk it.

import type { CardId } from '../layout/plan.ts';

/** `pre`: a card of the NEXT slide, built out of sight while this one is read (CardLayer, next-cards.ts): it is no card on screen, answers no query for one, and becomes `in` when its slide comes. */
export interface Entry { key: string; id: CardId; phase: 'in' | 'out' | 'pre' }
export interface Wanted { key: string; id: CardId }

export const EXIT_MS = 220;

/** What a card's frame shows: hidden (`wait`) until it is measured and let in (`shown`). One whose slide goes before that was never seen: it stays hidden and is taken out,
 *  where it used to lose its hidden style, stand up whole and then fade (25 Dec: Gastric varices 10 to 11, pressed while its chart was still being drawn). */
export const framePhase = (out: boolean, measured: boolean, shown: boolean): 'wait' | 'in' | 'out' =>
  (out && shown ? 'out' : !out && measured && shown ? 'in' : 'wait');

export function reconcile(entries: Entry[], wanted: Wanted | null): Entry[] {
  const cur = entries.find((e) => e.phase === 'in') ?? null;
  if (cur && wanted && cur.key === wanted.key) return entries;
  if (!cur && !wanted) return entries;
  const out: Entry[] = entries.map((e) => (e.phase === 'in' ? { ...e, phase: 'out' as const } : e));
  // a card that was leaving and is wanted again comes back in (a quick Back after Next): reuse it, do not mount a second copy
  if (wanted) {
    const back = out.findIndex((e) => e.key === wanted.key);
    if (back >= 0) out[back] = { ...out[back], phase: 'in' };
    else out.push({ key: wanted.key, id: wanted.id, phase: 'in' });
  }
  return out;
}

/** The card of the next slide that stands built and hidden (`pre`), or none: a card that is not the one named goes, the one named is added unless a card of its key is already in the stack.
 *  `reconcile` takes a `pre` card in as it takes back a leaving one (same key, same place in the list), so the card that was built is the card that comes in. */
export function prepare(entries: Entry[], pre: Wanted | null): Entry[] {
  const kept = entries.filter((e) => e.phase !== 'pre' || (!!pre && e.key === pre.key));
  const next = pre && !kept.some((e) => e.key === pre.key) ? [...kept, { key: pre.key, id: pre.id, phase: 'pre' as const }] : kept;
  return next.length === entries.length && next.every((e, i) => e === entries[i]) ? entries : next;
}

export const drop = (entries: Entry[], key: string): Entry[] => {
  const e = entries.find((x) => x.key === key);
  return e && e.phase === 'out' ? entries.filter((x) => x.key !== key) : entries;
};
