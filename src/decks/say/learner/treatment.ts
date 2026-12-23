// Lowering portal pressure: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TREATMENT: Readonly<Record<string, LearnerFields>> = {
  target: {
    title: 'A patient with decompensated cirrhosis',
    line: 'In this patient the HVPG is {hvpg}, with large varices and ascites. Treatment lowers the portal inflow or the intrahepatic resistance, or it carries portal '
      + 'blood around the liver.',
    notes: 'The portal pressure depends on two quantities, the flow of blood into the portal vein and the resistance to that flow (portal pressure = flow × '
      + 'resistance). In cirrhosis both are increased. Fibrous tissue and regenerative nodules obliterate vessels and account for about 70% of the increase in '
      + 'hepatic resistance. The remaining 30% is caused by the contraction of activated hepatic stellate cells and vascular smooth muscle, and this part can change '
      + 'with a drug. Dilation of the splanchnic arterioles increases the inflow. '
      + '¶ The hepatic venous pressure gradient (HVPG) is the wedged minus the free hepatic venous pressure. It reflects the part of the portal pressure that is '
      + 'produced in the sinusoids. '
      + '¶ Nonselective beta-blockers (NSBBs) and the vasoactive drugs used in variceal bleeding reduce the portal inflow. Carvedilol also lowers the intrahepatic '
      + 'resistance, and a transjugular intrahepatic portosystemic shunt (TIPS) bypasses it. Treating the cause, by alcohol abstinence or antiviral therapy, lowers '
      + 'the resistance over months to years. Endoscopic variceal ligation (EVL) treats the varix and leaves the portal pressure unchanged. '
      + '¶ The effect of an NSBB is judged by the HVPG. Before any bleed, a fall of 10% or more or an HVPG of 12 mmHg or less counts as a response, a criterion that '
      + 'Baveno VIII carries forward from earlier consensus. After a bleed the fall has to reach {fact:nsbb.response.secondary}. Source: Baveno VIII; Feu 1995; '
      + 'Gunarathne 2020.',
  },
  prop: {
    title: 'Propranolol at a starting dose',
    line: 'At a starting dose, β1 blockade lowers the cardiac output, and β2 blockade leaves splanchnic α-adrenergic vasoconstriction unopposed. The portal inflow '
      + 'falls to {pvFlow}, and the HVPG falls from {hvpg@target} to {hvpg}.',
    notes: 'The β1 receptors of the heart increase the heart rate and the cardiac output when they are stimulated. When propranolol blocks them, the cardiac output '
      + 'falls, and less blood reaches the intestine and the spleen. The β2 receptors of the splanchnic arterioles cause vasodilation. When these are blocked as '
      + 'well, the arterioles constrict, and the flow into the portal vein decreases further. The portal pressure falls because the inflow falls. At this starting '
      + 'dose the heart rate falls to about 73 bpm, and the mesenteric and portal veins become narrower as they carry less blood. '
      + '¶ Propranolol (or nadolol) is titrated to a resting heart rate of 55 to 60 bpm, keeping systolic blood pressure {fact:pressure.gt-90-mmhg}. It prevents a '
      + 'first variceal bleed from large varices and, with EVL, rebleeding. In refractory ascites with hypotension or hepatorenal syndrome with acute kidney injury '
      + '(HRS-AKI), the dose is reduced or stopped. '
      + '¶ About a third to a half of patients achieve a protective fall in the HVPG. In this patient the percent fall is measured from the untreated state, and the '
      + 'rule for a patient who has never bled applies. Source: Avram 2025; Yoon 2021.',
  },
  'prop-2': {
    title: 'Definition of a response',
    line: 'For this patient a response is a fall of 10% or more or an HVPG of 12 mmHg or less.',
  },
  carv: {
    title: 'Carvedilol in the same patient',
    line: 'Carvedilol’s α1 blockade is thought to lower the sinusoidal tone. The HVPG falls further, from {hvpg@target} to {hvpg}, and the blood pressure to {map}. '
      + 'The dose is reduced or stopped if systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, or with HRS-AKI.',
    notes: 'Carvedilol blocks the β1 and β2 receptors, and the portal inflow falls as it does with propranolol. It also blocks the α1 receptors. In cirrhosis the '
      + 'activated hepatic stellate cells around the sinusoids are contractile, and when they relax, the intrahepatic resistance decreases. Because both the inflow '
      + 'and the resistance fall, carvedilol lowers the HVPG more than propranolol does, and it achieves a protective fall in about half of propranolol '
      + 'nonresponders. '
      + '¶ Blockade of the α1 receptors also lowers the arterial pressure. For this reason the blood pressure is monitored, especially in patients with ascites, and '
      + 'the two drugs are compared here by the change in arterial pressure together with the change in HVPG. The dose of carvedilol is 6.25 to '
      + '{fact:carvedilol.dose-12p5-mgday}. '
      + '¶ Baveno VIII recommends a nonselective beta-blocker, preferably carvedilol, in compensated cirrhosis with clinically significant portal hypertension '
      + '(CSPH), to prevent decompensation. In the PREDESCI trial, 201 patients with compensated cirrhosis and CSPH took a beta-blocker or placebo. The beta-blocker '
      + 'was propranolol, or carvedilol according to their HVPG response to propranolol. Decompensation or death occurred in 16% with a beta-blocker and in 27% with '
      + 'placebo (hazard ratio 0.51), mostly because fewer patients developed ascites. Source: Baveno VIII 3.15; Villanueva, Lancet 2019; Yoon 2021.',
  },
  'carv-2': {
    title: 'Response to carvedilol',
    line: 'The response to carvedilol is judged by the same rule as the response to propranolol.',
  },
  'carv-sin': {
    title: 'Carvedilol and propranolol in the sinusoid',
    line: 'Carvedilol’s α1 blockade may also relax sinusoidal stellate cells, so the HVPG falls further than with propranolol.',
    notes: 'In trials carvedilol lowers the HVPG by about 2 mmHg more than propranolol. In this patient the difference between the two drugs widens as the sinusoidal '
      + 'resistance grows, from under {fact:pressure.under-1-mmhg} in mild cirrhosis to about 2 mmHg in advanced disease. '
      + '¶ Baveno VIII also keeps carvedilol as a choice when ascites and varices are present. If it was held for a low blood pressure or for HRS-AKI, it is '
      + 'restarted once these resolve. Source: Baveno VIII 3.15, 4.6.',
  },
  oct: {
    title: 'Octreotide in an acute variceal bleed',
    line: 'In acute variceal bleeding, octreotide, a somatostatin analog, blocks vasodilator peptides, and the splanchnic inflow falls to {pvFlow}. Its effect on the '
      + 'portal pressure is modest and partly transient.',
    notes: 'Glucagon is one of the peptides that dilate the splanchnic arterioles. When octreotide inhibits its effect, the arterioles constrict, less blood '
      + 'enters the portal vein, and the vein becomes narrower. The fall in portal pressure is shorter-lived than with terlipressin, in line with HVPG studies of '
      + 'somatostatin analogs (Escorsell 2001, Baik 2005). ¶ Octreotide is started as soon as variceal bleeding is suspected, with a {fact:octreotide.dose-50-ug} '
      + 'bolus followed by 25 to 50 µg/h, and it is continued for 2 to 5 days. Terlipressin and somatostatin are alternatives. The “Resuscitating an acute '
      + 'variceal bleed” talk explains the full sequence of management. Source: Escorsell 2001; Baik 2005; Wesley 2025.',
  },
  terli: {
    title: 'Terlipressin in HRS-AKI',
    line: 'Terlipressin, a vasopressin analog, constricts the splanchnic arterioles, and the portal inflow falls to {pvFlow}. In HRS-AKI it is given with albumin, and '
      + 'the abdominal perfusion pressure (APP) rises to {rpp}.',
    notes: 'Terlipressin acts mainly on the V1a receptors of vascular smooth muscle in the splanchnic arterioles. When these arterioles constrict, less blood flows '
      + 'into the mesenteric and portal veins, and the veins become narrower. The portal pressure falls more than with octreotide. Blood is redistributed from the '
      + 'splanchnic to the systemic circulation, and the mean arterial pressure rises. '
      + '¶ The APP is the mean arterial pressure minus the intra-abdominal pressure (APP = MAP − IAP). It has no normal range, and it is not a measure of renal '
      + 'function. '
      + '¶ In HRS-AKI Baveno VIII advises terlipressin with albumin. Terlipressin is preferably given as a continuous infusion, starting at '
      + '{fact:terlipressin.dose-2-to-3-mg} in 24 hours, because this causes fewer adverse events than boluses. The US label gives boluses of '
      + '{fact:terlipressin.label.dose} {fact:terlipressin.label.every}, for at most 14 days. Norepinephrine is the alternative where terlipressin is unavailable or '
      + 'not tolerated. '
      + '¶ The blood that returns from the splanchnic circulation and the infused albumin can overload the circulation. For this reason terlipressin is avoided with '
      + 'hypoxia or volume overload, because of the risk of respiratory failure. Ischemia is another risk of the vasoconstriction. Terlipressin also has a weaker '
      + 'effect on the V2 receptors of the kidney, which retain water, and serum sodium is monitored for hyponatremia. '
      + '¶ Terlipressin is also a first-line vasoactive drug for acute variceal bleeding. The dose is {fact:terlipressin.dose-2-mg} IV '
      + '{fact:interval.every-4-to-6-hours} for the first {fact:interval.range-24-to-48-hours}, then {fact:drug.dose-1-mg} {fact:interval.every-4-to-6-hours}. In '
      + 'the US it is labeled only for hepatorenal syndrome, so octreotide is the usual drug for a bleed there. Source: Baveno VIII 5.9, 6.18, 6.19, 6.20; AASLD '
      + '2024; Liu 2025.',
  },
  'terli-2': {
    title: 'Terlipressin in a variceal bleed',
    line: 'In an acute variceal bleed, terlipressin is given for the bleed itself, and albumin is not part of that regimen.',
    caveat: 'The figure holds terlipressin at its full effect. The hemodynamic measurements on which this effect is based cover only the first hours after a dose.',
  },
  vs: {
    title: 'TIPS compared with drug therapy',
    line: 'Drugs lower the gradient by a few mmHg. A TIPS lowers the gradient, measured across the stent as the portosystemic gradient (PSG), to {ppg}, but it diverts '
      + 'portal blood away from the liver.',
    notes: 'The figure shows the same patient with a TIPS in place of the drugs. In this patient propranolol lowers the HVPG from {hvpg@target} to {hvpg@prop} and '
      + 'carvedilol lowers it to {hvpg@carv}, close to what they do in patients. '
      + '¶ The “TIPS: indication to follow-up” talk explains the stent and its complications, and the “Doppler ultrasound of TIPS” talk explains the flow through '
      + 'it.',
  },
  flowres: {
    title: 'Flow, resistance and gradient with each treatment',
    line: 'Each ring is the patient before treatment, and each dot is the patient on treatment. Drugs that reduce the inflow move the dot to the left. A TIPS moves it '
      + 'down to a line of lower resistance.',
    notes: 'The portal flow is on the x-axis and the gradient is on the y-axis. The gradient is the portal pressure gradient (PPG), or the PSG once a stent is in. By '
      + 'Ohm’s law the gradient is equal to the flow multiplied by the resistance, so every line from the origin is one resistance, in mmHg per L/min. This is the '
      + 'resistance of the whole portal circuit (gradient ÷ flow), which includes more than the intrahepatic resistance. '
      + '¶ Propranolol, octreotide and terlipressin reduce the inflow. The pressure falls less than the flow does, and the dot therefore ends on a steeper line. '
      + 'Carvedilol lowers the inflow about as much as propranolol, and it also ends on a steeper line. Its dot is the lowest of the drugs, but its α1 effect on the '
      + 'intrahepatic resistance does not appear as a lower line in this figure. '
      + '¶ Terlipressin lowers the inflow most, and the mean arterial pressure rises with it. The size of its effect here is the peak from small studies, and a '
      + 'larger 2-hour cohort measured a much smaller fall, so only the direction should be read from it. With octreotide, tolerance develops quickly. A bolus acts '
      + 'for minutes, and the dot is back at the ring within a quarter of an hour. '
      + '¶ A TIPS is a channel from the portal vein to a hepatic vein, and the blood in it does not pass through the sinusoids. The flow rises and the pressure '
      + 'falls, and the dot lands on a much lower line. All the values are calculated for this one patient and are not trial results.',
    caveat: 'The value for terlipressin is its peak effect, and the value for octreotide is its effect in the first minutes. Neither shows the effect over hours.',
  },
  lad: {
    title: 'Pressure profile with each treatment',
    line: 'Each profile follows the pressure from the gut to the right atrium during one treatment, and the red blocks mark where the pressure falls. The drugs lower '
      + 'the gut side by a few mmHg. Only the TIPS changes how far the pressure falls across the liver.',
    notes: 'The first profile is the untreated patient, and each of the others is compared with it. The largest fall in every profile is the red block across the '
      + 'sinusoids. The drugs leave this block close to where it was, and the whole profile shifts down on the gut side because less blood enters the portal vein. '
      + 'When a TIPS is open, the portal vein pressure falls toward the hepatic vein pressure, and the block becomes shorter.',
    caveat: '',
  },
  ranked: {
    title: 'Fall in the gradient with each treatment',
    line: 'The ring is the patient before treatment, and the dot is the patient on treatment. A TIPS lowers the gradient most, and each drug lowers it by about a '
      + 'fifth or less.',
    notes: 'Each row is one treatment given alone to the same decompensated patient, with the largest effect at the top and a scale that starts at zero. A TIPS '
      + 'lowers the gradient by more than half. The value for terlipressin is its effect after {fact:terlipressin.dose-2-mg}.',
    caveat: '',
  },
  schisto: {
    title: 'Beta-blockers in a patient with schistosomiasis',
    line: 'The resistance lies in fibrosed portal venules, upstream of the sinusoids that carvedilol’s α1 effect relaxes. The portal vein pressure falls, mainly '
      + 'because the inflow falls, to {pv}. Carvedilol lowers it a little more than propranolol does, because it also lowers the blood pressure.',
    notes: 'Schistosome eggs lodge in the small portal venules, and granulomas form around them and heal as periportal fibrosis. The resistance to portal flow '
      + 'rises at this point, and the pressure rises in the portal vein upstream of it. The sinusoids are spared. The wedged hepatic venous pressure (WHVP) '
      + 'therefore reflects a near-normal sinusoidal pressure, and the HVPG underestimates the portal pressure. Porto-sinusoidal vascular disorder (PSVD) gives '
      + 'the same presinusoidal picture without the parasite. ¶ The HVPG falls a little more on carvedilol because the sinusoidal tone falls. In presinusoidal '
      + 'disease the HVPG never reflected the portal pressure, so this fall does not protect the varices. Of the drugs, only those that reduce the inflow can '
      + 'lower the portal pressure in this patient. ¶ Most trials in non-cirrhotic portal hypertension used propranolol. In hepatosplenic schistosomiasis, a '
      + 'randomized trial (61 patients) and a retrospective study (57) found no difference in rebleeding between carvedilol and propranolol, and neither measured '
      + 'the portal pressure. For vascular liver disease Baveno VIII finds the evidence insufficient to prefer carvedilol over other beta-blockers, and it finds '
      + 'no evidence to favor banding over a beta-blocker for primary prophylaxis. ¶ In practice carvedilol is preferred in cirrhosis with CSPH. In PSVD either '
      + 'an NSBB or EVL is acceptable, with no beta-blocker preferred. Source: Baveno VIII 3.15, 4.6, 8.8, 8.9; Shaker 2014.',
  },
  relation: {
    title: 'Response to both drugs across the range of fibrosis',
    line: 'The dashed diagonal is no change. In the first patient, with MASH cirrhosis, carvedilol lowers the HVPG from {hvpg} to {hvpg@carv}, and propranolol lowers '
      + 'it only to {hvpg@prop}. Both are a response, and the response to carvedilol is larger.',
    notes: 'Each point is the same liver at a different degree of fibrosis. The HVPG before a drug is on the x-axis, and the HVPG on the drug is on the y-axis. The '
      + 'green zone is a response by the rule before a bleed. The points for carvedilol lie below the points for propranolol at every degree of fibrosis, because '
      + 'carvedilol also lowers the sinusoidal tone. '
      + '¶ In this example the HVPG falls to some degree at every stage of fibrosis. In practice about half of patients do not respond to propranolol, although β1 '
      + 'blockade slows the heart in them too. For this reason the fall in the HVPG is the measure of response, and the heart rate is not. Real responses vary far '
      + 'more than this single patient suggests. Source: Baveno VIII; Feu, Lancet 1995, PMID 7564785.',
  },
  summary: {
    title: 'Effect of each treatment on the gradient',
    line: 'Each treatment was given alone to the same patient. Drugs lower the gradient modestly, and a TIPS bypasses the resistance. Where the resistance is '
      + 'presinusoidal, carvedilol adds little.',
    notes: 'Propranolol, octreotide and terlipressin reduce the portal inflow, and carvedilol reduces the intrahepatic resistance too. EVL eradicates the '
      + 'varices, but the portal pressure remains high. A TIPS lowers the gradient most and resolves the ascites, at the cost of hepatic portal perfusion and a '
      + 'risk of hepatic encephalopathy. ¶ In practice the treatments are combined. After a bleed an NSBB is given with EVL. In acute variceal bleeding '
      + 'octreotide or terlipressin is given with EVL and, for high-risk patients, a preemptive TIPS. The arterial pressure in the table is the reading to follow '
      + 'on a beta-blocker, because the dose depends on it. ¶ In schistosomiasis the HVPG underestimates the portal pressure, because the WHVP reflects the '
      + 'sinusoids, and the fibrosis lies upstream of them. The table has no column for the varix, because a varix shrinks over weeks after the pressure falls, '
      + 'and a value read days after a drug was started would show this delay.',
  },
};
