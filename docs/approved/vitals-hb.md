# Vital signs card: the Hb plot (Mohammad, 4 Dec 2026)

Where: the bedside monitor (`tool { kind: 'vitals', rail: 'hb' }`, `src/ui/charts/vitals/model.ts` `hbPlot`), today on Bleed in 72 hours. The Variceal bleed talk has its own card since 25 Dec (`vitals-flowsheet.md`).

## Approved: 1a, "Both ends numbered" (his pick on the decision card, 4 Dec 2026, 11:13 AM)
Reference picture: `vitals-hb-1a-iphone-402.png` (mock round 4, iPhone 18 Pro, 1a against today). Mock source and all four devices: project files `mocks/hb-target-line-4dec/round4/`.
His words: "I like 1 but mock variations; also initial hgb on the graph" (10:50 AM, on round 3's option 1, "Hb over 48 h, in the strip"), then 1a.
Traits:
1. The plot takes the EKG strip's place; titled "Hb over the next 48 hours".
2. One curve from the Hb now (a dot, its number beside it: the big Hb reading) to where it settles once the plasma has refilled (its number over the right end: the slide's settled Hb, `fp.hbTo`). The curve is the engine's own refill clock (`hb-refill.js`, `hbAfter`, REFILL_TAU_S 10 h).
3. Baveno VIII 5.4's target 7 to 8 g/dL as a green band, its words "Target 7 to 8" in green inside it (right; left or middle when a number is there).
4. Under it: Now, 24 h, 48 h, with faint hour lines at 24 and 48.
5. The card is as tall as it was with the old rail (215 px on iPhone 18 Pro). The header no longer repeats the settled Hb (the picture prints it: `picture-prints.ts`).
Tests: `tests/charts-vitals.test.ts` (the plot; every Hb plot in every deck, every look and width, Hb pairs low to high: no words overlap, ends are the card's own numbers).

## Rejected (his words, 4 Dec 2026, 10:41 AM: "the whole thing sucks, i don't understand the meaning of the line tbh. need to rethink it")
- The old Hb rail: a track with the 7 to 8 band, a ring where the Hb settles, a dot for the Hb now, the numbers 7 and 8, and "Above target" (last in 751206daa: the hemoglobin rail block of `vitalsFrame`).
- A: each mark named on the line ("Target 7 to 8", "After equilibration", "Now, above target").
- B: one key line ("Target 7 to 8. Ring: after equilibration. Dot: now.").
- C: "Hb now" label with the band and ring named.
- D: two plain lines ("Falls as the fluid settles." / "Target 7 to 8.").
- E: the track with the green band and an arrow from the Hb now toward it.
Not picked in round 3: 2 (no Hb line), 3 (short EKG with a small plot under the numbers). Not picked in round 4: 1b (Hb scale), 1c (named ends over 72 h), 1d (from before the bleed).
