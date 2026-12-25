# Faster model steps

Logged: 22 Dec 2026 10:34 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** he picked "Faster model": quicker response when a drug or patient changes, with the same numbers.
**Fix:** engine PR 127 (main 87d93b35), pinned here. Each model step no longer reads the 119 shut stent-tool vessels, looks for narrowings and clots when there are none,
or works out fixed reference values again. A 40 s bedside run-in and a patient's disease days are about a quarter to a third faster in node (no device reading yet).
Numbers are identical to the bit: state fingerprints at 9 points of each of the 21 presets match, and the engine's full local run passed 113 of 113.
**To test:** change a drug or patient on any slide and see the same readings, sooner; `npm run repin -- --check`.
