// The HVPG deck as the 3D app plays it: every slide of the deck, in the talk's order but for the PPG slide,
// which plays after the two EUS slides (a review's move, MOVE_AFTER in scripts/source-edits.mjs).
// The four slides of the first slice (route, free, wedge, hvpg) keep their plates:
// a named camera shot, the catheter and the ladder card (the fields SLICE names, read from the one deck, plus the 3D fields below). Their words are the planned deck's.
// (The slice once had its own copy of these four slides, hvpg.ts; every field it kept equalled the deck's, so it is gone: the talk is written once, card 17, 4 Dec.)
// The other nine are planned from the deck's own fields by batch B13b (src/decks/hp), exactly as every other ported deck; their numbers, like the slice's, come from each slide's own state.

import type { Deck, Slide, ShotName } from './schema.ts';
import { DECK as HVPG_BASE } from './hp/data/hvpg.ts';
import { toDeck } from './hp/deck.ts';
import { withOverlay } from './overlay.ts';

interface Plate { shot: ShotName; model?: { preset: string } }

/** The fields each slice slide carries, in the order its card reads them: the rest of a planned slide's fields are not the slice's. */
const SLICE: Record<string, readonly string[]> = {
  route: ['id', 'kicker', 'title', 'line', 'vignette', 'sex', 'terms', 'notes', 'ask', 'cath'],
  free: ['id', 'kicker', 'title', 'line', 'terms', 'notes', 'ask', 'cath'],
  wedge: ['id', 'kicker', 'title', 'line', 'terms', 'notes', 'ask', 'cath'],
  hvpg: ['id', 'kicker', 'title', 'line', 'notes', 'ask', 'cath', 'eq'],
};

/** What the 3D adds to each slice slide. The route slide has no data card (nothing is measured yet). */
const THREE_D: Record<string, Plate> = {
  route: { shot: 'route', model: { preset: 'csph' } },   // (the patient the talk opens on, as the deck's `preset`)
  // (the catheter slides carry the HVPG monitor, not a ladder: one instrument, so the free and wedge slides are the SAME card and the tracing runs on across the balloon's Next, card-keep.js)
  free: { shot: 'free' },
  wedge: { shot: 'wedge' },
  hvpg: { shot: 'hvpg' },
};

/** The shot of the title stop: a talk's one whole-figure frame (hp/cams.ts talkWholeShot, C-07), the same as its `fit` slides and summary tables, so a talk opens and ends on one picture. */
export { talkWholeShot as titleShot } from './hp/cams.ts';

const mutable = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Built at import, and again when the words' size changes (registry.ts). */
export function buildHvpg(): Deck {
  const full = toDeck(withOverlay(HVPG_BASE));
  const plates = new Map(Object.entries(SLICE).map(([id, keys]) => {
    const f = full.slides.find((x) => x.id === id) as Readonly<Record<string, unknown>> | undefined;
    if (!f) throw new Error(`the slice's slide "${id}" is not in the deck`);
    const s = Object.fromEntries(keys.filter((k) => k in f).map((k) => [k, mutable(f[k])]));
    return [id, { ...s, ...THREE_D[id] } as Slide];
  }));
  // (the slice's slides keep their plates; the fields the cards carry beyond the words come from the deck's own slide: the level tab, the guidelines side by side, the causes, the beats)
  const CARD_FIELDS = ['site', 'rail', 'sides', 'pill', 'causes', 'causesHead', 'beats', 'tool'] as const;   // ('tool': the HVPG monitor the free, wedge and result slides ask for; the slice's plates left it out, so its card was the pressures alone)
  // (the slice's words are the planned deck's, never a second copy: a review's edit to a slide's words (scripts/source-edits.mjs) reaches the one copy only, so the slice read the old text until now)
  const WORDS = ['kicker', 'title', 'line', 'notes', 'ask', 'caveat', 'cite', 'vignette', 'question'] as const;
  for (const [id, p] of plates) {
    const f = full.slides.find((x) => x.id === id);
    if (f) for (const k of [...CARD_FIELDS, ...WORDS]) if (k in f) (p as unknown as Record<string, unknown>)[k] = f[k as keyof typeof f];
  }
  // (the quick check is the deck's four questions: the check card pages them on an iPhone on its side, cards/CheckCard.tsx)
  return { ...full, slides: full.slides.map((s) => plates.get(s.id) ?? s) };
}
export const HVPG_DECK: Deck = buildHvpg();
