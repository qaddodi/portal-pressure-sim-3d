# Slide titles: two lines, two sizes

**Ruling (owner, 3 Dec 2026, decision card "Long slide titles: how should they stay within two lines?"): "One second size, reword the rest."**

- A slide title sets in at most two lines (his 3 Dec "titles at most 2 lines").
- It has one of two sizes: the size its card gives it, or, when that runs past two lines, ONE second size: his title floor, the card's body text x `FLOORS.titleRatio` (1.458 floating, 1.36 stacked, 1.4 sideways, which keeps the px it had before 22 Dec's bigger titles; `titleSecondPx`, `src/ui/layout/device.ts`). Set once in the card's full pass before it lands (`fitTitles`, `src/ui/cards/CardFrame.tsx`). A title the `.long` step caught takes the second size too.
- A title that still runs past two lines at the second size is reworded shorter, never set smaller (`tests/title-two-lines.test.ts`, every talk on nine screens).

Rejected on the same card:
- The 3 % steps down to 1.25 x the body text (commit 3f6fa6f30): below his 1.4 x floor, and many sizes from slide to slide.
- Rewording every title to fit at full size (about 340 titles on Mac and iPad).

## Split parts (owner, 3 Dec 2026, C6)
A slide cut into parts (`SPLIT_PAGES`, `src/decks/overlay.ts`) says each part under its own title (`SPLIT_TITLES`); no part opens on a word that points back ("Then", "Finding them", "The other", "it"); no part line is under 8 words; the question for the room is asked once, on the last part (`tests/split-titles.test.ts`).
