# A slide's own compare button is drawn first in the notes

## Problem
Carvedilol's usual-responder panel printed HVPG 12 under the text "11". The walk pressed Non-responder, put the controls back, then drew the own button: the engine settled 0.3 mmHg off the slide's state (11.5 against 11.2).

## Fix
`walkOrder` (figures/timeline.ts) draws a slide's own button before the pressed ones; printing order is unchanged. Guard case in tests/notes-timeline.test.ts.

## To test
`node --test tests/notes-timeline.test.ts`. Print notes for Carvedilol, page 4: panels read 13, 11, 10.

Status: pushed, not yet seen
