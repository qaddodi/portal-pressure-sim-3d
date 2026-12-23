// Treating the cause: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const CAUSE_TREATED: Readonly<Record<string, LearnerFields>> = {
  before: {
    title: 'Carvedilol at the start of antiviral treatment',
    line: 'His liver stiffness (LSM) is {lsm}, below the 25 kPa that rules CSPH in by stiffness alone. With platelets of {plt}, CSPH is likely but not ruled in. '
      + 'ANTICIPATE can still rule CSPH in, and the HVPG of {hvpg} supports it, so carvedilol starts with the antivirals.',
    notes: 'Chronic hepatitis C injures the liver, and fibrous tissue accumulates in it. This tissue increases the resistance to portal flow, and the portal pressure '
      + 'rises. Antiviral treatment stops the injury, but the fibrous tissue remains at first, and the resistance remains with it. '
      + '¶ Between 15 and 25 kPa the LSM is in an indeterminate zone. In this zone Baveno VIII calls CSPH present when a validated model such as ANTICIPATE puts its '
      + 'probability at {fact:anticipate.ormore-75-pct} or more. ANTICIPATE is calculated from the LSM and the platelet count. '
      + '¶ The values in the following sections are calculated without carvedilol, so the changes come from treating the cause alone. Source: Zhou 2026.',
  },
  year1: {
    title: 'Pressure and stiffness one year after cure',
    line: 'The LSM is {lsm}, the platelet count has risen to {plt}, and the HVPG has fallen to {hvpg}.',
    notes: 'Inflammation and fibrosis both increase the stiffness of the liver. After cure the hepatic inflammation resolves first, so the LSM falls faster than '
      + 'fibrosis regresses, and an early fall overstates the regression. The HVPG depends on the resistance of the fibrotic liver, and it falls more slowly and '
      + 'less completely. As the portal pressure falls, the spleen is less congested and sequesters fewer platelets, and the platelet count rises. '
      + '¶ CSPH does not always resolve after cure. In the largest prospective series, 226 patients with CSPH before treatment, CSPH persisted in 78% of them 24 '
      + 'weeks after cure (Lens and colleagues, Gastroenterology 2017). In a Vienna cohort of 41 patients with a baseline HVPG of {fact:hvpg.ormore-10-mmhg} or '
      + 'more, 24% had fallen below 10 at follow-up (Mandorfer and colleagues, J Hepatol 2016). In this patient the HVPG falls at the pace of the LSM, which is '
      + 'faster than in most patients. It is not established whether carvedilol can be stopped once CSPH resolves. Source: PMID 28734831; PMID 27242316; Pons 2017; '
      + 'Radziwon 2026.',
  },
  year2: {
    title: 'Resolution of CSPH two years after cure',
    line: 'His HVPG, measured off carvedilol, is {hvpg} ({fact:gradient.lt-10-mmhg|pill}). CSPH has resolved, although the HVPG is not normal. He never '
      + 'decompensated, and Baveno VIII gives no stiffness rule after cure for such a patient, so his LSM of {lsm} and platelets of {plt} are not used to judge '
      + 'it.',
    notes: 'After the cause has been treated, Baveno VIII advises reassessing CSPH. Its rules for showing that CSPH has resolved are an HVPG {fact:gradient.lt-10-mmhg} '
      + 'off the drug, an LSM {fact:lsm.lt-10-kpa}, or an LSM {fact:lsm.lt-15-kpa} with a spleen stiffness (SSM) {fact:ssm.lt-25-kpa}. These rules are written for '
      + 'recompensated patients and have no counterpart for others. In this patient the pressure itself, measured off carvedilol, is therefore the test. A fall in '
      + 'liver stiffness alone is not sufficient, because stiffness also falls as inflammation subsides. '
      + '¶ His HVPG stays above the normal 5 because the pressure falls slowly and seldom reaches normal within two years. He belongs to the minority. In the '
      + 'studies cited earlier most patients with CSPH before cure still had it afterward, and the next patient, who starts higher, shows this more usual course. '
      + '¶ Surveillance for HCC {fact:afp.every-6-months} continues, because cirrhosis was present before the cure. If a new cause of liver injury appears, the LSM '
      + 'and the platelet count are repeated. Source: Baveno VIII 3.14b, 7.16, 7.19.',
  },
  'year2-lobule': {
    title: 'Regression of fibrosis in the lobule',
    line: 'Two years after cure the fibrous septa in the lobule are thinner than before it, and the HVPG has fallen to {hvpg}. HCC surveillance continues.',
    notes: 'The fibrous tissue of the liver is produced by activated hepatic stellate cells. When the injury stops, these cells become inactive and produce less '
      + 'collagen, and matrix metalloproteinases degrade the collagen that has already formed. The septa become thinner, and the resistance to blood flow decreases. '
      + 'This regression is slow and incomplete, so a liver that was cirrhotic before treatment is not read as normal. Source: Zhou 2026.',
  },
  'year2-plane': {
    title: 'LSM and platelet count from before cure to two years after',
    line: 'The trail of his values runs from before the cure, through one year, to two years after it. It never reaches the No CSPH zone, although his HVPG is '
      + '{fact:gradient.lt-10-mmhg}.',
    notes: 'The zones of the LSM and platelet plane are the rules for untreated disease, in which an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} '
      + 'rules CSPH out. After cure his stiffness has decreased and his platelet count has increased, but both still lie in the indeterminate zone.',
  },
  'path-stopcarv': {
    title: 'Carvedilol after CSPH has resolved',
    line: 'CSPH has resolved at an HVPG of {hvpg} ({fact:gradient.lt-10-mmhg|pill}) measured off carvedilol. Stopping the drug is considered in recompensated '
      + 'patients, and it is not established for a patient who never decompensated. HCC surveillance continues.',
    notes: 'The statement on stopping carvedilol is a weak recommendation. The statements on showing that CSPH has resolved are also written for recompensated '
      + 'patients. Of those criteria, only the HVPG branch applies to him. The stiffness cut-offs do not apply, and the older post-cure rule, an LSM cut-off with '
      + 'platelets, is not part of Baveno VIII. ¶ In a recompensated patient, varices and collaterals may persist after CSPH has resolved, and they are no reason '
      + 'to keep the drug. Source: Baveno VIII 3.14b, 7.15 to 7.19.',
  },
  high: {
    title: 'A higher HVPG before cure',
    line: 'With an HVPG of {hvpg}, large varices and a trace of ascites on ultrasound, she starts carvedilol with the antivirals, for her CSPH and her large varices.',
    notes: 'Ascites seen only on ultrasound does not count as decompensation, so she is still compensated, with CSPH and high-risk varices. Carvedilol decreases the '
      + 'portal inflow and the intrahepatic resistance. The portal pressure falls, and the risk of a first variceal bleed and of decompensation falls with it. The '
      + 'higher the HVPG before cure, the more likely CSPH is to persist after it. '
      + '¶ As with the first patient, the values that follow are calculated without carvedilol. Source: Brujats and Villanueva 2024.',
  },
  high2: {
    title: 'Persistence of CSPH two years after cure',
    line: 'Her LSM of {lsm} is in the indeterminate zone and is not sufficient alone. The HVPG is {hvpg} ({fact:csph.hvpg|pill}), so CSPH persists and she '
      + 'continues carvedilol.',
    notes: 'When the HVPG starts well above {fact:hvpg.below-10-mmhg}, a partial fall leaves it above this value. CSPH therefore often persists after cure, and the '
      + 'risk of decompensation persists with it. HCC surveillance {fact:afp.every-6-months} continues.',
  },
  'high2-plane': {
    title: 'LSM and platelet count of the second patient',
    line: 'The trail of her values runs from before the cure to two years later and ends in the indeterminate zone. Her HVPG is still {hvpg} '
      + '({fact:hvpg.ormore-10-mmhg} or more), so carvedilol is continued.',
    notes: 'The plane describes untreated disease, and her trail ends in its indeterminate zone. The stiffness and the platelet count therefore cannot settle whether '
      + 'CSPH persists, and the measured HVPG does.',
  },
  masld: {
    title: 'Weight loss and liver stiffness in MASLD',
    line: 'A 12% weight loss over a year lowers her LSM from the indeterminate zone to {lsm} and raises her platelets to {plt}. These values now rule CSPH out.',
    notes: 'In obesity the LSM often overestimates the portal pressure, so at a BMI of 30 or more an LSM {fact:lsm.rulein} no longer rules CSPH in. Baveno VIII '
      + 'then uses ANTICIPATE-NASH, which adds the BMI, and calls CSPH present at a probability of {fact:anticipate.ormore-75-pct} or more. The rule-out '
      + 'thresholds, an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}, hold whatever the etiology. ¶ When the excess weight is lost, the '
      + 'cause of the liver injury is reduced, and fibrosis can regress. In MASLD-related cACLD, Baveno VIII links a weight loss of {fact:share.ge-10-pct} with a '
      + 'fall in LSM of {fact:lsmfall.ge-30-pct}. A confirmed change of {fact:lsmfall.ge-30-pct} goes with a meaningful change in the risk of liver-related '
      + 'events, particularly when the LSM crosses {fact:lsm.crosses-15-kpa}. ¶ Diet and exercise are the first treatment. GLP-1-based therapies can be used for '
      + 'their approved indications, obesity included. Bariatric surgery suits selected patients without CSPH, and patients with CSPH only at expert centers. ¶ '
      + 'In the figure her body weight falls from 100% to 88%, spread evenly over the year, and the fibrosis regresses in step. The LSM is calculated from the '
      + 'fibrosis alone, without the effect of steatosis. Source: Baveno VIII 2.9, 2.13; Zhou 2026.',
  },
  alcohol: {
    title: 'Abstinence in alcohol-associated cirrhosis',
    line: 'After a year of abstinence, his HVPG has fallen to {hvpg} and his LSM to {lsm}. A relapse to drinking would raise the HVPG again.',
    notes: 'Abstinence is the etiologic treatment in alcohol-associated cirrhosis. The HVPG falls within months of the last drink. The alcohol-related '
      + 'inflammation resolves early, and much of the early fall in LSM reflects this, so the LSM is best interpreted after some months of abstinence. ¶ Support '
      + 'to maintain abstinence is part of the treatment. The choice of counseling and pharmacotherapy rests with an addiction specialist, because neither '
      + 'guideline cited here names a drug. Carvedilol is continued while CSPH persists, and HCC surveillance {fact:afp.every-6-months} continues for life. In '
      + 'this patient the fibrosis regresses evenly over the year, with no relapses.',
  },
  allpatients: {
    title: 'HVPG of the four patients over two years',
    line: 'Two years after cure, the woman who started at {hvpg@high} is still {fact:csph.hvpg|pill}. After one year of abstinence, the man with alcohol-associated '
      + 'cirrhosis is at {hvpg@alcohol}, on the CSPH line.',
    notes: 'The figure shows the HVPG of the four patients over two years against the CSPH line. The 1 and 2 year values stand on the lines, and the legend gives the '
      + 'HVPG, the LSM and the platelet count before treatment, at 1 year and at 2 years, with the highest pressure first. '
      + '¶ The MASLD and alcohol patients were followed for one year in the sections above. Their second year assumes that fibrosis regresses at the same pace as in '
      + 'the first. Real patients vary far more, and the pressure can stop falling. The patient who starts highest continues carvedilol.',
  },
  relation: {
    title: 'Persistence of CSPH after cure',
    line: 'Cure lowered the HVPG of the first patient from {hvpg@before} to {hvpg@year2} ({fact:gradient.lt-10-mmhg|pill}). The second patient started at {hvpg@high} '
      + 'and is at {hvpg} two years later, still {fact:csph.hvpg|pill}.',
    notes: 'The figure relates the LSM on the x-axis to the HVPG and the platelet count on the y-axis. It follows one liver at degrees of fibrosis from mild to '
      + 'severe cirrhosis, with each point at steady state after a year. When the cause is cured the fibrosis regresses, and the patient moves down this line. '
      + 'The fibrosis of the second patient regresses less over the two years. ¶ The dashed lines mark 10 on both axes, which are the HVPG and LSM cut-offs that '
      + 'Baveno VIII gives for a recompensated patient. These two patients never decompensated, so the resolution of CSPH is judged by the HVPG off carvedilol. '
      + 'How far the HVPG must fall to prevent decompensation is not yet established (earlier Baveno consensus, which Baveno VIII keeps). ¶ Real recoveries vary '
      + 'far more than these points. The MASLD patient is not included, because at a BMI of 30 or more the LSM overestimates the portal pressure and the line '
      + 'does not describe her. Source: Baveno VIII 1.16, 7.16, 7.19, Fig. 2.',
  },
  summary: {
    title: 'Summary of treating the cause',
    notes: 'Curing hepatitis C, suppressing hepatitis B, stopping alcohol or losing weight is the most effective long-term treatment of portal hypertension. The '
      + 'pressure falls over years, because it depends on the regression of fibrosis. Patients whose CSPH persists keep their beta-blocker.',
  },
  'summary-2': {
    title: 'Weight loss and abstinence',
    notes: 'Hepatitis B behaves like hepatitis C here. Entecavir or tenofovir, taken long term, suppresses the virus, and the LSM and the HVPG fall over years. The HCC '
      + 'risk falls but does not disappear. HCC surveillance continues after any cure in a patient who had cirrhosis.',
  },
};
