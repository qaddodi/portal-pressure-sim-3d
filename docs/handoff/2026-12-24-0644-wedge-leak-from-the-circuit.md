# wedge leak from the circuit

Logged: 24 Dec 2026 6:44 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** "Can't we model a leaking wedge?" HVPG slides 9 to 11 showed a falsely low wedge by applying Ma 2020's ratio to the patient's own pressures; the engine only refused the reading.
**Fix:** his card, "Model it in the circuit" (engine pin bbe5889). The wedged segment fills through its own sinusoids and drains through a venovenous collateral into the next hepatic vein, and the engine
gives the pressure it settles at (`whvpLeak`, `hvpgLeak`). `src/engine/wedge-leak.ts` and its ratio are gone. Slides 9 to 11 read WHVP 14.5 (was 14.2) and HVPG 6.1 (was 5.9); no other recorded reading in any talk moved.
**Limits:** the collateral's width (1.85 mm) is fitted to Ma's severe shunts; its length and the share of the vein behind the balloon are assumed. The figure's drawing is unchanged.
**To test:** Measuring HVPG and PPG, slides 9 to 11; `node --test tests/deck-cath-clock.test.ts`.
