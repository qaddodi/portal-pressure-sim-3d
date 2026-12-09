# Glows he never asked for (removed)

- **Mohammad, 3 Dec 2026, ruling Q13, option A:** "Remove both": the two glows the animation review found that he never asked for (verified/08-animation.md A8-17 items 1 and 5).
  1. **The shunt target's hover boost.** While a shunt waits, the target under the pointer glowed 70% stronger (`HOVER_GLOW` 0.7 in src/scene/highlight.ts). Gone: every valid target keeps the same plain glow (`glowK` stays 1), and the target's name still follows the pointer. The hover path (`sceneApi.shunt.hover`, `hoverVessel`, `setHover`) is removed. Held by tests/glow-hull.test.ts.
  2. **The 10 px soft cloud behind the teaching words.** `.pz-text, .pz-data { text-shadow: 0 0 10px … }` in src/ui/styles/app-04-presenter.css. Gone: the card's glass keeps the words legible.
- **Kept** (approved sheets name them): the step numeral's halo (step-markers.md), the varix callout's halo (varix-callout.md), the gut-to-heart words (gut-to-heart.md), the leader dot and the credit line.
- **Vessel glows on slides** were rejected the same day (ruling Q14): docs/approved/organ-glow.md. **Organ halos** went on 9 Dec 2026 ("no halos anywhere on organs"), same sheet.
- Last commit with both glows: the parent of the commit that carries this sheet.
