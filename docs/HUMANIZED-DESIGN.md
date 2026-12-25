# Humanized design

The owner's standing design rules, in one place (22 Nov 2026). "Humanized" means the app looks and reads as if one careful person drew
and wrote it: a medical atlas and an attending's voice, not a generic AI interface. Read this before any UI, copy, mock or figure change.
Where this file and `docs/look-and-feel.md` differ, this file wins; where the owner says something new in a thread, he wins, and the
change is added here in the same push.

## 0. The hard bans (no exceptions, no "just this once")

| Never | Instead |
|---|---|
| A pill with a dot (`● Patent`), a status chip, a badge, a coloured dot before words | The state as plain words in its colour: "Patent" in `--ok`. A bar, a rule or the number itself carries the signal |
| Rows of rounded tiles, segmented pill toggles, icon-per-item grids, three cards in a row | Ruled rows and typography; a choice between words is told by weight or sits in one raised control of two to four parts, never underlined (section 3); an action is plain text or a real button. **The one exception (owner, 1 Dec 3:14 PM, "1. yes"; reworded 3 Dec, review 09 Q12 a, when the Readings gallery it named was shelved): the slide data card's reading tiles** (`.pz-tile`, `cards/TilesCard.tsx`): the tiles under a slide's chart, one reading each, in a row inside the card, at the card's inner corner (`--r-inner`). It is the slide's own grid of readings, not new rounded boxes: no other screen takes this exception |
| Hint popups, coach marks, "Tip:" bubbles (owner: "don't half-ass it with popups") | Make the control say what it does. Hover hints stay as they are; nothing new pops up to explain |
| Anything that snaps, pops in, or steps colour | It glides or fades; colours blend as gradients (section 2) |
| Selectable text, pinch zoom | Text is not selectable (inputs are); page zoom stays disabled |
| Calculators (ANTICIPATE was dropped) | Teach with the model; the Child-Pugh/MELD card is the one kept |
| AI words in copy: delve, crucial, seamless, leverage, robust, "Let's", "Key takeaways", emoji | Plain words a person would say (section 4) |
| Decorative gradients, glow accents, neon on dark, drop shadows for show | Colour only where it means something; the one shadow is the card's soft lift |

Glass is the one owner exception to the usual "no glassmorphism" advice: cards, the bar and sheets are frosted (owner, 19 Nov).
Keep it, but never add new glass surfaces or glows beyond it.
One corner (3 Dec): `--r-control` 6 (a button, a field), `--r-inner` 10 (a block inside a card), `--r-card` 16 (every slide card, sheet, panel, menu, Treat and Tests card, on every device; it was a clamp 16 to 28 floating and 18 stacked, and `--r-sheet` was this 16). `tests/card-corner.test.ts` holds it.
Glass belongs to the surface (3 Dec): a box that is frosted says `data-glass` (Panel, Menu, Dialog and CardFrame do it for their box; a bar, plate, card or note a component draws sets it itself), and `glass.css` has one rule per state (blur, reduced transparency, blur off, both) that reads it. A new surface is frosted in all four by wearing the attribute; tests/glass.test.ts lists every site.

## 1. Before you design anything

- **Mock means mock.** If the owner asks to mock, show options or design styles: deliver pictures to compare, push nothing to the app until
  he picks. "He didn't like the mocks" is not permission to build.
- Load the `human-designer` (and for words, `human-writer`) skill before any mock.
- Check every mock against section 0 before sending. A mock with a dot-pill is a failed mock.
- Mocks use the app's real tokens, fonts and colour functions, and are checked at 4x before they are sent.
- An approved look is the spec: read its sheet in `docs/approved/` and build exactly it.
- Every option in a mock passes section 0 and the self-check in section 7 before the owner sees it. An option that breaks a rule is dropped, never offered and never recommended (owner, 24 Nov, on an underlined-tab option: "basically AI design and NOT humanized design").

## 2. Motion: everything eases

| Do | Don't |
|---|---|
| Every change glides or fades, palette changes included | A value, label, card or colour that changes in one frame |
| Card rail: old card out 220 ms, new card in 360 ms from 16 px to the right after the old is gone; back reverses; one at a time (owner, 22 Dec) | Two cards overlapping, a card fading in place, a card that resizes on arrival |
| A label's state change crossfades (`restyle()` in `src/scene/labels/roll.ts`) | Writing tone, text or visibility straight onto a showing label |
| Theme change: labels, chrome and scene fade together on one 320 ms token; components read `useLookId()` | A component reading `useSettings(s => s.look)` and turning colour ahead of the figure |
| Numbers roll (0.4 s, one roll time app-wide) | Digits that jump |
| Per-frame writes are `transform` and `opacity` only, on the one clock | Layout properties or React state per frame |
| Reduce Motion cross-fades (240-420 ms); nothing appears or vanishes in one frame | Treating Reduce Motion as "skip the transition" |

## 3. Layout

- **Cards:** side cards are 340 px on Mac and iPad landscape (`M.sideCardW`). The card stack is always vertically centred: top margin equals
  bottom margin.
- **An iPhone on its side: one card column** (owner, 23 Nov; `docs/approved/landscape-phone.md`): the words card centred at the left, the instrument under it bleeding off the foot; a swipe up slides both up, a swipe down brings them back; the figure fills the rest. Never one wide card, no strip.
- A card appears only when its content is laid out and its fonts are loaded. Text never shrinks below the floor (fitted data cards may shrink
  down to 12 px, then the card pages). Nothing scrolls inside a card; no card is taller than the screen.
- Slide choice buttons sit on one row and are compact (no chips, section 0).
- **Procedures use the one-row step rail** (`ProcRow.tsx`, `cards/proc-rail.ts`) for every procedure. Step names are measured and scaled to fit
  (the one 12 px type floor, docs/approved/type.md; 4 Dec), wrap last, never an ellipsis. A per-step line sits under the rail and crossfades.
- **Settings and editors are ruled sheets** (layout M1, owner 22 Nov): plain rows on hairlines (name left, value and small line right, a chevron), no tiles; a row opens in place with its controls indented under it, no band, no margin line, no
  underline. A choice between words is told by weight (the chosen word heavier and darker), never a pill, thumb or underline; Done and status are plain words. The stent card's three settings are one centred row of columns with a small drawing, a kicker name and a big value (owner's T3, 1 Dec 2026, `docs/approved/tips-settings.md`). One shared editor (`src/ui/action/stent/`) serves every stent card;
  `.ac-seg` and the stent chart's switch carry the same choice look. Not a grid of toggles.
- **Buttons are one system** (owner's pick B "Ink", 2 Dec 2026; `docs/approved/buttons.md`): one `Button` (`src/ui/surface/Button.tsx`) whose kind (primary, secondary, text, icon,
  danger) decides the look and whose device decides the size (36 px mouse, 44 px touch, the 6 px --r-control corner, his pick 4 Dec); at most one primary on a surface; the X is the one close, never a Done beside it;
  actions go where the placement rules put them (a panel's foot, a dialog's foot row at the right, a row's text action), never where a neighbour's look suggests.
- **A choice has two allowed looks, and no others without the owner's pick:** words told by weight (above), or one raised control of two to four parts (owner, 30 Nov, Q2a: as the app has it today, the stent curves' "Setting to vary" and the instrument tab strips), as on the Over time side panel's "What to graph / What happened" (owner picked it 24 Nov, d118dc89). Never underlined tabs, underlined words or a pill with a sliding thumb.
- **Tap size (rule 3a, owner's word "bigger" = visibly larger on screen):** every control a finger or pointer can press has a visible shorter side of at least **44 px on a touch screen** (iPhone, iPad) and **36 px on a mouse screen** (`--hit`). An invisible ring around a smaller control does not count toward it. `--hit` is that one number (tokens.css: 36 px, 44 px on a coarse pointer), and a control states its size as `var(--hit)` (or `max(40px, var(--hit))` where a mouse screen keeps a larger look). **Ratchet (W4, 2 Dec):** `tests/tap-size.test.ts` (reader: `tests/tap-size-helpers.ts`) reads the stylesheets and the source for each device and fails on a control under the rule that `tests/tap-size-baseline.json` does not list, or that is shorter than it says. The baseline is frozen (`scripts/frozen.mjs`): it only shrinks. When a control grows, `TAP_UPDATE=1 node --test tests/tap-size.test.ts` lowers it; new controls are built to the rule. `TAP_REPORT=<file> node --test tests/tap-size.test.ts` writes the full list. That reader estimates from the stylesheets and runs with no browser; **the measured numbers are the truth (25 Dec):** `npm run layout-check` reads every control's rendered hit box (a ring is not counted) at each screen it walks, and fails one under the floor that `tests/tap-measured.json` does not list, or that got smaller. `--tap-update` lowers that list. **Corners and shadows are tokens** too: `--r-control`, `--r-inner`, `--r-card`, `--r-pill`, `--shadow-1/2/3`, `--shadow-raised` (the chosen word of a switch, the open tab); lint rules `raw-radius` and `raw-shadow` count a px corner and a typed shadow per stylesheet (`scripts/lint.mjs`, judged against the fork point) and let no file add one.
- Room first: the cards take their room and the camera frames the subject in what is left.
- **The lens legend (key) stands where it reads best, and only when needed** (owner, 22 Nov: "just choose best location", "only use the lens legend when needed").
  It never floats over the figure between cards. A stream lens (Origin, First pass) names what the instrument card beside it counts, so its key is
  the first row of that data card (`CardKey.tsx`) and comes and goes with the card. Every other key stands beside the slide pill, joined to it as one
  glass island, on every screen (on a sideways iPhone, on top of it), in the screen's form, never shedding its name or unit (Mohammad, 2 Dec, option B;
  `docs/approved/lens-key.md`, `key-dock.ts`). Its words and numbers are the free play legend's. It is shown on every slide that draws the figure (owner, 26 Nov: "every slide that colours the figure"; Pressure colours it too, so
  no lens is exempt), named after the lens the view draws, and by no slide with no figure behind its words (title, case card, centred panel, quick check).
  Every lens but Anatomy has a key (`lensColours`; Since uses Change's, System its three dots); `tests/labels-deck-key.test.ts` walks every slide of every deck. `keyPlace` in `scene/labels/key.ts` is the one rule.

- **Type:** `docs/approved/type.md` is the one scale (two fonts, weights 400/500/600, a name is serif, the 12 px floor); a stylesheet that drifts fails `tests/type-vocabulary.test.ts`.

## 4. Words

| Do | Don't |
|---|---|
| Talk to "you", with contractions: "That patient didn't load. Try again, or choose another from Patients." | "Error", "could not", "did not", "the 3D app" |
| Say what happened, then what to do, in one or two short sentences | Long notes that fade mid-sentence; internal details (`1200 of 5011 kB`) in front of a tester |
| Red only when something failed and the person must act | Red for a note that merely explains a choice the app made |
| Clinical text for US physicians: US spelling (esophagus, hemorrhage, color), standard terms (HVPG, WHVP, FHVP, PPG, CSPH, TIPS, EVL; on the figure also PV, SMV, IMV, IVC, RA, HA, RHV, MHV, LHV; LGV, RPV, LPV, LRV only after the full name has stood; Proximal/Mid/Distal and "Liver resistance" in full, UI review 4 Dec B-14), "minus" or − for a subtraction, ≥10 mmHg with no space | Lay words ("scarring", "a tap"), metaphors, explaining what every physician knows |
| Baveno VIII is the only guideline named on screen; other sources live in the speaker notes | AASLD, EASL or Baveno VII on screen |
| Numbers say what they mean: "PPG 14 · high", "≥10 · CSPH"; colour always comes with words or a shape | Colour as the only signal |

Note timing follows length (about 250 ms a word, 3.2-10 s) and a note stays while a finger or pointer is on it.

## 5. The figure

- **Cel shaded:** ink outlines and clean shapes, flat light from the upper left. Mohammad, 4 Dec 2026: "Cel shading does not mean never visible tone steps." A crisp one-pixel antialiased tone step is part of the look (vessels' two tones, Organ depth, the pool's bands: "Keep today's hard step", `docs/approved/cel-tone-steps.md`). Do not smooth it. Organs keep their soft wash (3-tone organ bands were
  tried and hated). The cirrhotic liver default is cel15: nodular outline, faint soft face, no drawn cells. Lobule fibrosis has no black ink.
- **Flow marks are chevrons**, never bands or stripes: calm and laminar in healthy vessels, turbulence only past a real
  narrowing. A vessel shows ONE size of head at one zoom, whole heads standing 92 to 184 px apart (the lattice halves or doubles inside
  the zoom, 130 px at its middle): the in-between heads leave by shrinking in a narrow band of the zoom, never half-size for the whole
  octave (5 Dec, `src/scene/blood/chevron-glsl.ts` `chevKeep`; `tests/chevron-octaves.test.ts`). At a junction one arm owns a head and an
  unowned head shrinks away, so no head is ever drawn twice as a pale star (`chevOwn`, `tests/skin-head-owner.test.ts`). The outline is
  the same weight in CSS px on a 2x and a 3x screen (`chevRing`, `tests/chevron-ring.test.ts`).
- **A chevron in the interface is the family's icon** (`chev-down` and kin, drawn by `<I n="chev-down" className="chev" />`), never two
  turned borders of a box: the lint rule `css-chevron` (strict, no allowance) fails a stylesheet that draws one. The quick-check tap mark
  was the last (5 Dec).
- **Vessels:** connected, smooth tapers, proper junctions, no gaps, stubs, necks or flat ends. A vessel merging into a faded one fades
  on approach so both share the fade at the junction; open ends just fade, no cap.
- **Highlight is a glow**, in the item's own colour, fading toward both ends. No thicker outline, no recolour.
- **Devices are realistic, never cartoony**, and light, never dark-shaded: scopes slim, smooth, glossy black with fine white cm marks and a
  long creased bending section, always inside the esophagus; probes rest on the organ edge; beams and waves are see-through; tight, small,
  faint contact shadows only; TIPS stent warm champagne `#F2D488` at 55%, cells tiled by arc length. Banding adds nothing to the scope and
  never moves it.
- **Fluids** are volumetric with organic curves (ascites has real depth, no flat sides); see-through with a surface line.

## 6. Callouts and readouts

- **Callouts:** a 4 px red ring, a red leader of the same weight, red words, a soft blur inside the ring, placed in clear space.
- Leaders never cross vessels; names clear the tube edge by 3 px; leaders keep 8 px of air; the © credit is a keep-out.
- **Readouts appear only once the reading has settled and the camera has settled**, never mid-dive or mid-zoom, and never flicker while measuring.
  A small move of what they point at is carried (they glide), not a cut.
- Labels on the figure are words with the labels' outline halo (station labels in their colour), not bubbles or pills with dots.

## 7. Self-check before you call it done

1. Section 0: any pill, dot, chip, badge, tile row, popup hint? Remove it.
2. Does anything change in one frame? Make it ease.
3. Read every on-screen line aloud: would a person say it, would an attending correct a word?
4. Does colour carry a meaning, and is it backed by words or a shape?
5. Would this pass for a page of a hand-drawn medical atlas?
6. Check it from code and node (a render compared at 4x with the approved reference). No browser, built-in or headless, unless the owner asks. Until he has seen it, report it as "pushed, not yet seen".

## Known places that still break these rules (fix at the root when touched)

- (The toast's accent dot is gone, 30 Nov: `.sh-toast` has none. The error and wait notes follow the toast.)
- Taken off (22 Nov): value, term, disease, case and lens pills in slide words (`.pz-val`, `.pz-dz`, `.pz-site`, `.pz-lens-t`), the ladders rate tags,
  the patient preview's facts, the Compare badge, the Trials and stent choices, the Over time trace toggles, the findings tool's lesion tags, the
  sinusoid key ("Protein" in its colour, no frosted pill; 26 Nov the owner asked for its round swatch back, so a key swatch in the scene element's own colour is a figure mark, not a pill: `tests/legend-swatches.test.ts` fails any key entry without one), the History row's dot, and the capsules the charts drew themselves (Gut to heart's HVPG and PPG readings, the flows bar's names under narrow parts, the Path card's source, the Tests profile's bracket labels); `no-dot-pills.test.ts` fails a chart frame that draws a capsule. Also gone: the hollow rings before criteria, the numbered circles (HVPG steps, the instrument tabs' order), the trial rows' pips (now "3 of 4 rules"), the "none" ring in tables and the title card's dot bullets; the test fails any new small round mark beside words (a control or figure mark needs a listed reason). They live in `src/ui/humanized.css`, because `src/ui/styles` is
  left in place; `tests/no-dot-pills.test.ts` fails on any new pill, chip, badge or dot, or a base-sheet rule that brings one. A new exception needs a reason there.
- Kept on purpose: rounded bars of controls (`.zoom-pill`, `.float-pill`, `.pzb-pill`), the Treat card's ruled rows with a tick box, the step rail's dots (mock A),
  the Appearance swatches, a leader's dot only where it names an area (an organ, the sinusoids); on a vessel the line ends on its edge (the one exception: a station's ring sits on the centreline, at the exact point its number belongs to; UI review 4 Dec, B-08); the figure's names keep off the vessels' centrelines, not their full drawn width: Mohammad's pick 4 Dec, "No, keep centrelines" (B-01 not built), the build marker, the scope card's data cells (`.endo-chip`).
- `docs/look-and-feel.md` section 6 still describes figure tags as "small pills ... with a coloured dot": superseded by section 6 here.

## Owner's rulings of 27 Nov 2026 (external review of capture 3531bdfa)

Each is a rule for every deck and device, with the test that pins it. Where an approved sheet covers the look it is updated (`docs/approved/comparison-table.md`); the rest have no sheet, so they stand here.

- **L5 Vitals alarms.** A reading past its limit is red digits and a red unit on the monitor's dark screen. No filled box behind it, in any monitor of any deck (`src/ui/charts/vitals/model.ts`; `tests/charts-vitals.test.ts`).
- **L6 Arrow tables.** A gradient (HVPG, PPG) that moved under 10% of its baseline is "unchanged" (the level dash); each cell prints its value with a small arrow; the legend names the baseline (`docs/approved/comparison-table.md`; `tests/table-arrows-unchanged.test.ts`).
- **L7 Compare buttons.** A button keeps THIS slide's title and changes only the numbers, the figure and the line's readings to its arm; never another slide's headline, in any deck (`src/decks/controls.ts` `variantWords`; `tests/compare-keeps-title.test.ts`).
- **L8 Level tab.** The level tab stands only on a slide that teaches a level; every other slide shows the deck's own name tab (Meso-Rex and Ascites done; the patch table `source-edits` is retired and its edits now live in the deck files, `docs/retired-copy-scripts.md`; `tests/level-tab-teaches.test.ts`).
- **L9 No pills, no badge.** The answers of a score card (04.10, the recompensation checklist) are plain words in a row; the scope ring on the varix is a ring with no icon badge (`src/ui/charts/path/frame.ts`, `src/scene/disease/scope-ring.ts`; `tests/charts-path.test.ts`, `tests/no-dot-pills.test.ts`).
- **L11 Rail names.** The six level names under the rail read straight at 12 px, breaking at a hyphen ("Pre-" over "sinusoidal"); only a card under 396 px keeps the tilt (`tests/rail-names-straight.test.ts`).
- **L13 One colour per number.** A reading wears its series colour (the charts' `READING_COLOUR`) in the words, on its tile and its header, in the chart and on the figure's label; its rating is told by the rating word, the bar and the arrow, never by the number's colour (`src/ui/text/series-tone.ts`; `tests/one-colour-per-number.test.ts`).

## Sliders

Every slider is the one row of `src/ui/controls/SliderRow.tsx`: name, a 140 px track, value (owner's pick U1, 1 Dec 2026; `docs/approved/sliders.md`). Never write an `<input type="range">` anywhere else, and never let a track span the card.

## Colour roles (Mohammad, 3 Dec 2026, R9 mock A)

- **Accent** (blue): text actions, values you set (a slider, a switch), links and focus.
- **Ink** (`--text`): the primary button, time and progress (the case bar's rail, the Chart's crosshair, a procedure's step rail, From readings' progress, `.progress`, the time-lapse bar, the action card's meter, Over time's stays and medicines, Compare's change column; round 2, 3 Dec), and a change wherever it is printed or marked, the time-lapse, the TIPS figure's stent bracket (round 3, 4 Dec).
- **A chart series** wears its reading's colour (READING_COLOUR), never the accent.
- **Red**: failure only (a blocked level is a neutral ink hatch, 4 Dec). Words wear a status colour's `-ink` twin. The rules are checked over every stylesheet and chart look: `tests/colour-roles-everywhere.test.ts`.

- **Hue is identity; a rating is ink** (Mohammad, 5 Dec 2026, UI critique picks 1 and 2): a hue says which vessel or which reading (a series), never how good or bad. A rating below the high cut-off is told by its word and its place on the bar: a normal word is the quiet third ink at 400, a departure is `--text` at 600, and red (`--danger-ink`, `--critical-ink`) is kept for past the high cut-off. Bars, bands and dots keep the status hues (a band is a place on a scale). Lint rule `rating-ink` (strict) fails a rating-keyed colour in `--ok` or `--caution`; a tile's word swaps with its own rating under one fade (`surface/use-swapped.ts`, rule `rating-word-own-rate`).

Reference and rejected options: `docs/approved/colour-roles.md`.
