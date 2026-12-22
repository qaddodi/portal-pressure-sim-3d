# slide layout check

Logged: 22 Dec 2026 10:49 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** walking every slide at iPhone, iPad and Mac sizes found cut-off tables, cards and ladders, and pressure ladders whose rows overlapped on a Mac.
**Fix:** four slides are split where they do not fit; a pressure ladder's words step down (never under 12 px) until it stands in its box; small wording and size faults.
**To test:** Mac: Lowering portal pressure, "Where does the pressure fall". iPhone: the same, and Gastric varices' last slides. `npm run layout-check` takes `--words-top --safe --screen`.
