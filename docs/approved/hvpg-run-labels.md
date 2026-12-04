# HVPG run: readings leave before the catheter comes out (4 Dec 2026)

Mohammad, 4 Dec, 8:41 AM: "Once the HVPG measurement is done before the catheter starts withdrawing just remove the labels and leaders and stuff FHVP WHVP HVPG etc cuz now they're moving sliding with the catheter it looks like shit".

- The FHVP and WHVP tags, the HVPG stack and their leaders fade to nothing (the cards' own fade, `LS.CATH.MS.small`, 240 ms; the same under Reduce Motion) and are gone before the catheter moves (`T.back`).
- Everywhere the HVPG run plays: Tests > HVPG, Measure > HVPG, and any talk slide that plays the HVPG catheter (a talk's `keep` no longer holds the HVPG's result through the way out; the EUS-PPG, IR and TIPS gradient results still stay, his 25 Nov word).
- Going Back from the way out brings the result back.

Rejected: the readings riding the catheter out, and staying through the way out on a slide.

Code: `src/scene/labels/proc-cards.ts` (`CLEAR_BEFORE_OUT`, `clearAt`). Test: `tests/hvpg-labels-gone-before-withdraw.test.ts`. Pushed, not yet seen.
