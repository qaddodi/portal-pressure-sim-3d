# The words card model (review 16 Dec, lane 23, root cause A)

Mohammad's ruling of 16 Dec: text never shrinks; a slide whose cards do not fit at full type is split, decided per screen from a model.
This is the model. Step 0 (this file's first push) changes nothing in the app: it is the measure, the model and the check that holds them to the page.

## Pieces
- `scripts/gen-text-metrics.py` writes `scripts/text/metrics.generated.json`: every character the decks use, per weight and optical size, from the very WOFF2 files the page loads
  (HarfBuzz via `uharfbuzz`, the WOFF2 unpacked with `fontTools`; `pip install uharfbuzz fonttools brotli`). Features kern, cv11, ss01, proportional lining digits; a tabular table too.
- `scripts/text/measure.ts`: the width of a run and the browser's greedy line breaks (spaces; after a dash between letters, never before a digit or a word joiner; before an inline-block
  even after a no-break space; nowrap groups whole). The display face's automatic optical size is the size times its `size-adjust` (0.93), as Chromium draws it. Faces are keyed by role (`ui`, `display`); the display face's name is read from `src/ui/type-faces.ts` and `scripts/display_font.py`, never typed.
- `scripts/text/words-model.ts`: a teaching card's height from the slide alone and the screen: padding, gaps and type from the stylesheet's own formulas (`layout/device.ts`, `card-rules.ts`),
  the title's one second size, the line with its reading boxes (each wide enough for every value it will show: `roll-reserve.ts`), caveat and cite. Rows that are not words
  (a time-lapse row, a slider) are the caller's.

## The check
- `PROBE_JOBS=3 node scripts/card-drift-probe.mjs <iphone|iphone-short|mac|ipad-portrait> [decks] --out x.jsonl` walks every stop of every talk in the no-GPU layout page
  and records every words card: blocks, paragraphs, each text node's face and box, the line each word stands on. About 2.4 s a stop a job.
- `node scripts/card-drift.mjs x.jsonl` sets each recorded paragraph with the measure at the page's width: same line count?
- `node scripts/card-model-drift.mjs x.jsonl` builds each teaching card from its slide and compares the height (within 2 px?).
- `node scripts/words-model-fixture.mjs x.jsonl ...` writes the sample `tests/words-model.test.ts` holds the model to (no browser, no baked file).

## Where it stood (16 Dec, every stop of every talk, iPhone 402 x 874 and Mac 1440 x 900)
- Paragraphs: 2,937 of 2,944 in the page's line count. All 7 misses are a line the model sets one line LONGER: a last word that fits the page by under half a pixel.
- Teaching cards at full type: 526 of 530 within 2 px; the 4 others stand taller in the model (those same lines). The model never stood shorter than the page: the safe side for a split.
- A title at a knife edge flips the other way (Meso-Rex "The HVPG is normal and the PPG is high", Mac: "The HVPG is normal" is 428.9 px in 429; the page breaks it and takes the
  second size, the model keeps the full size): the model then stands taller, still the safe side.

## Known
- The title's one-line fit (`CardFrame` `oneLineSize`, pick B 12 Dec) never takes effect on the page (its inline-block measure is stretched by the flex column); the model leaves it out.
  Under "text never shrinks" it goes, rather than being mended.

## The per-screen split table (step 2b)
`node scripts/gen-screen-cuts.mjs --walks <dir> [--merge]` reads the layout walks (`scripts/card-drift-probe.mjs <size>`, one per screen) into `tests/fixtures/screen-cut-inputs.json`
and writes `src/decks/screen-cuts.generated.ts`; without `--walks` it remakes the table from the inputs, `--check` says whether it is current.
Each class (`phone-short`, `phone`, `tablet-tall`, `wide-short`, `wide`, `src/decks/screen-cuts.ts`) is decided at its smallest screen, the narrowest width with the lowest height,
with each card as tall as any walked screen of the class drew it. A slide whose pair does not fit at full type is cut by sentences into the fewest slides that fit; where no such cut
fits beside the card, the words come first and the data card stands on the last part (`cardLast`, `Slide.cardLater` on the earlier parts; never for a slide whose card plays with its
first words: a procedure, a time-lapse, the catheter, a case, a question). A part keeps its slide's title (no new wording). The slides it cannot help are printed: a data card past its
room alone (the next step cuts the card at a row), and a last part whose controls, caveat and cite with one sentence are past the room. Run the walks from a frozen copy
(`git worktree add`): the walk's page reloads on every edit to the working tree.

A slide that opens on a card of its own (a case, a question, an `interact`) has two first views: the card (beat 0) and the slide's own words and data (beat 1). The walk records both (`beat` in each line);
`card-drift-probe.mjs <size> --cases` walks only those slides, and `gen-screen-cuts.mjs --walks <dir> --merge` lays a re-walk over the recorded inputs. Until 21 Dec the walk stopped on the card, so the 212 case slides were never measured or cut
(`tests/screen-cuts.test.ts` now fails a case slide missing from any class's inputs).
