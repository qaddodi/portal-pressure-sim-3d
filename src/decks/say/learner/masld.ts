// MASLD and portal hypertension: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const MASLD: Readonly<Record<string, LearnerFields>> = {
  under: {
    title: 'Wedged pressure and portal pressure in MASLD',
    line: 'Her HVPG is {hvpg}, and her PPG is {ppg}. Presinusoidal resistance lies upstream of the sinusoids, so the wedged hepatic venous pressure (WHVP) does not '
      + 'reflect it.',
    notes: 'The HVPG is the WHVP minus the free hepatic venous pressure (FHVP). When the balloon occludes a hepatic vein, the blood behind it stops flowing, and this '
      + 'static column transmits the pressure in the sinusoids to the catheter. In most patients with cirrhosis the resistance lies in the sinusoids, and the wedged '
      + 'pressure is close to the portal pressure. When the portal venules are also narrowed, the blood loses pressure before it enters the sinusoids, and the '
      + 'portal pressure is higher than the wedged pressure. '
      + '¶ Baveno VIII states that in compensated advanced chronic liver disease (cACLD) due to metabolic dysfunction–associated steatotic liver disease (MASLD) the '
      + 'HVPG may underestimate the true portal pressure gradient. One explanation is an added presinusoidal resistance, in the portal venules and in periportal '
      + 'fibrosis. Hepatocytes that are swollen with fat also compress the sinusoids, mostly in the periportal region, and this increases the resistance to the '
      + 'portal blood where it enters the sinusoids. '
      + '¶ The presinusoidal mechanism is not proven. The gap drawn here is larger than usually seen, and in patients it is smaller and variable. The BMI and the '
      + 'diabetes describe the patient but do not enter the calculation of the pressures. Source: Baveno VIII 2.5; Mitten 2023; Madir 2024.',
  },
  parts: {
    title: 'Presinusoidal part of the portal pressure gradient',
    line: 'At the same HVPG, her PPG is higher than in a liver without presinusoidal fibrosis. Her HVPG of {hvpg} omits part of her PPG of {ppg}.',
    notes: 'The figure relates the PPG to the HVPG in two livers, and each line follows one liver across increasing degrees of fibrosis. In the liver of the lower line '
      + 'there is no presinusoidal fibrosis. The sinusoids account for the resistance, and the PPG rises with the HVPG. The upper line is this patient’s liver, with '
      + 'fibrosis in the portal venules and the periportal tissue. This fibrosis adds a pressure drop upstream of the sinusoids, so the PPG increases and the wedged '
      + 'pressure does not. '
      + '¶ The vertical distance between the lines is the share of the PPG that the HVPG misses, and the ring marks this patient. No published value gives the size '
      + 'of this gap. Source: Baveno VIII 2.5.',
  },
  still: {
    title: 'HVPG and the risk of decompensation',
    notes: 'Baveno VIII states both risks. Because the HVPG can underestimate the gradient, the PPG can remain high in milder cirrhosis when the HVPG is just '
      + '{fact:gradient.lt-10-mmhg}. For this reason a patient with such a value still carries some risk of decompensation. '
      + '¶ A PPG above the HVPG means that some resistance lies outside the sinusoids. It does not change the definition of clinically significant portal '
      + 'hypertension (CSPH). An HVPG of {fact:hvpg.ormore-10-mmhg} or more is CSPH whatever the PPG. Source: Baveno VIII 2.5.',
  },
  bmi: {
    title: 'Liver stiffness and platelet count in obesity',
    line: 'Her liver stiffness measurement (LSM) is {lsm}, and her platelet count is {plt}.',
    notes: 'Vibration-controlled transient elastography sends a shear wave through the liver and measures its speed. The wave travels faster through stiffer tissue, '
      + 'and the speed is converted to a stiffness in kPa. The {fact:stiffness.cutoff-25-kpa} rule-in holds for viral, alcohol-associated and nonobese MASLD '
      + 'cirrhosis. '
      + '¶ In MASLD the probability of CSPH at a given LSM is lower in patients with obesity than in patients without it. For this reason, before an LSM cut-off is '
      + 'applied, check that it was validated in patients like this one. A BMI of 36 places her outside the population in which the rule-in was validated, so her '
      + 'platelet count and imaging findings carry more weight. Source: Baveno VIII 1.16; De Silva 2026; Madir 2024.',
  },
  'bmi-2': {
    title: 'Diagnosis of CSPH at a BMI of 30 or more',
    line: 'The {fact:stiffness.cutoff-25-kpa} rule needs {fact:lsm.rulein.bmi}. ANTICIPATE-NASH, which includes the BMI, estimates the probability of CSPH, and ≥75% '
      + 'means CSPH.',
    notes: 'Baveno VIII names two validated models for MASLD with obesity. One is ANTICIPATE-NASH, which is built on the LSM, the platelet count and the BMI, and '
      + 'the other is NICER. The probability is calculated separately, with the BMI. ¶ An LSM of {fact:lsm.range-15-to-25-kpa} is the indeterminate zone. In this '
      + 'zone a validated model or a spleen stiffness measurement (SSM) is used. The splenic vein drains into the portal vein, so when the portal pressure rises, '
      + 'the spleen becomes congested and its stiffness increases. An SSM {fact:ssm.rulein} rules CSPH in. Hers is below that cut-off, so her SSM does not '
      + 'establish CSPH. Source: Baveno VIII 1.16; Wu 2026.',
  },
  surgery: {
    title: 'Portal hypertension and the risk of bariatric surgery',
    line: 'Bariatric surgery adds only a modest risk without CSPH. It needs an expert center with CSPH, and it is generally contraindicated in decompensated '
      + 'cirrhosis.',
    notes: 'In MASLD-related cACLD without CSPH, metabolic and bariatric surgery may also improve the histology and reduce liver-related events. For this reason '
      + 'MASLD-related cACLD is an obesity-associated condition that justifies considering surgery at a lower BMI threshold. Complications are more frequent with '
      + 'CSPH, and the expert center works through a multidisciplinary team. '
      + '¶ The exception in decompensated cirrhosis is a highly specialized setting, such as surgery together with a liver transplant. The team and the center '
      + 'matter here too. '
      + '¶ The figure shows three illustrated patients by portal flow and pressure, each as they stand, and it does not predict the surgical risk. The '
      + 'patients are named for their HVPG, and CSPH is an HVPG of {fact:hvpg.ormore-10-mmhg} or more. Source: Baveno VIII 2.14 to 2.16.',
  },
  drugs: {
    title: 'SGLT2 inhibitors, GLP-1-based therapies and drugs for MASH',
    notes: 'Baveno VIII adds the condition that there is no contraindication. The approved indications are type 2 diabetes and, for the GLP-1 class, obesity as well. '
      + 'Efficacy data from patients without cirrhosis should not be carried over to established cirrhosis. Management therefore rests on lifestyle, the metabolic '
      + 'comorbidities, preventing decompensation and referral for trials. '
      + '¶ In the US, resmetirom (approved March 2024) and semaglutide (approved August 2025) carry an indication for MASH with moderate to advanced fibrosis, F2 to '
      + 'F3. Both labels are written for noncirrhotic liver, so neither covers a patient with cirrhosis. A cirrhosis indication awaits outcome trials, and this '
      + 'status changes quickly. Source: Baveno VIII 2.17, 2.18, 2.19.',
  },
  alcohol: {
    title: 'Alcohol use in MASLD with CSPH',
    notes: 'The hepatocytes oxidize ethanol to acetaldehyde and also produce reactive oxygen species. Both injure the hepatocytes, and the injury activates the '
      + 'stellate cells, which deposit collagen. In a patient with MASLD this injury is added to the injury caused by the steatosis. '
      + '¶ Return to alcohol use, or its continuation, is a major driver of liver-related events in alcohol-associated cACLD, which is the setting of the abstinence '
      + 'statement. For cirrhosis of any cause, the advice to stop is a consensus statement carried over from earlier Baveno meetings. A man with MASH who drinks '
      + 'heavily is therefore advised to stop. The pressures shown reflect his cirrhosis only and do not include an effect of alcohol. Source: Baveno VIII 2.1, 2.2; '
      + 'Akanbi 2026.',
  },
  summary: {
    title: 'Summary of portal hypertension in MASLD',
    notes: 'In the first patient, part of the resistance lies upstream of the sinusoids. The second patient has no CSPH, and his LSM falls from {lsm@start} to '
      + '{lsm@regress}, about a quarter, which is short of the {fact:lsmfall.ge-30-pct} fall that Baveno VIII interprets as possible regression. The BMI, the drugs '
      + 'and the alcohol do not enter the pressures shown.',
  },
};
