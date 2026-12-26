# printed notes sixth place no removal

Logged: 25 Dec 2026 9:46 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the server check was red on `tests/no-pop.test.ts`: the five-panel trial in `notes-side.ts` made a wrapper node and removed it when it was turned down.
**Fix:** the sixth place is now an empty `.gp-side` in the group's markup (`handout.ts`), hidden while empty. A trial hands it the caption and keys and, if turned down, hands them back; nothing is made or removed. Page plans and measured pages are unchanged.
**To test:** `node --test tests/no-pop.test.ts tests/notes-figure-group.test.ts`; print the Stiffness notes (page 3, two panels a row).
