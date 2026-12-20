# Approved: smooth data-card type across window height (4 Dec 2026)

**Reference:** the mock `/mnt/project-files/mocks/type-smooth/` (`data-card-1440w.png`, `big-number-curve.png`), option B. Mohammad's pick on the card "Make Mac data-card type grow smoothly across window height?": "B: smooth 800 to 900 px". Review T-07.

## Traits
- Under 800 px tall the compact (short) sizes, over 900 the wide sizes, exactly as before. Between them each data-card and instrument role runs in a straight line from one to the other (`bandK` in `card-rules.ts`, 0 at 800, 1 at 900).
- A 1440 x 900 window is unchanged (big number 41.6, data text 18.2); 1440 x 800 and shorter are unchanged (29.6, 13.6). Before: a step at 861 (big 31.1 to 39.8, data text 13.8 to 17.4).
- The words' card is unchanged (its body and title are equal on both sides of 860).
- The stylesheet reads the same line: `--wk` on the card layer root and the `band` class (`slide-scale.ts`), blended in `app-09-tests.css` (`.pz.band`). Phones and an upright iPad are not in the band.
- Applies on every floating screen, so an iPad on its side 801 to 899 px tall (1180 x 820, 1194 x 834) grows with the same line.

## Rejected
- A (smooth 760 to 960): shrinks the full-screen 1440 x 900 data card (big number 41.6 to 38.7).
- Keeping the step.

Tests: `tests/type-smooth.test.ts`; `tests/card-rules-parity.test.ts` keeps the old step as `scaleAt` and checks the blend against it.
