# A slide's data card: no redundant header, no wasted space (Mohammad, 4 Dec 2026)

His words, 4 Dec 2026, iPhone, Portal day 2, 3 and 5: "wtf is this data card with too much space above it AND control panel!?"; "I also thought we agreed no redundant headers and wasted space"; "ALL CARDS get this".
Earlier rulings this one extends: the Doppler card has no title (28 Nov, doppler-card.md); the Gut to Heart title can drop (24 Nov); a data card never says a number twice (3 Dec, Sites and causes 7/14, `tests/data-card-no-repeats.test.ts`).

Rules (every talk, every screen):
1. A reading the card's picture prints as a number of its own is not also in the card's header row (`shownBy` in `src/ui/deck/from2d/card-tiles.js`, the one list). Added 4 Dec: the two-line chart over time (flowtime) prints both lines' values, on a phone too, and a slide's `keepTiles` no longer keeps them; the beat-by-beat record prints the HVPG (its big reading) and the PV, wedged and free pressures and heart rate (its key).
2. A card whose picture names what it shows has no title row: the Doppler (its monitor), the Gut to Heart (its zone words), the two-line chart over time (its legend) and the beat-by-beat record (its HVPG reading) (`headClass` in `src/ui/cards/head-class.ts`). The title stays in the page for a screen reader. With no reading left the row leaves whole.
3. A slide's instrument card has no head of controls: the Doppler's vessel row and display controls are the Tests card's alone. FibroScan, scope and ascites slide cards already had none.
4. "Model, accelerated" under a time-lapse counter is a caption (the card's caption size, 500, third ink), never a second bold line as large as the words.
5. No card has a settings button or a flipped settings side (his pick on the decision card, 4 Dec: "Remove it from every talk card"; then "Delete. Every. Single shred of evidence that that existed."). The widget cards went on 2 Dec; their flip backs, kept on the slide's Doppler, cross-section, FibroScan and scope cards, are deleted with all their code, state, styles, tests and their sheet (card-edit.md, approved 1 Dec as D1, is retired). Never rebuild a card settings flip. The Doppler's vessel menu on the Tests card stays (M5), now in the Doppler's own folder and sheet. Test: `tests/widget-cards-deleted.test.ts` fails if any piece returns.

Commits: 2c4f5e8d (Doppler head), and the push that adds this sheet.
Tests: `tests/slide-card-no-head.test.ts`, `tests/data-card-no-repeats.test.ts`, `tests/gut-to-heart-one-line.test.ts`, `tests/b10-parity.test.ts`.

## Bug hunt W1 to W8b (4 Dec 2026, under "ALL CARDS get this")
6. One table says, for every card kind a slide can name, what its picture prints and whether it names itself: `src/ui/cards/picture-prints.ts` (PICTURES). `shownBy` and `headClass` read it; `tests/picture-prints.test.ts` walks every slide of every talk and fails on a kind with no entry, on a header that repeats a printed reading, and on a self-naming card that keeps its title row.
   - W1: a criteria card prints each keyed row with its gauge, and its zones graph the LSM and platelets.
   - W2: the Doppler strip prints the probed vessel's velocity (PV, or the TIPS).
   - W3: the FibroScan screen and the cross-section (its vessel's name in the circle) name themselves; so do curves (their key and axis are the title's words), planes and procedure graphs.
7. W4: a card's title never repeats its slide's title (Recompensation and Ten years HVPG course cards: "HVPG over two years", "HVPG over ten years").
8. W5: a card's verdict never re-says the slide's line (`tests/verdict-says-once.test.ts`). Removed: Budd-Chiari ladder, Tipping injury card, TIPS candidacy pre-age, Choose treatment a1. Shortened: Tipping CSPH ("He has CSPH."), TIPS candidacy and TIPS complete "pre" ("He qualifies.").
9. W6: the Chart's HVPG lane drops its number while the hero shows it (chart-home.md).
10. W7: the Tests dock title is "Tests"; it no longer names the Doppler vessel.
11. W8b: the title card drops the "Outline" head under "Outline and objectives" (title-card.md).
12. I-12 (4 Dec UI review): a FibroScan slide whose liver bar says the platelets (its tiles name them) does not repeat them in the header.
13. L-15: a summary-table data card keeps no pill foot; only a words card, where the pill stands, does.
