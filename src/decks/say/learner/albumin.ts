// Albumin: when to give it: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const ALBUMIN: Readonly<Record<string, LearnerFields>> = {
  case: {
    title: 'Tense ascites before paracentesis',
    line: 'This man has {asc} of ascites, and it is removed first, by large-volume paracentesis (LVP).',
    notes: 'He stopped his diuretics four months ago. The kidneys continued to retain sodium and water, and the fluid collected in the peritoneal cavity. His '
      + 'serum albumin is a separate reading. The albumin given with the paracentesis is calculated from the liters of ascites removed.',
  },
  tap: {
    title: 'Albumin with a 6 L paracentesis',
    line: 'LVP drains 6 L and leaves {asc}. Above 5 L, albumin is recommended at {fact:albumin.lvp.dose|pill} per liter removed, which is '
      + '{fact:albumin.dose-36-to-48-g} here. His serum albumin ({salb}) is a separate reading and does not set the dose.',
    notes: 'After a large paracentesis the splanchnic vasodilation worsens over the following days, and the effective arterial blood volume falls. The renin rises, and '
      + 'hyponatremia, AKI and an earlier readmission can follow. This is called post-paracentesis circulatory dysfunction. It is defined by the plasma renin on the '
      + 'sixth day (Ginès, Gastroenterology 1996), and its risk may rise above {fact:paracentesis.above-8-l} in one session. The sodium balance and the renin of '
      + 'this patient are given one day after the paracentesis and show only an early trend. '
      + '¶ The ascites reaccumulates at the same rate with or without albumin, because the renal sodium retention sets that rate. Albumin changes the renal response '
      + 'to the paracentesis. The dose given above is expert opinion. Source: AASLD 2021; EASL 2018; Ginès, Gastroenterology 1996, PMID 8831595.',
  },
  gines: {
    title: 'Trial of albumin after paracentesis',
    line: 'Ginès and colleagues randomized patients with tense ascites to repeated paracentesis with or without albumin after each paracentesis.',
    notes: 'Paracentesis cleared the ascites in 50 of 52 patients with albumin and in 48 of 53 without it, and the hospital stay was about 11 days in both groups. '
      + 'Without albumin, the plasma renin activity and aldosterone rose markedly, the blood urea nitrogen rose and the serum sodium fell. With albumin none of '
      + 'these changed significantly. The authors read these changes as activation of the vasoactive systems, which albumin prevents. '
      + '¶ Survival after entry was similar in the two groups. In a multivariate analysis the only independent predictors of death were hyponatremia or renal '
      + 'impairment after the first paracentesis and the complications of the first admission. Source: Ginès, Gastroenterology 1988, PMID 3360270.',
  },
  sort: {
    title: 'Trial of albumin with cefotaxime in SBP',
    line: 'Sort and colleagues randomized patients with spontaneous bacterial peritonitis to cefotaxime with or without albumin.',
    notes: 'In SBP the systemic inflammation dilates the arteries, the effective arterial blood volume decreases, and the kidneys can fail even when the infection is '
      + 'treated. In this trial cefotaxime was dosed by the serum creatinine, and renal impairment was defined as a deterioration that did not reverse during the '
      + 'stay. '
      + '¶ The infection resolved about equally in the two arms (59 of 63 on cefotaxime, 62 of 63 with albumin; P = 0.36). The benefit of albumin was therefore in '
      + 'renal function and in survival. The plasma renin activity was higher on cefotaxime alone, and it was highest in the patients whose kidneys failed. Source: '
      + 'Sort, N Engl J Med 1999, PMID 10432325; Trebicka and Garcia-Tsao 2025.',
  },
  terli: {
    title: 'Terlipressin in HRS-AKI',
    line: 'If he develops HRS-AKI, he is given terlipressin, which constricts the splanchnic arteries. His blood pressure rises to {map}, and the portal pressure '
      + 'falls to {pv}. Baveno VIII pairs it with albumin.',
    notes: 'Constriction of the splanchnic arteries reduces the portal inflow. Terlipressin also constricts the systemic arteries, so the arterial pressure rises. The '
      + 'blood pressure alone does not show whether the renal function recovers. '
      + '¶ The recommendation to pair terlipressin with albumin is LoE 1, strong. Terlipressin is preferably given as a continuous intravenous infusion starting at '
      + '2 to 3 mg/24 h, which causes fewer adverse events than boluses. Norepinephrine is the alternative when terlipressin is unavailable, contraindicated or not '
      + 'tolerated. Baveno VIII gives no albumin dose for this indication, and the AASLD 2021 dose of {fact:albumin.dose-1-gkg} on day 1 and then a daily dose is '
      + 'continued for the duration of therapy. '
      + '¶ In the US the infusion is off label. The labeled dose is {fact:terlipressin.label.dose} as a slow IV bolus {fact:terlipressin.label.every}, reviewed on '
      + 'day 4 against the creatinine, for no more than 14 days. It is not started with an oxygen saturation {fact:terlipressin.label.spo2} or with ongoing '
      + 'ischemia. Source: Baveno VIII 6.18 to 6.20; Liu 2025.',
  },
  'terli-alb': {
    title: 'Albumin with terlipressin',
    notes: 'Albumin expands the circulating volume, and the cardiac output increases, while terlipressin keeps the arteries constricted. Here each infusion is worth '
      + 'about 0.25 g/dL, and it also adds blood volume. The renal response cannot be read from these values. The dose comes from AASLD 2021, because Baveno VIII '
      + 'and AASLD 2024 give none. The 2024 consensus of ADQI and the International Club of Ascites gives 20 to {fact:albumin.dose-40-g} a day, adjusted to the '
      + 'volume status. The patient is watched for pulmonary edema from the albumin. Source: Baveno VIII 6.18.',
  },
  confirm: {
    title: 'CONFIRM trial of terlipressin in HRS-AKI',
    line: 'CONFIRM counted verified reversal of type 1 HRS (now HRS-AKI) in adults given terlipressin or placebo.',
    notes: 'CONFIRM (Wong, N Engl J Med 2021) randomized 300 patients in a 2 to 1 ratio for {fact:interval.upto-14-days}. The syndrome reversed in 32% (63 of 199) with '
      + 'terlipressin and in 17% (17 of 101) with placebo (P = 0.006). The higher rate of reversal did not establish a survival benefit. '
      + '¶ Deaths from respiratory disorders by day 90 were 11% (22 of 199) with terlipressin and 2% (2 of 101) with placebo. The constriction of the splanchnic '
      + 'vessels returns blood to the systemic circulation and increases both the preload and the afterload of the heart, and for this reason oxygenation and volume '
      + 'status are watched. Baveno VIII says that terlipressin and albumin should be considered in HRS-AKI. Source: Baveno VIII 6.18; Liu 2025.',
  },
  ind: {
    title: 'Indications for short-term albumin',
    notes: 'Albumin remains in the blood vessels and holds water there by its oncotic pressure. In decompensated cirrhosis the splanchnic arteries are dilated, and the '
      + 'effective arterial blood volume is low. An infection or a large-volume paracentesis dilates the arteries further. The effective arterial blood volume then '
      + 'falls again, the renal perfusion decreases, and AKI can develop. Albumin is given in these states to restore the volume. '
      + '¶ Baveno VIII and AASLD 2024 give no dose, and the doses given here are from AASLD 2021. For SBP the dose is {fact:albumin.dose-1p5-gkg} on day 1 and '
      + '{fact:albumin.dose-1-gkg} on day 3. In AKI the volume challenge is {fact:albumin.dose-1-gkg} a day for 2 days. At paracentesis 6 to 8 g is given for every '
      + 'liter of ascites removed. With terlipressin in HRS-AKI the dose is {fact:albumin.dose-1-gkg} on day 1 and then a daily dose. Local protocols vary. '
      + '¶ The two days of albumin in AKI are disputed. The 2024 consensus of ADQI and the International Club of Ascites advises against a routine two-day course '
      + 'and judges the response {fact:aki.albumin.reassess}, while Angeli and colleagues (J Hepatol 2025) defend it. Source: AASLD 2021; EASL 2018; Baveno VIII '
      + '6.18; Trebicka and Garcia-Tsao 2025.',
  },
  long: {
    title: 'Long-term albumin for recurrent ascites',
    line: 'Long-term albumin is an option if his ascites keeps recurring and he cannot have a TIPS. On this treatment his serum albumin is {salb}, and the ascites '
      + 'stabilizes at {asc}.',
    notes: 'In this patient the higher serum albumin raises the plasma oncotic pressure, more fluid is reabsorbed from the peritoneal cavity, and the ascites stops '
      + 'increasing. His serum albumin is set at its target from the first day. In patients repeated infusions raise it slowly and by less. '
      + '¶ Baveno VIII says that this treatment may be considered because it can improve the control of ascites and reduce ascites-related complications (LoE 3, a '
      + 'weak recommendation). The same report lists as research questions who benefits, the best albumin level at which to start, and long-term albumin compared '
      + 'with a TIPS. Source: Baveno VIII 6.10, RA4.12, RA4.13.',
  },
  path: {
    title: 'Treatment when a TIPS is not possible',
    notes: 'Long-term albumin also applies to a patient in whom a TIPS is not enough. A patient who is not a transplant candidate may have a home drainage device '
      + 'instead of repeated LVP. The device is a tunneled peritoneal catheter or a low-flow pump. Source: Baveno VIII 6.3 to 6.11.',
  },
  trials: {
    title: 'Trials of albumin: ANSWER, ATTIRE and MACHT',
    notes: 'The reason for giving albumin and the outcome that was measured differ in each of these trials, and both are checked before the results are compared. '
      + '¶ ANSWER (Caraceni, Lancet 2018) randomized 440 patients at 33 hospitals in Italy to standard care with or without albumin, {fact:albumin.dose-40-g} twice '
      + 'weekly for 2 weeks and then {fact:albumin.dose-40-g} weekly. The diuretics were an aldosterone antagonist at {fact:drug.dose-200-mgday} or more and '
      + 'furosemide at {fact:furosemide.dose-25-mgday} or more. Survival at 18 months was 77% with albumin and 66% without it (hazard ratio 0.62). The trial was '
      + 'open label. '
      + '¶ ATTIRE (China et al., N Engl J Med 2021) was an open-label multicenter trial in the United Kingdom. It randomized 777 patients with decompensated '
      + 'cirrhosis and a serum albumin under 30 g/L to daily albumin infusions to a target level or to standard care. A new infection, renal dysfunction or death '
      + 'within days 3 to 15 occurred in 29.7% with albumin and 30.2% with standard care (adjusted odds ratio 0.98). Pulmonary edema or fluid overload occurred in '
      + '23 patients with albumin and 8 with standard care. '
      + '¶ MACHT (Solà, J Hepatol 2018) randomized 196 patients awaiting a transplant, double blind, to midodrine {fact:midodrine.dose-15-to-30-mg} a day plus '
      + 'albumin {fact:albumin.dose-40-g} {fact:interval.every-15-days}, or to placebos, for up to a year. The complications counted were renal failure, '
      + 'hyponatremia, infection, hepatic encephalopathy and gastrointestinal bleeding. Neither these complications (P = 0.402) nor 1-year mortality (P = 0.527) '
      + 'differed significantly. The abstract does not give the results per arm, so the table has no row for this trial. '
      + '¶ Baveno VIII 6.10 is narrower than ANSWER. It applies to recurrent or refractory ascites in a patient who cannot have a TIPS, and the recommendation is '
      + 'weak. It concerns albumin alone and does not cover the MACHT regimen. Baveno VIII has no statement that encourages albumin to a target level in hospital, '
      + 'and its four indications for short-term albumin are unchanged.',
  },
  more: {
    title: 'Repeated infusions and volume overload',
    line: 'Two more albumin infusions leave his blood pressure at {map} and raise the portal pressure to {pv}. Excess volume is harmful, so the dose is set by '
      + 'the indication.',
    notes: 'The blood volume rises with each infusion, and part of the added volume reaches the splanchnic circulation. The portal pressure, which terlipressin had '
      + 'lowered, therefore rises again. This rise is calculated for this patient, and no guideline statement addresses it. '
      + '¶ In patients the harm of excess albumin is mostly volume overload and pulmonary edema, as in ATTIRE. In CONFIRM, respiratory failure was more frequent '
      + 'with terlipressin plus albumin than with placebo plus albumin. Baveno VIII gives no ceiling. The AASLD 2021 dose is based on body weight and does not count '
      + 'infusions. The response also guides the dose at the bedside, and the patient is monitored for volume overload.',
  },
  summary: {
    title: 'Summary of the uses of albumin',
    line: 'Albumin protects the circulation after LVP, may improve ascites control in selected patients who cannot have a TIPS, and is given with terlipressin in '
      + 'HRS-AKI. More volume raises the portal pressure.',
    notes: 'The four short-term indications also include SBP and AKI beyond stage 1A. Long-term albumin is for recurrent or refractory ascites, and it is a weak '
      + 'recommendation. The AASLD 2021 doses are {fact:albumin.lvp.dose} per liter removed at LVP, {fact:albumin.dose-1p5-gkg} and then {fact:albumin.dose-1-gkg} '
      + 'for SBP, and {fact:albumin.dose-1-gkg} and then a daily dose with terlipressin in HRS-AKI. Source: AASLD 2021; EASL 2018; Baveno VIII 6.10, 6.18.',
  },
};
