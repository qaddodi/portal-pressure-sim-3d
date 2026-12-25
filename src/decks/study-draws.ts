// The picture on a paper's question card (decks/study.ts `draw`; docs/approved/study-card.md, his pick B, 17 Dec 2026), written once per paper and read by every slide that stands on it
// (the played decks' copies and the History talk's). Every number below is the paper's own, read from its PubMed abstract (the PMIDs are on the slides' records); a row's bar is only its
// share of the group (counts divided out), never a figure the paper does not give. tests/study-card.test.ts holds each group size and each row's words to the record's own sentences.
import type { StudyDraw } from './study.ts';

const pct = (n: number, of: number): number => Math.round((n / of) * 1000) / 10;

export const DRAWS = {
  // Garcia-Tsao 1985, PMID 3873388: mean HVPG 20.4 +/- 5.1 (49 who had bled) against 16.0 +/- 5.2 (44 who had not); none of the 49 under 12
  hvpg: {
    of: 'patients with alcohol-associated cirrhosis',
    groups: [{ label: 'had bled from varices', n: 49 }, { label: 'had not', n: 44 }],
    scale: { kind: 'mean', title: 'HVPG, mmHg', unit: 'mmHg', min: 0, max: 30, ticks: [0, 10, 20, 30], mark: { at: 12, label: 'No bleed below 12' },
      rows: [{ text: '20.4', label: 'mean, 49 who had bled', value: 20.4, spread: 5.1 }, { text: '16.0', label: 'mean, 44 who had not', value: 16.0, spread: 5.2 }] },
  },
  // Feu 1995, PMID 7564785: rebleeding in 2 of the 25 whose HVPG fell 20% or more, 23 of the 44 with lesser falls
  feu: {
    of: 'patients with cirrhosis on propranolol after a variceal bleed',
    groups: [{ label: 'whose HVPG fell 20% or more at 3 months', n: 25 }, { label: 'whose HVPG fell less', n: 44 }],
    scale: { kind: 'share', title: 'Rebled within the study, %', unit: '%', min: 0, max: 100, ticks: [0, 25, 50, 75, 100],
      rows: [{ text: '2 of 25', label: 'HVPG fell 20% or more', value: pct(2, 25) }, { text: '23 of 44', label: 'it fell less', value: pct(23, 44) }] },
  },
  // Villanueva 2013, PMID 23281973: alive at 6 weeks 95% restrictive against 91% liberal
  blood: {
    of: 'patients with severe upper gastrointestinal bleeding',
    groups: [{ label: 'transfused below {fact:hemoglobin.below-7-gdl} (restrictive)', n: 461 }, { label: 'transfused below {fact:hemoglobin.below-9-gdl} (liberal)', n: 460 }],
    scale: { kind: 'share', title: 'Alive at 6 weeks, %', unit: '%', min: 0, max: 100, ticks: [0, 25, 50, 75, 100],
      rows: [{ text: '95%', label: 'restrictive', value: 95 }, { text: '91%', label: 'liberal', value: 91 }] },
  },
  // Sort 1999, PMID 10432325: died in hospital 6 of 63 (10%) with albumin, 18 of 63 (29%) on cefotaxime alone
  sort: {
    of: 'patients with cirrhosis and spontaneous bacterial peritonitis',
    groups: [{ label: 'cefotaxime with albumin', n: 63 }, { label: 'cefotaxime alone', n: 63 }],
    scale: { kind: 'share', title: 'Died in hospital, %', unit: '%', min: 0, max: 100, ticks: [0, 25, 50, 75, 100],
      rows: [{ text: '10%', label: 'with albumin', value: 10 }, { text: '29%', label: 'antibiotic alone', value: 29 }] },
  },
  // Gines 1988, PMID 3360270: renal impairment or severe hyponatremia in 1 of 52 with albumin, 11 of 53 without
  gines: {
    of: 'patients with cirrhosis and tense ascites',
    groups: [{ label: 'given albumin after each paracentesis', n: 52 }, { label: 'given none', n: 53 }],
    scale: { kind: 'share', title: 'Renal impairment or severe hyponatremia, %', unit: '%', min: 0, max: 100, ticks: [0, 25, 50, 75, 100],
      rows: [{ text: '1 of 52', label: 'with albumin', value: pct(1, 52) }, { text: '11 of 53', label: 'without', value: pct(11, 53) }] },
  },
  // Bureau 2004, PMID 14762784: shunt dysfunction in 5 (13%) with the covered stent, 18 (44%) with the bare one
  tips: {
    of: 'patients with cirrhosis needing a TIPS',
    groups: [{ label: 'covered stent', n: 39 }, { label: 'bare stent', n: 41 }],
    scale: { kind: 'share', title: 'Shunt dysfunction, %', unit: '%', min: 0, max: 100, ticks: [0, 25, 50, 75, 100],
      rows: [{ text: '13%', label: 'covered stent', value: 13 }, { text: '44%', label: 'bare stent', value: 44 }] },
  },
} satisfies Record<string, StudyDraw>;
