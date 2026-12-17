# split-table-judged-nan-fix

Logged: 17 Dec 2026 12:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** my push 2cb9bc48e made the split table lie: the generator's `judge` took a parameter named `first` that shadowed the walked first part, so every part but the last was judged at a height of NaN and every comparison with NaN passed. Cuts that did not fit were written as if they did (Ascites LVP, Tips-complete waist, Landmark predesci and others), and the model looked as if it disagreed with the page.
**Fix:** the parameter is `cardFirst`, the table is made again: it is honest, with these slides still no cut can fit (short iPhone: Ascites LVP, Landmark forest, predesci, Tips-complete reduce and waist; 18 Pro and short Mac: Tips-complete waist; short Mac: Diuretics), and Albumin trials, Ascites balance, NCPH path-psvdscore, Tips-complete tube get the number of slides they need. The model's paragraph heights match the page (427 of 427 within 2 px, `node scripts/card-drift.mjs`), so the gap was this bug and not the measure.
**To test:** `node --test tests/screen-cuts.test.ts`; `node scripts/gen-screen-cuts.mjs --check`.
