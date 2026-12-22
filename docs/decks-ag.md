# Decks A to G (batch B13a)

> **Since 20 Dec 2026** the deck files have no `.copied` in their names (`src/decks/ag/<id>.ts`), the `gradients` talk is folded into HVPG, and `src/parity/` is gone.
> Today A to G is 13 talks (`AG_IDS` in `src/decks/ag/raw.ts`). Counts and paths below are as written at the time.

> **Authoring note (superseded in part).** How to write or change a slide is now in [`docs/deck-authoring.md`](deck-authoring.md): one overlay, one loader, one author path, templates and in-talk questions. This page stays as the record of how this batch of decks was copied and what its files do.


The 14 decks whose ids run albumin to gradients (albumin, ascites, budd-chiari, carvedilol, cause-treated, choose-treatment, circuit, circulation, day,
doppler, encephalopathy, endoscopy, gastric-varices, gradients): 167 slides. H to P and R to W are other batches.

| What | Where | How it is made |
|---|---|---|
| The decks, every slide field | `src/decks/ag/<id>.copied.ts` | edited directly (the 3D files are the source since 28 Nov 2026) |
| The camera regions | `src/decks/ag/regions.generated.ts` | kept here |
| The engine's numbers per slide, and every `{brace}` value as it prints | `tests/fixtures/deck-numbers-ag.json` | recorded once; frozen |
| A slide's camera | `src/decks/hp/cams.ts` `camPlan` | the one live planner, on the placed anatomy's boxes (the helper `ag/shots.ts` was retired in 05e570ce) |
| What a slide needs, and who owns each need | `src/decks/hp/hooks.ts` | one readiness table for every deck (`readiness(slide)`); see `docs/deck-authoring.md` |
| The model chain (what the engine host's `sequence` plays) | `src/decks/hp/numbers.ts` (`chainOf`) | the presenter's rule, one copy for every deck |
| `{pv}`, `{pv:0}`, `{co@slide}`, `{6 to 8 g}`, `{>=10 mmHg}`, `{#2}` | `src/ui/text/tokens.ts` | `valueText` is the formatter |
| Parity rows | `src/parity/b13a.ts` | `deck:*` and `slide:*` rows, derived |

**Present and wired.** A slide is present when its words, steps and camera are here. It is wired when every feature it needs has landed (`readiness(slide).wired`, `src/decks/hp/hooks.ts`). All 516 slides of the 42 decks are wired, and `tests/deck-readiness.test.ts` holds that, and that no slide needs a feature nobody owns.

**Loading.** `loadAgDeck(id)` imports one deck on demand, with the 3D overlay laid on. To show a slide the presenter plans it (`src/decks/hp/plan.ts`).

**Checks.** `node --test tests/decks-ag.test.ts` (6 s): ids and order equal the inventory, one test per slide (needs known, owned, equal to the golden list, no field of
a slide dropped), every `{number}` equals its recorded print, and the first model step of five decks replays to the
fixture's digits. The whole 14-deck replay is slow (about 90 s).
