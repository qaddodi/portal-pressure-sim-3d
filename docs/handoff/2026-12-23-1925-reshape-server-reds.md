# The reshaped talks: the server's reds cleared

- **What was wrong.** (1) The feature, stress and promotion lists of the audit pages name slides by number, and 21 talks had changed order, so they opened other slides (one did not exist). (2) Three test records still
  held the old order: the gastric summary's cut on an iPhone Pro Max, two allowed repeats in the printed notes, one name in the walk-count list. (3) On the HVPG talk's two wedge slides that came from another talk, the
  FHVP and WHVP readings stood 1 px apart on an iPhone Pro Max: a reading moved off a vessel's wall kept no air from the other one. (4) Older than the reshape: the hepatic vein check compared the replay with one
  part of a breath of the live record, and the page record of seven cards was from before those cards were reworded.
- **How it was corrected.** (1) The lists name the slides by their new numbers, and `tests/audit-request.test.ts` holds each number to the slide it was picked for. (3) `src/scene/labels/cath.ts` keeps 8 px between
  two readings there too. (4) The check reads the live record's last whole breath; the seven cards were measured again in the no-GPU layout page.
- **Still red, on purpose.** `notes-journal-letter` and `notes-blank` judge the printed layouts of the reshaped talks. The thread "Tighten 12 talks' printed pages" is laying those out and records them with its push.
- **How to test.** `node --test tests/audit-request.test.ts tests/labels-slice.test.ts tests/doppler-hv-waves.test.ts tests/words-model.test.ts`; or HVPG, the slide "What if the contrast escapes?", on an iPhone Pro Max.
- Pushed, not yet seen.
