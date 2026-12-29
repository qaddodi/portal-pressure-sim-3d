# the contents list at the head of a printed column

Logged: 29 Dec 2026 2:06 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on page 2 of the Sites notes the rule sat on "In this chapter" and the words after the list had no space. A block at the head of a column lost its padding and kept its top rule.
**Fix:** `handout-css.ts`: the contents list, aims, question and case lose the rule with the space there; words that follow the contents list keep 4 mm. The app's own Print notes uses the same styles.

**Test:** `node --test tests/notes-heads.test.ts`. A local print of Sites shows the gap, same 11 pages. The recorded page layouts were not re-measured.
