# earlier reading at the vessel and held view

Logged: 23 Dec 2026 5:32 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** on a slide that compares with an earlier one, a drug moves the portal pressure 1 to 3 mmHg, too little to see in the vessel color, and more than half of those slides also changed the color lens or the camera in the same step.
On Treatment "Carvedilol" and Recompensation "A year without a drink" the figure counted its change from a different slide than the card did. Two spleen cards printed "{hvpg}" in place of the number.
**Fix:** his card of 23 Dec, "Earlier reading, view held": the vessels print both readings, name over "25.5 to 22.8" (`src/scene/labels/earlier.ts`), from the state the card itself counts from; comparing slides keep their reference's colors and
framing (`src/decks/overlay/comparisons.ts`, with a reason for each one that must still move). A caveat fills its readings as the line does. Sheet: `docs/approved/earlier-reading.md`. Not in the printed notes, the Lobule, the Sinusoid or the Circuit.
Charts of the talks whose slides changed are stale until the bake lands.
**To test:** Treatment, step from "A patient with decompensated cirrhosis" to "TIPS versus drug therapy": the figure stays put and the portal vein reads "25.5 to" each new number. Or `node --test tests/comparison-holds.test.ts`.
