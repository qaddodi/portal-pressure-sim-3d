# Blur effect off: solid cards, sheets and menus, and no dark slab over the slide card

Logged: 19 Dec 2026 9:52 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "No blur makes things faded also black glitch. Need to be better. No blur = either very faint fade or no fade at all. Including menus" (20 Dec, iPhone capture: Presinusoidal talk, slide 14, a dark box over the lower half of the card's words).
**Fix:** 1. Blur off now paints every glass box (cards, sheets, menus, notes, the slide pill's face) with the opaque surface, the same fill reduced transparency and Increase Contrast use (glass.css; the 1 Dec "same tint" rule is superseded, docs/decisions.md, docs/approved/glass.md).
2. The slab was the free-play dock's solid fill left up in a talk. The rule that clears it (`background-color: transparent`, chrome-3d.css) lost to a heavier lifted `background: var(--surface)` (app-11, weight 0,6,0 against 0,5,1) in the same layer. The clearing now sits in glass.css, the layer above the lifted fills.
Why the tests missed it: the node cascade resolver (scripts/css-cascade.mjs) did not know a `background` shorthand sets the colour; it does now, and deck-fade-blur and glass tests check the resolved fill (they fail on the old CSS). No other clearing rule loses that way (scan of every background-color clear).
Mock: /mnt/project-files/blur-off-20dec/before-after.png (phone, dark and light, slide and Settings).
**To test:** iPhone, Settings › Blur effect off. Open Presinusoidal portal hypertension, slide 14 "Which portal venules are still open?": all its words show, no dark box, the slide pill visible. Open Settings from the pill and any menu: solid, nothing shows through. Dark and Light.
`node --test tests/glass.test.ts tests/deck-fade-blur.test.ts tests/css-cascade.test.ts`
