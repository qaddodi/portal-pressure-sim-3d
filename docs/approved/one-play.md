# One Play (approved by Mohammad, 3 Dec 2026: pick A, "One ink key")

Review: UI coherence review of 3 Dec, item R2 ("Six Play controls in five looks"). Mocks: `/mnt/project-files/mocks/2026-12-03-one-play/` (`one-play-mac-*.png`, `one-play-iphone-402-*.png`, `one-play-iphone-440-*.png`, README with the measured sizes; the option's rules are `OPT.A` in `src/build.mjs`).
He picked A on the card "Pick the one Play control for the bars and the step rail".

## Traits
- Play and pause, wherever time or a procedure plays, is **one ink key**: filled with the ink (`--text`), the glyph in the card's colour (`--surface`), square, the buttons' 6 px corner (`--r-control`: his pick of 4 Dec, K-18, "bar key corners 6 px like every button"; it was the card's inner 10 px), the glyph 18 px. The same in Light, Soft, Dark, Navy and Black (no 84 % mix in the dark looks).
- **Transport bar** (`PlayBar.tsx`, `.tl-split .ib.play`): as tall as the split's inside and as wide as the tap floor (`--hit`): 36 x 32 with a mouse, 44 wide on touch. The mock drew it 32 x 32; the tap-size floor (`tests/tap-size.test.ts`) needs the 36, so it is 4 px wider than the mock (it was 46). Time-lapse keeps its glyph (playlapse) and its gold speed word; the key stays ink (no gold tint).
- **Case bar** (`CaseBar.tsx`, `.cb-play`): square at the group's button size, 40 x 40 with a mouse, 44 x 44 on touch (it was a 50 px wide slab).
- **Procedure step rail** (`ProcRow.tsx`, `.pz-prail-go`): a square ink key at the rail's size (36, 34 on a phone card) with the 6 px corner (it was a round disc, then 10 px).
- No bar, card or row changes height. Track, dots and words are unchanged.
- **The picture changes under a fade** (21 Dec, pick 3:1 of `mocks-21dec-redo/3-play-pause.png`): the old one fades and shrinks as the new one fades in, over `--d-small`; Reduce Motion keeps the fade alone (`SwapIcon`, `icons.css .ic-swap`). Pause, Play, the time-lapse arrow and the rail's Replay.
- **Starting something** (a talk, a case, a procedure from a menu) is the primary `Button` with the play icon; the menu's move onto `Button` is the "Apply approved UI rules everywhere" work.

## Rejected
- B, the glyph alone (no fill in any bar). Keeping today (the slab, the disc, the ink split with a gold time-lapse tint).

## Replaced (commits behind the old looks)
- Case bar slab: b8a78531. Round rail disc: efc93d7e (mock A of 22 Nov, made ink by 411feebd).

Pinned by `tests/one-play.test.ts`.
