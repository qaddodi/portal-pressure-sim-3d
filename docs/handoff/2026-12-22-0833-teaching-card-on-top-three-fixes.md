# teaching card on top three fixes

Logged: 22 Dec 2026 8:33 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem** (Mohammad, 22 Dec, on his Pro Max, with Teaching card on top on):
1. "Doesn't show the central vein arrow here and central vein label" (Circulation 6, Sinusoid view, no instrument card).
2. "The radius against the iPhone pro max is wrong in the bottom data card".
3. "Keep the fibroscan shown and have it behind the cards it's ok don't just hide it" (Stiffness 2).

**Fix:**
1. Root cause: with no instrument card at the foot the credit floats there, but the figure's room still ran to the foot, so the central vein's name was laid on the credit's row and hidden as covered. `plan.ts` ends that room at `credTop`, above the row, for the camera and the names of every view; the legend reads the same number. The same cause in both card orders: while a card carries the credit, the hidden floating line still claimed a corner of the figure and could hide a name there once the instrument was tucked; it claims nothing now (`credit-foot.ts` talkLine).
2. Root cause: every iPhone wider than 390 pt was given a 55 pt screen corner. The 402, 420 and 440 pt wide screens have 62 (`_displayCornerRadius`, ScreenCorners, screens.guide; measured on the 16 and 17 lines, the 18's is not listed yet). The foot card's corners are now 54, in both card orders.
3. Root cause: the probe faded its head and cable out under any card it could not turn clear of. It is always drawn now, and the cards stand over it. The Doppler probe had the same fade; it is gone too.

**To test:** Circulation 6, Stiffness 2 and any slide with an instrument card, on an iPhone with the setting on. `node --test tests/deck-card-dock.test.ts tests/deck-iphone-foot.test.ts tests/b11-devices.test.ts`.
