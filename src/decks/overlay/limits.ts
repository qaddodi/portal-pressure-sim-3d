// The model's known limits, said on the slide that shows them (13 Dec 2026, outside review item 4: clinical/model-limits.ts holds the words, the sources and the trace that chose each place).
// The copy stays as it is; this is laid on when a deck loads (decks/overlay.ts withOverlay), by "deck/slide", as one more sentence in the slide's caveat: the caption under the words that the
// card already has (it stands on the slide's last part when the slide is cut, and the notes, the handout and the lecture export read it from there). Laying it on twice changes nothing.
import type { CopiedDeck, CopiedSlide } from '../hp/types.ts';
import { limitLines, limitLine, type LimitId } from '../../clinical/model-limits.ts';

/**
 * The slides that carry a limit, by "deck/slide" (decks/overlay/limits.ts). The trace (13 Dec 2026): every slide of the 31 talks that stand on a drug, a TIPS or an infusion was run with
 * and without it (scripts are in the thread's notes, not the repo), and a slide is here only when the difference reaches a reading its own words, chart or table print.
 *   tips-ascites   the TIPS takes the ascites to nothing: ascites/tips (28 days, 1.7 L to 0), ascites/relation (the course's last point), ascites/summary (the TIPS row), landmark-trials/covered-arms
 *                  (120 days, 6.1 L to 0), tips-candidacy/price (two months, 6.1 L to 0), ten-years/summary (the TIPS row, 1.2 L to 0)
 *   terli-days     the settled state of the drug on the slide: albumin/terli, kidney/terli, treatment/terli (the note stands on its last part, "Terlipressin in a variceal bleed")
 * No slide carries bb-ascites: where a talk gives a beta-blocker and its ascites falls (tipping, recompensation, ten-years, carvedilol), the patient had none to drain when it started and the drug
 * is held back from forming it, the direction PREDESCI found; the two slides that drain a decompensated belly (history/lebrec, history/feu) print the HVPG and heart rate, never the ascites.
 * (The slides that only carry the TIPS state on, such as ascites/complications, tips-complete/workup and the other cards in a TIPS run, print the ascites as one tile among many and carry no line.)
 */
export const SLIDE_LIMITS: Readonly<Record<string, readonly LimitId[]>> = {
  'ascites/tips': ['tips-ascites'],
  'ascites/relation': ['tips-ascites'],
  'ascites/summary': ['tips-ascites'],
  'landmark-trials/covered-arms': ['tips-ascites'],
  'tips-candidacy/price': ['tips-ascites'],
  'ten-years/summary': ['tips-ascites'],
  'albumin/terli': ['terli-days'],
  'kidney/terli': ['terli-days'],
  'ncph/psvd-nodules': ['nrh-stiffness'],
  'ncph/psvd-nodules-trichrome': ['nrh-stiffness'],
  'ncph/nrh-no-ph': ['nrh-stiffness'],
  // (csph-milder: once a talk, on the first slide that reads out the HVPG of the patient with CSPH; docs/decisions.md, 25 Dec 2026)
  'carvedilol/start': ['csph-milder'],
  'cause-treated/before': ['csph-milder'],
  'circulation/define': ['csph-milder'],
  'day/fluid': ['csph-milder'],
  'doppler/relation': ['csph-milder'],
  'hvpg/hvpg': ['csph-milder'],
  'landmark-trials/predesci': ['csph-milder'],
  'masld/alcohol': ['csph-milder'],
  'recompensation/csph': ['csph-milder'],
  'two-lesions/base': ['csph-milder'],
  'varices/collat': ['csph-milder'],
  'where-resistance/a1': ['csph-milder'],
};


/** The caveat with the limits' sentences after what it already says. A caveat that already holds one is left whole. */
export function withLimits(caveat: string | null | undefined, ids: readonly LimitId[]): string {
  const have = (caveat ?? '').trim();
  const add = ids.filter((id) => !have.includes(limitLine(id)));
  return add.length ? [have, limitLines(add)].filter(Boolean).join(' ') : have;
}

/** The deck with the limits on its slides (a copy; the loaded module is never changed). A key naming a slide the deck lacks is an error, so a re-copy cannot leave a note pointing at nothing.
 *  A slide already cut into parts (`<id>-2`, decks/overlay.ts) has the sentence on its last part, so a second pass finds it there and adds nothing. */
export function amendLimits(deck: CopiedDeck): CopiedDeck {
  const mine = Object.entries(SLIDE_LIMITS).filter(([k]) => k.startsWith(`${deck.id}/`));
  if (!mine.length) return deck;
  const ids = new Set(deck.slides.map((s) => s.id));
  for (const [k] of mine) if (!ids.has(k.slice(deck.id.length + 1))) throw new Error(`the model limits name "${k}", and deck "${deck.id}" has no such slide`);
  const by = new Map(mine.map(([k, v]) => [k.slice(deck.id.length + 1), v] as const));
  const partsOf = (id: string) => deck.slides.filter((s) => s.id === id || new RegExp(`^${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-\\d+$`).test(s.id));
  const said = (id: string, lim: LimitId) => partsOf(id).some((s) => String(s.caveat ?? '').includes(limitLine(lim)));
  return {
    ...deck,
    slides: deck.slides.map((s): CopiedSlide => {
      const want = (by.get(s.id) ?? []).filter((lim) => !said(s.id, lim));
      return want.length ? ({ ...s, caveat: withLimits(s.caveat, want) } as CopiedSlide) : s;
    }),
  };
}
