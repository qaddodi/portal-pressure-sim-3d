# dock-sideways-row-and-talk-fill

Logged: 20 Dec 2026 Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (audit H4) on a phone held sideways (667 x 375, 844 x 390) the dock and the view selector were a 875 px row centred by a guessed 99 px, so Anatomy to Sinusoid ran off the screen. (audit M1) in a talk with no glass the dock kept its own fill while only its parts faded, a blank bar over Previous and the slide count.
**Fix:** H4: the dock and the pill take one plan from their own widths (`src/ui/shell/dock-fit.ts`, measured by `use-dock-fit.ts`): one row when both fit the usable width (screen less safe insets and an 8 px edge), else the pill centred over the dock, else also without the readings when the dock alone is wider than the room. room.ts publishes the bounds (`--dock-pair-x`, `--dock-pair-w`). M1: the dock owns no fill in a talk in any blur state (glass.css), its `::before` and fill ease out with the parts (chrome-3d.css).
**To test:** `node --test tests/dock-markup.test.ts tests/deck-fade-blur.test.ts`. Not yet seen on a device: a layout check at 568, 667, 736, 812, 844 and 932 wide, upright to sideways to upright.
