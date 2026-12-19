# psvd-sinusoid-views

Logged: 19 Dec 2026 3:12 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** the Presinusoidal PH talk's PSVD slides never went down to the Sinusoid view, so the drawn portal venule inlet (venule, throat, sinusoid) was never shown there. His words: "the presinusoidal deck when talking about PSVD should zoom into sinusoidal view too in some slides".
**Fix:** `ncph/psvd-venule` gets a third beat, `cam: sinusoid` (tract, then the lobule, then the sinusoid it feeds), and its line says to follow a narrowed venule in. A new slide `ncph/psvd-sinusoid` ("What lies beyond the narrowed venule?") sits in the Sinusoid view on the PSVD patient: the block is upstream, the sinusoid stays open, the wedged catheter reads downstream of it. No pressure is claimed for the sinusoid, no fenestration or lymph finding; the notes cite EASL (notes only) and Bihari 2025 (PMID 38242555, checked on PubMed). Slide counts, own-slides, say line and instrument note added.
**Proof:** deck, voice, card-say, clinical-facts, no-card-pages and notes tests pass (83). Not rendered (no headless run); not seen on a device.
**To test:** open Presinusoidal PH, "Which portal venules are still open?" and press Next twice (tract, lobule, sinusoid); the next slide opens in the Sinusoid view. `node --test tests/decks-hp-data.test.ts tests/deck-readiness.test.ts`.
