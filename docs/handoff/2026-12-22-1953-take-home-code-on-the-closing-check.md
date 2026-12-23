# Take-home code on the closing quick check, which now stands enlarged

## Problem
The closing quick check was small on a Mac and could be enlarged only by a tap from the iPhone remote (a card that stands alone never zoomed on the computer). The audience had no way to take a talk home.

## Fix
His pick, 22 Dec. On wide screens the check stands up to 1.32 times bigger (`plan.ts` checkSize) with a QR code at its right that opens `?take=<id>`: the talk, or its lecture notes (`docs/approved/take-home.md`).

## To test
Open a talk on a computer, go to its last slide, and scan the code with a phone. `node --test tests/take-home.test.ts`. Pushed, not yet seen.
