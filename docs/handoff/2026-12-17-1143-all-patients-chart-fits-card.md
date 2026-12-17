# The all-patients chart flexes to its card's room and is cut over two slides on a short phone (Claude, thread "Stop iPhone chart panels shrinking words")

Logged: 17 Dec 2026 11:43 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Cause-treated "all patients" chart (the quick-check-free chart panel, stop 14) stood 143 px past its card on 440 x 736: the plot (230 to 310 px) plus the two-column key and the footnote were 553 px tall at 390 wide, and nothing gave. The zoom is off for chart panels now, so the foot (key, footnote) was clipped.
**Fix:** root cause: the chart never read its card's room. `AllPatientsCard` now reads the room (`centredBox` less the card's own padding and what sits beside the chart) and passes it to `layout(..., maxH)` (`allpatients-model.generated.js`): the plot gives height down to `PLOT_MIN` 150, the key and foot stay full size. 150 px alone made a squat plot with crowded labels, so on a short phone the slide is also cut in two (`SHORT_PHONE_PAGES` cause-treated/allpatients 2, titles "Who still has CSPH?" and "Who sits on the CSPH line?"), one sentence each, the same chart on both. Tall phones are unchanged.
**Quick-check panel:** its zoom (0.89 to 0.97) was gone at the tip before this push: another thread's bef887833 (a card that can page is never zoomed, the check pages by whole questions). Walked again: no zoom on 402 x 874 or 440 x 736.
Walked headless (no GPU) at the tip plus this change, 440 x 736 (Cause-treated, Ascites, Treatment) and 402 x 874 (Cause-treated, Masld, Where-resistance): no chart panel zooms or stands past its card. Pictures (software GL snapshot): /mnt/project-files/chart-panels-17dec/.
**Not mine, still zoomed:** the Ascites teach card (lvp) at 0.81 on 440 x 736.
**To test:** `node --test tests/short-phone-split.test.ts`; on a 440 x 736 screen open Cause-treated "Who still has CSPH?" and press Next: the whole chart, key and footnote at full size on both slides.
