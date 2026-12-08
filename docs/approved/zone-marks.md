# Approved: zone marks on the Lobule (numbers 1 2 3 with arrows)

**Reference:** option 4 of the Lobule 2 mocks, "Name + tint + 1 2 3 + flow arrows" (`/mnt/project-files/lobule-zones-mocks-8dec/4-name-zones-numbers-arrow.png`, sheet `lobule-zones-sheet.png`). Mohammad, 8 Dec 2026: "4 but has to be better visible like label style outline of arrows and 1 2 3 similar to how we did the numbers on other slides".

## Traits
- On the sinusoid beat of "Blood crosses the lobule from portal tract to central vein" (Lobule talk, first slide; layers `zones` and `zonemarks`): the zone tint (the existing smooth radial gradient, no rings), the name Sinusoids on the sinusoid, the numbers 1 2 3 in a row above the portal tract to central vein line, and an arrow from 1 to 2 and from 2 to 3.
- The numbers are the step numbers' look (docs/approved/step-markers.md): bold Inter, 1.75 x the names' size, the text colour, the names' halo, no disc.
- The arrows are the labels' line: the ink over the halo (the step leaders' recipe, a little heavier at 3.4 px), the head outlined as the narrowed vessels' arrowheads are. No glow.
- The numbers stand at the zone names' own shares of the radius (ZONE_Q: 0.83, 0.51, 0.2 from the central vein), one row above the line (`zone-marks.ts`).
- Shown only whole: all three inside the room and clear of every card, else none. The triad beat (the tract close up) shows none, never a lone 1.
- They ride the picture and fade with the captions; nothing pops.
- The slide's zone names ("Zone 1 periportal" ...) are not drawn on a slide that has the marks: the numbers tell the zones, the "Across the lobule" strip names them.

## Also fixed with it (root cause)
- The sinusoid beat named no sinusoid: the Sinusoids station took the tract the names stand with (the lowest tract with all four names in view), and on that beat none is whole, so it fell to the lowest tract overall, whose sinusoid is off the screen. Now a sinusoid off the view stands on the framed tract's sinusoid instead (`captions.ts`). Every screen that frames the lobule gets it; a screen where the names' tract's sinusoid is in view is unchanged.

## Not chosen
- 1 Sinusoids name only, 2 name and tint, 3 name, tint and 1 2 3 without arrows.
- Zone tint in pressure colours: the tint is the app's zone colours at their usual strength; no pressure colour moved.

## Code and test
`src/scene/lobule/zone-marks.ts` (where and when), `zone-marks-dom.ts` (DOM, transform and opacity only), `LobuleCaptions.tsx`, `labels.css` (`.zm-*`), layer key `zonemarks` (`procs-plan.ts`, a slide's own). `tests/lobule-zone-marks.test.ts`.

## Beats and cameras (8 Dec 2026, "we should zoom more portal venule -> sinusoid -> central vein -> overview")
- The slide's beats: portal venule (`lobule:triad-close`, 5x), sinusoid (`lobule:sinusoid-close`, 2.7x), central vein (`lobule:central-close`, 3.5x), overview (`lobule:fit`). These three cameras are this slide's own; the shared `lobule:triad|sinusoid|central` are unchanged.
- The sinusoid is 1.35x closer than before, the most that still holds the numbers 1 2 3 inside the room; closer, they would show on the overview alone. The overview shows them on iPhone 18 Pro, Pro Max, iPad and Mac.
- Pinned by `tests/lobule-close-shots.test.ts` and `tests/lobule-zone-marks.test.ts`.

**Ruled 8 Dec 2026 (his "1" on the zoom card):** the sinusoid beat stays at 2.7x with the numbers 1 2 3 and arrows on it. Not chosen: a closer sinusoid beat with the marks on the overview alone.

## Legibility pass (8 Dec 2026, his "arrows and numbers and labels should look easier to read here", Lobule 2 capture)
Root cause: pale ink (shaft, numbers) with a 0.6 px halo over pale-blue vessels, so the 1-to-2 shaft vanished and only a tiny head showed; names sat on vessels at weight 600 with the 3 px halo.
- Zone numbers 2.3x the name (was 1.75x, `ZONE_NUM_K`); arrows head 16 x 17 (was 11 x 12), shaft core 4.6 px inside a 1.2 px halo each side (was 3.4 with 0.6). Look unchanged: ink over halo, no glow, no disc.
- Every Lobule caption (`lobuleRun`, `lobuleTypeVars` in `labels/type.ts`, all Lobule slides, looks and sizes): names weight 700, halo 1.3x, readings and units 1.1x. Names keep their size: bigger names or readings (1.15x and up) crowd the tract's names past the 60 degree rule and lose the lymph name (tests/scene-lobule-captions-anchors, lobule-labels-near-subject).
- Pinned by `tests/lobule-legible-labels.test.ts` and `tests/lobule-zone-marks.test.ts`. No side-by-side render: browsers off per rule 20.
