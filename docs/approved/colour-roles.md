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
Not in the mock, so not changed: the TIPS figure's stent bracket and its label (`tf.brk.stent`, `tf.lab.stent`) are still the accent.
Supersedes: `chart-timescale.md` item 1 (the stay "in the accent") and `timeline-chart.md` (the medicine "name in blue").
Code before round 2 (the old colours): 1b17580b7. Test: `tests/colour-roles.test.ts`.

## Pressure colours stay (Mohammad, 4 Dec 2026, answering the status-colour mock: "Also don't change the pressure colors.")
Ruling: no pressure or series hue changes (PPG, WHVP, varix, PV and every other `--tr-*`). Rejected: moving PPG off the amber, moving Dark WHVP, and the full 15 ΔE floor (review C-04). Nothing that moves a hue is built from the status-colour mock (`/mnt/project-files/mocks/2026-12-04-status-colours/`). Status hues (C-06: deeper red, retiring `--critical`) were not picked either and stay as they are until he rules; the heavier-mark shape cue is a separate defect fix and is not a hue change.
