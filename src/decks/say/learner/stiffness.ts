// Stiffness, platelets and the first visit: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const STIFFNESS: Readonly<Record<string, LearnerFields>> = {
  measure: {
    title: 'Measurement of liver stiffness',
    line: 'Vibration-controlled transient elastography (VCTE) times a shear wave through the right lobe. The wave travels faster in a stiffer liver. A liver stiffness '
      + 'measurement (LSM) {fact:lsm.range-7-to-8-kpa} rules out compensated advanced chronic liver disease (cACLD).',
    notes: 'VCTE (FibroScan) sends a mechanical vibration into the liver, and the vibration travels through the tissue as a shear wave. The stiffness is estimated from '
      + 'the velocity of the wave and is reported in kPa. A normal liver measures {fact:stiffness.range-4-to-6-kpa}. The LSM is the median of 10 valid measurements, '
      + 'with an IQR/median ratio {fact:iqr.lt-30-pct}. '
      + '¶ Fibrosis is one cause of increased stiffness. Inflammation and venous congestion also contribute. '
      + '¶ Obesity, narrow intercostal spaces and ascites cause failed or unreliable measurements, and the XL probe helps in obesity. Shear-wave elastography on a '
      + 'conventional ultrasound system gives similar values with its own cut-offs. Source: De Silva 2026.',
  },
  fibrosis: {
    title: 'Liver stiffness and the severity of disease',
    line: 'The LSM is {lsm}, with an HVPG of {hvpg}. The rule of 5 for LSM, {fact:lsm.rule-of-5}, grades the risk, and each step up is a higher risk of decompensation '
      + 'and death.',
    notes: 'In Baveno VIII the relative risks rise step by step with each higher LSM band, independently of the cause of the liver disease (LoE 1 for the prognostic '
      + 'information, LoE 2 for the rule of 5). An LSM {fact:lsm.lt-10-kpa} makes cACLD unlikely, but only in the absence of other clinical signs. An LSM of '
      + '{fact:lsm.range-10-to-15-kpa} suggests cACLD, and {fact:lsm.gt-15-kpa} makes it highly likely. '
      + '¶ The LSM also rises with hepatic inflammation (a hepatitis flare, alcohol), cholestasis and congestion, so a high value is read in its clinical context. '
      + '¶ In patients the stiffness correlates with the HVPG up to about 12 mmHg and only loosely above it. In the figure the stiffness is calculated from the '
      + 'pressures in the liver, so its relation to the HVPG is tighter than in patients. Source: Baveno VIII 1.8.',
  },
  'fibrosis-lobule': {
    title: 'Distribution of fibrosis in the lobule',
    line: 'Collagen collects in the space of Disse and in septa between the portal tracts and the central veins, and the sinusoids narrow. The LSM is {lsm}, and the '
      + 'HVPG is {hvpg}.',
    notes: 'As the fibrosis increases, the septa thicken and the liver becomes stiffer. Regenerative nodules also compress the sinusoids. This structural narrowing '
      + 'accounts for most of the raised sinusoidal resistance in cirrhosis, and the HVPG therefore rises together with the LSM. '
      + '¶ The stiffness also depends on inflammation and venous congestion. A lower LSM at follow-up can reflect improvement in any of these processes, and it does '
      + 'not by itself show that the fibrosis has regressed.',
  },
  spleen: {
    title: 'Spleen size and platelet count in portal hypertension',
    line: 'The thin outline is a normal spleen. Her spleen measures {spleen} and sequesters platelets, which have fallen to {plt}.',
    notes: 'The splenic vein drains into the portal vein. When the portal pressure rises, the spleen becomes congested, its tissue proliferates and it enlarges. A '
      + 'normal spleen sequesters about a third of the circulating platelets, and an enlarged one up to about 90%. The liver also produces less thrombopoietin, the '
      + 'hormone that stimulates platelet production, and this adds to the thrombocytopenia. '
      + '¶ A falling platelet count is often the first laboratory sign of portal hypertension. A spleen length >12 to 13 cm and platelets <150K support the '
      + 'diagnosis. Source: Møller 2025; Wu 2026.',
  },
  ssm: {
    title: 'Spleen stiffness',
    line: 'Her spleen stiffness (SSM), measured with the 100 Hz probe, is {ssm}.',
    notes: 'The spleen has a capsule, and it stiffens as the red pulp is distended with blood. Months of congestion add red-pulp hyperplasia and fibrosis, which keep '
      + 'the SSM high after the pressure falls. A normal spleen measures about 17 kPa, and her SSM falls in the indeterminate zone between the two cut-offs. '
      + '¶ Above an HVPG of about 10 mmHg, the SSM follows the gradient more closely than the LSM does. It is also high in prehepatic and presinusoidal disease, '
      + 'where the LSM is low. In this patient the SSM would fall within days of a TIPS, unlike the LSM, and it falls on a beta-blocker. AASLD 2024 gives neither '
      + 'LSM nor SSM a role in monitoring the HVPG. '
      + '¶ Baveno VIII says that the SSM may improve the classification of CSPH. The rule-in holds in cACLD of any etiology. The cut-off that spares screening '
      + 'endoscopy applies to a patient who cannot take a nonselective beta-blocker (NSBB). In recompensated cirrhosis, an LSM {fact:lsm.lt-15-kpa} with an SSM '
      + '{fact:ssm.lt-25-kpa} may rule CSPH out. NICER combines LSM and SSM with the platelet count and the BMI. '
      + '¶ Older cut-offs, <21 and {fact:stiffness.gt-50-kpa}, came from the 50 Hz probe in viral hepatitis and do not apply to the 100 Hz probe. Source: Baveno '
      + 'VIII 1.13, 1.14, 1.16c, 1.19, 7.19b; Wu 2026.',
  },
  'ssm-2': {
    title: 'Spleen stiffness cut-offs',
    line: 'An SSM {fact:ssm.rulein|pill} rules CSPH in. In a patient off an NSBB, an SSM {fact:ssm.spare|pill} spares screening EGD.',
  },
  rules: {
    title: 'Assessment at the first visit',
    line: 'Baveno VIII uses LSM and platelets to place a patient in one of three zones, CSPH ruled out, ruled in or indeterminate, and is moving toward predicting '
      + 'decompensation itself.',
    notes: 'The first visit needs a fasting VCTE and a CBC, and the rules apply to cACLD. After a meal the portal blood flow increases and the liver becomes stiffer, '
      + 'and the LSM takes {fact:interval.atleast-3-hours} to settle. A hepatitis flare raises it too, so the LSM is repeated once the ALT improves. '
      + '¶ The {fact:stiffness.cutoff-25-kpa} rule-in holds for viral and alcohol-associated disease and for MASLD with {fact:lsm.rulein.bmi}. The indeterminate '
      + 'zone can be resolved by a validated model, ANTICIPATE (ANTICIPATE-NASH at a BMI of 30 or more), or by an SSM {fact:ssm.rulein}. An indeterminate result can '
      + 'also be repeated {fact:endoscopy.in-12-months}. A patient who cannot take an NSBB has screening endoscopy unless the LSM is {fact:lsm.lt-20-kpa} with '
      + 'platelets {fact:lsm.ruleout.platelets}, or the SSM is {fact:ssm.spare}. '
      + '¶ Baveno VIII shifts the aim from estimating the probability of CSPH to predicting decompensation as the direct endpoint. The main prognostic indicators '
      + 'are CSPH, liver function and the cause (LoE 2, new). Source: Baveno VIII 1.15, 1.16, 1.18, 1.19; Berzigotti 2013.',
  },
  path: {
    title: 'First-visit algorithm in a patient with MASH cirrhosis',
    line: 'Her LSM is {lsm} and her platelet count is {plt}. Neither Baveno VIII rule applies, so she is indeterminate until ANTICIPATE, NICER or a spleen stiffness '
      + 'measurement decides. The highlighted branches are her path.',
    notes: 'The figure shows Baveno VIII Fig. 1, for a patient with suspected cACLD. An LSM {fact:lsm.lt-10-kpa} rules cACLD out, and testing is repeated according to '
      + 'the etiology. An LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} rules CSPH out. At an LSM {fact:lsm.rulein}, when the rule-in applies, '
      + 'carvedilol is started. All other patients are in the indeterminate zone, where an ANTICIPATE or NICER probability {fact:anticipate.rulein} rules CSPH in. '
      + '¶ Her LSM lies between these two limits, and she is in the indeterminate zone, as is the patient in case 3. Her ANTICIPATE probability is given with the '
      + 'case, and her SSM of {ssm} does not rule CSPH in. As fibrosis advances, her LSM would cross 10, 15 and 25 kPa. The figure here uses the SSM cut-off of '
      + 'statement 1.16c, {fact:ssm.rulein}. Baveno VIII Fig. 1 prints {fact:ssm.ge-55-kpa}. '
      + '¶ US guidance differs. AASLD 2024 uses another rule of five with the same two measurements. CSPH is presumed at an LSM {fact:lsm.rulein} regardless of the '
      + 'platelet count, at {fact:lsm.range-20-to-24p9-kpa} with platelets <150K, or at {fact:lsm.range-15-to-19p9-kpa} with platelets <110K, and it is excluded at '
      + 'an LSM {fact:lsm.lt-15-kpa} with platelets {fact:lsm.ruleout.platelets}. A patient exactly at this last limit is ruled out by Baveno VIII and is not ruled '
      + 'out by AASLD. Baveno VIII leaves the second and third of the presumed groups indeterminate. All other combinations are indeterminate under AASLD, and SSM '
      + 'or the HVPG can decide. '
      + '¶ AASLD advises caution with its rule in MASLD with obesity, an ALT >3 times the upper limit of normal, and primary sclerosing cholangitis with a dominant '
      + 'stricture, where it is less well calibrated. Source: Baveno VIII 1.3, 1.14 to 1.17, 1.19; AASLD 2024 statement 7.',
  },
  a1: {
    line: 'The LSM is {lsm} and the platelet count is {plt}. He meets the rule-out, an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}. He needs no '
      + 'carvedilol and no screening endoscopy, and LSM and platelets are repeated {fact:endoscopy.in-12-months}.',
    notes: 'Of patients who meet this rule-out, {fact:csphmissed.lt-10-pct} have CSPH. Without CSPH an NSBB is not used to prevent decompensation. Screening endoscopy '
      + 'is spared because the LSM is also {fact:lsm.lt-20-kpa} with that platelet count, and his SSM, {ssm}, is well under the 40 kPa that spares it. '
      + '¶ An LSM of {fact:lsm.range-10-to-15-kpa} still suggests cACLD, so he stays in follow-up, and the hepatitis C is treated. Source: Baveno VIII 1.9, 1.15, '
      + '1.19.',
  },
  a2: {
    line: 'The LSM is {lsm} and meets the {fact:lsm.rulein|pill} rule, so CSPH is ruled in without HVPG measurement. She starts carvedilol, and on carvedilol she '
      + 'needs no screening endoscopy.',
    notes: 'The rule-in applies because her cirrhosis is alcohol-associated. Baveno VIII then recommends an NSBB, preferably carvedilol, to prevent decompensation. Her '
      + 'SSM, {ssm}, is also {fact:ssm.rulein}, which alone establishes CSPH with the 100 Hz probe. '
      + '¶ Screening endoscopy is omitted because its findings would not change the treatment. Continued abstinence remains the most effective treatment of the '
      + 'cause. Source: Baveno VIII 1.16, 1.16c, 3.15, 3.18.',
  },
  a3: {
    line: 'The LSM is {lsm} and the platelet count is {plt}. Neither Baveno VIII rule applies, so he is in the indeterminate zone.',
    notes: 'Between 15 and 25 kPa, or with platelets <150K, Baveno VIII does not decide on LSM alone. He is not obese, so ANTICIPATE can be used, and it estimates the '
      + 'probability of CSPH from the LSM and the platelet count. His SSM, {ssm}, lies between the two spleen cut-offs. It is too high to spare endoscopy '
      + '({fact:ssm.spare}) and too low to establish CSPH ({fact:ssm.rulein}). Splenomegaly fits portal hypertension but does not establish it. '
      + '¶ He therefore remains indeterminate under Baveno VIII, which prefers re-evaluation at 12 months (a weak recommendation). Screening endoscopy is reserved '
      + 'for a patient who cannot take an NSBB and is not spared it by the LSM ({fact:lsm.lt-20-kpa} with platelets {fact:lsm.ruleout.platelets}) or the SSM. '
      + '¶ His LSM and platelet count meet the AASLD 2024 rule for presumed CSPH, described above. An NSBB, preferably carvedilol, is then to be considered, and a '
      + 'patient who takes one needs no screening endoscopy. His HVPG of {hvpg} is consistent with the AASLD reading. Most centers do not need HVPG measurement for '
      + 'this decision. Source: Baveno VIII 1.16, 1.16c, 1.17, 1.19; AASLD 2024 statements 7, 12, 14.',
  },
  a4: {
    line: 'The LSM is {lsm}, but the {fact:stiffness.cutoff-25-kpa} rule needs {fact:lsm.rulein.bmi}, so at a BMI of 36 his LSM leaves him indeterminate. '
      + 'ANTICIPATE-NASH, which includes the BMI, or an SSM {fact:ssm.rulein} ({ssm}) decides.',
    notes: 'His LSM is nearly as high as in case 2, and for this reason the etiology and the BMI are checked before the zones are applied. At the same LSM the '
      + 'probability of CSPH is lower in an obese patient than in a patient without obesity. ANTICIPATE-NASH corrects for this, because it is built on LSM, platelet '
      + 'count and BMI. '
      + '¶ The BMI limit applies to the LSM only. With the 100 Hz probe the SSM rule-in holds at any BMI (1.16c), so his SSM by itself establishes CSPH. If either '
      + 'test establishes CSPH, carvedilol is started, as in case 2. Source: Baveno VIII 1.14, 1.16; Madir 2024.',
  },
  a5: {
    line: 'The LSM is {lsm}, yet the spleen is {spleen} and the varices are large. A low LSM with portal hypertension points to vascular liver disease, so the zones '
      + 'do not apply.',
    notes: 'The LSM and platelet rules were derived in cACLD, and it is first decided whether they apply to the patient. The threshold for a low LSM is '
      + '{fact:lsm.lt-10-kpa}. The vascular liver diseases include porto-sinusoidal vascular disorder and schistosomiasis. '
      + '¶ In schistosomiasis the resistance lies in the portal venules, upstream of the sinusoids. The liver parenchyma is preserved, and the LSM stays low. The '
      + 'portal vein and the splenic vein are upstream of the resistance, so the spleen is exposed to the high pressure and his SSM, {ssm}, is high '
      + '({fact:ssm.rulein}). His HVPG is low because the wedged hepatic venous pressure (WHVP) reflects the sinusoidal pressure. Portal venous Doppler and imaging '
      + 'come next. Source: Baveno VIII 1.6; Tamarozzi 2021.',
  },
  heart: {
    title: 'Liver stiffness in heart failure',
    line: 'An LSM {fact:lsm.gt-25-kpa} can occur in decompensated heart failure and may fall within days of diuresis. The jugular venous pressure is assessed and an '
      + 'echocardiogram is obtained before cirrhosis is diagnosed.',
    notes: 'In right heart failure the right atrial pressure (RAP) is high, and this pressure is transmitted back to the liver. It distends the hepatic veins and the '
      + 'sinusoids with blood, and the LSM rises. The wedged and free hepatic venous pressures (WHVP and FHVP) rise together, so the HVPG, which is the difference '
      + 'between them, is normal. When diuresis lowers the venous pressure, the congestion decreases and the LSM falls. '
      + '¶ Hepatic venous outflow obstruction, as in Budd–Chiari syndrome, has the same effect. Source: Rinaldi 2023.',
  },
  reliable: {
    title: 'Reliability of an LSM',
    line: 'The LSM is measured fasting, a value {fact:lsm.ge-10-kpa} is repeated or confirmed, and the most recent value is used. In alcohol-associated disease, a '
      + 'confirmed change of {fact:lsmfall.ge-30-pct} is meaningful.',
    notes: 'The fasting rule applies to the diagnosis of cACLD and of CSPH alike. Another validated test for advanced fibrosis can confirm cACLD in place of a repeat '
      + 'LSM. '
      + '¶ Changes in LSM carry prognostic information. The change is judged as a relative one, and it goes with a corresponding change in the risk of liver-related '
      + 'events. Congestion and obesity, discussed above, are the other two sources of error.',
  },
  relation: {
    title: 'LSM, HVPG and platelet count',
    line: 'Along the line, the LSM rises with the HVPG as the platelet count falls. Case 5 lies far off it, with an LSM of {lsm} and platelets of {plt}.',
    notes: 'The lines follow one liver as cirrhosis progresses from none to severe, and each degree is allowed a year to settle. Because the LSM and the platelet count '
      + 'change together with the HVPG in cirrhosis, they can substitute for HVPG measurement at a first visit. Cases 1 and 2 lie on the line. '
      + '¶ Above about 25 kPa the HVPG line flattens. The LSM keeps rising for little more gradient, and it no longer tracks the HVPG closely. Above an HVPG of 10 '
      + 'mmHg the SSM correlates with the HVPG better than the LSM does. '
      + '¶ Case 5 is the ring. His resistance is presinusoidal, and neither line describes him. The LSM is normal or only mildly elevated in PSVD and in chronic '
      + 'portal vein thrombosis. The patient with heart failure has a high LSM with a normal HVPG, from hepatic congestion. Real patients vary far more than the '
      + 'points in this figure. Source: Vizzutti, Hepatology 2007, PMID 17464971; Baveno VIII 1.6, 1.15, 1.16; AASLD 2024 statement 7; EASL 2025.',
  },
};
