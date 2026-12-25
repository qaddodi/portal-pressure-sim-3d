# iphone remote two checks on the combined build

Logged: 22 Dec 2026 3:17 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the combined build failed two checks on the iPhone remote's code: the talk-timer button was not named as an action, and the computer's drawing canvas was not on the list of flat canvases.
**Fix:** both are named where the checks keep their lists, each as what it is (a button that only opens the timer; a flat canvas with no GPU context). No change to the app.
**To test:** `node --test --test-force-exit tests/capture-choosers.test.ts tests/webgl-budget.test.ts`
