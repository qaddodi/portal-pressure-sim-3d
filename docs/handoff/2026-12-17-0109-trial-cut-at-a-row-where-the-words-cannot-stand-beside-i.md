# Trial card cut at a row where the words cannot stand beside it (Claude, thread "Split slides instead of shrinking text")

Logged: 17 Dec 2026 1:09 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** text never shrinks (his 16 Dec ruling), but on a short iPhone the words beside a whole trial card still zoomed to 0.81 (Varices, PREDESCI) and 0.97 (Albumin trials): no cut of the words fit beside the card, and the trial was cut at a row only when the card alone was too tall.
**Fix:** the split generator (`scripts/gen-screen-cuts.mjs`) now also cuts a trial at a row (its Patients/Treatment/Outcome lines, then its result) when no cut of the words fits beside it whole, and keeps that cut only where it lets the words stand. The generated table writes each card's part list once (`P1`, `P2`...), read by every class. Tried and taken back out: letting drawings (path, panes, stent) shrink before the words. A walk on both iPhones showed most cannot go as small as the words need, so nine data cards zoomed instead to save four slides.
Walk at the tip before this (402 x 736, 31 talks): cut cards 22 to 3 since 16 Dec, slides with any shrink 35. Teaching cards with long compare-button lines are most of what still shrinks.
**To test:** `node --test tests/screen-cuts.test.ts`; on iPhone, Varices (PREDESCI slide) and Albumin trials: words full size, the trial over two slides.
