# The loading picture stays put while the figure fades in around it

Logged: 1 Jan 2027 12:55 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "doesn't blend nicely cleanly fade when the figure appears ... The filling of the veins loading also sucks" (1 Jan). The picture grew and moved while it faded, its veins were about 1.5x the figure's, and the fill jumped from stage to stage and sat still between them.
**Fix:** his pick "A. Stays put" from mocks. The picture is placed at the figure's own place and size from the first paint (a formula from the screen, within about 5 px of the camera's), at the figure's vein width;
the blood runs on one curve that never stops and the percent reads that curve (no longer bytes); the body fades in around it. Opening straight into a talk, the picture fades out first. Launch pictures redrawn.
**To test:** `node --test tests/boot-splash.test.ts tests/boot-ready.test.ts`; `npm run browser-check` fails if the picture stands over 24 px from the figure.
Not checked: Safari on a device, the Home Screen launch pictures on a device, Dark look on screen.
