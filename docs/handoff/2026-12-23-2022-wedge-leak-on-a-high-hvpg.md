# wedge leak on a high HVPG

Logged: 23 Dec 2026 8:22 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** HVPG slides 9 to 12: "Should really use a high HVPG situation. Where the venovenous collateral makes the HVPG low." The three wedge slides carried no patient of their own,
so they stood on the woman with schistosomiasis, whose HVPG is low anyway, and the leaking wedge showed no number at all.
**Fix:** wedge-low, wedge-leak and wedge-rewedge (`src/decks/hvpg-wedge.ts`) stand on decompensated cirrhosis, before the schistosomiasis slide. Through the collateral the WHVP reads 14.2,
the FHVP 8.3 and the HVPG 5.9 mmHg; past it 24.9, 8.3 and 16.6. The engine still only refuses a leaking wedge; the size is `src/engine/wedge-leak.ts`, the severe-shunt ratio of Ma 2020
(PMID 33261743) on the model's own pressures, read by the words ({whvpLeak}, {hvpgLeak}), the tracing and the figure's tag. The hop past the collateral now finishes before the HVPG is read.
Also: the hepatic vein's Doppler word is judged over a whole breath (6.5 s) and, on a replay, from the record it loops. With 3 s, constrictive pericarditis changed word with the breath
(the server's doppler-hv-waves red).
**To test:** Measuring HVPG and PPG, slides 9 to 11; `node --test tests/deck-cath-clock.test.ts tests/doppler-hv-waves.test.ts`. The printed page record of hvpg needs laying again.
