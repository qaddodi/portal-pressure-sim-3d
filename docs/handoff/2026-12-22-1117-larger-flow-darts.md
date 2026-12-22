# larger flow darts

Logged: 22 Dec 2026 11:17 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the flow darts were small on a phone, so direction was hard to read. He picked "D" (larger darts) from the flow mark mocks.
**Fix:** one table for every view (`CHEV`, `src/scene/blood/chevron-glsl.ts`): a dart is 85 percent of the lumen wide, never over 92 percent, at least 8.4 CSS px where the tube allows it (it was 55, 60 and 4).
The junction skin's lateral gate moved from 0.75 to 0.95 of the radius so a wider dart is not trimmed at a fork. Shape, colour, speed and spacing are unchanged.
**To test:** open Decompensated cirrhosis on the iPhone, Anatomy and Circuit, and watch the darts at the portal vein fork. Then pinch into the Lobule and the Sinusoid.
Not checked: the Lobule and Sinusoid zoomed in (no darts show there at the default fit), and no phone frame rate measured. The tester guides' pictures were not retaken.
