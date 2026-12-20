# cava-below-the-liver-narrows-with-the-belly

Logged: 20 Dec 2026 10:50 AM Eastern. The commit that adds this file is the push (`npm run handoff -- list` shows it).
Status: pushed, not yet seen

**Problem:** a belly full of ascites did not hold back the venous return. The cardiac output ROSE as ascites grew and a large tap barely moved it
(the ledger read the tap's output at -0.09 % against Ruiz-del-Arbol 1997's +7.7 % and Luca 1994's +11 %), the tap's lower cava fell 4.2 mmHg
against Kravetz 1997's 9.8, and in a tense belly the lower cava sat 5.5 mmHg under the belly's own pressure where Kravetz measured 2.5.

**Fix:** engine pin moved from `1d75b455` to `a109254b` (hales-engine `claude/project-thread-hf2zf1`, pull request 114; the engine's full 111-check
proof passed on it, 47.2 min). Root cause, in the engine: `engine.js` marked EVERY piece of the inferior vena cava as held open by the diaphragm's
tendon (`tetherE`), so no belly pressure could narrow it. The tendon holds only the hole the cava passes through; the liver's groove holds each piece
over the share of its length the caudate lobe covers (`caudOn`); what neither holds now obeys the same collapsible-vein law as every other abdominal
vein (`bellyE`, `bellyHeld`). No new constant and nothing fitted. The tap's output now reads +6.17 %, its right atrium -1.90 (Ruiz -1.7), its lower
cava -7.46 (Kravetz -9.8), and the tense lower cava sits 2.1 mmHg under the belly (Kravetz 2.5). Five direction cells that pointed the wrong way
(the output against ascites in four stages, and the tap's output in a tense belly) now point the right way.

**App side:** every record the pin feeds was remade by `npm run repin` (rest, fresh frames, csph fingerprint, departures, case numbers, histories,
tutorial) and all 43 decks' chart numbers were re-baked; both tutorial PDFs were rebuilt. No case card's typed number moved (0 re-recorded).

**To test:** on a device, open Ascites and fill the belly: the output now rises a little while the belly is soft, turns over near 5 L, and falls from
there; drain it and the output and the right atrium both come back. Or `node --test tests/engine-numbers.test.ts tests/pin-stamps.test.ts`, and in
the engine repo `node test/belly-venous-return.mjs` (the shape of the turn is pinned in every stage).

**What could still be wrong:** the decompensated patient's RESTING right atrium still reads 6.0 against Bosch 1984's 3.7 (its own thread), the
selective Warren shunt rows still point the wrong way (they need the shunt modelled), and the quiet settle rings for a patient with an 8 mm TIPS at
8-9 and 14-15 L of ascites (about 0.002 mmHg; pre-existing and engine-wide, recorded as concession `settle-chatter-collapsing-veins`).
