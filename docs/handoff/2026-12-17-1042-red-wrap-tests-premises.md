# red-wrap-tests-premises

Logged: 17 Dec 2026 10:42 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** four notes tests were red at the branch tip (quarantined, not mine). What turned them red: (1) balanced plate: his 17 Dec ruling (21cdfb79a, a plate with few words stands alone, words beside it) leaves no columns after it, and BALANCE_SLACK_MM is 1 mm where the test asked 0.5. (2) charts-are-figures: the test's six pictures had one name and five bare ones, which picturesApart (46fadc69f) rightly reads as pictures of different kinds, each its own figure. (3) item 32: the heading now stands ahead of the waiting chart in the column foot it left short (headUp, b15d59621; earlier rules), the test wanted it after. (4) cover standfirst (notes-captions test 15): the standfirst ends on more than one word; red since 15 Dec, its owner is the wording thread.
**Fix:** (1) to (3) are stale test premises, updated to what the page maker now does, nothing in src changed. Not fixed: names-face-margin (new red at the tip, from b15d59621: the six figure-and-words blocks all stand as centred hero plates) and the cover standfirst; both stay quarantined with their owners.
**To test:** `node --test tests/notes-wrap.test.ts` (one red left: names-face-margin). Pushed, not yet seen.
