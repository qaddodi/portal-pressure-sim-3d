# Approved: the type scale (one place; 23 Nov 2026)

**Reference:** `/mnt/project-files/font-audit/` (the audit `README.md`, the contact sheet `contact-sheet.png` with Today, A and B, `deviations.md`, `inventory.csv`). Mohammad's rulings, 23 Nov: "the font for History and Over time is not the one we agreed; go over the whole app and unify it", then "Do all yes" to the seven recommendations (symbols, guard, tidy Over time, serif names, one caps style and three trackings, this doc, the stragglers).

## Traits
- **Equations keep STIX Two Math (Mohammad, 4 Dec 2026, from the T-16 mock `mocks/2026-12-04-equation-edge/`: "Keep STIX Two Math", over Inter at the line's size and Inter a step above):** the one maths-only exception to the two families. `.pz-eq math` (app-04-presenter.css) draws STIX Two Math from the system, falling back to Cambria Math, Latin Modern Math, then `math`; the notes' `.eq` (handout.ts) the same. It is not shipped in `public/fonts`. Its sizes stay x1.15 of the body on a wide screen and x1.1 of the label on a phone (STIX runs small). Rejected: Inter for equations (letters upright, the Doppler v-bar needs a glyph Inter lacks). Test: `tests/font-families.test.ts`.
- **Two families, no others** (equations excepted, above): Inter (`--ui`) for everything read or measured (words, numbers, chart words, buttons) and Fraunces (`--display`, the one token for every title and name; changed from Source Serif 4 on 2 Dec 2026, owner's pick B from the title-font mock, `mocks/title-font/` in the project files) for titles and names. JetBrains Mono only for `kbd`. Dev panels keep system fonts.
- **Weights 400, 500, 600.** Deck titles 540. The one 700 is the step numeral, bold with its halo (`docs/approved/step-markers.md`). No 450, 550, 650.
- **Tracking: 0, `--caps-ls` (+.06em, kickers and group titles) or `--ls-tight` (-.015em, serif titles and big numbers).** Nothing else.
- **Spaced capitals are one style:** 600, `--caps-ls`, uppercase. On the sheet ladder they are 12 px (`--t-cap`); on a slide card they are the card ladder's Kicker (`typeFor()`, the presenter's `--s-cap`; owner 3 Dec, "Leave them, name it a scale"). They are for kickers and group titles only, never for rows or names.
- **A name is serif:** History row names, Over time event names and its "What to graph" names, like the comparison table's. Serif at `--t-name`, 600. Buttons, words, numbers, units and chart words stay Inter. Settings and the stent rows stay Inter (22 Nov: "keep fonts").
- **The printed notes read in the serif (owner, 13 Dec 2026, the font card after the notes critique: serif):** on paper only, the notes' background and the opening's aims and running order are set in Fraunces at its text optical size (9.2 pt drawn, 12.5 pt line; `BODY` in `src/ui/deck/handout.ts`); everything else on the page stays Inter. The app's screens are unchanged. Spec: `docs/approved/notes-wrap.md`.
- **The display face is drawn at 93% (`size-adjust` in `fonts.css`, `DISPLAY_SIZE_ADJUST` in `src/ui/type-faces.ts`, 2 Dec 2026):** Fraunces is 5 to 9% wider than the Source Serif 4 the title sizes and card widths were tuned on; at 100% long titles took a line more and the planner left an empty strip beside them. One factor, set once, reaches every title, the notes page and the scripts' pictures; `tests/title-measure.test.ts` holds the line counts.
- **Symbols are Inter's own:** `→ ← ≥ ≤ ≈ ≠ ▲ ▼ ✓ ⌘ ⌥ ⇧ ⁴ ₂ √ ∞` come from `inter-symbols.woff2` (cut from Inter 4.1; the display face, Fraunces, has none of them and is served the same file for them in `fonts.css`), so they are never drawn in Arial. The first card waits for them (`src/boot/fonts.ts`).
- **Floor 12 px** for any text, the procedure rail's step names too (they had a 10 px floor in HUMANIZED-DESIGN.md; one floor since 4 Dec, review T-15). Fitted data cards shrink to 12 where that fits them; where even 12 leaves the card taller than its room (Recompensation 7 on an iPhone, 24 Nov) the half-size last resort of `dataFloor` applies, so no row is ever cut off. Other text never shrinks below it.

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
Between 800 and 900 px tall the data card's sizes blend from the compact to the wide ones (docs/approved/type-smooth.md).
Title (serif 540), Body, Data, Kicker, Big number. At 1440 x 900: 49.9 / 20.0 / 18.2 / 15.6 / 41.6; iPad landscape 45.5 / 18.2 / 13.7 / 14.5 / 30.4; iPad portrait 32.5 / 18.5 / 17.9 / 19.1 / 30.4; iPhone 26.0 / 17.0 / 13.8 / 17.4 / 20.1; iPhone sideways 22 / 13.5 / 12 / 12 / 26. Floors: body 17 floating, 16 stacked, 13 sideways; title at least 1.4x the body; data at least 12.

- **The teaching card's words (his pick "B. Bigger title", 22 Dec 2026):** the title is one step up (stacked: the value role x 1.11; sideways 22 px), the line a touch smaller (stacked x 0.973, floating x 0.96, never under 17), 16 px side margins on a stacked card, and the level tab's letters start on the words' margin. Line heights and the room under the title stay as before 22 Dec: the mock's looser ones split 10 more iPhone slides and are on a card for him (`SLIDE_TYPE` in `src/shared/layout/device.ts`; `--slide-head`, `--slide-words` in app-04). The long title's second size keeps the px it had. Rejected: more room with the level name as plain words, and the same with today's corner.

## A lecture room (Mohammad, 23 Dec 2026: "Lecture room: all 4 except the bar under lining the arrows")
On a landscape screen taller than 900 points the small words grow with it, so a room reads them. Nothing changes on a phone, a tablet held upright or a laptop, and there is no setting.
- **Words on the figure:** every run, gap, halo and leader by one factor, `roomK` (`scene/labels/type.ts`, `LABEL_STYLE.ROOM`): 1 at 900, 1.45 at 1080 (names 20, readings 32, units 17), then with the height to 1212, where the slide's sentences stop.
- **A slide card's small words** (`--pz-sm`), its corner tab, a table's group names and units, and a slide's slider: by a share of `--room` (`app-01-chrome.css`, 0 to 180 px).
- **Nothing is lost for it:** where a larger word would leave out a number on the figure, that slide's names keep the laptop's size, all of them, and the Lobule's callout with them (`scene/labels/room-size.ts`); where a tile's bar would drop a cut-off, that row's cut-offs keep it (`.pzb-plain`).
- A chart's own words stay at 16 (`SLIDE_SM_CAP`) and the ladders six to a panel keep their size: at 19, some charts dropped their point names or set one on an axis number (all slides walked, 23 Dec). The card's enlarge button makes them larger.
- Not built, his word: a bar under a table's red arrows.

## Rejected
- Any size written as a number or a multiple of a role token (`calc(var(--t-val) * 1.25)`): the Over time titles were 27.5 and 25.3, its open event 19.2. They are 22, 22 and 16/600 now.
- 700 on events, readouts and toasts; 450, 550 and 650 anywhere; 24 different trackings.
- A second serif size or a serif on buttons, words and numbers.

## Never
- Add a stylesheet that the walk in `tests/type-vocabulary.test.ts` skips, or weaken it. It finds every `src/**/*.css` we own (not `styles/`, `*.copied.*`, `*.generated.*`, debug, parity, perf) and the chart weights and tracking written in TS (`weight:`, `ls:`). Weights written any other way in code (an inline font string, a style object's `fontWeight`, a chart look's `font: [w, size]` array in the `.js` looks, CSS in a string) and em font sizes in any stylesheet are counted per file by `scripts/type-in-code.mjs` per file; the lint holds each file to the count it had at the fork point (4 Dec review, T-04; `scripts/text-ratchets.mjs`).
- Edit the copied sheets (`styles/`) to match: they keep their earlier values (700 in places, its trackings, 540 titles).
- Take away the step numeral's 700, or the deck title's 540.


**Anatomy cut-over (25 Nov 2026):** the app draws the approved placement (docs/approved/anatomy-placement.md).

## The ratchet over every stylesheet (3 Dec 2026, review R5 and R11)
The ladder above is the target for every stylesheet in `src/ui`, including `src/ui/styles/` and the `*.copied.*` sheets: they are this app's own. They have not been converted yet. Until they are, `tests/type-vocabulary.test.ts` and the lint rule `type-ladder` (`scripts/css-ratchets.mjs`) count, per file, five things that are off the ladder: `px-size` (a font-size or `font` shorthand in px), `fs-token` (`var(--fs-*)`, the steps 12, 14, 16, 20, 28), `s-token` (`var(--s-*)`, the presenter steps), `weight` (anything but 400, 500, 600) and `tracking` (anything but 0, `--caps-ls`, `--ls-tight`, `--lb-track-organ`). The counts are in `tests/type-ratchet.json`, a frozen file (`scripts/frozen.mjs`): a count may only go down, `node scripts/lint.mjs --update` lowers it, a new sheet starts at 0.
Today's totals: 218 px sizes, 340 `--fs-*`, 166 `--s-*`, 22 weights, 93 trackings, in 32 sheets.
The ladder a sheet converts to is the role tokens in the table above (`--t-cap`, `--t-lab`, `--t-body`, `--t-name`, `--t-val`, `--t-big`) and, for instruments, three steps (reading, label, caption) set once on the instrument's root (`docs/approved/instruments-own-look.md`). `raw-space` (`scripts/lint-raw-space.json`) is the same ratchet for padding, margin and gap off the 4 px scale `--sp-1` to `--sp-12` (4, 8, 12, 16, 24, 32, 48).

### R5 conversion log (3 Dec 2026): rules whose px changed by more than 1 px on some screen
Deltas are new minus old at an iPhone 402, iPhone 440, iPad 768 and Mac 900 (short side, px). Role chosen by the word (button, name or words: --t-body; details, hints: --t-lab; names and card titles: --t-name; tile values: --t-val), never by device. Left unconverted on purpose: the instrument rules (.dop-, .endo-, .ab-, .hvpg-, .ir-, .cath-, .pz-tool: their own look, and --fs-12/14 are redefined inside .ab and .pz-tool), the presenter --s-* scale (awaiting the owner), body 14, the iOS 16 px input guard, 12.02 px floor, step numerals (700), 22 px / 26 px / 28 px figures and card values the ladder has no role for (phone and Mac both would move more than 4 px).

#### app-01-chrome.css
- line 54 `.sub`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 94 `.modes button`: fs-14 to --t-body (0,0.2,1.5,2)
- line 101 `.scenario-v`: fs-14 to --t-body (0,0.2,1.5,2)
- line 178 `.chip-btn`: fs-14 to --t-body (0,0.2,1.5,2)
- line 299 `.tool-card`: fs-14 to --t-body (0,0.2,1.5,2)
- line 358 `.metric .v`: fs-20 to --t-val (-3.9,-3.4,0.4,2)
- line 368 `.cut-table`: fs-14 to --t-body (0,0.2,1.5,2)
- line 405 `.vital b`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 451 `.chart-side`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 455 `.empty`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 456 `.kv`: fs-14 to --t-lab (-2,-1.8,-0.5,0)

#### app-03-layouts.css
- line 9 `.cmp-card .cn`: fs-14 to --t-body (0,0.2,1.5,2)
- line 11 `.cmp-table`: fs-14 to --t-body (0,0.2,1.5,2)
- line 53 `yout="phone"], :root[data-layout="tablet-tall"]) .scenario-v`: fs-14 to --t-body (0,0.2,1.5,2)
- line 62 `="phone"], :root[data-layout="tablet-tall"]) #viewSeg button`: fs-14 to --t-body (0,0.2,1.5,2)
- line 169 `.ac-name`: 17px to --t-name (-2,-1.8,-0.5,0)
- line 182 `.ac-dv`: 12.5px to --t-lab (-0.5,-0.3,1,1.5)
- line 205 `.action-card[data-size=x] .ac-rs`: 14px to --t-lab (-2,-1.8,-0.5,0)
- line 219 `.ac-c .ctl-top`: 12.5px to --t-lab (-0.5,-0.3,1,1.5)
- line 261 `.action-card.docked .ac-name`: 16px to --t-body (-2,-1.8,-0.5,0)
- line 284 `.st-word`: fs-14 to --t-body (0,0.2,1.5,2)
- line 341 `.pal-btn`: fs-14 to --t-body (0,0.2,1.5,2)
- line 414 `.pal-t`: fs-14 to --t-body (0,0.2,1.5,2)
- line 417 `.pal-empty`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 442 `.fd-empty`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 449 `.order-chip`: fs-14 to --t-body (0,0.2,1.5,2)
- line 489 `.ob-t`: fs-14 to --t-body (0,0.2,1.5,2)

#### app-05-presenter-cards.css
- line 43 `.pz-bar.pzb-pill .pzb-n`: 14px to --t-lab (-2,-1.8,-0.5,0)
- line 43 `.pz-bar.pzb-pill .pzb-n`: 17px to --t-name (-2,-1.8,-0.5,0)
- line 54 `.pz-bar .pzb-n`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 497 `.pzj-h`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 616 `.pz.stack .pz-panel[data-visual="check"] .pz-line`: 13.5px to --t-lab (-1.5,-1.3,0,0.5)

#### app-06-plate.css
- line 104 `.measure-launch`: fs-14 to --t-body (0,0.2,1.5,2)
- line 116 `.instrument-workspace .dock-title`: fs-14 to --t-body (0,0.2,1.5,2)
- line 422 `ata-layout="tablet-tall"]) .instrument-workspace .dock-title`: fs-14 to --t-body (0,0.2,1.5,2)

#### app-07-floating.css
- line 38 `.tb-act`: fs-14 to --t-body (0,0.2,1.5,2)
- line 64 `.readouts:not(.all) .metric .v`: fs-20 to --t-val (-3.9,-3.4,0.4,2)
- line 218 `.um-tab`: fs-14 to --t-body (0,0.2,1.5,2)
- line 268 `.um-row`: fs-14 to --t-body (0,0.2,1.5,2)
- line 283 `.um-link`: fs-14 to --t-body (0,0.2,1.5,2)
- line 289 `.um-empty`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 316 `.um-pv-in p`: fs-14 to --t-body (0,0.2,1.5,2)
- line 659 `hone"], :root[data-layout="tablet-tall"]) .tb-id .scenario-v`: fs-14 to --t-body (0,0.2,1.5,2)
- line 666 `t[data-layout="tablet-tall"]) .readouts:not(.all) .metric .v`: fs-16 to --t-body (-2,-1.8,-0.5,0)

#### app-08-cards.css
- line 20 `.vdock .tl-time`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 24 `t[data-layout="tablet-tall"]) .readouts:not(.all) .metric .v`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 80 `.chg`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 287 `"], :root[data-layout="tablet-tall"]) .card-head .card-title`: fs-14 to --t-body (0,0.2,1.5,2)
- line 364 `.pz-cover span`: fs-14 to --t-body (0,0.2,1.5,2)
- line 807 `.tcp-row`: fs-14 to --t-body (0,0.2,1.5,2)
- line 815 `.tcp-back`: fs-14 to --t-body (0,0.2,1.5,2)

#### app-10-thumb-dock.css
- line 35 `.nb-views :is(#viewSeg, #stainSeg) button`: fs-14 to --t-body (0,0.2,1.5,2)
- line 382 `.app.thumb .vdock .readouts:not(.all) .metric .v`: fs-20 to --t-val (-3.9,-3.4,0.4,2)
- line 400 `.app.thumb .vdock .readouts:not(.all) .metric .v`: 18px to --t-val (-1.9,-1.4,2.4,4)
- line 464 `humb):not(.presenting) .vdock .readouts:not(.all) .metric .v`: fs-20 to --t-val (-3.9,-3.4,0.4,2)

#### from-readings.css
- line 14 `.fr-head`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 27 `.fr-small`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 36 `.fr-l b`: fs-14 to --t-body (0,0.2,1.5,2)
- line 39 `.fr-in input`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 40 `.fr-in input::placeholder`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 56 `.fr-count b`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 81 `.fr-ct b`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 82 `.fr-rate`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 87 `.fr-why1`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 103 `.fr-kv dd`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 108 `.fr-dh`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 112 `.fr-lim p`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 114 `.fr-next-note p`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 148 `.fr-rl b`: fs-14 to --t-body (0,0.2,1.5,2)
- line 150 `.fr-rv > b, .fr-val b`: fs-16 to --t-body (-2,-1.8,-0.5,0)
- line 159 `.fr-why`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 164 `.fr-set, .fr-back`: fs-14 to --t-body (0,0.2,1.5,2)
- line 179 `.fr-note`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 182 `.fr-case p`: fs-14 to --t-lab (-2,-1.8,-0.5,0)
- line 186 `.fr-try b`: fs-14 to --t-body (0,0.2,1.5,2)

#### src/ui/shell/context-menu/context-menu.css
- mouse menu: 14 to --t-lab (-2 phone, 0 Mac), name 17 to --t-name (-2 phone, 0 Mac); sheet: row 16 to --t-name, name 20 to --t-val (-4 phone), readings 14 to --t-lab (-2 phone).

#### Second pass (3 Dec 2026, evening): what the first pass left in app-01, 02, 03, 04, 08, 09
Same rule (role by the word) and the same four screens. `--fs-12` and 12 px went to `--t-cap` (no change anywhere), so only these moved:
- `app-01-chrome.css` `body` (the page's words, every text no rule sizes): fs-14 to --t-body (0,0.2,1.5,2). `global.css` `:where(body)` (the plain pages) was --t-val, the title role (22 on a Mac); now --t-body too, one role for the page's words.
- `app-02-controls.css` (two-part controls, selects, sections, menus, the Why pop, dialogs, keys): every fs-14 word or button to --t-body (0,0.2,1.5,2); `.vitals b` and `.modal .lede` fs-16 to --t-body (-2,-1.8,-0.5,0); `.menu.as-sheet .sheet-head` and `.menu-page .sheet-head` fs-16 to --t-val, a sheet title (0.1,0.6,4.5,6); `.modal > header h2` fs-20 to --t-val (-3.9,-3.4,0.5,2); `.modal h3` (serif name) fs-16 to --t-name (-1,-0.8,0.5,1). Its two typed trackings (-.015em, -.005em) are `--ls-tight`.
- `app-03-layouts.css` `.ac-pa, .ac-pb` and `.ac-value b`: 22 px to --t-val. No change on screen: `src/ui/action/action.css` sets the same selectors to --t-val and loads after the base sheets, so the card already drew --t-val.
- `app-04-presenter.css` `.pz-cell-k .pz-kick` floor: 12.02 px to --t-cap (12) over --pz-fit (-0.02). The fitted card is exempt from the small-text scan and the 0.3 px rounding allowance covers it.
- `app-09-tests.css` `.vdock .tl-time` (Mac and iPad landscape; the phone's own --t-cap rule outranks it): fs-14 to --t-lab, as app-08 already said (-2,-1.8,-0.5,0).

Left as they are, on purpose:
- The touch text-field floor `max(16px, 1em)` (`app-01-chrome.css`, `tests/field-font-floor.test.ts`): it is iPhone Safari's zoom threshold, not a type size, and no role is 16 on every touch screen.
- The instrument rules (`.cath-label`, `.mon-steps`, `.ms-dot`, `.pz-tool`), the approved exceptions named below, the view pill's fitted size in `app-09-tests.css` (`#viewSeg`, measured on `stain-pill.md`'s 14), the step and halo numerals (700), and three figures the ladder has no size for on both a phone and a Mac (owner, 3 Dec 2026: "Keep their sizes"): the HVPG catheter callout 26 px (21 on a phone), the beat card's HVPG 28 px, the phone play bar's reading 20 px.

#### 4 Dec 2026 UI review (type rows)
- Weights: the figure labels' values, changes and reversed readings (650) and the Doppler gate's name (750) are 600 (`names.ts`, `type.ts GATE_WEIGHT`; `tests/labels-style.test.ts`); the catheter callout's kicker and number (700) are 600 at their kept sizes; every chart look draws at 400, 500 or 600 and tracks at 0, the caps tracking or `--ls-tight` (`chart-looks/*.js`; the time chart's readings row is 500 with its now row 600, so now stays heavier; `tests/type-roles.test.ts`). Bold with no rule of its own is already 600 (`app-01-chrome.css` `b, strong`).
- One table for the role clamps: `src/shared/type-roles.ts` (`TYPE_ROLES`, from 390 to 900 px short side); `card-rules.ts` and `key-dock.ts` read it; `tests/type-roles.test.ts` fails when tokens.css, global.css or the labels' fluid span says another number.
- Sizes: the Doppler caliper's speeds 12 (were 11); the split orbit's names `--t-lab` (were 13 px); the sideways data card's body 13 and numbers 26 (`landscape-phone.md`; were 12.5 and 28); the quick check's compact type is the phone's alone (`quick-check.md` "on a phone"; the upright iPad's tab card had it too).
- Type-ladder exception: the slider's value is 14 px on every screen (`sliders.md`), and its name and the stent editor's words read `--t-cap`, so a slide tool's own `--fs-12`/`--fs-14` (1.12 x `--s-cap`, about 15.6 and 17.5 on a Mac) no longer reach them.
- Spaced capitals: the stray caps rules (guideline sides .05em, the split callout kicker 700/.06em, Endoscopy's 500, the shuffle strip's 700/.07em fallbacks, the ascites table's 0 tracking) are 600 with `--caps-ls`. The table group names keep 14 px (owner, 3 Dec).
- No italics: no italic face is shipped, so the legend note, the circuit lane names and the notes' case line are upright (decided under the overnight rule, T-17).
- A title's short last word (10 characters or fewer) is glued to the one before it (`title-breaks.ts glueLastWord`; decided, T-05) only where the card's line holds 12 em or more of title (an iPhone, an upright iPad: 15 to 19 em); a title of one or two words is left alone. On a Mac and an iPad on its side the line holds 8.6 em, the glue left "Where does / ascites start?" at 57 % and 63 % of the line with the right half of the card empty (Mohammad, 12 Dec 2026, "not using the space well"), so there the title fills its first line and the last word may stand alone (`GLUE_MIN_EMS`, `tests/title-glue-room.test.ts`).
- A title a little over one line, on a narrow line (a Mac's card, an iPad on its side), is set smaller to fit one line (Mohammad's pick B from `title-fit-12dec`, 12 Dec 2026, after "maybe text smaller to fit one line in those situations?"): a title up to 1.3 lines wide at its full size, about 1 in 9 of the 555, takes the size that fits, never under 70 % of full or the second size. Over 1.3 lines it stays at two lines at full size. Rejected: C (every title that fits one line at the 58 % floor takes it, about 1 in 4) and A alone. This is a third size for those titles; the two-size rule of 3 Dec stands for the rest. `CardFrame fitTitles`, `title-breaks.ts oneLineSize`, `tests/title-one-line.test.ts`.
- Not built: T-21 (tabular table figures: `numbers.css` holds `.pz-table td.num` proportional on purpose, the "1 0" gaps he reported in the TIPS Doppler review, item 8); T-08 (the chart's val and name as named roles would move a phone's chart numbers from 23 to 16 px); T-07 (smooth 760 to 960 px) is a mock first.
- A platelet count reads "79K" everywhere (his words 4 Dec, 11 AM: "just say 53K or something", over T-19's "79 ×10³/µL"; a unit standing alone, an axis or a legend, reads K/µL): live words, cards, the talks' typed counts and thresholds, the facts table and the tutorial; one formatter, `charts/fmt.ts plateletReading`; the number and its unit never part (`text/glue.ts`). `tests/platelet-unit.test.ts`.

## The presenter scale (owner, 3 Dec 2026)
`--s-*` is the presenter's own named scale (slide cards and the presenter chrome). It is not converted to the `--t-*` ladder: the owner chose "Leave them, name it a scale". The type ratchet keeps counting `--s-*` uses so it only falls.

- 3 Dec 2026: the Trials pane is on the ladder (its rules moved out of `styles/tests-card.css` into `src/ui/trials/trials.css`: 12 and 12.5 px are the caption step, 13 to 14 px the label, 15 to 17 px the reading; the steps are role tokens, `docs/approved/instruments-own-look.md`).

#### Restored where an approved sheet names the size (3 Dec 2026)
R5 must not change an approved look as a side effect. These rules are back at their approved px, each a documented exception in its stylesheet (a comment above it names the sheet), and `tests/type-ratchet.json` allows them (still under the fork's counts):
- `app-05-presenter-cards.css` `.pz.stack .pz-panel[data-visual="check"] .pz-line`: 13.5 px (`quick-check.md`, "the line 13.5"); `tests/check-card-compact.test.ts` expects 13.5px again.
- `app-05-presenter-cards.css` `.pz-bar.pzb-pill .pzb-n`: clamp 14 to 17 px, and `.pz-bar .pzb-n` 14 px (`--fs-14`): the slide count (`lens-key.md`, `slide-pill.md`).
- `context-menu.css` `.fcm-name` 17 px, `.fcm-row` 14 px, the touch sheet's `.fcm-name` 20 px (`context-menu.md`).
- `app-10-thumb-dock.css` `.nb-views :is(#viewSeg, #stainSeg) button`: 14 px (`--fs-14`), the words the approved pill widths are measured on (`stain-pill.md`).
Every other rule in the log above has no approved sheet naming it and keeps R5's mapping.

**Slide-card chart words (4 Dec 2026, his overnight rule A; I-15):** a chart on a slide card on a Mac or an iPad draws its words at the live screen's data size (`typeFor(w, h).data`, the tiles' size beside it), capped at 16 px and never under `chartType()` (`charts/type.ts slideType`). A phone keeps `chartType()`. The Tests card (`toolType`), full-screen panels (`panelType`), Over time and a printed chart are unchanged. `tests/chart-head-rules-4dec.test.ts`.
