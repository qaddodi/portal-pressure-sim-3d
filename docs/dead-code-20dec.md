# Dead code, big files and stores (20 Dec 2026, audit L-group)

Measured with knip 6 (a config outside the repo: entries `src/entry.ts`, `src/main.tsx`, `index.html`, workers; tests and scripts as extra entries for "anywhere", none for "production"; an export used inside its own file is not counted).

## Dead exports (referenced by no file, no test, no script)
knip found 429 (exports and types). 85 of them are named by no other file at all. 15 of those are in `*.generated.*` files and are left (edit the generator, not the output). For the other 70, a declaration used nowhere was deleted, and one still used inside its own file lost only its `export`.
The rest of the 429 are names another file mentions only as a different local symbol; each needs a hand look and none was touched.

## Test-only exports (production never reads them): 606
Split by who reads them (list: `/mnt/project-files/audits/dead-code-20dec/test-only-exports.tsv`):
- 222 read by one test only. These are the real question: either the code is dead production code the test keeps alive, or the test reaches past the public surface. Review per file with the owner of the feature; not deleted.
- 163 constants a test pins (a tunable's value). Keep; the test is asserting a design number.
- 106 read by two tests, 96 by three or more. Shared helpers in effect; the fix is a public entry (an `index.ts` export) rather than a deep import.
- 17 kit `.js` helpers read by one test, 2 read by scripts only (tool APIs).
Concentration: `scene/blood/blood.js` 17, `ui/charts/profile/layout.generated.js` 14, `scene/anatomy/source.ts` 8, `scene/blood/chevron-glsl.ts` 8, `decks/hp/cams.ts` 7.
The 2,243 in the audit counted every named-but-unreferenced export; by import graph it is 606.

## Big files
`file-lines` (scripts/text-ratchets.mjs): a hand-written file under `src/` over 800 lines may not grow, and a new one may not start over (judged against the fork point, like comment-lines). 25 stand over it.
Split so far: `deck/handout.ts` 1400 to 927 (+ `handout-css.ts`: fonts and style sheets); `deck/figures/names-dom.ts` 1728 to 804 (+ `names-marks.ts`, and `clearNames` cut into its passes: `names-clear.ts` runs them in order over the `Field` of `names-field.ts`, with `names-joint.ts`, `names-settle.ts` and the limits in `names-rules.ts`).
Not split, with the reason: `scene/micro3d/lobule3d.ts` (2168) is one 1,750-line class with 47 lines over 200 characters, which a move would count as new long lines; the seams are the helpers before and after the class, then the class's paint, weld and ink methods into modules that take the instance.

## Stores (63 zustand stores in 63 files; `src/state/` holds 4 files)
By folder: `ui/tests` 8 (with `ir`, `endo`, `slide`, `fibro`, `doppler`), `ui/action` 6, `ui/talk` 4, `scene` 4 (+4 in `lobule`, `labels`), `ui/deck` 3, `ui/case` 3, `decks/hp` 2, one each in a dozen more. About 109 direct `setState` or `getState().x =` sites.
Proposal (not moved): keep a store beside its feature, since each is private to it; give `src/state/` only what two or more features share (settings, deck, figure presets, lite, storage scope: already there); write all changes through named actions on the store (`store.getState().act()`), so the direct `setState` sites go to the action; and add a lint rule that a file outside the store's folder may not call its `setState`. Do the rule first (it only counts), move nothing.
