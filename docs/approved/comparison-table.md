# Comparison tables (the summary `visual: 'table'`, 23 Nov 2026)

Approved look: **mock A, "one line per case"** (`/mnt/project-files/comparison-table-mocks/A-one-line-per-case.png`). Mohammad picked it on 23 Nov ("A").
Complaint it answers: the tables load slowly, the Doppler reads as flat lines, and the table has too much text.

Traits (keep every one):
- One case = one row: name (serif) with its finding as one small grey line under it; Flow and HVPG as arrows (numbers on the reference row only; see the 27 Nov update: a value in every cell came and went the same day); the Doppler trace at the right.
- No "Doppler finding" sub-rows, no group heading rows (Reference, Portal inflow...), no chips or badges.
- One short legend line under the table: arrows against normal, doubled past the red cut-off, then the units of the top row.
- The trace shows 8 s (two breaths, about nine beats), each row on its own scale (its peak, never under 20 cm/s: a still vein stays a line). Real cm/s in the hover and for a screen reader. Toward the probe above the line, away below.
- Traces are baked at build time (`baked/make.ts`, `waves`), so they are in the card's first frame, and ease in (`dk-fade`).

Rejected: B (wave full width above each case) and C (finding under a full-width wave); a shared 50 cm/s scale; 2 s of trace.
Tests: `tests/deck-presenter-wave.test.ts`, `tests/baked-waves.test.ts`, `tests/deck-table-2d.test.ts`.

Update 23 Nov 2026 (Prehepatic review): the one-line layout holds at EVERY width (it was behind a phone-only media query, so a laptop showed group headings and a wide empty name column). A case with no flow prints "No flow" under its flat line. Every case carries its finding line (`note`). The criteria cards' rule source is plain words, not an outlined chip.

Update 23 Nov 2026 (TIPS Doppler review, items 5 and 6): a table can compare a row with another row (`vs: '<slide id>'` on the row), so the TIPS table compares the stenosed stent with the patent one: a PPG that rose or a portal vein velocity that fell is red, never the green "better" of a comparison with the pre-TIPS row. It carries the stent's Doppler trace in each row (`cols: [..., 'wave']`, `wave: 'TIPS'`; the pre-TIPS row has no stent, so its cell is the empty ring), and the legend gives the velocity column its unit ("portal vein velocity in cm/s"). Numbers stay on the reference row only, as approved.


Update 25 Nov 2026 (capture f23a4c59, iPhone): a table's value columns are never narrower than what they print. The grid gave the name column a fixed least width and every value column an equal share of the rest (least 0), so a 4th numeric column ("0.50", Landmark trials 16) ran to the table's edge and a blood pressure ("113/72 (86)", Precipitants 11) stood on three lines. Each column now starts at its widest unbreakable run (a blood pressure is two lines, "113/72" over "(86)") and the name column gives way, never under its longest word (`gridOf`, `--dk-name-fit`; `tests/table-columns-fit.test.ts`). The heads are judged again when the fonts arrive, so the card is measured on the table as it will stand, and a phone's centred panel ends above the pill, not 22 px under it on a screen with no home-bar inset (`centredBox`). No look changed: the traits above stand.

Update 27 Nov 2026 (owner's ruling L6 on the external review 3531bdfa, A-D15). Three things change in the approved table, and are the look from now on:
1. **Unchanged under 10%.** In a table whose arrows compare rows (a baseline), an HVPG or PPG that moved less than 10% of the baseline it is read against shows the level dash, not an arrow and not a green "better" (07.11: 16.4 to 15.3 is a drift; 15.2 before engine 4f4e49f's junction table, 28 Nov, the words say EVL leaves the pressure unchanged). 10% or more keeps its arrow, and a change of 40% or more its double arrow. The rule is `UNCHANGED_UNDER` / `dirAgainst` in `src/ui/talk/table-model.ts` (the 2D app's `table-marks.js` is copied and stays byte for byte; its half-mmHg step still applies underneath). The other columns keep the 2D steps.
2. **A value in every cell.** Each compared cell prints its reading with a small arrow after it (the number in the cell's ink, the arrow at .78 of its size, the level dash quiet). The reference row prints its number as before. A value column is wide enough for its number and the arrow (`ARROW_CH`, `colChars`).
3. **The baseline is named.** The legend says what the arrows are against ("lower than after the bleed", or "the row named under each") and what level means ("• unchanged (a pressure within 10%)").
Not changed: one case per row with its finding line, the Doppler column, no chips or badges.
Tests: `tests/table-arrows-unchanged.test.ts` (every deck's tables), `tests/table-rows-agree.test.ts`.

Update 27 Nov 2026 (owner, on the Sites and causes table, iPhone: "arrows without numbers on each row, except healthy is ok"). Item 2 above (a value in every cell) is **reversed**: a cell that compares is its arrow and nothing else; only the reference row (Healthy, or the baseline row of a table that compares) prints its numbers. A compared cell's number stays in its hover title and for a screen reader (`Cell.text`, `Cell.sr`). One rule, `printsValue` in `table-words.ts`: the card's `Td` draws by it and `colChars` sizes the columns by it, so an arrow-only column is an arrow's room (`VALUE_CH`, 2.2ch: a double arrow) and the name column takes what that gives back (a row name such as "Healthy" no longer hyphenates on a phone). The legend is unchanged: its arrow key and its baseline stand, and "Units:" is still the reference row's. Items 1 and 3 stand (the 10% level rule, the named baseline).
Tests: `tests/table-arrows-unchanged.test.ts` (arrows only in every deck's tables), `tests/table-columns-fit.test.ts`.

Update 27 Nov 2026 (owner, on the Sites and causes table, iPhone: "even on iPhone avoid vertical text; 45 degree text if possible, otherwise space or stagger; keep Pressures and Ascites and what every text meant"; then "it doesn't have to be angled if we can have a nice compact table, but angled is ok"). The column heads follow **one rule for every table, every deck, every width** (`table-heads.ts`, measured by `TableCard`'s fit pass), the first that fits winning:
1. **Flat**: each head on one line over its column.
2. **Flat with room**: each value column made as wide as its head, the name column giving way (`gridOf` `heads`, `--dk-gridx`), provided no name takes another line and nothing runs past the card.
3. **Two lines**: the head's words break (never a word cut, never a third line), plain columns, then with room for the widest word.
4. **45 degrees**: one line, ending over its column and rising to the left over the name column's empty head (so the last column never pushes a head past the table's right edge, and no gutter is spent); the row is as tall as the widest head along 45 degrees (`--dk-hh`).
5. **Staggered** on two levels, only where the columns are closer than a slant allows (no table has one).
No head is ever upright: there is no such mode, and the old `th-up` rules are gone. **The group band** ("Pressures" over the pressure columns, "Ascites" over SAAG and protein) is over the heads in every one of these ways, wherever a group names two or more columns (it was drawn only for the staggered heads, which is why the arrows-only rows, with their narrow columns, lost it on a laptop-width table and kept it on a phone). Heads keep the 12 px floor.
Tests: `tests/table-heads-rule.test.ts` (every deck's tables), `tests/sites-tidy-36b7deac.test.ts`, `tests/table-upright-heads.test.ts`, `tests/table-columns-fit.test.ts`.

**Anatomy cut-over (25 Nov 2026):** approved on the 2D figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).

**1 Dec 2026, 5:52 PM (his ruling on card fonts, docs/approved/type.md):** inside a card (a slide's data card) the table's names are Inter 600, not the serif: "You can't use AI fonts. Just use the unified font that we chose." Everything else on this sheet holds.

Update 4 Dec 2026 (owner's pick on capture 94f3447, Landmark trials summary: "Check the model, then match both rows"). A covered TIPS moved liver blood flow 71 to 71 in the preemptive TIPS row (level dash) and 65 to 70 in the ascites row (a green ↑): in the model total liver flow barely moves after a stent, the artery buffering. **Liver blood flow now takes the 10% level rule too** (`UNCHANGED_UNDER.liver`): a move under 10% of its baseline is the level dash in every table, and the legend says "a pressure or flow within 10%". Both TIPS rows now read level. Nothing else in the table changed.
Tests: `tests/table-arrows-unchanged.test.ts`.

Update 9 Dec 2026 (capture 6466cbe6, iPhone 440 x 836): a unit under a slanted head that the name column cannot make room for (`dk-gt`) is no longer painted over by the next column's cell ("L/min" read "L/mir", "mmHg" read "mmH("). Like a group name it keeps its size, stands centred on its columns, wider than them where it must, and above its neighbours (css3d-over-2d.css, `dk-gt ... th.u`; tests/table-bands-fit.test.ts). Not changed: the heads, the legend, the card height. The legend cut at the foot (Albumin 15, Gastric varices 17, Two inflows 12) is NOT part of this: cause not yet proven, review-6466cbe6-9dec.md.

Update 16 Dec 2026 (d8cbed254, logged in HANDOFF as the owner's instruction; confirm with him): **single arrows only** in every summary table, in the app and in the printed notes: ↑ high, ↓ low, • normal, ○ not measurable. The doubled arrows (↑↑ past the red cut-off, ↓↓, and the 40% relative change in a comparison) are gone from cells and key; the red colour still says a reading is past the cut-off. Tests: tests/b12-presenter.test.ts, tests/capture-94f3447-defects.test.ts, tests/table-arrows-unchanged.test.ts follow it.
