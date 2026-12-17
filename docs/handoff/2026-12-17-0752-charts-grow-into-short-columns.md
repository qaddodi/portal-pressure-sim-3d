# charts grow into short columns

Logged: 17 Dec 2026 7:52 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the no-shrink ruling eleven talks stood over their frozen blank ceilings. The page maker already sets a chart to a taller drawing where a column ends short (`growTall`, `growTallPics`), but the node model's page lacked `innerHTML` and `contains`, so `growTall` never ran there, and its chart stand-ins carried no taller drawings: the gate judged pages the app does not print.
**Fix:** the model now parses markup into an element, answers `contains`, bounds a sheet's height to its page (so `sheetOver` and `growWide` judge a real overflow), carries the taller drawings a chart really has (`tallOf`: none for a time-axis chart; `STRETCH` and `TIME_AXIS_KINDS` moved to chart-widths.ts so the model can read them) and leaves a running-order page number out of a line's words. App code unchanged but that import move, so the printed pages are the same. lobule, cause-treated, tips-candidacy, day, treatment, masld, stiffness and ten-years are under their ceilings and leave the quarantined list; no talk of 42 rose. Still over: prehepatic, landmark-trials, where-resistance (and hvpg, encephalopathy, varices; hyperdynamic and meso-rex, over at the tip, join the quarantine). No ceiling raised or lowered.
**To test:** `node --test tests/notes-journal-letter.test.ts tests/notes-wide-grow.test.ts`; `node --test tests/notes-blank-gate-red.test.ts` lists what is left.
