> **Superseded in part (3 Dec 2026):** on a phone the Chart, the Story and What to graph are three pages; lane titles are names only and one reading per line sits beside the crosshair; the words at each line's end are gone; only the learner's changes draw event lines (the model's events are marks on the axis). See "Chart mocks S1 to S4" in `docs/approved/chart-home.md`.
> **Superseded in part (10 Dec 2026):** the Medicines and procedures words and the From the case words in What to graph are now the "On the chart" card of three group switches and one sentence: `docs/approved/chart-mark-groups.md`.

> **Superseded in part (2 Dec 2026):** the card is titled "Chart"; its side column holds **Story** (History's list) and **What to graph**, and **What happened** is retired. See `docs/approved/chart-home.md`. The rest of this page (lanes, colours, "What to graph" rows) still stands.

Its buttons (Done, the foot words, Undo · Redo) are superseded by `docs/approved/buttons.md` and `docs/approved/chart-home.md` (2 Dec 2026).

# Approved: the timeline chart ("Over time", full screen)

**Reference:** the F mocks, `/mnt/project-files/timeline-mocks/final/` (`F-mac.png`, `F-mac-dark.png`, `F-ipad.png`, `F-iphone-1-graph.png`, `F-iphone-2-what-to-graph.png`; generator `gen3.mjs.txt`), chosen in two rounds (entry point 2, look C3). Mohammad, 23 Nov 2026: "ok let's build this one; F. also the blur, only card glass blur like any other card; don't blur the figure underneath."

## Traits
- Opens from History: the first row is the plain words "See as a chart". One big card over the figure, the standard card glass of every other sheet. **No extra blur of the figure behind it, no scrim** (the one change from the mocks, which blurred the figure).
- Title "Over time". Header words at the right of the chart: the window ("Days 58 to 112") and "Reset zoom". Above the side column: "What to graph", "What happened", "Done" (blue, accent).
- Stacked lanes on one day axis, one per unit: pressures (mmHg), HVPG (0 to 15, a zone wash green to red, cut-offs "CSPH 10" and "Bleed risk 12" at the right edge), ascites (L, area under the line, "Grade 1 · 0.15 L" and "Grade 2 · 1.5 L"), shunt fraction (%, "Large shunt 30%"), cardiac output when chosen. A lane's title carries the reading at the crosshair (name in plain weight, the number bold, in the series' ink).
- Medicine bars above the lanes: one row per medicine, the name in ink (it was blue until colour roles round 2, 3 Dec, `colour-roles.md`) above a 4 px rounded bar in the second ink with a tick at the start and the stop; "stopped" in grey after the stop; a medicine still running fades out to the right edge.
- Event lines, full height: the model's events in their severity ink, the learner's changes (Carvedilol, TIPS 8 mm, Paracentesis) in the text colour and heavier. Labels in rows above the plot on Mac and iPad, turned upright (reading upwards) on the phone, always with a halo, never a box.
- A crosshair (one thin line at the text colour, 50 %), a dot on every line, "Day 84" bold at the foot of the axis. Pointer over the chart or a finger drag moves it.
- Below the lanes, the overview strip: the whole run as one thin line with the events as ticks, the window drawn between two grips. Drag a grip or the window; wheel or pinch zooms the days; "Reset zoom" shows the whole run.
- "What to graph": grouped by unit (Pressures mmHg, Volume L, Shunt % of splanchnic inflow, Medicines and procedures "bars on the chart", Heart, From the case). A row is the name in its colour, a small history line and the reading at the crosshair; a measure that is off is grey. Tap to turn on or off. "From the case: Not made by the model. Shown only when the case gives a value, as a step on the day it was drawn." (Sodium, Creatinine, Bilirubin, INR, MELD as grey words, no control: the model makes none of them.)
- "What happened": the same events and changes as a ruled list, newest at the foot, paged (nothing scrolls inside a card). The chosen row opens: for a TIPS, route, stent "8 mm × 8 cm", and shunt fraction, PPG, HVPG and ascites before → after.
- Phone: the chart takes the whole card; "What to graph" and "What happened" are two words at the foot that raise a sheet over the chart with its own Done. Mac and iPad: the chooser sits beside the chart and "What happened" swaps into the same column.
- Dark follows the app's look; the same mock in dark is `F-mac-dark.png`.

- **Size (24 Nov 2026):** the card is capped at 1340 × 800 px and centred in the room it had, so the figure shows around it on a big screen; text, every menu and panel keep their size. Where the room is smaller (iPad, phone) the card fills it as before. Picked from four mocks (`/mnt/project-files/chart-card-mocks-24nov/`, option 1, "centered"); the others (bottom dock, right dock, shorter lanes) were not chosen.

- **Lane panels (24 Nov 2026):** each stacked lane sits on its own darker rounded panel, no outline, no glow; the last also holds the day axis. Mocks `/mnt/project-files/chart-card-mocks-24nov/p2-panel-per-plot.png` (Mohammad: "i like p2 but without outlines"). One panel around all lanes (p1) was not chosen.

- **Side panel (24 Nov 2026, "BX"):** "What to graph" and "What happened" are one raised two-part control (a recessed track, the chosen part lifted), Done beside it (tabs mock B, `/mnt/project-files/chart-card-mocks-24nov/t-tabs.png`). Each section head has a ring at the left in line with the row rings: all drawn = filled with a tick, some = filled with a dash, none = empty; a tap draws the whole section, or clears it when it is all drawn (tick mock X, `t-group-ticks.png`). The list scrolls in the panel when the rows do not fit (no visible bar).

## Rejected
- Blurring the figure behind the card (Mohammad, 23 Nov). Pills, chips, dots-with-words, bubbles, a box behind a label. Child-Pugh and MELD stay on their own card.

## Never
- Make up a lab: no value is drawn for sodium, creatinine, bilirubin, INR or MELD unless the case gives one.
- Draw on a flat canvas or SVG; the lines are the chart GPU's, the words its text layer.

## Event-paced day axis (24 Nov 2026)
**Reference:** option 2 of `/mnt/project-files/time-axis-mocks-24nov/` (`o2.png`; generator `gen.py`). Mohammad, 24 Nov: "I like o2". Asked first: "is there a way to kinda break up long stretches without real things happening? like // in the x axis, and when lots of things are happening, the x-axis has more room to breathe".
- The day axis is piecewise: the run is cut into pieces, each with one constant scale set by how many events it holds (a cluster of events: ×1, ×3, ×6 or ×10 by how many fall per day; days between clusters fold to ⅓; `src/ui/bigtime/pace.ts`). A piece starts and ends exactly on an event day, never on a bin edge. Inside a piece the scale never changes, so slopes are true; a piece boundary is where the scale changes.
- A compressed piece (under ½) is hatched; a stretched piece (over 1.5×) has a faint warm tint; the scale is said in plain words under the axis ("⅓ scale", "1× scale", "6× scale"), only where the piece is wide enough. Each piece has its own ticks; day numbers never touch.
- The strip below stays a linear 0 to 120 line. Zoom (wheel, pinch, grips) still picks a window of days; the window looks through onto the same paced axis. Pieces come from the whole run's events, so zooming never moves a boundary.
- No `//` break, no cut days, no fisheye (options 1 and 3 were not chosen).
- **Phone (24 Nov, Mohammad: "for iphone chart, the labels on top should be 45 degree not 90 degree"):** event labels are turned 45°, reading up and to the right from their line, long names broken in two; labels whose lines are close are lifted along their lines so none overlaps.
- **Phone label band (24 Nov):** labels sit in one or two rows (lifted along their lines); where a label still would not fit, the unplaced run of events merges into one "+N" tick (words, 45°, no pill). Tap it to open that group's labels; tap again to close. The closed band is capped at about a third of the chart.

## "What to graph" rows (24 Nov 2026)
**Reference:** option A of `/mnt/project-files/graph-rows-mocks-24nov/` (`A.png`). Mohammad, 24 Nov: "it's not obvious that i can tick the stuff on the right to graph and ungraph" and "the choice of font of those on the right seems wrong"; picked "A".
- Each measure row starts with a tick circle: filled in the measure's colour with a tick when graphed, an empty ring when not; an off row is dimmed grey (name, line, reading).
- The names on the right (What to graph rows, What happened list) are Inter 600 like the words beside them, not Source Serif.
- Rejected: chips or pills (standing rule), a colour bar, a switch, a line sample with a hint line (mocked, not picked).

## Stiffness rows (24 Nov 2026)
Mohammad, 24 Nov: "Should be able to graph LSM liver and spleen." Built as two more "What to graph" rows in the A look (tick circle, Inter name, history line, reading), nothing else changed.
- Group "Stiffness · kPa": "Liver stiffness" (LSM) and "Spleen stiffness" (SSM), both **off** until chosen, so the card opens as it did. They share one lane (its title reads "LSM 26.8 kPa  SSM 65.6 kPa" at the crosshair); the lane sits under the gradients.
- Read from the model's own `metrics.lsm` and `metrics.ssm` (metrics.js, lsm-cuts.js, ssm-cuts.js), kept per day in the record (`lsm`, `ssm`; day-keys.ts). No spleen (splenectomy) gives no SSM, so no point and no row, never a 0.
- LSM follows the sinusoidal gradient, scar and congestion and not the beta-blocker; SSM follows the pressure as it stands (a TIPS lowers it at once, the remodelling part slowly). That is the model's physiology, not a rule of the chart.
- Cut-offs, dashed at the right edge like every lane, each only while its line is on: "LSM 25" and "SSM 55" (Baveno VIII rule-in values, `LSM_CUTS.ruleIn`, `SSM_CUTS.ruleIn`). Colours: SSM the spleen violet (`tr-sv`), LSM the FibroScan liver's warm brown.
- The saved Histories patients carry both keys (rebaked, `node scripts/gen-histories.mjs`).
- **All the rest the model computes (24 Nov 2026, Mohammad: "Add all available").** Ten more rows in the same A look, all off until chosen, each read from `metrics` and kept in the day record (day-keys.ts): Spleen size (cm) and Platelets (group "Spleen and platelets"; no spleen, no size row), Portal flow (L/min, shares the cardiac output's lane) and Liver perfusion (% of healthy, shares the shunt's lane, which may then run to 140 %) under "Liver blood flow", Arterial pressure (MAP), Perfusion pressure (APP, the metrics' `rpp`) and Heart rate under "Pressure and pulse", Varix size (mm), Encephalopathy risk (index 0 to 1, read as Low / Moderate / High) and Artery response (× resting flow, 1 = none).
- Cut-offs only where the model has one, dashed and worded like the others: Platelets 150, Low liver flow 75 %, MAP 65, Large varix 5 mm and Varix seen 2.5 mm, High 0.45 and Moderate 0.35 (the risk index's own words). No cut for the APP, heart rate, spleen size or artery response: the model has none (kidney-cuts.js says none may be derived for the APP).
- A box too short for every chosen lane keeps each at 34 px or more and leaves the last ones out, with "N more chosen: no room, turn one off" at the right of the last lane's title. Nothing is cut off at the foot.
- Not built (the model makes no labs): albumin, bilirubin, INR, creatinine, sodium, MELD, Child-Pugh.

## Phone panels scroll and pull down (24 Nov 2026)
Mohammad, 24 Nov: "What to graph and what happened don't scroll on iPhone. They should scroll and I can close them by swiping down." (The one exception to "nothing scrolls inside a card": the raised panel on a phone.)
- The panel body scrolls (rows keep the standard 42 px, What happened is one page of every event, no Earlier / Later), with the pull-back kept inside it.
- A pull down from the top of the list, or from the head, closes it like every other sheet (`shell/sheet-swipe.ts`), with the grab bar at its top. The card around it never sees a touch that begins inside the panel, so that pull closes the panel, not the whole chart.
- Mac and iPad keep the fitted list and the paged list.

## Phone openers are raised buttons (24 Nov 2026)
**Reference:** option A of `/mnt/project-files/phone-panel-button-mocks-24nov/options-A-D.png`. Mohammad, 24 Nov: "make them more visibly button like", then picked "A".
- At the foot of the chart card on a phone, "What to graph" and "What happened" are two equal buttons, 46 px tall, 10 px apart: a raised fill (`--surface-2`), a hairline (`--edge`), radius 12, the panel's icon (the mock's own drawings, added to the atlas as `ic-trend` and `ic-bullets`), the name in Inter 600 at 14.5 px, and a chevron pointing up at the right that says the panel rises. The first in the text colour, the second in the quieter text colour.
- A press eases to 98 % and a slightly deeper fill.
- Rejected (mocked, not picked): one solid and one outlined blue (B), one segmented bar (C), soft blue tinted buttons (D).

## Off rows on a phone are full rows (24 Nov 2026)
**Reference:** option A of `/mnt/project-files/phone-panel-button-mocks-24nov/off-rows-options.png`. Mohammad, 24 Nov: "It's still not obvious on iPhone that I can click to graph the disabled variables"; picked "A".
- Root cause: on a phone the chooser listed only the graphed measures as rows and set the rest as one line of grey words with no ring (it hid them to fit a panel that did not scroll). Now every measure is a full row on every device: the empty ring, the dimmed name, the dashed line, the reading. The panel scrolls, so nothing is left out.
- Rejected: a hint line with short rows (B), a ring with a blue "Graph" word (C).

## "MELD", not "MELD-Na" (24 Nov 2026)
Mohammad, 24 Nov: "Why does it say MELD Na just say MELD". The grey "From the case" words in What to graph read Sodium, Creatinine, Bilirubin, INR, MELD. The Child-Pugh and MELD card too (24 Nov): one score labelled "MELD", the sodium-adjusted value when a sodium is given and the plain one when not; no second row, and its inputs line says whether a sodium was used.

## An opened event eases (24 Nov 2026)
Mohammad, 24 Nov: "when it expands it doesn't animate transition." Root cause: the details were mounted and unmounted with the click, so the block and every row under it popped. Now the block is the app's one fade (`fade.tsx`, `axis="y"`: a grid that eases 0fr to 1fr, the words fading with it), mounted once a row has been opened and asked off when it closes; the rows below move with it. The opened row's top padding eases too.

## Events show they open (24 Nov 2026)
**Reference:** option A of `/mnt/project-files/phone-panel-button-mocks-24nov/events-tappable-options.png`. Mohammad, 24 Nov: "It's also not obvious that I can click on each event of what happened for more info", then picked "A".
- Every event row ends in a chevron (the atlas's `ic-chev-down`, 16 px, quiet grey): down while shut, turning up (and to the text colour) while its details are open, eased over the small duration. Rows are otherwise as before. Every device.
- Rejected: a raised fill on each event (B), a blue "Details" word (C).
- Cut-offs on the stiffness, platelet, flow, pressure, varix and encephalopathy lanes stay (Mohammad, 24 Nov: "Do it we can remove if it sucks").


**Anatomy cut-over (25 Nov 2026):** the app draws the approved placement (docs/approved/anatomy-placement.md).

## Chart words and lanes fit (27 Nov 2026)
Defects found in the promotion pictures (build 8aa43d3d), all in the app's chart frame (`src/ui/bigtime/frame.ts`), none in the capture tool. No look changed; only what is drawn where.
- **Tick numbers stacked** ("20 15 10 5", "100 80 60 40 20 0"): the ticks were chosen from the value range alone. Now a lane keeps only ticks at least 1.35 text lines apart (`fitTicks`), from the foot up, every lane on every device.
- **Event lines struck through words** (the Mac "IVC" title, "Paracentesis 3.8 L" and others, the top-left cluster): an event line ran the full height behind every other event's words. Now every line is drawn in pieces that no word covers (lane titles, cut-off words, medicine names, event words on Mac rows and on the phone's 45° labels, "+N" ticks), a line passing behind the word like a halo. The crosshair still runs through lane titles, as before.
- **Phone plot squashed**: a label with no free lift took any lift it needed, so the label band reached 44% of the box and the lanes were left 44 to 88 px. Now the band is capped at 28% of the box; labels that do not fit fold into the "+N" tick (a lone one reads "+1"; tap opens it, as before).
- **"N more chosen: no room, turn one off"** printed over the last lane; it now has its own line under the axis words.
- **Last axis number clipped** ("600" at the phone's right edge): axis numbers are kept wholly inside the box.

## One colour per number, no tone steps (4 Dec 2026, UI review I-05 to I-11)
- Each measure wears its reading's colour from the charts' one table (READING_COLOUR, L13), as its number does in the words, the tiles and every other chart: the ascites, the shunt, the platelets, the spleen, the portal flow, the liver perfusion, the MAP, the varix size and the HE risk changed colour on this chart only. Three keep their own, each named in `bigtime/measures.ts LANE_OWN`: the cardiac output (its lane partner the portal flow wears the flows' blue), and the LSM and SSM (this sheet's Stiffness colours; the table gives both one brown). The splenic vein and SMV read the figure's origin colours in every look.
- The HVPG zone wash (green to red), the ascites area and a running medicine's fade are each one smooth blend on the GPU, never bands or terraces; the CSPH cut line at 10 marks the edge. A high cut-off line is heavier than an amber one.
- The lane panels take the inner corner, 10 px. The header prints no unit after the dash; Beats | Mean is the one raised control (Seg); the HVPG change is ink, its arrow telling the way.
- Tests: `tests/bigtime.test.ts` (the last two), `tests/chart-head-rules-4dec.test.ts`.

## Empty chart (21 Dec, pick 6:1 of `mocks-21dec-redo/6-empty-chart.png`)
With no line chosen (Clear all) the plot, the strip, the scales and the reading fade out, and the plot's place says "Nothing graphed", "Pick the lines you want to follow." and one text action, **What to graph** (left out where that list is already beside the chart). No axis until there is a line.
