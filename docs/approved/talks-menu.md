# Talks menu (Present list)

**Approved:** Mohammad, 2 Dec 2026, 8:21 PM ET, option A on the menu audit card ("Core path, then sections"). Audit: /mnt/project-files/reviews/2026-12-02-deck-menu/RECS.md. Code: `src/ui/menu/library.ts` (`CORE_TALKS`, `SECTIONS`), test `tests/menu-core-first.test.ts`.

## The spec

Core talks (12, in teaching order): The portal circulation, **Sites and causes of portal hypertension**, Measuring HVPG and PPG, Stiffness, Collaterals and varices, Carvedilol, Resuscitating an acute variceal bleed, Preventing the next variceal bleed, Ascites, Encephalopathy and shunting, TIPS: indication to follow-up, Decompensation and recompensation.

Then six headings:
- **How it works**: Dual blood supply, Portal pressure as a circuit, The circulation in cirrhosis, Inside the lobule, A day in the portal vein
- **Measuring**: Doppler of the portal system, HVPG/PPG/EUS-PPG compared, Reading varices at endoscopy
- **Vascular liver disease**: Portal vein thrombosis, Children with PVT, Presinusoidal portal hypertension, Budd–Chiari, Congestion: SOS, the heart and the IVC
- **Treatment**: Lowering portal pressure, Gastric varices, Albumin, The kidney in cirrhosis, TIPS and shunts, Doppler of TIPS
- **Special patients**: Treating the cause, What tips compensated cirrhosis over, MASLD, Pregnancy
- **Cases and trials**: Where is the resistance?, Choose the treatment, Who should get a TIPS, Same gradient different patient, When the HVPG misleads (was Two lesions, one circulation), One patient ten years, Landmark trials

Traits in his words: "Sites is a core important one"; core first (28 Nov ruling kept).

## Replaced
- 28 Nov 2026 core list (circulation, hvpg, stiffness, varices, carvedilol, variceal-bleed, next-bleed, tips-candidacy, tips-complete, ascites, encephalopathy, recompensation) with the other 30 flat under "More talks": commit 255c58aa and earlier.
- Rejected options on the card: B (sections only, no core list), C (by level).

## Rulings of 2 Dec 2026, 9:31 PM ET (cards Q2 to Q5)
- **Levels (Q2, "Relabel to match the menu")**: every core path talk reads Core, every How it works talk reads Foundation, every other talk reads Advanced, in the menu and in the deck (the printed notes). Test: tests/menu-core-first.test.ts.
- **Merges (Q3, "9, 10, 14, 15")**: TIPS and shunts folded into TIPS: indication to follow-up; HVPG/PPG/EUS-PPG compared folded into Measuring HVPG and PPG; TIPS talk's Doppler slides moved to Doppler of TIPS; kidney talk's repeated CONFIRM and carvedilol slides removed. Not chosen: 11, 12, 13 (the merged rename for 11 applies to Two lesions alone).
- **Renames (Q4, "Rename all four")**: Endoscopy → Reading varices at endoscopy; Two lesions, one circulation → When the HVPG misleads; What precipitates decompensation in compensated cirrhosis → What tips compensated cirrhosis over; After the sinusoids: central veins and the heart → Congestion: SOS, the heart and the IVC.
- **New talks (Q5)**: "None for now". None of 20–25 is built.
