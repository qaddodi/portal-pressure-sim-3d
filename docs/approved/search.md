# Search: answer first (owner's pick B, 21 Dec 2026)

Mocks: `/mnt/project-files/search-redesign-21dec/` (sheets 01 to 03). He picked **B: answer first + side pane**.
His rule while building from mocks (21 Dec): apply the build everywhere it makes sense, so the main menu's
"Find a talk, patient or history" filter uses the same typo and abbreviation tolerance.

## What it does
- **The top row says in words what Enter will do**: "Place an 8 mm TIPS", "Make the TIPS 10 mm", "Stop Carvedilol",
  "Move 3 months ahead", "Switch to …", `Start "…"`. Its line under says today's state ("Today: no stent.") and, when a
  number is out of range, what will really happen ("A TIPS is 6 to 12 mm, so 20 becomes 12."). Code: `src/ui/search/say.ts`.
- **The other rows are grouped by kind**, each kind named once, three a kind with a "N more …" row (Enter opens it).
  Typed words are set heavier in the names (weight only).
- **Mac and iPad landscape (`wide`)**: a pane beside the list shows the chosen row: its kind and name, what Enter does,
  sizes to choose for TIPS, DIPS and paracentesis (the Seg control), a talk's slides, level and length, a slide's talk
  and number. The live HVPG and PPG are not repeated there: the dock already shows them (say a thing once).
- **iPhone**: the same answer-first list, no pane, no Enter key shown. The sheet keeps its one height so the field never
  moves while typing.
- **Empty field**: what you ran last (Recent, three), then "Try typing" examples. ↑ in the empty field brings back the
  last query. **Nothing found**: a plain sentence and the examples. A typo match says "Showing the closest."
- **Finding** (`words.ts`, `match.ts`): names, aliases (pv, smv, nsbb, evl, lvp, ppg, lsm…), abbreviations that name one
  thing (pvt, bcs, sos, psvd, ncph), one typo (two from 7 letters, words of 4 or more letters) only when nothing matches
  as typed, every slide title (`slides.generated.ts`, `scripts/gen-search-slides.mjs`), time phrases (`+3 months`,
  `in 2 weeks`, capped at 10 years), unit words ignored (`tips 10 mm`).
- **Keys**: ↑↓ move, Enter run, Tab finishes the name and keeps the number, Esc closes.
- **Sizes are one table** (`RANGES` in `src/ui/treat/palette-orders.ts`): what Search says and what the order does read
  the same range, so the words can never promise a size the order will not place.

Tests: `tests/search-finder.test.ts`, `tests/umenu.test.ts` (menu typo case), plus the older search tests.
