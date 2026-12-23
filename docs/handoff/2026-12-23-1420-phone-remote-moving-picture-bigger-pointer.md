# phone remote: a moving picture, and a bigger pointer

Logged: 23 Dec 2026 2:20 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** (1) the phone's pointer was small on the big screen: its lit window was 0.09 of the screen's short side and never over 100 px. (2) The phone's picture felt slow. It is no 3D: it is one
1200 px photo of the computer's screen, made only 0.3 s after everything had stopped moving (or every 5 s in a film), so it stood still through every slide change and every turn of the figure.
**Fix:** the window is 0.15 of the short side with no ceiling, its ring 3 px on a 900 px screen (`laser.ts`, `laser.css`; the L key's is the same pointer). While the screen moves the phone now gets a
480 px picture up to ten times a second, copied from the frame the computer has just drawn (`remote-live.ts`): no extra draw, no extra frame. The sharp photo still follows at rest.
**To test:** `node --test tests/remote-lecture.test.ts tests/deck-review-laser.test.ts tests/shell-gaps.test.ts`. In a talk with the phone in: press Next, drag to turn, hold to point.
**Could still be wrong:** the speed on his Mac and phone was not measured here (software drawing); the copy off the graphics chip is assumed cheap on a real one.
