# instrument graphics shared per context

Logged: 24 Dec 2026 11:25 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Doppler, the two scope views and the FibroScan map each made a new GPU program, buffers and textures every time their pane opened, and freed none, on the chart context that lives all session
(25 Dec review, render F6). Measured headless: 1 to 2 new programs on every reopen. The Sinusoid also sent its whole instance buffer when its view window moved (F16).
**Fix:** each instrument makes its objects once a context and every pane shares them (`onContext`, `src/ui/charts/gl.ts`). The Sinusoid sends only the copies it draws.
No picture changes: old and new instrument code drawn side by side are identical pixel for pixel, and the Sinusoid's partial upload draws the same as a whole one.
**To test:** `node --test tests/under-feedback.test.ts tests/view-cull.test.ts`.
