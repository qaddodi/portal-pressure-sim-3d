// The first 72 hours: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const BLEED_72H: Readonly<Record<string, LearnerFields>> = {
  door: {
    title: 'Presentation with hematemesis',
    line: 'A 57-year-old man is vomiting blood. The heart rate is {hr} and the blood pressure {map}. The hemoglobin, {hb}, is still near his usual value, and it will '
      + 'settle near {hbTo} as the plasma refills.',
    notes: 'When blood is lost, the venous return and the stroke volume decrease, and the sympathetic nervous system raises the heart rate and constricts the '
      + 'arterioles. These changes begin at once, and the hemoglobin changes later. Plasma and red cells are lost together, so the proportion of red cells in the '
      + 'remaining blood is unchanged, and the first value may underestimate the acute blood loss. Over the next day or two interstitial fluid moves into the '
      + 'capillaries and dilutes the remaining red cells. '
      + '¶ For this reason his tachycardia and the history of hematemesis matter more than the first hemoglobin. He is no longer taking carvedilol, which would have '
      + 'blunted the heart-rate response. In a patient on a beta-blocker, a normal heart rate is not reassuring. '
      + '¶ Intubation before the endoscopy is for altered consciousness or active hematemesis. He goes to an ICU or intermediate care unit. Source: Baveno VIII 5.5, '
      + '5.21; Carter 2015; Iijima 2013.',
  },
  'first-hour': {
    title: 'Treatment in the first hour',
    line: 'Octreotide and ceftriaxone are running, with lactulose and a first unit of red cells. The blood pressure is {map}. The endoscopist is called.',
    notes: 'Baveno VIII advises the vasoactive drug as soon as a variceal bleed is suspected. In the United States the drug is octreotide, a '
      + '{fact:octreotide.dose-50-ug} IV bolus and then an infusion. The splanchnic arterioles constrict, less blood flows into the portal vein, and the portal '
      + 'pressure falls. '
      + '¶ An antibiotic is given at presentation. During a bleed bacteria can pass from the intestine to the blood, and infection is associated with early '
      + 'rebleeding and a higher mortality. The drug is a third-generation cephalosporin where local resistance allows, and ceftriaxone is given at '
      + '{fact:ceftriaxone.dose-1-gday}. Lactulose is given by mouth or enema. '
      + '¶ The indication for the red cells at this time is shock, because the hemoglobin has not yet caught up with the blood loss. Plasma is not given for the '
      + 'INR, and platelets and fibrinogen are not routine. Erythromycin {fact:erythromycin.dose-250-mg} IV, {fact:erythromycin.before-endoscopy} before the endoscopy, clears the '
      + 'stomach if the QT allows. A proton pump inhibitor started before the endoscopy is stopped once the bleed proves variceal. Source: Baveno VIII 5.7, 5.10, '
      + '5.11, 5.14, 5.20, 5.22 to 5.24; AASLD 2024 (doses); Kim 2014; Mallet 2017.',
  },
  volume: {
    title: 'Transfusion and portal pressure',
    line: 'The target is {fact:hb.transfuse.target} once he is stable. A second unit brings the blood pressure to {map}, and the portal pressure rises to {pv}.',
    notes: 'When the lost volume is replaced, more blood enters the portal circulation, and the rebound in its pressure can lead to further bleeding. In the figure '
      + 'both pressures climb as blood is replaced, and the curve is illustrative and was not measured in patients. '
      + '¶ Villanueva and colleagues (NEJM 2013, Barcelona, Spain) randomized 921 patients with severe upper GI bleeding, stratified by cirrhosis, to transfusion '
      + 'below {fact:hemoglobin.below-7-gdl} or below {fact:hemoglobin.below-9-gdl}. The trial was done at one center and excluded massive bleeding. Survival at 6 '
      + 'weeks was 95% with the lower threshold and 91% with the higher one (hazard ratio 0.55). Further bleeding occurred in 10% and 16%, and adverse events in 40% '
      + 'and 48%. The benefit held in Child–Pugh A and B (hazard ratio 0.30) but not in C (1.04). Over the first 5 days the portal pressure gradient rose in the '
      + 'liberal arm, and in the restrictive arm it did not. '
      + '¶ Baveno VIII allows a higher target for heart disease, age, instability or ongoing bleeding. Source: Baveno VIII 5.4; Zanetto and Garcia-Tsao 2019; PMID '
      + '23281973.',
  },
  scope: {
    title: 'Endoscopy at hour 10',
    line: 'At hour 10 a large esophageal varix is spurting. Band ligation stops the bleeding, and the varix is now small and banded. The portal pressure is {pv}, '
      + 'because the bands do not lower it.',
    notes: 'Baveno VIII advises endoscopy after hemodynamic resuscitation, {fact:endoscopy.within-12-hours} of presentation (LoE 2, strong), and as soon as possible if '
      + 'he stays unstable. Band ligation is the treatment for esophageal and GOV1 varices, and clips, powders and glue are not first line. '
      + '¶ Active bleeding is blood coming from a varix, spurting or oozing, and observers agree on it only moderately. His Child–Pugh score is calculated from a '
      + 'bilirubin of 2.6, an albumin of 2.9, an INR of 1.8, ascites on diuretics and no encephalopathy, and the total is 9. The score and the active bleeding '
      + 'determine the next step. Source: Baveno VIII 5.2, 5.18, 5.28, 5.29; AASLD 2024 p. 1181.',
  },
  ptips: {
    title: 'Indication for a preemptive TIPS',
    line: 'He meets a preemptive criterion, and the treatment is a covered TIPS within {fact:tips.window.max}, ideally {fact:interval.within-24-hours}. The bands '
      + 'stopped this bleed, but they did not change his risk.',
    notes: 'Baveno VIII gives three ways to qualify after bleeding from esophageal or GOV1 varices (LoE 1, strong). They are Child–Pugh C 10 to 13, a Child–Pugh score '
      + 'of 8 or 9 with blood seen coming from the varix at the first endoscopy, or an HVPG (hepatic venous pressure gradient) of ≥20 mmHg at the time of the bleed. '
      + 'The footnote of its algorithm adds age {fact:tips.preemptive.trial-age}, creatinine under {fact:creatinine.under-3-mgdl} and no heart '
      + 'failure. Acute-on-chronic liver failure (ACLF), '
      + 'encephalopathy, a high bilirubin or MELD, and alcohol-related hepatitis are not absolute contraindications. '
      + '¶ The evidence comes from two trials. García-Pagán and colleagues (NEJM 2010, centers in Europe) randomized 63 patients with Child–Pugh C 10 to 13, or B '
      + 'with active bleeding. Rebleeding or failure to control the bleed occurred in 1 of 32 patients with the early TIPS and in 14 of 31 on drugs and banding, and '
      + '1-year survival was 86% and 61%. '
      + '¶ Lv and colleagues (Lancet Gastroenterol Hepatol 2019, one center in China) randomized 132 patients with Child–Pugh B or C. Transplant-free survival at 6 '
      + 'weeks was 99% with the early TIPS and 84% without it, and at 1 year it was 86% and 73%. Source: Baveno VIII 5.31, 5.33; PMID 20573925, 31153882.',
  },
  slot: {
    title: 'TIPS after the preferred window',
    line: 'A later TIPS may still help, within {fact:tips.late.cps-b} for Child–Pugh B above 7 with active bleeding (Baveno VIII, a weak recommendation). Two days '
      + 'after admission the bands hold, and his hemoglobin has settled to {hb}.',
    notes: 'The earliest TIPS slot for this patient is at hour 84. The statement on a later TIPS is new in Baveno VIII, and it applies when the criteria are met but '
      + 'the preferred window was missed. Child–Pugh C 10 to 13 has the longer window, within {fact:tips.late.cps-c} (LoE 4). Baveno VIII still asks for 72 hours, '
      + 'ideally 24, and the late window is for when that could not be done. '
      + '¶ The evidence is limited. One retrospective series (Dong and colleagues, Heliyon 2024, Wuhan, China; 63 patients) found no difference in death or '
      + 'rebleeding between a TIPS before 72 hours and one between 72 hours and 5 days. The research agenda of Baveno VIII asks for a trial of a delay of 1 or 2 '
      + 'weeks against carvedilol or a beta-blocker with banding. '
      + '¶ Octreotide is continued until the TIPS. The plasma has now refilled, and the hemoglobin has fallen to the level that reflects the blood he lost. Source: '
      + 'Baveno VIII 5.7, 5.31, 5.32, RA5.7; PMID 38863871.',
  },
  rebleed: {
    title: 'Treatment failure at hour 60',
    line: 'He has hematemesis again, on octreotide and with the bands in place. Within minutes the heart rate is {hr} and the blood pressure {map}. This is treatment '
      + 'failure.',
    notes: 'Treatment failure is uncontrolled bleeding or rebleeding {fact:interval.within-5-days}. With Child–Pugh C and MELD, it is one of the strongest predictors '
      + 'of death at 6 weeks. '
      + '¶ An early TIPS prevents this failure, because it lowers the portal pressure before the varices bleed again. The trial by García-Pagán showed this in '
      + 'patients selected by the Child–Pugh score. Monescillo and colleagues (Hepatology 2004, Gran Canaria, Spain) showed the same in patients selected by the '
      + 'HVPG. With an HVPG of {fact:hvpg.ormore-20-mmhg} or more in the first 24 hours, treatment failed in 50% without a TIPS and in 12% with one. Source: Baveno '
      + 'VIII 5.16, 5.17; PMID 15382120.',
  },
  salvage: {
    title: 'Salvage TIPS at hour 62',
    line: 'He needs a salvage TIPS. A covered esophageal stent holds the bleeding until the TIPS is in. The portosystemic gradient (PSG) falls to {ppg} and the '
      + 'bleeding stops. A rescue TIPS is different, because it is for a later rebleed on carvedilol and banding.',
    notes: 'A salvage TIPS is for bleeding that drugs and endoscopy do not control, and that includes rebleeding {fact:interval.within-5-days}. It is discussed '
      + 'whatever the age, Child–Pugh class or MELD, case by case. The TIPS he qualified for at hour 10 was a preemptive one. AASLD 2024 uses the word rescue for '
      + 'any rebleed despite drugs and banding, even in the first days. These notes follow Baveno VIII, where that early rebleed is treatment failure. '
      + '¶ The esophageal stent compresses the varices and stops the bleeding, but it leaves the portal pressure unchanged, so it is only a bridge. A dedicated '
      + 'covered self-expanding stent is preferred over balloon tamponade. The TIPS lowers the portal pressure, because portal blood flows through it to the '
      + 'systemic veins. '
      + '¶ The Baveno VIII algorithm pairs the salvage TIPS with an evaluation for transplant, so transplant hepatology is called at this time. Source: Baveno VIII '
      + '4.13, 5.16, 5.35 to 5.37; AASLD 2024.',
  },
  week: {
    title: 'The first week after the bleed',
    line: 'Octreotide was stopped when the TIPS went in. Ceftriaxone was given for {fact:ceftriaxone.upto-5-days}, and lactulose continues. His hemoglobin is {hb}, so '
      + 'he goes home on iron.',
    notes: 'The vasoactive drug is given for 2 to 5 days or until a TIPS. The antibiotic is given for {fact:ceftriaxone.upto-5-days}, the duration AASLD 2024 gives, '
      + 'and Baveno VIII lets Child–Pugh A patients have a shorter course or none. The ACG’s 2026 guideline conditionally suggests {fact:bleed.antibiotic.short}. '
      + 'Oral nutrition starts as soon as possible. Contrast CT or MRI of the abdomen is done for portal vein thrombosis, hepatocellular carcinoma and the '
      + 'collaterals. Anticoagulation is held until the bleeding is controlled. Iron is given for blood loss anemia, and the Baveno VIII algorithm names a '
      + 'hemoglobin under 10 g/dL. Six-week mortality is the outcome that counts for this bleed. '
      + '¶ Without a TIPS, carvedilol and banding would have started as the octreotide stopped. Where an HVPG is measured on treatment after a bleed, the response '
      + 'is a fall of 20% or more or an HVPG of 12 mmHg or less, a larger fall than before a bleed. Feu and colleagues (Lancet 1995, Barcelona) studied 69 patients '
      + 'on propranolol. Rebleeding at 1, 2 and 3 years was 4%, 9% and 9% with a fall of 20% or more, and 28%, 39% and 66% without it. None of the 8 who reached '
      + '{fact:nsbb.response.hvpg} rebled. Source: Baveno VIII 4.8, 5.7, 5.8, 5.10, 5.12, 5.15, 5.22, 5.26, 5.27, 5.30; AASLD 2024; PMID 7564785.',
  },
  summary: {
    title: 'Summary of the first week',
    line: 'The heart rate and the blood pressure follow the blood lost, and the hemoglobin lags. Band ligation stops the bleeding but leaves the portal pressure high. '
      + 'The TIPS lowers it.',
    notes: 'The vasoactive drug and the antibiotic are given at the door, transfusion is restrictive, to {fact:hb.transfuse.target}, and endoscopy follows '
      + '{fact:endoscopy.within-12-hours}. The need for a TIPS is decided at the endoscopy, before any rebleed. This patient had his TIPS at hour 62 as a salvage '
      + 'TIPS, because the earliest slot was hour 84. '
      + '¶ Baveno VIII asks for a preemptive TIPS within {fact:tips.window.max}, ideally 24, and allows a week for him as a weak recommendation. Source: Baveno VIII '
      + '5.17, 5.31, 5.32.',
  },
};
