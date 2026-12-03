// The state each compare button on a slide's words card puts the patient in, worked out in node with the very function the page presses with (talk/variant-state.ts variantStateOf) and the
// engine core on this thread (charts/baked/make.ts nodeEngine). The lecture export prints every button's words with its own readings and tiles from it, and the prose-token test
// (tests/prose-tokens.test.ts) expands every button's words in it: before, every button printed the slide's own numbers (review 3 Dec, 01-clinical F5 / H4, 04-slides X9).
import type { Deck } from '../../../decks/schema.ts';
import type { CopiedDeck } from '../../../decks/hp/types.ts';
import { chainOf, stepOf, type StepResult } from '../../../decks/hp/numbers.ts';
import { variantWords, type CompareOpt } from '../../../decks/controls.ts';
import { variantStateOf, replayOf, type Seq, type Picked, type Replay } from '../../talk/variant-state.ts';
import { bakedById, decodeResults } from '../../charts/baked/store.ts';
import type { Fp } from '../../text/tokens.ts';

/** One button: its label, the words it brings to the card (the slide's own when it brings none), and the readings after it is pressed (null: it does not move the model). */
export interface ButtonState { label: string; title: string; line: string; fp: Fp | null; own: boolean }

/** Whether a button moves the model (not a lens, a Doppler gate or an instrument option): controls-run.ts movesModel. */
export const movesModel = (o: CompareOpt): boolean => o.how !== 'lens' && !o.gate && !o.tool;

/** The deck's chain results whole (snapshots and bases), from its baked file; null when the file is missing or made from other words. */
export function deckResults(copied: CopiedDeck): StepResult[] | null {
  return decodeResults(bakedById(copied.id)?.results, chainOf(copied.slides), copied.slides.length);
}

/** Every slide's buttons and the state each gives, by slide id. `seq` is the engine's sequence (nodeEngine().sequence in node). `want` picks the buttons worth working out
 *  (a test that reads only some words); the others come back with no state. */
export async function buttonStates(
  deck: Deck, copied: CopiedDeck, results: readonly (StepResult | undefined)[], seq: Seq, want: (line: string) => boolean = () => true,
): Promise<Record<string, ButtonState[]>> {
  const out: Record<string, ButtonState[]> = {};
  const cache = new Map<string, Promise<Picked>>();
  for (let i = 0; i < deck.slides.length; i++) {
    const slide = deck.slides[i]!, opts = slide.controls?.compare?.opts ?? [];
    if (!opts.length) continue;
    const own = results[i];
    const cs = copied.slides[i];
    // (a parameter button on a slide that lives days lives them again with its change: controls-run.ts replayAt; every other press is worked out from the slide's own state)
    const replay: Replay | undefined = i > 0 && cs ? replayOf(stepOf(cs) as Replay['step'], results[i - 1]) : undefined;
    const rows: ButtonState[] = [];
    for (const o of opts) {
      const at = o.slide ? deck.slides.find((s) => s.id === o.slide) ?? null : null;
      const w = variantWords(slide, o, at);
      if (!movesModel(o) || !want(w.line)) { rows.push({ label: o.label, title: w.title, line: w.line, fp: null, own: !!o.own }); continue; }
      const j = o.slide ? deck.slides.findIndex((s) => s.id === o.slide) : i;
      const ctx = { slideKey: `${deck.id}/${slide.id}`, ...(o.how === 'params' && replay ? { replay } : {}) };
      const got = await variantStateOf(seq, cache, ctx, o, own, results[j]).catch(() => null);
      const fp = (got?.state?.fp ?? (o.own || got?.state === null ? own?.fp : null) ?? null) as Fp | null;
      rows.push({ label: o.label, title: w.title, line: w.line, fp, own: !!o.own });
    }
    out[slide.id] = rows;
  }
  return out;
}
