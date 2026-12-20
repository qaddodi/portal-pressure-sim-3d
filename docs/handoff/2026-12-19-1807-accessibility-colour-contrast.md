# accessibility-colour-contrast

Logged: 19 Dec 2026 6:07 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on Light and Soft the amber and red status colours read almost the same without red-green vision (amber against red, deutan: 5.7 and 6.3). The profile chart's zone names sat at 4.44 to 4.48:1 on glass in Dark. Increase Contrast changed nothing.
**Fix:** red deepened at its source on Light (#9C1F2B) and Soft (#942233), amber untouched (deutan now 20.6 and 24.2); the figure's built-in tones follow the token. Zone names wear the second text ink. Increase Contrast darkens edges to half the text ink and joins the solid, unblurred glass. `scripts/glass-contrast.mjs` measures words on glass on the real render (owner's OK for headless): lowest 5.43:1 Dark, 6.26:1 Light.
**To test:** Light or Soft: a red status (danger text, a high pressure) is a deep crimson next to amber. iPhone Settings, Accessibility, Display, Increase Contrast: cards turn solid with firm edges. The Doppler wedge and scope fan on Light and Soft now draw a darker red.
