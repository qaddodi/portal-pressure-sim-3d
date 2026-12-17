# A block's page-wide figure waits behind a waiting picture too (notes, kind C)

Logged: 17 Dec 2026 12:40 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it). Status: pushed, not yet seen

**Problem:** TIPS p6 had 100 mm blank under block 9's words. The stent-size group (Fig 7) was waiting for the next page, and block 10's heading couldn't run ahead of it. Its top ends on its figure, which can wait, but the next piece of block 10 was a page-wide row of pictures, and only a column figure was allowed to wait (`waits` excludes wide units). So no words were found to go under the heading.
**Fix:** a page-wide picture or chart (not a table) of a block whose heading ran ahead now waits behind the picture in its order, like a column figure (`wideFig` in `wordsPast` and in the floated branch). Figures still print in their numbered order. In the real render of the 11 core talks, TIPS p6 is filled and the talk is one page shorter (16 to 15). The other talks are unchanged, and the largest gap on TIPS pages 8 and 9 is 43 mm.
**To test:** Print notes, TIPS, pages 6 to 9.
