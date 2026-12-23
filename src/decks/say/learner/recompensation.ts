// Decompensation and recompensation: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const RECOMPENSATION: Readonly<Record<string, LearnerFields>> = {
  csph: {
    title: 'Compensated cirrhosis with CSPH',
    line: 'The HVPG is {hvpg} ({fact:gradient.ge-10-mmhg}). He has CSPH, with no ascites or variceal bleeding. Baveno VIII advises carvedilol, and he starts it now, '
      + 'but he keeps drinking.',
    notes: 'Clinically significant portal hypertension identifies the patients at risk of decompensation. A nonselective beta-blocker (NSBB) decreases the blood flow '
      + 'into the portal vein and lowers the portal pressure, and it is given to prevent decompensation. Baveno VIII also advises treating the cause. He receives '
      + 'standard care, with carvedilol from this visit. He keeps drinking, so the injury to the liver continues and fibrous tissue continues to form. Source: '
      + 'Baveno VIII 3.15; Brujats and Villanueva 2024.',
  },
  'path-ladder': {
    title: 'Stages of cirrhosis',
    line: 'An HVPG of {hvpg} is {fact:csph.hvpg|pill}, so he has compensated cirrhosis with CSPH. With ascites he would enter the third stage, and with '
      + 'recompensation he would return to a compensated state.',
    notes: 'Compensated cirrhosis means no decompensation now or before, and it has two stages, without and with CSPH. Varices, portosystemic collaterals or a liver '
      + 'stiffness measurement (LSM) {fact:lsm.ge-25-kpa} also place a patient in the second stage. The LSM cut-off applies only in viral or alcohol-related cACLD, '
      + 'or in MASLD-related cACLD with {fact:lsm.rulein.bmi}, and the stiffness pathway covers other cases. '
      + '¶ The third stage begins with the first decompensation, which is clinically evident ascites, variceal bleeding or overt hepatic encephalopathy (OHE). The '
      + 'fourth stage is further decompensation. This is a second decompensating event (ascites, bleeding, OHE or jaundice). After a first ascites it is also ≥3 '
      + 'large-volume paracenteses {fact:figure.within-1-year}, SBP or HRS-AKI. After a variceal bleed it is rebleeding, and after OHE it is recurrent OHE. '
      + '¶ The sections that follow take this patient to the third stage and back. The section on recompensation gives its criteria. Source: Baveno VIII Fig. 2, 3.1 '
      + 'to 3.3, 4.1, 7.4.',
  },
  ascites: {
    title: 'First decompensation with ascites',
    line: 'After a year of ongoing injury on carvedilol, the HVPG rises to {hvpg}, the serum albumin falls and {asc} of ascites accumulates.',
    notes: 'The continued injury adds fibrous tissue, and the resistance in the sinusoids increases. The sinusoidal pressure rises, and more fluid is filtered into the '
      + 'liver tissue. The injured hepatocytes also synthesize less albumin, so the oncotic pressure that holds fluid in the blood decreases. When filtration '
      + 'exceeds the capacity of the lymphatics, ascites forms. In this patient carvedilol lowers the HVPG and the first ascites is smaller, but the drug does not '
      + 'act on the injury, and he still decompensates. '
      + '¶ Ascites is the most common first decompensating event. It changes the prognosis, and the median survival falls from {fact:interval.gt-10-years} to about '
      + '2 years. New-onset ascites needs a diagnostic paracentesis for the SAAG, the total protein and the PMN count. Source: Tanaka and Iwakiri 2016.',
  },
  diuretics: {
    title: 'Treatment of the first ascites',
    line: 'Spironolactone, furosemide and moderate sodium restriction reduce the ascites to {asc} in a month.',
    notes: 'The kidneys of a patient with ascites retain sodium and water, and the retained fluid replaces the plasma that is lost into the peritoneal cavity. '
      + 'Spironolactone blocks the effect of aldosterone in the distal nephron, and furosemide inhibits sodium reabsorption in the loop of Henle. More sodium is '
      + 'excreted, and fluid from the peritoneal cavity is reabsorbed into the blood. '
      + '¶ Moderate sodium restriction means about {fact:sodium.dose-2-gday} of sodium ({fact:sodium.dose-5-g} of salt), and this regimen treats grade 2 ascites. '
      + 'The doses are increased stepwise to a maximum of {fact:drug.dose-400-mgday} of spironolactone and {fact:drug.dose-160-mgday} of furosemide. Weight loss '
      + 'should not exceed about 0.5 kg/day without peripheral edema. The serum sodium, potassium and creatinine are monitored. '
      + '¶ He stays on carvedilol, the NSBB that Baveno VIII prefers with ascites and varices. Baveno VIII advises dose reduction or discontinuation when the '
      + 'systolic pressure stays {fact:carvedilol.hold.sbp} (or the MAP {fact:carvedilol.hold.map}) or HRS-AKI develops, and the drug is restarted when these '
      + 'resolve. Source: Baveno VIII 4.6, 4.7; Garbuzenko and Arefyev 2019.',
  },
  cure: {
    title: 'One year of abstinence',
    line: 'After a year of abstinence, the serum albumin rises to {salb}, the ascites resolves and the HVPG falls to {hvpg}.',
    notes: 'When the cause of the injury is removed, inflammation resolves and some fibrosis regresses, so the intrahepatic resistance and the HVPG fall over months to '
      + 'years. The sinusoidal pressure falls with them, and less fluid is filtered. The liver function improves, and more albumin is synthesized. Ascites then no '
      + 'longer forms, and the ascites that is already present is reabsorbed. '
      + '¶ The cause is removed by alcohol abstinence, cure of hepatitis C or suppression of hepatitis B. The fall in the HVPG is often incomplete, and many '
      + 'patients still have CSPH and stay on the NSBB. Source: Piano 2024.',
  },
  recomp: {
    title: 'Criteria for recompensation',
    line: 'He is off diuretics, with no ascites on imaging. Recompensation also needs the cause removed, no HE and, after a bleed, no rebleeding, all for '
      + '{fact:interval.gt-6-months} in a row, and Child–Pugh A5 or A6. He is at 60 days.',
    notes: 'Recompensation means that the disease behaves as compensated cirrhosis again. Baveno VIII requires all of the following criteria. The cause is '
      + 'removed, controlled or suppressed. No ascites is present on imaging off diuretics, and no clinical HE off lactulose, rifaximin or LOLA. After a variceal '
      + 'bleed there is no recurrent variceal bleeding, and carvedilol or another NSBB may be continued. All of these hold for the same '
      + '{fact:interval.gt-6-months} in a row. The liver function has returned to Child–Pugh A5 or A6. ¶ Diuretics control the ascites as a symptom, so ascites '
      + 'that clears on diuretics is not recompensation by itself. The same applies to HE prevented by lactulose or rifaximin, and to bleeding prevented by a '
      + 'TIPS. Once the cause is controlled and the liver function recovers, the diuretics are considered for withdrawal, and recompensation is shown when the '
      + 'ascites does not return without them. The decision therefore documents whether the cause has been controlled, which treatments he still needs, how long '
      + 'complications have been absent and whether the liver function has recovered. ¶ Recompensation is not a cure. The cirrhosis persists and still needs '
      + 'follow-up {fact:afp.every-6-months} with hepatocellular carcinoma (HCC) surveillance and, while CSPH persists, the NSBB. Source: Baveno VIII 7.4, 7.6 to '
      + '7.8.',
  },
  'path-stopcarv': {
    title: 'Stopping carvedilol after recompensation',
    line: 'On carvedilol his HVPG is {hvpg}. This is an on-drug reading, and it does not show whether CSPH has resolved. The HVPG is measured again off carvedilol.',
    notes: 'Carvedilol lowers the HVPG as long as it is taken, and he has taken it for two years. The effect of the drug must wear off before the pressure of the '
      + 'cirrhosis itself can be measured, and here this takes a month. CSPH may resolve over time in a recompensated patient, and an HVPG '
      + '{fact:gradient.lt-10-mmhg} measured off carvedilol documents this. The rule on stopping carvedilol is a weak recommendation. '
      + '¶ Noninvasively, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness measurement (SSM) {fact:ssm.lt-25-kpa}, may rule CSPH out, '
      + 'and an LSM {fact:lsm.gt-25-kpa} may rule it in. Neither stiffness test clears him, and his spleen stiffness is {ssm}. Varices and collaterals may stay '
      + 'after CSPH resolves, so their presence does not show whether CSPH persists. Source: Baveno VIII 7.15 to 7.19.',
  },
  who: {
    title: 'Predictors of recompensation and follow-up',
    line: 'Milder disease and earlier treatment of the cause make recompensation more likely. The risk persists after recompensation, so hepatology follow-up '
      + '{fact:afp.every-6-months} and HCC surveillance continue.',
    notes: 'Recompensation requires at least a partial regression of the fibrosis, so that the liver function can improve and the portal pressure can fall. It is less '
      + 'likely after a higher Child–Pugh or MELD score at decompensation, or after a further decompensation. High-risk varices, which indicate more severe portal '
      + 'hypertension, also make it less likely. A shorter time from decompensation to treating the cause may raise the chance, and the type and number of events '
      + 'may matter. '
      + '¶ The risk of HCC is lower in recompensated than in decompensated patients, but it is not eliminated. Source: Baveno VIII 7.9 to 7.14; Piano 2024.',
  },
  course: {
    title: 'Course of the HVPG over two years',
    line: 'The HVPG rose with the injury and fell after the cause was removed. On carvedilol it stayed lower than without it.',
    notes: 'The figure plots the HVPG at each step, with the period on diuretics shaded and the first ascites and abstinence named above the line. Removal of the cause '
      + 'changes the course of the disease. A drug such as carvedilol lowers the HVPG by a few mmHg more. Neither returns the pressures to normal.',
  },
  relation: {
    title: 'Persistence of CSPH after recompensation',
    line: 'The continued injury moved him up the curve, and a year of abstinence brought him back to an LSM of {lsm} and platelets of {plt}. On carvedilol his HVPG is '
      + '{hvpg}, and the curve is drawn off the drug.',
    notes: 'In the figure the liver stiffness is on the x-axis, and the HVPG and the platelets are on the y-axis. The curve is cirrhosis from mild to severe off any '
      + 'drug, with each point settled for a year, and the dots are his visits. He took carvedilol from his first visit, so his later dots lie below the curve by '
      + 'the effect of the drug. At the first ascites he had an HVPG of {hvpg@ascites}, an LSM of {lsm@ascites} and platelets of {plt@ascites}. '
      + '¶ When fibrosis regresses, the patient moves back along the same curve. Baveno VIII defines recompensation by the clinical criteria, so it does not mean '
      + 'that CSPH has resolved. Off the drug his CSPH persists, so the NSBB continues. Carvedilol is stopped only once resolution is confirmed. '
      + '¶ Each point on the curve is the same liver at a different degree of fibrosis, and real patients vary far more. Source: Baveno VIII 7.4, 7.15 to 7.19.',
  },
  summary: {
    title: 'Summary of decompensation and recompensation',
    line: 'The largest fall in portal pressure followed removal of the cause. CSPH persists off the drug, so he stays on carvedilol, and HCC surveillance continues.',
    notes: 'The first decompensation changes the course of cirrhosis, but it is not always irreversible. The ascites and the portal pressure are treated, and above all '
      + 'the cause, because a patient who becomes abstinent or achieves viral cure can recompensate.',
  },
};
