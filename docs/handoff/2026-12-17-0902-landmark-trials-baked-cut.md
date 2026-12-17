# landmark-trials-baked-cut

Logged: 17 Dec 2026 9:02 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** `npm run notes-pages -- --talks landmark-trials` failed with "the numbers did not come", so its notes were never reviewed. The same fault reached real users: on a screen class that has its own cuts for the talk (an upright iPhone, the notes sheet), the talk's baked chart file was dropped and every chart was worked out live ("Working this out for the patient on screen"). Also Fig 18's panel legend printed "HE risk (model) 0.49".
**Fix:** root cause: `cutFor` (decks/overlay.ts) kept "the cut the build baked" with this screen's model cuts laid on (card parts, shared words), so its signature differed from the file's (made in node, no screen class) and `trustBaked` refused the file. The baked cut is now the table's own. Test `tests/baked-cut-any-screen.test.ts` compares every talk's baked-cut signature on a phone with the build's (only Landmark trials differed). Panel readings take the printed reading name (`readingName`), "HE risk index 0.49".
**To test:** `node --test tests/baked-cut-any-screen.test.ts tests/notes-panel-readings-words.test.ts`; `npm run notes-pages -- --talks landmark-trials --pages all --device letter` (14 pages, all figures drawn first time).
