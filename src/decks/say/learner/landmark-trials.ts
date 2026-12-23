// Landmark trials, replayed on the model: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const LANDMARK_TRIALS: Readonly<Record<string, LearnerFields>> = {
  predesci: {
    title: 'Patients enrolled in PREDESCI',
    line: 'His HVPG is {hvpg} and his varices are small. PREDESCI randomized patients like him to a beta-blocker or placebo and counted who decompensated or died.',
    notes: 'PREDESCI (Villanueva, Lancet 2019) enrolled 201 patients with compensated cirrhosis and clinically significant portal hypertension (CSPH), without '
      + 'high-risk varices. CSPH is a hepatic venous pressure gradient (HVPG) of {fact:gradient.ge-10-mmhg}. Varices and ascites can develop once the gradient '
      + 'reaches this level. '
      + '¶ Whether a patient qualifies depends on the stage of the disease, on how portal hypertension was established and on the endoscopic findings. This man’s '
      + 'HVPG, the size of his varices and the absence of ascites are given with his case, and his history shows that he has never decompensated. '
      + '¶ The figures in these notes show how a treatment changes pressure and flow in one patient. A trial shows the outcome, which is the number of patients who '
      + 'decompensate, bleed, develop hepatic encephalopathy (HE) or die. The numbers of each trial are given with it. Source: Villanueva, Lancet 2019.',
  },
  'predesci-test': {
    title: 'Choice of the beta-blocker in PREDESCI',
    line: 'A fall of {fact:nsbb.response.primary} on IV propranolol meant propranolol in the trial, and a smaller fall meant carvedilol.',
    notes: 'In PREDESCI the HVPG was measured at baseline and again after IV propranolol. Propranolol lowers the portal inflow, and carvedilol also lowers the '
      + 'intrahepatic resistance. The beta-blocker arm combined the two drugs, so PREDESCI was not a carvedilol-only trial. '
      + '¶ Baveno VIII, in its summary of earlier consensus statements, accepts that same acute fall as identifying a responder. The propranolol effect in the '
      + 'figure is the steady effect in this patient, at three strengths of response. It is not the effect of the acute IV dose.',
  },
  'predesci-arms': {
    title: 'Outcome of beta-blocker treatment in CSPH',
    line: 'On propranolol, chosen by his HVPG fall, his HVPG is {hvpg}, down from {hvpg@predesci}.',
    notes: 'In this patient propranolol lowers the splanchnic inflow, and the portal pressure falls. His pressures cannot show who decompensates, so the outcome is '
      + 'taken from the trial. The composite outcome was decompensation or death. It occurred in 16% on a beta-blocker and in 27% on placebo (hazard ratio 0.51). '
      + 'The hazard ratio for ascites alone was 0.44. '
      + '¶ Baveno VIII recommends nonselective beta-blockers (NSBBs), particularly carvedilol, in compensated cirrhosis with CSPH to prevent decompensation and '
      + 'improve survival. Source: Baveno VIII 3.15; Villanueva, Lancet 2019.',
  },
  'predesci-arms-2': {
    title: 'Effect on decompensation',
    line: 'In PREDESCI, fewer patients on a beta-blocker decompensated, and most of the difference was ascites.',
  },
  groszmann: {
    title: 'Timolol before the development of varices',
    line: 'The HVPG of another patient is {hvpg}, which is portal hypertension but {fact:gradient.lt-10-mmhg|pill}. In the trial, timolol was no better than placebo '
      + 'and added serious adverse events.',
    notes: 'The timolol trial (Groszmann, N Engl J Med 2005) randomized 213 patients with cirrhosis, an HVPG {fact:hvpg.ge-6-mmhg} and no varices to timolol or '
      + 'placebo. Varices formed less often when the baseline HVPG was {fact:gradient.lt-10-mmhg}. '
      + '¶ In this patient the drug lowers the HVPG by about the same share as it would from any starting HVPG. What differs for her is how far her gradient is from '
      + 'the level at which varices and ascites form. Below CSPH there is little for a beta-blocker to prevent. For this reason, and because of the result of '
      + 'PREDESCI, treatment starts at CSPH. Baveno VIII advises that, without CSPH, NSBBs should not be used to prevent decompensation or death. Source: Baveno '
      + 'VIII 3.16; Groszmann, N Engl J Med 2005.',
  },
  bleed: {
    title: 'Red cell transfusion after a variceal bleed',
    line: 'One unit of packed red cells brings his blood pressure to {map}. His portal vein pressure is {pv}. The transfusion trial asked when to give the next unit.',
    notes: 'Plasma and red cells are lost together, so the hemoglobin does not fall at the moment of the bleed. It falls over hours, as interstitial fluid enters the '
      + 'capillaries and the plasma volume is restored. The blood pressure and the heart rate therefore show the early loss better than the hemoglobin does. The '
      + '“Resuscitating an acute variceal bleed” talk explains this course. '
      + '¶ The transfusion trial (Villanueva, N Engl J Med 2013) randomized 921 adults with severe acute upper GI bleeding of any cause, with or without cirrhosis, '
      + 'and excluded massive bleeding. One arm was transfused when the hemoglobin fell below {fact:hemoglobin.below-7-gdl} (restrictive), and the other when it '
      + 'fell below {fact:hemoglobin.below-9-gdl} (liberal). Source: Villanueva, N Engl J Med 2013; Iijima 2013.',
  },
  'transfusion-arms': {
    title: 'Transfusion, portal pressure and survival',
    line: 'Two more units raise his portal vein pressure from {pv@bleed} to {pv}.',
    notes: 'The loss of blood lowers the portal pressure, and this helps the bleeding to stop. Each unit of red cells expands the intravascular volume again while the '
      + 'intrahepatic resistance stays the same, and the portal pressure rises. A higher portal pressure can restart the bleeding. '
      + '¶ In the trial, survival at 6 weeks was higher with the restrictive strategy (95% against 91%), and further bleeding was less common. In cirrhosis the '
      + 'benefit was in Child–Pugh A and B. In Child–Pugh C there was no difference (hazard ratio 1.04). '
      + '¶ Baveno VIII advises transfusing restrictively, to a hemoglobin of {fact:hb.transfuse.target}, individualized to the patient. Source: Baveno VIII 5.4; '
      + 'Villanueva, N Engl J Med 2013; Zanetto 2019.',
    caveat: 'He is Child–Pugh C, the subgroup in which the trial found no survival difference. He illustrates the mechanism, the rise in portal pressure.',
  },
  'transfusion-arms-2': {
    title: 'Portal pressure in the transfusion trial',
    line: 'In the trial, the HVPG rose in the first 5 days only in the liberal arm.',
  },
  'who-tips': {
    title: 'Criteria for a preemptive TIPS',
    line: 'Child–Pugh C qualifies him for a preemptive TIPS. His HVPG of {hvpg} would not. That criterion needs {>=20 mmHg} at the bleed.',
    notes: 'A TIPS is called preemptive when it is placed in a patient at high risk of failing standard therapy. Baveno VIII advises a preemptive covered TIPS within '
      + '{fact:tips.window.max}, ideally within 24, for Child–Pugh C 10–13, Child–Pugh B >7 with active bleeding at endoscopy, or an HVPG ≥20 mmHg at the time of '
      + 'the bleed. '
      + '¶ The first two criteria come from the 2010 preemptive TIPS trial. The third comes from an earlier trial in which the HVPG alone selected the patients. In '
      + 'this patient the HVPG is measured, and the Child–Pugh class comes from his history. Source: Baveno VIII 5.31; Zanetto 2019.',
  },
  earlytips: {
    title: 'Preemptive TIPS after a high-risk bleed',
    line: 'The stent lowers his PPG of {ppg@who-tips} to a portosystemic gradient (PSG) of {ppg}, under the {12 mmHg} post-TIPS target. Shunted blood rises from '
      + '{shunt@who-tips} to {shunt}.',
    notes: 'The early TIPS trial (García-Pagán, N Engl J Med 2010) randomized 63 high-risk patients, Child–Pugh C or B with active bleeding, '
      + '{fact:interval.within-24-hours} of admission. All had received vasoactive drugs and endoscopic therapy. One arm received a covered TIPS within '
      + '{fact:tips.window.max} after randomization, and the other continued drugs with EVL. Rebleeding or failure to control bleeding fell from 14 of 31 to 1 of '
      + '32, and 1-year survival was 86% against 61%. '
      + '¶ The stent carries portal blood past the sinusoids, and they lose portal perfusion. For this reason it is reserved for high-risk patients. AASLD 2024 does '
      + 'not require a beta-blocker once a TIPS brings the PSG {fact:hvpg.lt-12-mmhg} (stated for gastric varices). Source: Baveno VIII 5.31; García-Pagán, N Engl J '
      + 'Med 2010; AASLD 2024.',
  },
  lvtips: {
    title: 'Preemptive TIPS in Child–Pugh B and C',
    line: 'This trial enrolled a wider group than today’s criteria, any Child–Pugh B or C. Transplant-free survival was again better with a preemptive covered TIPS.',
    notes: 'The second preemptive TIPS trial (Lv, Lancet Gastroenterol Hepatol 2019) randomized 132 patients with Child–Pugh B or C cirrhosis and acute variceal '
      + 'bleeding, after vasoactive drugs and endoscopic therapy. For every patient assigned to standard care, two were assigned to a preemptive covered TIPS. The '
      + 'hazard ratio for transplant-free survival was 0.50. The stent and its mechanism are the same as in the 2010 trial. Source: Baveno VIII 5.31; Lv, Lancet '
      + 'Gastroenterol Hepatol 2019.',
  },
  monescillo: {
    title: 'Origin of the HVPG criterion',
    line: 'In this earlier trial the HVPG alone selected who was randomized, at {>=20 mmHg} {fact:interval.within-24-hours} of admission. A preemptive TIPS lowered '
      + 'treatment failure.',
    notes: 'Monescillo (Hepatology 2004) measured the HVPG in 116 patients with acute variceal bleeding treated with sclerotherapy. Of these, 52 qualified and were '
      + 'randomized, 26 to a TIPS {fact:interval.within-24-hours}. Failure rates were 50% in the control arm and 12% in the TIPS arm. '
      + '¶ The stents were uncovered and the control was sclerotherapy, which differs from today’s care. The trial is the origin of the HVPG criterion in Baveno '
      + 'VIII, and it does not test the present treatment. This man’s HVPG, read before his stent, was below that threshold. Source: Baveno VIII 5.31; Monescillo, '
      + 'Hepatology 2004.',
  },
  covered: {
    title: 'Recurrent ascites after paracentesis',
    line: 'Her ascites returns within a week of each LVP. The covered TIPS trial enrolled patients who needed ≥2 LVPs over {fact:interval.ge-3-weeks}.',
    notes: 'Paracentesis drains the ascites, but the portal hypertension that causes it remains, and the ascites forms again. The figure shows her ascites after an '
      + 'LVP, a week without treatment, and then either no stent or a covered TIPS from that day. The curves are calculated for this patient and are not the data of '
      + 'the trial. '
      + '¶ Bureau (Gastroenterology 2017) randomized 62 patients with recurrent ascites in France, 29 to a covered TIPS and 33 to repeated LVP with albumin, and '
      + 'followed them for a year. The primary outcome was transplant-free survival. Source: Bureau, Gastroenterology 2017.',
  },
  'covered-arms': {
    title: 'Covered TIPS in recurrent ascites',
    line: 'The stent lowers her gradient from a PPG of {ppg@covered} to a PSG of {ppg}, and no new ascites accumulates. The volume is now {asc}.',
    notes: 'When the portal pressure falls, less fluid filters through the sinusoids, and the lymphatics can again carry all of it away. '
      + '¶ The trial enrolled a small, selected group with recurrent ascites, and it did not include all patients with refractory ascites. At 1 year, '
      + 'transplant-free survival was 93% after a covered TIPS and 52% with repeated LVP and albumin. The estimated probability of remaining free of encephalopathy '
      + 'was 65% in each group. Encephalopathy was not the primary end point, and equal percentages do not show equal risk. '
      + '¶ Baveno VIII advises that patients with recurrent or refractory ascites should be considered for TIPS. Source: Baveno VIII 6.3; Bureau, Gastroenterology '
      + '2017.',
    caveat: 'All the ascites resolves after the TIPS in this figure. In practice the improvement is often slower or incomplete.',
  },
  rifaximin: {
    title: 'Rifaximin before an elective TIPS',
    line: 'Now {shunt} of the blood bypasses the sinusoids, and her HE risk index rises to {he} (0 to 1, an unvalidated comparison, not a probability of HE). In the '
      + 'trial, rifaximin started 14 days before the TIPS lowered overt HE.',
    notes: 'Ammonia is formed mainly in the intestine, in part by bacteria, and it enters the portal blood. In a healthy liver ammonia is converted to urea as the '
      + 'blood passes through the sinusoids. The stent carries most of the portal blood straight to a hepatic vein, so ammonia and other gut-derived toxins reach '
      + 'the systemic circulation and the brain. Rifaximin is an antibiotic that reduces the ammonia-producing bacteria in the intestine. '
      + '¶ In the trial (Bureau, Ann Intern Med 2021), patients receiving an elective TIPS were given rifaximin {fact:rifaximin.dose-600-mg} twice daily or placebo. '
      + 'Treatment was continued to 168 days after the TIPS. Overt HE {fact:tips.within-168-days} occurred in 34% with rifaximin and in 53% with placebo. '
      + '¶ Baveno VIII advises that rifaximin should be considered to prevent HE in candidates for an elective TIPS. Source: Baveno VIII 6.16; Bureau, Ann Intern '
      + 'Med 2021; Bellafante 2023.',
  },
  forest: {
    title: 'Size of the effects in the trials',
    line: 'Each row is one trial’s ratio and 95% CI, and a ratio <1 favors the treatment. The 2010 preemptive TIPS and covered TIPS trials reported none, so they are '
      + 'not shown.',
    notes: 'The mark is the ratio, the line is its confidence interval, and the upright line is a ratio of 1, which is no difference between the arms. The rows are '
      + 'hazard ratios and an odds ratio, each as the paper reported it. They measure different things, and for this reason they are never pooled into one number. '
      + '¶ The two TIPS trials omitted from the figure reported survival at 1 year, and these results are given with each trial. The timolol and HVPG-guided trials '
      + 'reported no ratio either.',
  },
  summary: {
    title: 'Pressure and flow in the patients, and outcomes in the trials',
    line: 'The patients in the figures show the pressure and flow that each treatment changes. Only the trials show who decompensated, bled, developed HE or died.',
    notes: 'Propranolol lowers the HVPG. Three units of red cells raise the portal vein pressure above the pressure after one unit. A covered TIPS lowers the portal '
      + 'pressure and sends most of the portal blood around the liver. For this reason a TIPS raises the risk of HE, the harm that the rifaximin trial addressed. '
      + '¶ An HVPG response to an NSBB is accepted as a surrogate for the clinical outcome. Before any bleed it is a fall of 10% or more or an HVPG of 12 mmHg or '
      + 'less, a criterion that Baveno VIII carries forward from earlier consensus, and after a bleed it is a fall of 20% or more or an HVPG of 12 mmHg or less (Feu '
      + '1995). Every other outcome in the table is a count of patients over weeks to years. Source: Baveno VIII; Feu 1995.',
  },
  'summary-2': {
    title: 'Covered TIPS and the outcomes of each trial',
    line: 'The patients in the figures show the pressure and flow that each treatment changes. Only the trials show who decompensated, bled, developed HE or died.',
  },
};
