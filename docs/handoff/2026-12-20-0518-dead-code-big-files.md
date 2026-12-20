# dead-code-big-files

Logged: 20 Dec 2026 5:18 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit L-group) dead exports, 25 hand-written files over 800 lines with nothing to stop more, and 63 stores with no stated arrangement.
**Fix:** 70 dead exports removed or un-exported (typecheck and lint clean); new lint ratchet `file-lines` (scripts/text-ratchets.mjs): a `src/` file over 800 lines may not grow and a new one may not start over;
`deck/handout.ts` 1400 to 927 lines (new `handout-css.ts`), `deck/figures/names-dom.ts` 1728 to 1525 (new `names-marks.ts`), same exports, no behaviour change.
Root cause of the growth: nothing measured a file's size, and a removal left what a test imported. The report on the 606 test-only exports, the big files left and the stores is `docs/dead-code-20dec.md`.
**To test:** `node --test tests/lint-rules.test.ts tests/notes-print.test.ts`; print notes for any talk and compare with before (the CSS text is the same string).
