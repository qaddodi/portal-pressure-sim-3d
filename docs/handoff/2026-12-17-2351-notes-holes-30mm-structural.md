# notes-holes-30mm-structural

Logged: 17 Dec 2026 11:51 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: no code pushed; a note of what was found (final review 18 Dec, item 6: blank holes of 30 mm or more).

**Problem:** blank holes of 30 mm or more in the printed notes. Coordinator ruling (18 Dec): the rules stand (no heading alone at a column foot, no shrunk figure, no split question), so stop here.
**Fix:** none pushed. Bleed-72h p5 (right column 200 mm blank, wide Fig. 9 waiting overleaf and the plate stories after it unable to run ahead) was cut to 57 mm by a version that lets a story's heading run ahead (`Try.storyAhead`); other threads' pushes closed that hole at 906afdf7a, and the version changed nothing there (320 mm either way), so it was left out (patch: `/mnt/project-files/notes-ten-years-17dec/story-ahead-experiment.patch`).
Holes of 30 mm or more left at 906afdf7a (real pages, viewed; blank run in a column, not last page): Lobule p2 L52, p4 L64, p5 L48, p9 L47, p10 L32/R37, p11 R36; Pregnancy p3 R61; NCPH p8 R40; Varices p6 R52, p8 R45, p10 R30; Bleed-72h p5 R58, p4 L33, p2 R31.
Cause, same in each: the foot sits under a figure, a plate or a whole review question, and the next block opens with a picture or a heading that needs more room than the foot has. Closing them needs a heading alone at a foot, a smaller figure or a split question, all ruled out. Ten years p6/p12 and Tips-complete p10 are the same kind.
**To test:** `npm run notes-pages -- --talks lobule,pregnancy,ncph,varices,bleed-72h --pages all --device letter --out DIR`, then look at the pages named above (figures of an older tip give "the numbers did not come": capture afresh).
