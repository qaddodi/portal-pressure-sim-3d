# dead styles pruned

Logged: 22 Dec 2026 2:06 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** two dead-code checks were red on the preview and no push gate selected them: 26 classes named by stylesheets that nothing sets (ceiling 18), and `--fr-fill` set but read nowhere.
**Fix:** the rules of all 26 classes are pruned (17 remain, only inside `:not()`/`:is()`), and `--fr-fill` is gone. Nine of the 26 showed up when the dead code sweep removed the last
unused code that still spelled them. No source or page sets any of the 26; their only other mentions are comments and test lists. `tests/b11-shell.test.ts` no longer asks for one of those rules.
**To test:** `node --test tests/dead-css.test.ts tests/unread-props.test.ts`. Nothing should look different on screen.
