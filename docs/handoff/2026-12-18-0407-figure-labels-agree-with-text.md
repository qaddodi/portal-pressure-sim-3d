# Printed figure labels agree with the text

## Problem
Carvedilol Fig 5 named the slide's own state "Non-responder": a cut slide's later part lost the own-response button, so the frame marked the first button as own. Cause-treated Fig 18 printed tenths under "15 mmHg", and bleed-72h Fig 13 read WHVP 21, FHVP 6, HVPG 16.

## Fix
`ownGain` falls back to the slide's own gains (decks/controls.ts). On paper the all-patients chart prints HVPG whole and the beat card's FHVP is printed wedge less HVPG.

## To test
`node --test tests/notes-proc-steps.test.ts tests/charts-small.test.ts tests/beat-card-hvpg-once.test.ts`. Print notes for Carvedilol, Cause treated, First 72 hours.

Status: pushed, not yet seen
