// A talk's states from the file the build baked (decodeResults). The build bakes each talk once, at the cuts every screen shares (overlay.ts SPLIT_PAGES); a screen that cuts a slide once more
// (an upright phone under 800 px high: overlay.ts SHORT_PHONE_PAGES) plays more slides than the file has. Before, its whole file was refused and the talk's states were worked out live, 13 to
// 18 s before the first card (12 Dec, iPhone 440 x 736, Albumin 8 and Who should get a TIPS 16), and then a file of its own was baked for it. Now the file is decoded against the deck at the
// baked cuts (hp/copied-of.ts bakedCutOf) and every slide the screen shows takes its state by id: a part the file does not have takes the state of the slide it was cut from (a later part's own
// step changes nothing: amendSplitPages leaves the patient on the first part).
import { chainOf, type StepResult } from './numbers.ts';
import { decodeResults } from '../../ui/charts/baked/store.ts';
import { bakedCutOf } from './copied-of.ts';
import type { CopiedDeck } from './types.ts';

type Baked = Parameters<typeof decodeResults>[0];

export function decodeBakedStates(deck: CopiedDeck, results: Baked): StepResult[] | null {
  const direct = decodeResults(results, chainOf(deck.slides), deck.slides.length);
  if (direct) return direct;
  const cut = bakedCutOf(deck.id);
  if (!cut || cut === deck) return null;
  const base = decodeResults(results, chainOf(cut.slides), cut.slides.length);
  if (!base) return null;
  const at = new Map(cut.slides.map((s, i) => [s.id, i] as const));
  const used = new Set<number>(), out: StepResult[] = [];
  for (const s of deck.slides) {
    const i = at.get(s.id) ?? at.get(s.id.replace(/-\d+$/, ''));
    if (i === undefined) return null;
    out.push(used.has(i) ? structuredClone(base[i]!) : base[i]!);
    used.add(i);
  }
  return out;
}
