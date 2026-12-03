# Varix size callout (replaces the varix caliper)

Ruling, 3 Dec 2026, Mohammad: "the caliper for the varices sucks; just make it a callout rather than caliper".

- Reference: the figure's other callouts (e.g. "Central vein 14.2"): words with halo, thin leader, no glow, pill, chip, badge, tail.
- A line across a varix vessel (`calipers: ['varix']`, C1a, C1b) draws NO H-ruler and no ticks. Its words ("7.3 mm") stand 16 px past the vessel's wall, in line with where the ruler stood, on a thin leader that stops at the near wall.
- Number: unchanged source, `valueText('varix')`, the same as the card's "Esoph. varix" value (rule 11). Eases in/out and tracks the vessel as before.
- Applies wherever the code runs: every deck and slide with a varix caliper, free play, all devices and looks.
- Not changed: the dashed scope circle; the spleen's length ruler; TIPS/DIPS stent width rulers.
- Rejected: the small white H-caliper with ticks across the varix.
- Commit: see git log "Varix size reads as a callout".
- Test: tests/varix-callout.test.ts.
