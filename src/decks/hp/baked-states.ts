// A talk's states from the file the build baked (decodeResults), also on a short phone. The build bakes a talk with the cuts every screen gets (SPLIT_PAGES); an upright phone under 800 px high
// is cut once more (overlay.ts SHORT_PHONE_PAGES: Albumin 14, Treatment, Who should get a TIPS 16), so its slide count is one more than the file's and the whole file was refused: the talk's states
// were worked out live, 13 to 18 s before the first card (12 Dec, iPhone 440 x 736, Albumin 8 and Who should get a TIPS 16). A later part of a table cut is the table's own state again, so the
// file is read with those parts left out and each takes the result of the part before it.
import { chainOf, type StepResult } from './numbers.ts';
import { decodeResults } from '../../ui/charts/baked/store.ts';
import { SHORT_PHONE_PAGES } from '../overlay.ts';
import type { CopiedDeck } from './types.ts';

type Baked = Parameters<typeof decodeResults>[0];

export function decodeBakedStates(deck: CopiedDeck, results: Baked): StepResult[] | null {
  const direct = decodeResults(results, chainOf(deck.slides), deck.slides.length);
  if (direct) return direct;
  const cuts = new Set(Object.keys(SHORT_PHONE_PAGES).filter((k) => k.startsWith(`${deck.id}/`)).map((k) => `${k.slice(deck.id.length + 1)}-2`));
  const keep = deck.slides.filter((s) => !cuts.has(s.id));
  if (!cuts.size || keep.length === deck.slides.length) return null;
  const base = decodeResults(results, chainOf(keep), keep.length);
  if (!base) return null;
  const out: StepResult[] = [];
  let k = 0;
  for (const s of deck.slides) {
    if (cuts.has(s.id) && out.length) out.push(structuredClone(out[out.length - 1]!));
    else out.push(base[k++]!);
  }
  return out;
}
