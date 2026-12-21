# Two-trial card: results first, fits one card

Logged: 21 Dec 2026 10:27 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the two-trial card (Landmark trials 6, timolol and PREDESCI) put the results last and was cut off at the bottom on a 1440 x 900 Mac (his mock 46 / 66).
**Fix:** `pair.ts` lays out the results first: each trial's shares large (treatment accent, other grey) with the arm's name under, the result in bold, then Who, Treatment, Counted with one hairline across both columns. Shares sit side by side where they fit, else stack; nothing shrinks.
**To test:** `node --test tests/charts-trialpair.test.ts`; open Landmark trials slide 6 on a Mac and an iPhone.
