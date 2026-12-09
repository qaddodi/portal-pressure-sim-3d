# HVPG run: readings leave before the catheter comes out (4 Dec 2026)

Mohammad, 4 Dec, 8:41 AM: "Once the HVPG measurement is done before the catheter starts withdrawing just remove the labels and leaders and stuff FHVP WHVP HVPG etc cuz now they're moving sliding with the catheter it looks like shit".

- The FHVP and WHVP tags, the HVPG stack and their leaders fade to nothing (the cards' own fade, `LS.CATH.MS.small`, 240 ms; the same under Reduce Motion) and are gone before the catheter moves (`T.back`).
- Everywhere the HVPG run plays: Tests > HVPG, Measure > HVPG, and any talk slide that plays the HVPG catheter (a talk's `keep` no longer holds the HVPG's result through the way out; the EUS-PPG, IR and TIPS gradient results still stay, his 25 Nov word).
- Going Back from the way out brings the result back.

Rejected: the readings riding the catheter out, and staying through the way out on a slide.

## Same rule for every catheter that reads (4 Dec, root and everywhere)
The IR pressures (IVC, direct portal) and the TIPS gradient follow the same path: a reading card is wanted only while its catheter stands and will still stand 440 ms ahead, so it has faded before the catheter moves (the way out, and the gradient's pull back from the portal vein to the IVC). The EUS-PPG scope keeps its result on a talk slide (his 25 Nov word).

Code: `src/scene/labels/proc-cards.ts` (`CATHETER_READS`, `catheterMoving`). Test: `tests/catheter-labels-still-only.test.ts`. Pushed, not yet seen.

Update 9 Dec 2026 (his pick on the iPhone self-test 3c89c597, Carvedilol 5 close-up at 440 x 736: the FHVP leader crossed the HVPG card): where no place keeps the result stack's leaders off its text, the stack draws no leaders. Each reading's row begins with its number (1 free, 2 wedged) and the same number stands beside its point's dot ("numbers with a key"). Where a clean place exists nothing changes. Code: cath.ts numberRows, cath-show.ts, cath-dom.ts; test tests/cath-stack-numbered.test.ts.
