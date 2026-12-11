# Talks menu (Present list)

**Approved:** Mohammad, 2 Dec 2026, 8:21 PM ET, option A on the menu audit card ("Core path, then sections"). Audit: /mnt/project-files/reviews/2026-12-02-deck-menu/RECS.md. Code: `src/ui/menu/library.ts` (`CORE_TALKS`, `SECTIONS`), test `tests/menu-core-first.test.ts`.

## The spec

Core talks (12, in teaching order): The portal circulation, **Sites and causes of portal hypertension**, Measuring HVPG and PPG, Stiffness, Collaterals and varices, Carvedilol, Resuscitating an acute variceal bleed, Preventing the next variceal bleed, Ascites, Encephalopathy and shunting, TIPS: indication to follow-up, Decompensation and recompensation.

Then six headings:
- **How it works**: Dual blood supply, Portal pressure as a circuit, The circulation in cirrhosis, Inside the lobule, A day in the portal vein
- **Measuring**: Doppler of the portal system, Reading varices at endoscopy
- **Vascular liver disease**: Portal vein thrombosis, Children with PVT, Presinusoidal portal hypertension, Budd–Chiari, Congestion: SOS, the heart and the IVC
- **Treatment**: Lowering portal pressure, Gastric varices, Albumin, Same pressure, different kidney, Doppler of TIPS
- **Special patients**: Treating the cause, What tips compensated cirrhosis over, MASLD, Pregnancy
- **Cases and trials**: Where is the resistance?, Choose the treatment, Who should get a TIPS, Same gradient different patient, When the HVPG misleads (was Two lesions, one circulation), One patient ten years, Landmark trials, The first paracentesis (new talk C of the deck review, approved 11 Dec 2026, "create the new ones"; written in 3D, src/decks/nw/)

Traits in his words: "Sites is a core important one"; core first (28 Nov ruling kept).

## Replaced
- 28 Nov 2026 core list (circulation, hvpg, stiffness, varices, carvedilol, variceal-bleed, next-bleed, tips-candidacy, tips-complete, ascites, encephalopathy, recompensation) with the other 30 flat under "More talks": commit 255c58aa and earlier.
- Rejected options on the card: B (sections only, no core list), C (by level).

## Rulings of 2 Dec 2026, 9:31 PM ET (cards Q2 to Q5)
- **Levels (Q2, "Relabel to match the menu")**: every core path talk reads Core, every How it works talk reads Foundation, every other talk reads Advanced, in the menu and in the deck (the printed notes). Test: tests/menu-core-first.test.ts.
- **Merges (Q3, "9, 10, 14, 15")**, 40 talks since:
  - 9: TIPS and shunts retired; its old id (and tips-journey) opens TIPS: indication to follow-up. Every slide it had is already taught elsewhere: TIPS slides in TIPS: indication to follow-up and Who should get a TIPS, spontaneous and splenorenal shunts in Encephalopathy (s2, s5), DSRS in Children with PVT (s9). So nothing was moved (RECS said move s1–2 and s12; they would have repeated those slides).
  - 10: HVPG/PPG/EUS-PPG compared retired; its old id opens Measuring HVPG and PPG. Its opening slide ("Each gradient is the difference between two pressures measured at different sites") is now HVPG slide 6, after the HVPG is defined, and its stepped PPG measurement ("PPG: the portal vein minus the IVC pressure", the only slide that walks the transhepatic needle) is HVPG slide 10, before the PVT slide. Its closing rule is HVPG's own summary ("When the HVPG is reliable"), so it was not copied.
  - 14: TIPS: indication to follow-up loses its three Doppler slides (baseline, stenosed stent with jet, PPG climbs back), taught in Doppler of TIPS; summary table loses its stenosis row.
  - 15: Kidney loses "At this MAP, continue carvedilol", "Dose-reduce or stop carvedilol" (taught in Carvedilol) and the CONFIRM slide (in Albumin). Terlipressin now follows the carvedilol state, not a hemorrhage.
  - Not chosen: 11, 12, 13. The rename for 11 applies to Two lesions alone.
- **Renames (Q4, "Rename all four")**: Endoscopy → Reading varices at endoscopy; Two lesions, one circulation → When the HVPG misleads; What precipitates decompensation in compensated cirrhosis → What tips compensated cirrhosis over; After the sinusoids: central veins and the heart → Congestion: SOS, the heart and the IVC.
- **New talks (Q5)**: "None for now". None of 20–25 is built.

## The look (Mohammad, 4 Dec 2026, 9:15 AM ET: "C perfect build it")
Reference: mock C in /mnt/project-files/reviews/2026-12-04-talk-menu/talk-menu-mocks.html (drawn by tools/mock.mjs there from the app's stylesheets; findings in RECS.md). Code: `DeckPv` and `deckItem` in `src/ui/menu/UMenu.tsx`, the `.um-pv-talk` and Present-row rules in `src/ui/styles/app-07-floating.css`.
Traits, his word "way more compact":
- The menu is 380 px wide (it was 460); a heading sits on its first row with no gap under it. Built on the space scale, so it differs from the mock by 2 px in places: groups 4 px apart (mock 2), the card's top inset 12 (10), name 4 px lower, Resume row 2 px lower, summary 8 px over the buttons (10).
- A talk's row: its name at the label size and one right column, the minutes, or for a talk left part way "Slide 5 of 11" in full ink (his pick 1, 4 Dec 9:35 AM, after "5 of 11 ... that's vague"; rejected on that card: "4 min left", a progress line under the name, and both together; mocks /mnt/project-files/reviews/2026-12-04-talk-menu/started-talk-mocks.html). No play mark, no level word (the heading says it). Rows keep the tap floor (36 px mouse, 44 px touch).
- The preview (beside the panel on a Mac, under the row after the ⓘ on touch) is 340 px wide: the level, slides and minutes over the name, with Presenter view (Mac only), Copy link and Print notes as icon buttons on the name's line; the summary at the label size; then Resume slide 5 (primary; it read "Resume 3 of 11" in the mock, reworded 4 Dec to say the slide the same way the row does, and kept short so it and Restart fit the 340 card with a two-digit slide) and Restart on one row, or Present alone for a talk not begun. No objectives (the title card carries them).
- Search reads "Find a talk, patient or history"; the footer's link reads "Copy link".
Rejected the same morning: A Tidy and B Path ("no they all suck; need to be way more compact"), and D (no card, the talk in the panel's foot) was not picked.

## One row style for all three tabs (8 Dec 2026)
Mohammad: "the patient, present and histories menus the items seem to have different fonts/sizes". Cause: `.um-row` read the body size (14 to 16 px) and a 10 px gap; only Present overrode both to the label size (12 to 14 px) and 8 px. The Present look (pick C) is now the one `.um-row` rule, so Patient and Histories rows match it. Guard: lint rule `menu-row-one-style`. From readings keeps its 600 weight and a Histories row keeps its 12 px state line.
