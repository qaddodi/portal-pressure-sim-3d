# Ascites test card (Tests > Ascites, 3 Dec 2026)

Ruling by Mohammad, 3 Dec 2026, in his words: "the size of the belly in the ascites test card ... need it bigger, it looked better earlier with the gauge for IAP".

Traits (keep every one):
- The IAP gauge (the pressure dial) stands beside the belly, hugging its left side, as tall as the belly, the belly centred on the screen. It is the dial as it was before the one instrument layout: the same drawing (`dialFrame`), the same data (the intra-abdominal pressure, its 12 and 20 mmHg marks and bands), the knob easing round the ring, the same tip.
- The belly is at least as large as it stood beside the dial before the layout: 45.5 % of the instrument's width less 14 px (149 px on an iPhone 18 Pro, 166 on a Pro Max, 199 on a Mac's card), as far as the card's height allows. Where the sheet is short, the rows tighten and their small lines step aside first; the belly gives way last.
- Since 4 Dec 2026 (his pick A) the belly's size never takes the sheet's Half nearer than 100 px under Full: on the iPhone 18 Pro the belly is at its size at Full, at its floor at Half (Half 482 / Full 581); the Pro Max keeps it at Half (552 / 663). See instrument-layout.md, Ascites. Since his two 4 Dec picks "One Half for the sheet" and "Nothing scrolls, smaller gap" the Tests sheet has one Half for every tab (sheet-stops.md): on the Pro it is 509 / 581, so the belly stands 27 px above its floor at Half; the Pro Max 563 / 663.
- The figures are SAAG | Fluid protein, Fluid albumin; the IAP is the gauge's, not a figure row. The slim IAP bar does not return.
- Every other part of the one layout stays: the settings rows (Serum albumin, Diuretics, Volume to drain, Albumin), Drain the one primary, the pane's one sheet `src/ui/tests/abdomen/abdomen.css`.

Rejected: the pane as first built in the one layout (3 Dec 2026), with the dial and the slim bar gone, the IAP as a figure row and the belly at 124 px on a phone (170 on a Mac). The line "The Ascites pressure dial and its slim IAP bar go" in `instrument-layout.md` is superseded.

Built: `src/ui/tests/abdomen/` (AbdomenPane.tsx, model.ts, abdomen.css), `src/ui/tests/pane-need.ts` (`abBellyWant`, `NEEDS.abdomen.want`, `resolveNeed`). Details and sizes: `instrument-layout.md`, "Mohammad's ruling (3 Dec 2026)".
Tests: `tests/abdomen-own-look.test.ts`, `tests/b11-abdomen.test.ts`, `tests/sheet-content-fits.test.ts`, `tests/sheet-detents.test.ts` with `tests/fixtures/tests-sheet-stops.json`.

## Second view (Mohammad, 10 Dec 2026)
A head, Abdomen | Fluid balance, now stands over the pane, and the Fluid balance card is its second view: `ascites-fluid-view.md`. The head costs the belly room (Pro Max at Half 119, Pro at Full 137), and every size above is read with it.

## Trace fluid (Mohammad, 4 Dec 2026)
His words: "why would it say no free fluid when it's 0.1L". His pick 2 on the card: "Keep 0.1 L, say Trace fluid".
- Under the Grade 1 cut (the engine's 150 mL, graded on the volume to a tenth of a litre) while the litres print 0.1 L or more, the words under the number read "Trace fluid"; at 0.0 L they read "No free fluid". The Readouts tile and the deck tables say "Trace" in the same span. One source: `src/ui/tests/abdomen/shown.ts`; `tests/ascites-trace-words.test.ts`.
- Rejected on that card: 1, show 0.0 L under Grade 1; 3, move Grade 1 to 100 mL.
