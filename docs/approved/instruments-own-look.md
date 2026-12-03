# Target: each instrument owns its look (3 Dec 2026; review R4; not built yet, only ratcheted)

## Today
An instrument's classes are styled in sheets that are not its own. Doppler's `.dop-*` live in seven sheets of `src/ui/styles/` and others, Endo's `.endo-*` and `.eus-*`, Abdomen's `.ab-*`, IR's `.ir-*` and `.hvpg-*`, the readouts' `.rp-*`, Fibroscan's `.fibroscan-*`. Each folder under `src/ui/tests/` (`doppler/`, `endo/`, `abdomen/`, `ir/`, `readouts/`, `fibro/`) holds the code but not the look, so changing one instrument means searching eleven app sheets, and a host's rule can change an instrument's type by accident. (The brief named the Fibroscan prefix `.fs-`; the code has none: it is `.fibroscan-`.)

## Target
1. **One sheet per instrument folder.** Everything that draws the instrument (its classes, its prefix) is in one stylesheet inside its own folder, imported by its pane. Nothing outside the folder styles its prefix.
2. **Three steps, set by the instrument.** Inside the instrument, text is one of three: reading (the value), label, caption. The root sets the three sizes with a container query on its own width (`container-type: inline-size` on the root), so the instrument reads the same on a Mac pane, an iPad half and an iPhone sheet, whatever the host. Weights 400/500/600 and tracking 0, `--caps-ls` or `--ls-tight` as in `docs/approved/type.md`. Spacing is `--sp-*`.
3. **Hosts set the box only.** A host (the Tests dock, a card, the presenter) sets the instrument's width, height, position and its space around it. It never sets font, colour, weight or an inner class. The instrument's inside is not reached from outside.
4. **No look changes in the move.** Moving a rule is a cut and paste of today's values; any visible change is a separate ruling.

## The ratchet that holds the way there
Lint rule `instrument-prefix` (`scripts/css-ratchets.mjs`, counts in `scripts/lint-instrument-prefix.json`, frozen) counts, per stylesheet outside the owner's folder, the selectors that start with the instrument's prefixes. It may only go down; a new sheet starts at 0. Today (selector occurrences outside the folder): Doppler 372 in 12 sheets, Endo 309 in 11, Abdomen 314 in 10, IR 163 in 16, Readouts 69 in 4, Fibroscan 17 in 6. The owner folders are listed in `INSTRUMENTS` in the script. Passing and failing sources: `tests/css-ratchets.test.ts`. The finished state is every count 0.

## Done
- Abdomen (3 Dec 2026): `.ab` and `.ab-*` live in `src/ui/tests/abdomen/abdomen.css` alone (313 selector occurrences in 10 sheets before, 3 now: the deck's compare chips' `.ab-f` / `.ab-s` in `deck-ui.css`, which are not the instrument's; renaming them changes a key of the frozen `tests/pop-allow.json`, so it waits for the owner). The dock pane keeps its box rule (`.dock-pane[data-pane="abdomen"]`, padding only). `tests/abdomen-own-look.test.ts`.
