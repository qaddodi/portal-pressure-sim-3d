# Decks R to W (batch B13c)

> **Since 20 Dec 2026** the deck files are `src/decks/rw/kit/<id>.ts`, the `shunts` talk is folded into others and `src/parity/` is gone.
> Today R to W is 15 talks (`RW_IDS`). Counts and paths below are as written at the time.

> **Authoring note (superseded in part).** How to write or change a slide is now in [`docs/deck-authoring.md`](deck-authoring.md): one overlay, one loader, one author path, templates and in-talk questions. This page stays as the record of how this batch of decks was copied and what its files do.


Sixteen decks, 207 slides, split by deck id with B13a (A to G) and B13b (H to P): `sites`, `stiffness`, `varices`, `treatment`, `shunts`, `tips-doppler`,
`variceal-bleed`, `two-inflows`, `recompensation`, `where-resistance`, `ten-years`, `tipping`, `same-gradient`, `two-lesions`, `tips-candidacy`, `tips-complete`.

## What is here

| Piece | Where | How it stays true |
|---|---|---|
| Words, every slide field | `src/decks/rw/copied/*.ts` (edited directly, 28 Nov 2026) | The 3D files are the source; no script rewrites them. |
| Camera shot of every slide | `src/decks/rw/cams.ts` | Arithmetic on the shared frame (X = (x − 700)/300, Y = (556 − y)/300): a region, box, list of regions or `{ on: [names] }` becomes a shot; `lobule*` and `sinusoid` are the scene's own shots; Circuit regions pass to B7. Shots register as `rw:<deck>/<slide>` (`registerShots`). |
| Numbers | `src/decks/rw/numbers.ts`, `numbers-node.ts` | The presenter's step chain (outline first, `withOverview`) run through the engine host's `sequence`; `{hvpg}`, `{hvpg:0}`, `{ppg@slide}`, `{>=10 mmHg}`, `{#2}`, `[term](key)` parse to pieces and print as the tiles print. `tests/fixtures/rw-numbers.json` is the recorded reading of every slide (`scripts/gen-rw-numbers.mjs`). |
| What each slide needs from other batches | `src/decks/hp/hooks.ts` | one readiness table for every deck (`readiness(slide)`), read from the registries; see `docs/deck-authoring.md` |
| One built deck | `src/decks/rw/plan.ts` | `buildDeck(copiedDeck)` gives words (with pieces), placed camera and shot name, per slide. Nothing 3D is typed by hand. |
| Parity rows | `src/parity/b13c.ts` | 16 `deck:*`, 207 `slide:*` and the 27 `camera:*` rows. Present = words, shot, steps are in; wired = every hook has landed. |


## For a batch that lands a feature

A feature lands where its registry says so (a chart kind done in `ui/charts/kinds.ts`, an instrument that plays in `ui/talk/instruments.ts`, a procedure in `scene/procedures/plays.ts`, a lens, a card in `CARD_LANDED`); `featureOf` in `src/decks/hp/hooks.ts` reads them, and the slides that waited for it turn wired with no other change. `tests/deck-readiness.test.ts` holds it.

## Tests (all fast, node only)

`decks-rw-copy` (every slide of the deck is here, in order, the inventory rows all met), `decks-rw-cams` (every camera places; the frame arithmetic; shots registered),
`decks-rw-hooks` (one test per slide: every need has an owner and the claim equals the registry), `decks-rw-words` (every token, term and `@slide` is real),
`decks-rw-numbers` (every `{value}` has a number; `two-lesions` is run live against the recorded numbers; `RW_FULL=1` runs all sixteen, about two minutes, for the Mac).

## Not done here, on purpose

Auto-typesetting in a slide's line (key words in bold, disease names, a first-mention term) belongs to the card's typesetter, not the deck data. Slide-level extras the presenter builds
for its steps (`trail` for the time-lapse graph, `before` for a procedure's undo) are asked of the engine by the features that need them (`time:lapse`, `procedure:*`).
