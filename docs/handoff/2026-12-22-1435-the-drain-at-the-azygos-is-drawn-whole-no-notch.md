# The varices' drain at the azygos is drawn whole, no notch

Logged: 22 Dec 2026 2:35 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** in cirrhosis, zoomed in, a ragged notch showed where the varices' drain (C1b) joins the azygos (his 21 Nov complaint was ragged ink at this join).
**Root cause:** every growing arm's tube is cut at its seam for the junction skin to take over. This drain arrives from behind the see-through superior cava, the skin's front surface there is the cava, so the cut end showed through.
**Fix:** `skin/seam-behind.ts`: an arm whose seam ring is wholly behind a see-through junction keeps its tube whole. Only C1b qualifies.
**Still shows:** with the figure turned, the drain's rounded end can be seen inside the see-through vein.
**To test:** decompensated cirrhosis, zoom to the top of the superior cava; `node --test --test-force-exit tests/skin-gate.test.ts`
