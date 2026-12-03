# Approved: the type scale (one place; 23 Nov 2026)

**Reference:** `/mnt/project-files/font-audit/` (the audit `README.md`, the contact sheet `contact-sheet.png` with Today, A and B, `deviations.md`, `inventory.csv`). Mohammad's rulings, 23 Nov: "the font for History and Over time is not the one we agreed; go over the whole app and unify it", then "Do all yes" to the seven recommendations (symbols, guard, tidy Over time, serif names, one caps style and three trackings, this doc, the stragglers).

## Traits
- **Two families, no others:** Inter (`--ui`) for everything read or measured (words, numbers, chart words, buttons) and Fraunces (`--display`, the one token for every title and name; changed from Source Serif 4 on 2 Dec 2026, owner's pick B from the title-font mock, `mocks/title-font/` in the project files) for titles and names. JetBrains Mono only for `kbd`. Dev panels keep system fonts.
- **Weights 400, 500, 600.** Deck titles 540 (2D's own). The one 700 is the step numeral, bold with its halo (`docs/approved/step-markers.md`). No 450, 550, 650.
- **Tracking: 0, `--caps-ls` (+.06em, kickers and group titles) or `--ls-tight` (-.015em, serif titles and big numbers).** Nothing else.
- **Spaced capitals are one style:** 12 px, 600, `--caps-ls` (`--t-cap`). They are for kickers and group titles only, never for rows or names.
- **A name is serif:** History row names, Over time event names and its "What to graph" names, like the comparison table's. Serif at `--t-name`, 600. Buttons, words, numbers, units and chart words stay Inter. Settings and the stent rows stay Inter (22 Nov: "keep fonts").
- **The display face is drawn at 93% (`size-adjust` in `fonts.css`, `DISPLAY_SIZE_ADJUST` in `src/ui/type-faces.ts`, 2 Dec 2026):** Fraunces is 5 to 9% wider than the Source Serif 4 the title sizes and card widths were tuned on; at 100% long titles took a line more and the planner left an empty strip beside them. One factor, set once, reaches every title, the notes page and the scripts' pictures; `tests/title-measure.test.ts` holds the line counts.
- **Symbols are Inter's own:** `→ ← ≥ ≤ ≈ ≠ ▲ ▼ ✓ ⌘ ⌥ ⇧ ⁴ ₂ √ ∞` come from `inter-symbols.woff2` (cut from Inter 4.1; the display face, Fraunces, has none of them and is served the same file for them in `fonts.css`), so they are never drawn in Arial. The first card waits for them (`src/boot/fonts.ts`).
- **Floor 12 px** for any text. Fitted data cards shrink to 12 where that fits them; where even 12 leaves the card taller than its room (Recompensation 7 on an iPhone, 24 Nov) the half-size last resort of 2D's dataFloor applies, so no row is ever cut off. Other text never shrinks below it.

- **Cards carry no serif (owner, 1 Dec 2026 5:52 PM):** "The font choice for these, where it says card readings and the card actual fonts, it's AI. You can't use AI fonts. Just use the unified font that we chose, like normal font." Every card surface (every slide data card, and the clicked vessel and organ card) sets in Inter only: global.css points `--display` and `--font-display` at the UI face on those roots, so a card's name is Inter 600 at `--t-name`. Slide titles, deck words cards and printed notes keep the serif. Rejected: Source Serif 4 on card titles. (The widget cards, their gallery, pinned column and Cards sheet were deleted 2 Dec 2026.) Test: `tests/card-one-face.test.ts`.

## The sheet ladder (dock, sheets, menus, History, Histories, Settings, toasts, dialogs and the dense tool cards: Over time, Treat, stent). Tokens in `global.css` and `styles/tokens.css`.

| Role | Face, weight | Token | Mac | iPad | iPhone, both ways |
|---|---|---|---|---|---|
| Sheet or card title | Serif 600 | `--t-val` | 22 | 21.2 | 16 |
| Big readout | Inter 600, `--ls-tight` | `--t-big` | 32 | 30.4 | 20.1 |
| Name (a row's or event's name) | Serif 600 | `--t-name` | 17 | 16.7 | 15 |
| Name of a button or choice | Inter 600 | `--t-body` | 16 | 15.7 | 14 |
| Words | Inter 400 | `--t-body` | 16 | 15.7 | 14 |
| Small (details, group lines) | Inter 500 | `--t-lab` | 14 | 13.7 | 12 |
| Chart words | Inter 500 | `chartType().sm`, shared by every chart | 13.6 | 17.9 portrait, 13.7 landscape | 13.8, 12 sideways |
| Caption, units, ticks | Inter 500 | `--t-cap` | 12 | 12 | 12 |
| Kicker, group title | Inter 600, caps, `--caps-ls` | `--t-cap` | 12 | 12 | 12 |

## The card ladder (deck cards, data cards, the comparison table): exactly `typeFor()` in `src/ui/layout/device.ts`
Title (serif 540), Body, Data, Kicker, Big number. At 1440 x 900: 49.9 / 20.8 / 18.2 / 15.6 / 41.6; iPad landscape 46.3 / 19.3 / 13.7 / 14.5 / 30.4; iPad portrait 29.5 / 19.1 / 17.9 / 19.1 / 30.4; iPhone 23.3 / 17.4 / 13.8 / 17.4 / 20.1; iPhone sideways 20 / 13.5 / 12 / 12 / 26. Floors: body 17 floating, 16 stacked, 13 sideways; title at least 1.4x the body; data at least 12.

## Rejected
- Any size written as a number or a multiple of a role token (`calc(var(--t-val) * 1.25)`): the Over time titles were 27.5 and 25.3, its open event 19.2. They are 22, 22 and 16/600 now.
- 700 on events, readouts and toasts; 450, 550 and 650 anywhere; 24 different trackings.
- A second serif size or a serif on buttons, words and numbers.

## Never
- Add a stylesheet that the walk in `tests/type-vocabulary.test.ts` skips, or weaken it. It finds every `src/**/*.css` we own (not `styles/`, `*.copied.*`, `*.generated.*`, debug, parity, perf) and the weights and tracking written in TS.
- Edit the 2D copy (`styles/`) to match: it keeps 2D's own values (700 in places, its trackings, 540 titles).
- Take away the step numeral's 700, or the deck title's 540.


**Anatomy cut-over (25 Nov 2026):** approved on the 2D figure's placement; its last default commit is f17b151a. Since the cut-over the app draws the approved placement (docs/approved/anatomy-placement.md).

## The ratchet over every stylesheet (3 Dec 2026, review R5 and R11)
The ladder above is the target for every stylesheet in `src/ui`, including `src/ui/styles/` and the `*.copied.*` sheets: they are this app's own now, not "2D's own". They have not been converted yet. Until they are, `tests/type-vocabulary.test.ts` and the lint rule `type-ladder` (`scripts/css-ratchets.mjs`) count, per file, five things that are off the ladder: `px-size` (a font-size or `font` shorthand in px), `fs-token` (`var(--fs-*)`, the 2D steps 12, 14, 16, 20, 28), `s-token` (`var(--s-*)`, the presenter steps), `weight` (anything but 400, 500, 600) and `tracking` (anything but 0, `--caps-ls`, `--ls-tight`, `--lb-track-organ`). The counts are in `tests/type-ratchet.json`, a frozen file (`scripts/frozen.mjs`): a count may only go down, `node scripts/lint.mjs --update` lowers it, a new sheet starts at 0.
Today's totals: 218 px sizes, 340 `--fs-*`, 166 `--s-*`, 22 weights, 93 trackings, in 32 sheets.
The ladder a sheet converts to is the role tokens in the table above (`--t-cap`, `--t-lab`, `--t-body`, `--t-name`, `--t-val`, `--t-big`) and, for instruments, three steps (reading, label, caption) set once on the instrument's root (`docs/approved/instruments-own-look.md`). `raw-space` (`scripts/lint-raw-space.json`) is the same ratchet for padding, margin and gap off the 4 px scale `--sp-1` to `--sp-12` (4, 8, 12, 16, 24, 32, 48).
- 3 Dec 2026: the Trials pane is on the ladder (its rules moved out of `styles/tests-card.css` into `src/ui/trials/trials.css`: 12 and 12.5 px are the caption step, 13 to 14 px the label, 15 to 17 px the reading; the steps are role tokens, `docs/approved/instruments-own-look.md`).
