# Colour roles (accent for what you set, ink for time and progress)

Approved 3 Dec 2026: **A, "all ink"** on the R9 card (mock: `/mnt/project-files/mocks/2026-12-03-colour-roles/`, `mac-*.png`, `phone-*.png`).

Traits:
- The procedure step rail (`.pz-prail`): play disc, filled track, done dots, the dot on show and the ring are all `--text`; the play key's glyph is `--surface`, and since 3 Dec (One Play, pick A, `docs/approved/one-play.md`) the key is the square ink key, not a disc. Unfinished dots and the track keep `--border-strong`. Size, motion and layout unchanged from the approved one-row rail (mock A of 22 Nov).
- From readings' progress (`.fr-prog`) and `.progress` are ink too.
- Focus stays `--focus` (accent), so a focused play disc keeps its blue ring.
- Roles are written in `docs/HUMANIZED-DESIGN.md`, "Colour roles".

Rejected: B (track ink, play disc stays accent); keeping the rail blue.
Not touched: `.fr-bar` (a fit measure, not progress), sliders and switches (values you set, stay accent).

## Round 2 (Mohammad, 3 Dec 2026, 6:09 PM: "A: ink everywhere")

Mock: `/mnt/project-files/mocks/2026-12-03-colour-roles-r9/` (`mac-light.png`, `mac-dark.png`, `phone-light.png`, `phone-dark.png`; option A on every item). Review item Q13 of the 12-prong UI review.

Traits:
1. **Compare, Differences:** the Change column is `--text` for a rise and a fall; the arrow (▲ ▼) tells the way; unchanged stays the third ink. No red, no accent (both `compare.css` and the lifted `app-03-layouts.css`).
2. **Over time:** a bedside stay is a tint of the second ink (11 % Light, 18 % Dark) with a second-ink bead on the axis (and on the stay strip), its length in `--text`; a medicine's bar, ticks and fade are the second ink and its name is `--text` (`bigtime/frame.ts`).
3. **Time-lapse bar on slides:** fill `--text` on a `--border-strong` track, as the step rail (`.pzl-bar`).
4. **Action card meter** (a reading, not a setting): fill `--text` on its 10 % ink track (`.ac-meter-fill`).
5. **Chart series:** the stent trace's pressure line, area and dots wear the PPG's gold `--tr-ppg` (READING_COLOUR `tipsDp`); its gate band is `--text` at 7 %; Where the pressure goes' friction part and its key dot wear the wall's `--tr-cav`; the SAAG plane's other patients are `--text-3` (the slide's own stays `--text`).
6. **Soft look:** `--text-3` is `#585043` (was `#514838`): a 1.33 step from `--text-2`; 6.6 : 1 on the card. The mock's `#5A5346` (a 1.38 step) was a hair too light for a figure label on its halo over black (4.41 : 1, under AA, `tests/no-bubble-callouts.test.ts`), so the build takes the lightest value that passes (4.61 : 1). Written in all five copies of the Soft palette (`looks/looks.ts`, `styles/tokens.css`, `charts/looks2d/theme-tokens.js`, `scene/labels/names.copied.ts`, the boot script in `index.html`).

Rejected: B on Compare (each change in its reading's series colour), B on the time-lapse bar (the time-lapse's gold), B on Soft (`#5E5649`), leaving them as they were.
Not in the mock, so not changed then: the TIPS figure's stent bracket and its label (`tf.brk.stent`, `tf.lab.stent`) stayed the accent until round 3 (4 Dec), which made them ink.
Supersedes: `chart-timescale.md` item 1 (the stay "in the accent") and `timeline-chart.md` (the medicine "name in blue").
Code before round 2 (the old colours): 1b17580b7. Test: `tests/colour-roles.test.ts`.

## Round 3: the roles everywhere (4 Dec 2026, his overnight rule; DECIDED items, say the word to undo)

From the 4 Dec UI review (C-02, C-05, C-07, C-08, C-11, C-16, I-08). Rules, now held over every stylesheet and chart look by `tests/colour-roles-everywhere.test.ts`, not one selector at a time:
1. **A change is ink** on every surface: the Readouts' "vs then" (`.rp-cmp`), the Chart header's "▲ 2.1 since day 40" (I-08, the arrow tells the way), Why?'s parts of a change (the side of the centre line tells the way), History's before → after numbers, a "change" moment's kicker and rail on the case card and in History, and a change's line on the case bar, History's strip and a history's course (one table, `timeline/story.ts toneTok`).
2. **Time is ink:** the time-lapse play key and speed (`--lapse` and `--lapse-ink` are `--text`; the amber is gone), the monitor's step numerals; Over time's medicine marks are the second ink.
3. **The TIPS figure's stent bracket and its name are ink** (`tf.brk.stent`, `tf.lab.stent`; the round 2 leftover, C-07).
4. **A blocked level is a neutral ink hatch** (text 30 % stripes on a 6 % tint, 45 % outline) on the slide profile, the ladder and the level rail (C-08: red is failure only; his Tests chart "no red bar").
5. **Words wear a status colour's `-ink` twin**, never the raw colour (C-11: the action card's words and Remove, the toast's failure, the import error, the Endoscopy corners).
6. **A sinusoid term lights in its cell's own colour** (`--sv-fenestra`, `--sv-disse`, `--sv-hsc`, `--sv-kupffer`, `--sv-hepatocyte`), never the accent (C-16).
7. **Colour is never alone** (HUMANIZED s4, C-06): a high cut-off line is heavier than an amber one (2.25 px against 1.5), and a danger moment's notch on the case bar is wider (3 px against 2).
8. Words on glass: see `glass.md` (C-05).
Kept: the Ascites card's "Filling" / "Draining" rate keeps its colours (a rating with its word and arrow, not a number's change). Not changed here: the hues themselves (C-04, C-06 hues, C-12: the palette thread and its mock).

## Pressure colours stay (Mohammad, 4 Dec 2026, answering the status-colour mock: "Also don't change the pressure colors.")
Ruling: no pressure or series hue changes (PPG, WHVP, varix, PV and every other `--tr-*`). Rejected: moving PPG off the amber, moving Dark WHVP, and the full 15 ΔE floor (review C-04). Nothing that moves a hue is built from the status-colour mock (`/mnt/project-files/mocks/2026-12-04-status-colours/`). Status hues (C-06: deeper red, retiring `--critical`) were not picked either and stay as they are until he rules; the heavier-mark shape cue is a separate defect fix and is not a hue change.

## Round 4: hue is identity, a rating is ink (Mohammad, 5 Dec 2026)

UI critique of 5 Dec (artifact "UI critique, 5 Dec", mocks `/mnt/project-files/mocks/ui-critique-5dec/1-colour-jobs.png`, `2-quiet-normal.png`). He picked "Yes, as in sheet 1" (item 1) and "Yes, quiet everywhere" (item 2).

Traits:
1. A rating word or number below the high cut-off never wears `--ok` or `--caution`: normal is `--text-3` at 400 (words) or `--text` (numbers); a departure is `--text` at 600; past the high cut-off stays `--danger-ink` (`--critical-ink`). On the scope's screen the same with `--endo-ink` and `--endo-ink-3`.
2. Bars, bands, dots, notches and fills keep the status hues.
3. Series and vessel hues are unchanged.
4. Held by lint rule `rating-ink` (strict, every stylesheet), with its pass/fail pair in `tests/lint-rules.test.ts`.

Why: the series hues for WHVP and PPG stood 4 to 8 CIEDE2000 from the caution amber, so a normal PPG read as a warning; no free hue was left for them, so the rating gives up hue instead.

## Oat's accent a step deeper (Mohammad's pick 2A, 10 Dec 2026, re-audit B12)
Oat (look id `soft`) accent `#3652B8` became `#2E48AD`: the same OKLCH hue and chroma, lightness .478 to .446 (`--accent-soft` and `--accent-line` follow it). It sat at 4.04:1 on `--surface-3`, the ground a menu's Back row takes while pressed; now card 6.57, surface-2 5.68, surface-3 4.66, page 5.21 (was 4.51), white on it 7.93. `tests/contrast-baseline.json` is empty. The shunt guide's built-in tone moved with it (`cel.ts` BUILT_IN_TONES `#2e48ad`). Mock: `/mnt/project-files/look-fixes-reaudit-10dec/2-oat-accent.png`.
