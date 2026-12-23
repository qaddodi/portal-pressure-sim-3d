// One patient, ten years: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TEN_YEARS: Readonly<Record<string, LearnerFields>> = {
  d0: {
    title: 'Year 0: compensated cirrhosis without CSPH',
    line: 'His HVPG is {hvpg}, which does not meet {fact:csph.hvpg|pill}, so he is not given a beta-blocker yet. He starts weight loss, glycemic control and '
      + 'surveillance for hepatocellular carcinoma with ultrasound and AFP {fact:afp.every-6-months}.',
    notes: 'At year 0 he is asymptomatic, with compensated cirrhosis. His liver stiffness (LSM) and platelets are in the indeterminate zone, so HVPG measurement '
      + 'decides. HVPG = WHVP − FHVP (wedged minus free hepatic venous pressure). '
      + '¶ An HVPG {fact:gradient.gt-5-mmhg} is portal hypertension. An HVPG {fact:csph.hvpg} is CSPH, where varices and decompensation can develop, and the risk '
      + 'rises with the gradient. HVPG measurement is the reference standard but is invasive, so most centers reserve it for trials, uncertain cases and evaluation '
      + 'before liver resection. In compensated cirrhosis without CSPH, Baveno VIII advises against a beta-blocker to prevent decompensation (3.16). '
      + '¶ He works with his care team on weight loss, diabetes and lipid control, and avoids alcohol. His cirrhosis warrants HCC surveillance, and the interval '
      + 'follows AASLD HCC guidance (PMID 37199193). In this patient the liver injury continues, and the fibrosis advances steadily.',
  },
  'path-ladder': {
    title: 'Four stages of cirrhosis',
    line: 'An LSM of {lsm} indicates cACLD, and with no decompensation he is compensated. His HVPG of {hvpg} does not meet {fact:csph.hvpg|pill}, so he has not '
      + 'reached the second stage.',
    notes: 'The first two stages are compensated. Compensated advanced chronic liver disease (cACLD) is suggested by an LSM {fact:lsm.ge-10-kpa} and indicated by an '
      + 'LSM {fact:lsm.ge-15-kpa}. The second stage, cACLD with CSPH, is diagnosed from the LSM, a validated model, varices, collaterals or the HVPG. '
      + '¶ The third stage is the first decompensation, which is ascites, bleeding or overt hepatic encephalopathy (OHE). The fourth is further decompensation, '
      + 'which is a second decompensating event (ascites, bleeding, OHE or jaundice). It also includes rebleeding after a variceal bleed, recurrent OHE after OHE '
      + 'and, after a first ascites, ≥3 large-volume paracenteses {fact:figure.within-1-year}, SBP or HRS-AKI. '
      + '¶ This man passes through all four stages. He has CSPH at year 2, ascites at year 6 and variceal bleeds at years 8 and 9. The guideline recommendations '
      + 'change at each stage. Source: Baveno VIII Fig. 2, 1.16, 3.1, 3.2, 3.3, 4.1.',
  },
  'd0-liver': {
    title: 'Year 0: Child–Pugh class and MELD',
    line: 'He is Child–Pugh A5, and his liver function is intact. His albumin of {salb} is calculated, and the bilirubin, INR and creatinine are set for this man.',
    notes: 'The liver synthesizes albumin and most of the clotting factors, and it excretes bilirubin. As hepatocytes are lost, the albumin falls and the bilirubin and '
      + 'the INR rise. Child–Pugh adds points for bilirubin, albumin, INR, ascites and encephalopathy. The MELD uses bilirubin, INR and creatinine. This is the '
      + 'original MELD of 2001. MELD 3.0, which adds sodium, albumin and sex, has set US transplant priority since 2023. '
      + '¶ Baveno VIII uses the Child–Pugh class for two decisions in this patient’s course. A preemptive TIPS after a bleed depends on it, and recompensation needs '
      + 'Child–Pugh A5 or A6. '
      + '¶ The same scores are given at years 6, 8, 9 and 10, so his liver function can be followed as it worsens while his portal pressure is treated. No score is '
      + 'given at year 2. His albumin at that visit lies on the line between one and two points, and the class would depend on rounding. Source: Pugh 1973; Kamath '
      + '2001; Baveno VIII 5.31, 7.4; Heybe and Mehta 2024; Islam 2022.',
  },
  'y2-lsm': {
    title: 'Year 2: diagnosis of CSPH without catheterization',
    line: 'In non-obese MASLD, an LSM of {lsm} meets the {fact:lsm.rulein|pill} rule, and with platelets of {plt}, CSPH is ruled in without HVPG measurement. '
      + 'Carvedilol is started.',
    notes: 'The stiffness rule-in ({fact:lsm.ge-25-kpa}) holds in viral and alcohol-associated disease and in non-obese MASLD, meaning {fact:lsm.rulein.bmi}. In MASLD '
      + 'with obesity it does not apply, and ANTICIPATE-NASH, which adds the BMI, decides. '
      + '¶ Between 15 and 25 kPa the LSM alone does not decide. Baveno VIII also calls CSPH present when a validated model (ANTICIPATE, built on LSM and platelet '
      + 'count, or in MASLD with obesity ANTICIPATE-NASH) puts its probability at ≥75%. CSPH is also present when the spleen stiffness (SSM) with the 100 Hz probe '
      + 'is {fact:ssm.rulein}. '
      + '¶ Over the two years his HVPG has risen above {fact:hvpg.above-12-mmhg}. The LSM and the platelet count are inexpensive and repeatable, and for this reason '
      + 'they are used to follow patients between HVPG measurements. Source: Baveno VIII 1.15, 1.16, 1.16a, 1.16b.',
  },
  'y2-hvpg': {
    title: 'Year 2: HVPG before carvedilol',
    line: 'The HVPG is measured here to follow carvedilol. It is {hvpg}, up from {hvpg@d0} at diagnosis and past the {fact:csph.hvpg|pill} where CSPH begins. Varices '
      + 'and decompensation are now possible.',
    notes: 'The gradient has risen because the fibrosis has advanced and the resistance of the sinusoids has increased. From about 12 mmHg the risk of variceal '
      + 'bleeding climbs, and the risk of ascites and other decompensation rises with each mmHg. '
      + '¶ In practice the LSM and platelets were enough to start carvedilol. The HVPG is measured in this patient, as in a research study, to show the effect of '
      + 'the drug on it. Repeat HVPG measurements are not routine, and LSM, platelet count and endoscopy are used to track this rise. Grade 1 ascites, seen only on '
      + 'ultrasound, may already be present without constituting decompensation.',
  },
  carv: {
    title: 'Year 2: response of the HVPG to carvedilol',
    line: 'Baveno VIII recommends carvedilol at CSPH to prevent decompensation. A response is a fall of 10% or more or an HVPG of 12 mmHg or less.',
    notes: 'Carvedilol blocks the beta receptors, which reduces the cardiac output and constricts the splanchnic arterioles, so less blood flows into the portal vein. '
      + 'It also blocks the alpha-1 receptors, which lowers the intrahepatic resistance. Propranolol does not have this second effect, and carvedilol lowers the '
      + 'HVPG more than propranolol does. '
      + '¶ Baveno VIII prefers it in compensated cirrhosis with CSPH, as in the PREDESCI trial, and it replaces the screening endoscopy for most patients who take '
      + 'it. The dose is titrated ({fact:drug.dose-6p25-mg}, then {fact:carvedilol.dose-12p5-mgday}), keeping systolic blood pressure {fact:pressure.gt-90-mmhg}. '
      + 'The percent fall shown is from the previous measurement. Source: Baveno VIII 3.15; Rajpurohit 2025.',
  },
  ascites: {
    title: 'Year 6: ascites, the first decompensation',
    line: 'After four more years of liver injury the HVPG is {hvpg} and the serum albumin {salb}, and {asc} of ascites has accumulated despite carvedilol. He is '
      + 'referred for liver transplant evaluation now.',
    notes: 'The higher sinusoidal pressure increases the filtration of fluid from the sinusoids. The lower albumin decreases the oncotic pressure that holds fluid in '
      + 'the blood. When the fluid that is filtered exceeds the capacity of the hepatic lymphatics, ascites accumulates. '
      + '¶ Clinically evident ascites is the first decompensation, and it changes the prognosis. Grade 1 ascites comes earlier and is not decompensation. Grade 2 '
      + 'causes moderate symmetric abdominal distension, and grade 3 is tense. '
      + '¶ After the first decompensation, Baveno VIII recommends treating the cause, to prevent further decompensation. Transplant referral is considered at this '
      + 'point, and listing comes later, as the disease advances. In this patient the liver injury continues, and the later complications follow from it. Source: '
      + 'Baveno VIII 4.2, 4.3; Tanaka and Iwakiri 2016.',
  },
  diuretics: {
    title: 'Year 6: diuretics and carvedilol',
    line: 'Diuretics and less sodium reduce the ascites to {asc}. Carvedilol is kept unless systolic stays {fact:carvedilol.hold.sbp} or MAP '
      + '{fact:carvedilol.hold.map}, or HRS-AKI develops.',
    notes: 'Diuretics increase the renal excretion of sodium and water. The plasma volume is replaced from the ascites, and the ascites decreases. '
      + '¶ Ascites with varices is a reason to continue carvedilol. Baveno VIII recommends it to prevent a first bleed and to lower the risk of ascites '
      + 'complications. When carvedilol has been reduced or stopped for hypotension or HRS-AKI, it is restarted when that problem resolves. Source: Baveno VIII 4.4, '
      + '4.6; Garbuzenko and Arefyev 2019.',
  },
  'diuretics-liver': {
    title: 'Year 6: Child–Pugh class with ascites',
    line: 'With ascites on diuretics and an albumin of {salb}, he is Child–Pugh B 8, up from A5 at year 0. The MELD has changed too.',
    notes: 'Ascites that is controlled still scores. It counts as mild, two points, because it needs diuretics. The low albumin adds the most points. Carvedilol lowers '
      + 'the portal pressure but does not repair the liver, so the score continues to rise with the liver disease.',
  },
  bleed: {
    title: 'Year 8: first variceal bleed',
    line: 'He has hematemesis from a {varix} varix. Octreotide or terlipressin, ceftriaxone and band ligation control it. He was already taking carvedilol. The next '
      + 'decision is how to prevent rebleeding.',
    notes: 'The “Resuscitating an acute variceal bleed” talk explains the management of the acute bleed, with upper endoscopy (EGD) {fact:endoscopy.within-12-hours}. '
      + 'The decision on further treatment is made afterward, once he is stable. '
      + '¶ He is Child–Pugh B 8 with no active bleeding at endoscopy, and his HVPG does not reach the third criterion, 20 mmHg. He is therefore not a candidate for '
      + 'a preemptive TIPS. Source: Baveno VIII 5.31.',
  },
  bands: {
    title: 'Year 8: carvedilol with band ligation',
    line: 'On carvedilol the HVPG is {hvpg}, up from {hvpg@bleed} at the bleed, and three banding sessions reduce the varix to {varix}.',
    notes: 'The two treatments act at different points. Banding obliterates the varices but leaves the portal pressure unchanged. Carvedilol lowers the portal pressure '
      + 'but leaves the varices. Baveno VIII 4.8 combines them as first-line secondary prophylaxis, with carvedilol preferred, whether or not the patient was taking '
      + 'carvedilol before the bleed. Banding is repeated every {fact:bleed.range-2-to-4-weeks} until eradication.',
  },
  'bands-liver': {
    title: 'Year 8: Child–Pugh class and MELD after the bleed',
    line: 'He remains Child–Pugh B 8, as at year 6, and the MELD is higher. The class is a coarse measure, and the MELD shows the change.',
    notes: 'The class has not changed since year 6, but the INR and the bilirubin have risen, and the MELD rises with them. This difference between the two scores is '
      + 'one reason to follow both.',
  },
  'path-secprop': {
    title: 'Year 8: secondary prophylaxis after an earlier decompensation',
    line: 'The algorithm first asks whether the bleed is the only decompensating event. He developed ascites at year 6, so TIPS and transplant may be considered '
      + 'alongside carvedilol and banding.',
    notes: 'Baveno VIII addresses the patient recovering from an esophageal variceal bleed who is not a candidate for rescue or preemptive TIPS. If the bleed is the '
      + 'only decompensation, carvedilol with banding is first-line, and either is given alone if the patient cannot have both. '
      + '¶ A bleed after another decompensating event is covered by a weak recommendation that TIPS and transplant be considered. This is his branch, and the '
      + 'transplant referral of year 6 becomes more pressing. A TIPS is considered if he rebleeds on both treatments, as he does at year 9. Source: Baveno VIII 4.8, '
      + '4.9, 4.10.',
  },
  rebleed: {
    title: 'Year 9: rebleeding on carvedilol and banding',
    line: 'Nine months later he rebleeds on carvedilol, from varices that have recurred to {varix} since banding eradicated them.',
    notes: 'The portal pressure remained high after the varices were obliterated, and blood under this pressure dilated the veins again. Rebleeding makes this further '
      + 'decompensation. '
      + '¶ Carvedilol and banding have been given appropriately and have failed, so continuing them alone is unlikely to help. A treatment that lowers the portal '
      + 'pressure further is needed, and Baveno VIII says to consider a TIPS for bleeding despite secondary prophylaxis. The HVPG and the liver blood flow at this '
      + 'visit are the values to compare after the stent. Source: Baveno VIII 4.13.',
  },
  tips: {
    title: 'Year 9: TIPS after failure of secondary prophylaxis',
    line: 'A covered TIPS lowers the gradient, now the portosystemic gradient (PSG), to {ppg}. Most portal blood now bypasses the liver, and liver blood flow, '
      + '{liver}, is mostly arterial.',
    notes: 'The stent creates a channel of low resistance from the portal vein to a hepatic vein. Portal blood flows through it to the systemic veins, and the PSG '
      + 'falls below the threshold at which varices are expected to bleed. '
      + '¶ Less portal blood reaches the sinusoids. Adenosine then accumulates around the hepatic arterioles and dilates them, and the arterial flow increases. This '
      + 'is the hepatic arterial buffer response. The portal blood that bypasses the liver also carries a risk of hepatic encephalopathy. Source: Baveno VIII 4.13; '
      + 'Eipel 2010.',
  },
  he: {
    title: 'Year 9: overt hepatic encephalopathy after TIPS',
    line: 'Two months after the TIPS he is disoriented to time, with sleep-wake inversion and psychomotor slowing. This is grade 2 overt HE. {shunt} of the blood now '
      + 'bypasses the liver.',
    notes: 'Overt hepatic encephalopathy is a recognized complication of TIPS. Ammonia from the intestine enters the portal blood, and the liver normally converts it '
      + 'to urea. After a TIPS more portal blood reaches the systemic circulation without this first-pass clearance, and the ammonia in the arterial blood rises. '
      + 'Ammonia is not calculated for this patient, and the shunt fraction is given as a measure of the risk. '
      + '¶ A narrower stent lowers the shunt fraction but raises the portal pressure again, which brings back the risk of bleeding. For this reason TIPS reduction '
      + 'is not the first step and comes last. Source: Schindler 2020.',
  },
  'he-answer': {
    title: 'Year 9: treatment of hepatic encephalopathy',
    line: 'Look for infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia and treat them while giving lactulose. Add rifaximin after a '
      + 'recurrence.',
    notes: 'Most episodes of overt HE have a precipitating factor. Hypokalemia, and the hypovolemia of GI bleeding, increase the production of ammonia by the kidneys. '
      + 'Lactulose lowers the pH in the colon, and less ammonia is absorbed. For the acute episode, the ACG’s 2026 guideline conditionally suggests giving rifaximin '
      + 'with the lactulose from the start. Baveno VIII also advises that rifaximin be considered before an elective TIPS. Source: Baveno VIII 6.16, 6.17; Schindler '
      + '2020; Pitton Rissardo 2026.',
  },
  'he-answer-2': {
    title: 'Shunt embolization and stent reduction',
    line: 'If HE recurs or persists despite these measures, a large spontaneous shunt can be embolized or the stent reduced or occluded.',
    notes: 'Baveno VIII makes embolization of a shunt and narrowing or closing of the TIPS a weak recommendation. TIPS reduction reverses part of the portal '
      + 'decompression. Source: Baveno VIII 6.16, 6.17.',
  },
  'tips-recomp': {
    title: 'Criteria for recompensation after TIPS',
    line: 'After TIPS, recompensation (7.8) also requires removal of the cause, no ascites or HE off treatment and no rebleeding for {fact:interval.gt-6-months} in a '
      + 'row, and Child–Pugh A5 or A6.',
    notes: 'When the cause of cirrhosis is removed, collagen is degraded and hepatocytes regenerate, and some patients return to a compensated state. A TIPS does not '
      + 'remove the cause. For this reason ascites cleared by the TIPS alone, or the absence of recurrent variceal bleeding alone, is not evidence of '
      + 'recompensation. A patient free of encephalopathy only because of lactulose, rifaximin or LOLA has not recompensated either. '
      + '¶ He has had no rebleeding for a year since the TIPS, which is consistent with the lower portal pressure. He needed treatment for hepatic encephalopathy, '
      + 'and the cause of his liver disease was never removed, so he has not recompensated. The full criteria are in Baveno VIII. Source: Baveno VIII 7.4, 7.7; Zhou '
      + 'and colleagues, Can J Gastroenterol Hepatol 2026.',
  },
  list: {
    title: 'Year 10: transplant evaluation',
    line: 'He has had ascites, two variceal bleeds and hepatic encephalopathy, which is further decompensation. He was referred at year 6 and now faces the listing '
      + 'decision. The TIPS treated the portal hypertension and did not treat the cirrhosis.',
    notes: 'Further decompensation carries a higher mortality than first decompensation. Baveno VIII recommends transplant evaluation for these patients and says to '
      + 'consider it in everyone with decompensated cirrhosis. Source: Baveno VIII 4.1, 4.3, 6.1.',
  },
  'path-ladder-end': {
    title: 'Course through the four stages',
    line: 'He began at stage 1 of the four, compensated.',
    notes: 'The figure shows the same algorithm as at year 0, now at its last stage. Each treatment over the ten years lowered the portal pressure for a time, but none '
      + 'moved him back a stage, and the cause was never removed. A patient who recompensates can move back.',
  },
  'path-ladder-end-2': {
    title: 'Year 10: further decompensation',
    line: 'Ascites, two variceal bleeds and hepatic encephalopathy have taken him to stage 4, further decompensation, where Baveno VIII recommends transplant '
      + 'evaluation.',
    notes: 'Ascites was his first decompensation, and the events that followed are further decompensation. Source: Baveno VIII Fig. 2, 4.1, 6.1, 7.4.',
  },
  course: {
    title: 'Course of the HVPG over ten years',
    line: 'The HVPG rose with fibrosis and fell with each treatment. Carvedilol and the TIPS lowered it, but neither halted progression, and he ends at stage 4, '
      + 'further decompensation.',
    notes: 'At diagnosis his HVPG was below the CSPH threshold, and he started weight loss and HCC surveillance. By year 2 it had risen into the CSPH range and '
      + 'carvedilol was started. At year 6 ascites developed, and diuretics were added. At year 8 he bled from varices despite carvedilol, and banding was added. '
      + '¶ At year 9 he rebled, and a covered TIPS lowered the portosystemic gradient. Two months later he developed overt hepatic encephalopathy, which was treated '
      + 'before any reduction of the stent. By year 10 the transplant listing decision was in front of him.',
  },
  relation: {
    title: 'Varix size, wall stress and the HVPG at each visit',
    line: 'Carvedilol lowered the HVPG from {hvpg@y2-hvpg} to {hvpg@carv}, and the TIPS lowered the gradient from a PPG of {ppg@rebleed} to a PSG of {ppg@tips}. The '
      + 'varix lags behind the pressure, so both dots lie above the line. Banding put it below the line.',
    notes: 'The line in the figure runs through the same liver at degrees of fibrosis from mild to severe cirrhosis, each point at steady state after a year. The varix '
      + '(left) and its wall stress as a fraction of the rupture stress (right) are plotted against the HVPG, as in the “Collaterals and varices” talk. The dots '
      + 'mark his visits, and the ring marks him after the TIPS. '
      + '¶ A varix regresses over weeks to months after the pressure falls. With no further change it would return to the line, down to the vein’s resting caliber '
      + 'on the flat part, under {fact:varix.none}, which is too small to count as a varix. Banding left the portal pressure unchanged, and the varix grows back to '
      + 'the line within months. The “Preventing the next variceal bleed” talk explains this recurrence. '
      + '¶ The wall stress rises faster than the diameter because it grows with both the transmural pressure and the radius (Laplace’s law). Baveno VIII combines '
      + 'carvedilol with banding after a bleed and advises considering a TIPS when bleeding continues. Real patients vary far more than the points on this line. '
      + 'Source: Baveno VIII 4.8, 4.13; AASLD 2024 p. 1193.',
  },
  summary: {
    title: 'Summary of the ten years',
    line: 'Each treatment lowered portal pressure for a time. Each decision followed a guideline, and the last is the transplant evaluation.',
    notes: 'In the table, each row is one of his visits. The HVPG, varices and ascites columns show the effect of each treatment, and the shunt column shows the shunt '
      + 'fraction that the TIPS created. Removing the cause would have been the best treatment, and in this patient it never happened.',
    caveat: 'In this patient the TIPS clears all of the ascites. Other patients clear it more slowly and only in part.',
  },
};
