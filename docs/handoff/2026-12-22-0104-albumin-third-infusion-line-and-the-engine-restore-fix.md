# albumin third infusion line and the engine restore fix

Logged: 22 Dec 2026 1:04 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** Albumin, "In the model, what does a third infusion do?": the line said two more infusions "raise his blood pressure", while the model reads 94 then 93 mmHg (output flat, portal pressure 25.9 to 28.5). Mohammad's card, 21 Dec: "Reword it and drop the note". Separately, the engine's review-date check was red on two exceptions past their dates, and he said "Make decisions" before sleeping.

**Fix:** The line now reads "two more albumin infusions leave his blood pressure at {map} and raise the portal pressure to {pv}". It is as long as the old line, so the printed notes lay as before (the page plan is unchanged). Engine pin 531e538c (hales-engine PR 124): a restored copy of the patient now holds the saved engine's own belly and chest pressures (root cause of the 1e-6 mmHg tolerance, closed); the ascites-volume exception stands with a review on 5 Jan 2027; one new, smaller restore drift is logged. No number on any slide moved with this pin.

**Not done, and why:** the "Model limit" fluid note is still on the three albumin slides. With its three sentences gone, sheet 7 of the Albumin notes has 4 blank holes for 1 (21 against the frozen limit of 17), and the limit is not raised. It comes off with the page-maker work ("Fill blank gaps in printed notes"; the two files are in commit 91ba8182).

**Found on the way:** the Albumin notes' real-page record (17 holes, largest 3004 mm2, measured 20 Dec) is out of date on the preview: the preview's own words measured 18 and 3255 before the 21 Dec engine pin and 17 and 3640 after it. Not changed here; reported to the printed-notes thread.

**To test:** Albumin talk, the slide after "Why is albumin given with terlipressin?": the line and the vitals beside it agree. `node --test tests/decks-ag.test.ts tests/pin-stamps.test.ts`.
