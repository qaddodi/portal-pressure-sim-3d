# Printed figures are filed by their block, not by position

## Problem
The Mac-size frame cuts Albumin's procedure slide in two, so it asked for 10 figures while the notes page asked for 12. Each picture was filed by its index, so every figure after that slide landed under another figure's key: Albumin Fig 7 showed the third-infusion portal vein 42 under the terlipressin slide, and Circulation Fig 1 showed 9.

## Fix
A figure message now names its block and the page files it there (protocol, frame-walk, notes-page, proof harness). `withSteps` also keeps a split card's steps, so the two lists agree.

## To test
`node --test tests/notes-proc-steps.test.ts tests/notes-proof-shots.test.ts tests/notes-figures-mounts.test.ts`. Print notes for Albumin and Circulation: Circulation Fig 1 reads 10.

Status: pushed, not yet seen
