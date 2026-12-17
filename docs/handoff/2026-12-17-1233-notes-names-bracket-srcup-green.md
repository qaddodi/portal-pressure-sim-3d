# notes-names-bracket-srcup-green

Logged: 17 Dec 2026 1:10 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (1) a catheter figure's names (FHVP, WHVP, HVPG at the tip, prehepatic and hvpg Fig. 4) printed apart from their points: grown to the print type about their middles, HVPG overlapped its bracket and FHVP and WHVP met, the placing then sent them three lines off (they have no point of their own), and the ink relief moved HVPG off the vessel it stands on. (2) Two notes-wrap cases (`every block with a figure wraps` and `figures float and words flow`) went red with eb8943d9d (Try.srcUp): a srcUp version could set a plate's block in the columns, and it balances the last columns.
**Fix:** names-dom.ts stayOnPaper: a name grown onto a bracket is slid back off it (standOffMarks); two names with no point that grew into each other are slid apart by half what they lack (standOffNames); a name right beside a bracket is not moved off vessels (besideMark). notes-pages.ts: a srcUp version that lays fewer plates than the first version is never kept; the test lets the last two columns end level. The notes-wrap quarantine entry is removed.
**To test:** `npm run notes-pages -- --talks prehepatic,hvpg --pages 3 --device letter` (Fig. 4: HVPG right of its bracket); `node --test tests/notes-names-place.test.ts tests/notes-wrap.test.ts`.
