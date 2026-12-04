# A slide's data card: no redundant header, no wasted space (Mohammad, 4 Dec 2026)

His words, 4 Dec 2026, iPhone, Portal day 2, 3 and 5: "wtf is this data card with too much space above it AND control panel!?"; "I also thought we agreed no redundant headers and wasted space"; "ALL CARDS get this".
Earlier rulings this one extends: the Doppler card has no title (28 Nov, doppler-card.md); the Gut to Heart title can drop (24 Nov); a data card never says a number twice (3 Dec, Sites and causes 7/14, `tests/data-card-no-repeats.test.ts`).

Rules (every talk, every screen):
1. A reading the card's picture prints as a number of its own is not also in the card's header row (`shownBy` in `src/ui/deck/from2d/card-tiles.js`, the one list). Added 4 Dec: the two-line chart over time (flowtime) prints both lines' values, on a phone too, and a slide's `keepTiles` no longer keeps them; the beat-by-beat record prints the HVPG (its big reading) and the PV, wedged and free pressures and heart rate (its key).
2. A card whose picture names what it shows has no title row: the Doppler (its monitor), the Gut to Heart (its zone words), the two-line chart over time (its legend) and the beat-by-beat record (its HVPG reading) (`headClass` in `src/ui/cards/head-class.ts`). The title stays in the page for a screen reader. With no reading left the row leaves whole.
3. A slide's instrument card has no head of controls: the Doppler's vessel row and display controls are the Tests card's alone. FibroScan, scope and ascites slide cards already had none.
5. No card has a settings button or a flipped settings side (his pick on the decision card, 4 Dec: "Remove it from every talk card"; then "Delete. Every. Single shred of evidence that that existed."). The widget cards went on 2 Dec; their flip backs, kept on the slide's Doppler, cross-section, FibroScan and scope cards, are deleted with all their code, state, styles, tests and their sheet (card-edit.md, approved 1 Dec as D1, is retired). Never rebuild a card settings flip. The Doppler's vessel menu on the Tests card stays (M5), now in the Doppler's own folder and sheet. Test: `tests/widget-cards-deleted.test.ts` fails if any piece returns.
4. "Model, accelerated" under a time-lapse counter is a caption (the card's caption size, 500, third ink), never a second bold line as large as the words.

Commits: 2c4f5e8d (Doppler head), and the push that adds this sheet.
Tests: `tests/slide-card-no-head.test.ts`, `tests/data-card-no-repeats.test.ts`, `tests/gut-to-heart-one-line.test.ts`, `tests/b10-parity.test.ts`.
