# shorter shader wait when a talk opens

Logged: 25 Dec 2026 12:31 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the 25 Dec app review (speed F1, F2, F4; render F5): a talk link built all 102 shader programs under the splash (about 11.5 s on his
iPhone with none cached), because the warm split ran only on a bare address. The vessel's veil copy was a second program, and the dart's size was
typed into shader text, so any retune of it threw away every compiled program that draws darts.

**Fix:**
- The warm split runs on talk, slide, patient and home links too (`splitStart`, `warm-split.ts`). The splash waits for the link's first slide
  to land (`boot/link-shown.ts`, at most 6 s), builds what that picture draws, and the rest follows the lift. If a slide needs a shader still
  waiting, it is built at once (`buildShown`); a talk that is running asks for all the rest together.
- The veil is a uniform (`veilCopy`), so it and the tube are one program. The dart's size is one uniform (`uChevHead`).
- Headless counts before the splash lifts: `?script=ascites` 102 before, 27 after; `?script=hvpg&slide=9` 102 before, 36 after.

**Checked:** 11 figure pictures, old build against new, software renderer (not a phone). They match as closely as two loads of the old build do;
moving drops, the pool and the liver's nodules differ from load to load in both.

**Left as is:** the shadow and glow variants stay defines (merging them risks GPU time each frame on his phone); the micro views' variants.

**To test:** `node --test tests/program-warm.test.ts tests/b3-veil.test.ts`. On a device: open a talk link with a cold cache and watch the splash.
