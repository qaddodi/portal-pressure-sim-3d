# A page that holds only a figure group stands it in the middle (notes, kind C)

Logged: 17 Dec 2026 1:26 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a page holding only a group of panels (TIPS Fig. 4, 7, 17; ascites Fig. 8; hvpg Fig. 12) left 25 to 33 mm blank across its foot. The group is already as wide as the type area and a group cannot bleed (its panels draw to their edges), and the next block's heading and lead are taller than the room left.
**Fix:** after every sheet is filled, a sheet whose only content is one word-less plate puts half the blank above it (`plateAloneIn`, notes-pages.ts, at the end of `fillSheets`), so the figure stands in the middle of the type area as a textbook plate page does. Real render of the 11 core talks: those 5 pages change, nothing else; the blank under each falls from 33 to about 20 mm, the same above. Ruling line: docs/decisions.md "Figures take the blank".
**To test:** Print notes, TIPS, pages 5, 7 and 12; Ascites p5; HVPG p8.
