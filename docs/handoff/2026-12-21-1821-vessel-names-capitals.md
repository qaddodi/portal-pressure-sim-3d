# vessel-names-capitals

Logged: 21 Dec 2026 6:21 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Ivc is not capitalized; same for Portal vein in the preview vein card." The vessel card's cross-section drew "Ivc" for the lower IVC and the iliac segment. The same code wrote "ivc", "rhv", "dsrs", "retzius" and "meso-rex" in shunt and vessel names.
**Fix:** `lumenName` lower-cased the engine's whole label, abbreviations included (the Doppler slide title did the same). Both now use `inSentence` (`src/shared/vessel-name.ts`), which keeps abbreviations and proper names. On the vessel card (title, details title, cross-section) each word takes a capital: "Portal Vein", "Superior Mesenteric Vein". Names on the figure are unchanged (sentence case, his ruling).
**To test:** tap the portal vein and the lower IVC and read the card and the circle. Or `node --test tests/lumen-name-inside.test.ts`.
