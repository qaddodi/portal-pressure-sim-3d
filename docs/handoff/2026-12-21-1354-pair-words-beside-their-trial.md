# Trial pair words stand beside their own trial

Logged: 21 Dec 2026 1:54 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a pair of trials cut one trial a part shared the slide's sentences evenly, in order. Landmark trials 7 said "timolol was no better than placebo" beside the PREDESCI card; Albumin trials put the MACHT sentence beside ATTIRE's card alone.
**Fix:** `PAIR_WORDS` (screen-cuts.ts) says which sentences describe which trial, for all seven pair slides. Each trial's sentences stand on the first part that draws it, a trial with none has a part of its own (title and card), the source stays with the words. The generator marks those parts bare; a test fails a pair slide without an entry.
**To test:** Mac, Landmark trials 6 to 7 (timolol words, then PREDESCI alone), 15 to 16 (Early TIPS alone, then the words with the larger trial); `node --test tests/screen-cuts.test.ts`.
