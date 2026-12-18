# probe readings carry their point on paper

Logged: 17 Dec 2026 11:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** After the names-off-vessels push, the catheter and EUS reading tags ("PV 23 mmHg", "HV 8 mmHg", FHVP, WHVP on the hepatic-vein figures) still stood on vessels in the printed notes (hvpg Fig 10 panels b and c).
**Fix:** root cause: `cath-dom.ts` pills carry no `data-anchor` (the point the reading was taken at) when the notes take their pictures, unlike station labels (`LabelLayer.tsx` notesTags), so the placer had no point to lead from and never moved them. Now a pill writes `data-anchor` while `notesNames.on` (and only then, only when it changes), and the existing last step of `clearNames` slides it to bare paper with a leader to the point. The app on screen is unchanged. Not moved, by his or the design's rules: organ captions (his 17 Dec ruling), the HVPG stack's readings beside their bracket, sinusoid plate names.
**Result (real page, hvpg p6):** "PV 23 mmHg" and "HV 8 mmHg" stand beside the vessels on leaders; hvpg names on strokes 20 to 18; names overlap 0.
**To test:** `node --test tests/callout-fade-in.test.ts`; `npm run notes-pages -- --talks hvpg --pages 6 --device letter`.
