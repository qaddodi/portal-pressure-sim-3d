# question cards: the answer arrives in order, reads clearly, and the questions make sense

Logged: 23 Dec 2026 8:58 PM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** his words on the HVPG talk's paper question (Garcia-Tsao, Hepatology 1985, PMID 3873388) on an iPhone: "While I like the style I just don't think the question makes any sense still",
"the answer doesn't transition or animate and just pops and it's barely visible", "The whole visibility issue is a problem here and readability", for all the question cards.
Root causes: (1) asked to answered was one 240 ms opacity fade on the arrive curve, every part at once and nothing moving, four fifths over in 100 ms (measured frame by frame);
(2) the verdict's reason, the picture's numbers and the answers not chosen were set in the second and third inks at 12 px on glass; (3) questions were written as riddles around the paper
("Which HVPG did the paper report that none of the 49 who bled fell below?"), and the HVPG picture named its tiles "Mean HVPG" while the answer was a cut-off drawn as a bare "12".
**Fix:** the style stands; no clinical value changed, every number is the paper record's own.
- The reveal is a sequence of about 0.8 s (`.pz-int` `--rv-1..3`, `--rv-say`, app-11-deck-visuals.css): the answers take their marks, the cut-off line is drawn, each group's row follows
  (spread grows from its mean, a share bar runs in, the number rises), the verdict rises last. Opacity, translate and scale only; the card keeps its size; Reduce Motion keeps the fades.
- Inks: the reason is the first ink, "Right." is the answers' size in the check's green, the picture's numbers are the reading size, bars and ticks heavier, small lines the second ink. Glass unchanged.
- Words: 17 questions reworded (decks/overlay.ts, nw/history.ts, ag/doppler.ts, rw/kit/tips-candidacy.ts, rw/kit/stiffness.ts). HVPG now asks "No patient who had bled had an HVPG below which value?",
  its scale is "HVPG, mmHg", the line says "No bleed below 12", each mean says it is a mean. History's Feu question was answered by its own cohort caption ("fell 20% or more") and now asks what share of those 25 rebled.
- A pictured card that does not fit first closes its spacing (`data-snug`, CaseCard.tsx) before the picture gives way: on an iPhone 18 Pro all six pictured papers keep their pictures (three had dropped them).
- A paper's "who" line with no full stop ran into "Counted:" (kidney dogs, Jalan): StudyAsk ends it.
**To test:** HVPG talk, the Garcia-Tsao question, pick 12; Landmark trials, Feu; Albumin, Gines. `node --test tests/study-card.test.ts tests/deck-interact.test.ts tests/clinical-facts.test.ts`.
The new case in study-card.test.ts ("a pictured question is not answered by its own card…") fails on the code before this push.
Walked headless, all 51 question cards, 402 x 874, 440 x 956 and 1440 x 900: no card grows on answering, nothing outside its card. On the Mac four History papers (Lebrec, Groszmann, Rossle, Gines 1987)
now sit at the closed spacing ("compact", nothing dropped) and Jalan gains its "who" paragraph back. Not run: the printed-notes tests (the checks row of History and the stiffness and Doppler questions were reworded).
