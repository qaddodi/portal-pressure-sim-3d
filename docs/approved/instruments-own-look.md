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

## Built
- **Endoscopy (3 Dec 2026): 309 → 0.** `src/ui/tests/endo/endo.css` is the only sheet naming `.endo-` and `.eus-` (`scope-card.css` deleted; its rules and those of ten other sheets moved in or deleted). The root `.endo` is `container: endo / inline-size`; `--endo-reading`, `--endo-label`, `--endo-caption` are set on `.endo > *` and stepped by `@container endo` (340 px, 440 px). Hosts (`.instrument-view`, `.pz-inst`) set the box only. No selector is more than two deep. One look change that is a fix: a host grid on the slide's `.pz-inst` laid the scope card's head over its foot (the iPhone capture: the red signs over INTRAVARICEAL); with it gone the card is again the three rows of `scope-card.md`. Test: `tests/endo-own-look.test.ts`.
