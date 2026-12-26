# bleeder-own-anemia

Logged: 25 Dec 2026 6:48 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** after the resting haemoglobin correction (engine PR 146) the bleeding man of the transfusion slides started at Hb 11.6 and received his red cells far above the 7 to 8 target the slides teach (variceal bleed, bleed in 72 hours, landmark trials, hyperdynamic, gastric varices). He chose "Give that patient his own lower Hb" (card 4, 25 Dec).
**Fix:** engine PR 149 (pin 4472a214): new patient setting `anemia`; the bleeder's slides set `anemia: 0.18`, so he rests at Hb 9.5 and a 1 L bleed settles at 7.8. Resting Hb elsewhere keeps the ruled values. The pin also carries the inflow-split change (engine PR 148, another thread), which moved the platelets of two case titles (carvedilol 156K, cause-treated 134K), the gastric varices varix size (9.2 mm) and the reversed-flow portal velocity; those typed numbers and test bars follow. Tutorial PDFs and search titles remade.
**To test:** open Variceal bleed (the volume slide), Bleed in 72 hours (door, volume), Landmark trials (bleed), Hyperdynamic (a liter of blood loss), Gastric varices (bleed): resting Hb about 9.5, settled 7.3 to 8.4. `node --test tests/bleed-72h.test.ts`.
