# notes-caption-crowded-names

Logged: 17 Dec 2026 12:05 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after be294edc4 Prehepatic p3 filled, but Fig. 4's names (FHVP, HVPG, WHVP at the catheter tip) printed away from their points: the version that sets the caption in the words' column let the figure grow 28% (82 to 104 mm), and at that width the names placing (names-dom.ts clearNames) sorted the three crowded names out far from their points (FHVP over the vein, the HVPG name 3 lines below its bracket).
**Fix:** a version with the caption beside the words costs 0.05 (CAP_CROWDED) when the names of the grown figure crowd (namesCrowded: two pairs within half a line on the type scale, read on a copy), so the caption across the foot, or the plain plate, is kept there; where names do not crowd (Fig. 23 on p12, hvpg Fig. 2) nothing changes. Not fixed: the names placing itself still sorts a crowd differently at different widths.
**Measured** (blank runs of 25 mm or more, real pages): Prehepatic 90 to 94 mm (p3, p10, p12 full; p7 and p8 each 30 mm blank in a column), hvpg and tips-complete unchanged.
**To test:** `npm run notes-pages -- --talks prehepatic --pages 3,12 --device letter`; `node --test tests/notes-wrap.test.ts tests/notes-knobs.test.ts`.
