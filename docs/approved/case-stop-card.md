# Case stop card (playing a case)

**Approved by Mohammad, 4 Dec 2026: option 1, "Ruled, next stop named"**, picked on the card "Which case card redesign should I build?" after his "playing the case cards SUCK" (Mac, "Cirrhosis, first bleed", stop 1).

- Reference: the mock page https://claude.ai/artifact/McNcRYvXqSqCDRNZTjX2Ai, source `/mnt/project-files/mocks/2026-12-04-case-cards/` (tools/build.ts, column 1), Mac 1280 and iPhone 18 Pro, stops 1 and 8.
- Code: `src/ui/case/StopCard.tsx` (Go, Rows, StopBody, Back), `src/ui/case/words.ts` (kickerWords, stopTitle, nextStopWords, rowRate), `src/ui/case/case.css` (.cs-rows, .cs-row, .cs-foot, .cs-next). One path: the Mac card, an upright iPad's sheet, the iPhone's sheet, every case and stop.
- Test: `tests/case-stop-card.test.ts`.

## Traits
1. The kicker is the day and the chapter ("Day 0 · Before treatment"); the stop's count is the case bar's only.
2. The first stop's title is "Where the case starts", never the case's name again (the case pill says it).
3. The readings are ruled rows: name, value (before → after on a change), and for the HVPG and the PSG beside a stent the Baveno VIII word from the engine (pressure-cuts.js HVPG_WORDS, PSG_WORDS), in the rating's ink. The number keeps its colour (L13).
4. The foot names the next stop in full under a small "Next stop" label ("Day 19 · Clinically significant portal hypertension"), then the one Ink primary, which says only "Continue" (Leave the case at the last stop).
5. No line on what the figure shows. Back to this view eases in beside Continue once the figure is moved (same row, the card never changes height).
6. The folded card (a Tests card open) keeps its kicker, title and "Continue to Day N", sized to fit its line.

## Differences from the mock, told in the push
- Spacing on the 4 px grid (lint): the foot sits 16 px under the readings (mock 14), Continue 8 px under the next stop (mock 10), the "Next stop" label 4 px over its words (mock 2), the row columns 12 px apart (mock 10).
- The PSG word is the engine's whole word, "At the post-TIPS target (under 12 mmHg)" (mock left off "mmHg").

## Rejected
- Today's card before 4 Dec ("SUCK"): stop count in the kicker, the case name repeated as the first title, the "That day" box of readings, the next stop's whole title on the one-line button (cut at both ends, fixed first in 9224094d0), "The figure: the whole figure, Anatomy".
- Not picked: 2 "Today, tidied"; 3 "No button in the card".
