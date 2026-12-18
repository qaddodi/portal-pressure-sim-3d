# A time-lapse chart's day 0 says the page's remainder

## Problem
Albumin Fig 4 labelled its first ascites point 0.5 L while the key line says the paracentesis leaves 0.4 L. The chart's day 0 is the settled state of the slide before, read from the model.

## Fix
`paperDayZero` (notes-remainder.ts, called in handout.ts) gives a chart that starts from a slide whose remainder paper moved the same printed number, in its label, taller copies and sentence.

## To test
`node --test tests/printed-case-numbers.test.ts`. Print notes for Albumin: Fig 4 starts at 0.4 L.

Status: pushed, not yet seen
