// The slides the 3D app holds that the deck does not: put in by a review of the owner's (scripts/source-edits.mjs, VARICES_REVIEW, 24 Nov 2026).
// tests/decks-rw-copy.test.ts holds this list to the patches, so a new one is named here or that test fails. (Moved from src/parity when the parity scaffolding was retired, 3 Dec 2026.)
export const OWN_3D_SLIDES: readonly string[] = [
  'varices/gastric', 'varices/redwale', 'varices/primary', 'varices/secondary',
  // (the trichrome teaching slides: Mohammad, 30 Nov 2026, "integrate the trichrome in some slides ... with some teaching points")
  // (PARTO and CARTO, the gastrorenal shunt's other two closures: Mohammad, 2 Dec 2026, "Yes should get everything"; folded with BATO into one slide, variants, 11 Dec 2026 deck review)
  'gastric-varices/variants',
  // (two papers on the albumin talk's slides, Mohammad, 11 Dec 2026, "agree with all six": Gines 1988 after the tap, Sort 1999 on SBP)
  'albumin/gines', 'albumin/sort',
  // (Sharma 2009 and Bass 2010 on the two-trial card: Mohammad, 11 Dec 2026, "sure let's do it")
  'encephalopathy/prevent',
  // (PVT's bland-or-tumor-thrombus slide: the deck review, 11 Dec 2026)
  'prehepatic/tumor',
  // (the gradients talk's opening slide and its stepped PPG measurement, moved into the HVPG talk when that talk was folded in: Mohammad, 2 Dec 2026, merge 10; tests/retired-talks.ts)
  'hvpg/where', 'hvpg/how-ppg',
  // (Garcia-Tsao 1985 on the paper card: Mohammad, 11 Dec 2026, "agree with all six")
  'hvpg/hvpg-paper',
  // (the ways the lobule is drawn, and the Voronoi slide that follows: Mohammad, 8 Dec 2026, the lobule-definitions mocks, "i like ... do it")
  'lobule/units', 'lobule/voronoi', 'lobule/stain', 'lobule/schisto-stain', 'lobule/cirr-stain', 'lobule/sos-stain', 'ncph/psvd-stain',
  // (the NRH and PSVD slides of the Presinusoidal PH talk: Mohammad, 18 Dec 2026, "Agree with all your recommendations" on the NRH/PSVD plan)
  'ncph/psvd-venule', 'ncph/psvd-sinusoid', 'ncph/psvd-nodules', 'ncph/psvd-nodules-trichrome', 'ncph/nrh-no-ph',
  // (the HVPG re-wedge slides of the PSVD patient: Mohammad, 18 Dec 2026, src/decks/hvpg-wedge.ts)
  'hvpg/wedge-valid', 'hvpg/wedge-leak', 'hvpg/wedge-rewedge',
  // (put in by the reshaping of 21 talks: Mohammad, 23 Dec 2026, "All 21 talks")
  'albumin/case', 'ascites/volume', 'carvedilol/forward', 'carvedilol/carv-sin', 'tips-doppler/tube', 'tips-doppler/waist',
  // (where the pressure is: Mohammad, 8 Dec 2026, "do it" on the ascites talk recommendations)
  'ascites/where', 'ascites/where-sin', 'ascites/ladder',
  // (ANSWER, MACHT and ATTIRE as one slide: Mohammad, 11 Dec 2026, the deck review's heavy merges; their three slides are gone from the fixture)
  'albumin/trials',
  // (the paper cards Mohammad picked, 11 Dec 2026: Feu 1995 beside the carvedilol slide, Villanueva 2013 beside the transfusion slide, and Baveno VIII 5.32's late TIPS)
  'next-bleed/nsbb-paper', 'variceal-bleed/blood-paper',
  // (the liver-function card at years 0, 6 and 8 of Ten years: Mohammad, 11 Dec 2026, the deck review's last three)
  'ten-years/d0-liver', 'ten-years/diuretics-liver',
  // (late TIPS, Baveno VIII 5.32: Mohammad, 11 Dec 2026, deck review, "rebuild ... tips candidacy ... I agree")
  'tips-candidacy/late',
  // (early TIPS and GAVAPROSEC read across: Mohammad, 11 Dec 2026, "sure let's do it" on the two-trial card)
  'tips-candidacy/trials',
  // (Bureau 2004, covered against bare stents, on the study card: Mohammad, 11 Dec 2026, "agree with all six")
  'tips-complete/covered',
  // (what the scope sees: Mohammad, 11 Dec 2026, deck review, "rebuild ... endoscopy ... I agree")
  // (Same pressure, different kidney: two kidneys and the two papers, deck review rebuild approved 11 Dec 2026)
  'kidney/two', 'kidney/dogs', 'kidney/jalan',
  'endoscopy/classes', 'endoscopy/phg', 'endoscopy/ulcer', 'endoscopy/ectopic',
];
