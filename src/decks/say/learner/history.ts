// How we learned portal hypertension: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const HISTORY: Readonly<Record<string, LearnerFields>> = {
  lebrec: {
    title: 'Propranolol after a variceal bleed',
    line: 'One month after his bleed, on propranolol, his heart rate is {hr} and his HVPG is {hvpg}.',
    notes: 'The blood that enters the portal vein depends on the cardiac output and on the tone of the splanchnic arterioles. Propranolol blocks the β1 receptors of '
      + 'the heart, so the heart rate and the cardiac output decrease. It also blocks the β2 receptors that dilate the splanchnic arterioles. The alpha-adrenergic '
      + 'tone is then unopposed, and these arterioles constrict. Less blood flows into the portal system, and the portal pressure falls. '
      + '¶ In this trial the dose of propranolol was set to reduce the heart rate by 25%, and no portal pressure target was used. The pressure targets come from the '
      + 'next three papers. Source: Lebrec, N Engl J Med 1981; Brujats and Villanueva 2024.',
  },
  'garcia-tsao': {
    title: 'HVPG in 93 patients with alcohol-associated cirrhosis',
    line: 'This man’s HVPG is {hvpg}, which is above the threshold, as it was in all 49 patients who had bled.',
    notes: 'A varix ruptures when the stress in its wall exceeds the strength of the wall. The stress rises with the pressure inside the varix, and this pressure rises '
      + 'with the portal pressure. In this study the HVPG was compared with the presence of varices, their size and a history of variceal bleeding. '
      + '¶ The threshold comes from a single examination of each patient, made before any trial aimed for it. Six of the 15 patients without varices had an HVPG '
      + 'under {fact:gradient.under-12-mmhg}. The mean HVPG was much the same with small and large varices. Source: Garcia-Tsao, Hepatology 1985; Boregowda 2019.',
  },
  groszmann: {
    title: 'HVPG on propranolol and the first variceal bleed',
    line: 'On propranolol, his HVPG falls to {hvpg}, which is below the threshold.',
    notes: 'This is the same man, now on propranolol. When the portal pressure falls, the pressure inside the varices falls with it, and the stress in their walls '
      + 'decreases. This trial measured the HVPG repeatedly on treatment and recorded the first variceal bleed. It confirmed the threshold of 1985 as a treatment '
      + 'target. '
      + '¶ On propranolol the HVPG fell from 18.1 to 15.7 mmHg at 3 months. Today a response in primary prophylaxis is a fall of 10% or more or an HVPG of 12 mmHg '
      + 'or less. After a bleed the target is stricter, and it was set by the study in the next section. Source: Groszmann, Gastroenterology 1990; Boregowda 2019.',
  },
  feu: {
    title: 'HVPG response after a variceal bleed',
    line: 'After his bleed, 3 months of propranolol lower his HVPG to {hvpg}.',
    notes: 'This is another man, who has had a variceal bleed. His HVPG was also measured before the drug was started, and the fall is well short of 20%. In the study, '
      + 'none of the 8 patients who reached 12 mmHg or less rebled. '
      + '¶ The primary prophylaxis response ({fact:nsbb.response.primary}) should not be carried over to patients who have bled. After a bleed, a response is a fall '
      + 'of 20% or more or an HVPG of 12 mmHg or less. Source: Feu, Lancet 1995.',
  },
  richter: {
    title: 'The first shunts held open by a stent',
    line: 'A transjugular intrahepatic portosystemic shunt (TIPS) is made through the jugular vein. It runs from a hepatic vein through the liver into a portal vein '
      + 'branch, and a metal stent holds the tract open.',
    notes: 'In cirrhosis the portal blood must pass through a liver of high resistance. The shunt gives this blood a path of low resistance to the hepatic vein, and '
      + 'the portal pressure falls. '
      + '¶ The procedure was described before the stent. Rösch, Hanafee and Snow published experimental work on this route in Radiology in 1969 and in the American '
      + 'Journal of Surgery in 1971. In 1982 Colapinto and colleagues followed with a Grüntzig balloon catheter (CMAJ), which was placed in the channel between the '
      + 'hepatic and portal veins. Palmaz, whose stent was used later in larger series, is among the authors of this paper. Source: Richter, Radiology 1990; '
      + 'Garbuzenko 2024.',
  },
  rossle: {
    title: 'The bare stent shunt in 100 consecutive patients',
    line: 'An 8 mm stent lowers his portosystemic gradient (PSG) to {ppg}, and {shunt} of the blood bypasses the liver.',
    notes: 'The stents were Palmaz stents of metallic mesh, expanded to 8 to 12 mm. Bile from injured bile ducts can leak through a bare mesh into the lumen, and '
      + 'tissue then grows over the inner surface of the stent. This is called pseudointimal hyperplasia. The intima of the hepatic vein can also thicken. Both '
      + 'narrow the lumen, the resistance of the shunt increases, and the portal pressure rises again. '
      + '¶ In this series there were 21 stenoses and 10 occlusions, and 10 of those 31 patients rebled. All of the shunts were reopened by dilation, thrombolysis or '
      + 'another stent. Source: Rössle, N Engl J Med 1994; Garbuzenko 2024.',
  },
  bureau: {
    title: 'Covered and bare stents',
    line: 'One month later, his bare stent has narrowed. The gradient has risen to {ppg}, which is over 12 mmHg, and less blood flows through the shunt ({shunt}). The '
      + 'trial counted this as dysfunction.',
    notes: 'This is the same patient, with the bare stent narrowed inside. Before this trial, dysfunction occurred in about half of shunts at one year. The covered '
      + 'stent has a layer of polytetrafluoroethylene, through which very little bile passes. The bile does not reach the lumen, tissue does not grow into it, and '
      + 'the shunt remains open longer. '
      + '¶ The actuarial rate of hepatic encephalopathy (HE) at one year was 21% with covered stents and 41% with bare stents. Survival at one year was 71% and 60%. '
      + 'Neither difference was significant. Source: Bureau, Gastroenterology 2004; Saltini 2023.',
  },
  'early-tips': {
    title: 'TIPS in the first 72 hours',
    line: 'With a covered stent placed in the first days after his bleed, his gradient is {ppg}.',
    notes: 'This trial was published twenty years after the first stent shunt, and it examined the timing of the TIPS. Patients were randomized in the first 24 hours '
      + 'after admission, and the stent was placed in the 72 hours after that. '
      + '¶ In the drug and banding arm, seven patients needed a TIPS after treatment failure, and four of them died. The trial called this a rescue TIPS, and Baveno '
      + 'VIII now calls it a salvage TIPS. The current recommendation is Baveno VIII 5.31. Source: García-Pagán, N Engl J Med 2010; Baveno VIII 5.31.',
  },
  'gines-1987': {
    title: 'Paracentesis or diuretics for tense ascites',
    line: 'After 4 months without diuretics, he has {asc} of ascites.',
    notes: 'Diuretics clear ascites through the kidneys. They increase the excretion of sodium and water, and the ascites is reabsorbed into the blood, but the '
      + 'peritoneum can reabsorb only a limited volume each day. Paracentesis removes the fluid directly. '
      + '¶ The trial asked whether paracentesis could replace diuretics for tense ascites. Every paracentesis in that arm was given with albumin, so its results do '
      + 'not apply to paracentesis alone. For this reason the next paper asked whether the albumin was needed. Source: Ginès, Gastroenterology 1987; Garbuzenko and '
      + 'Arefyev 2019; KASL 2018.',
  },
  'gines-1988': {
    title: 'Albumin with large-volume paracentesis',
    line: 'Paracentesis removes 6 L and leaves {asc}.',
    notes: 'This is the same patient after paracentesis. When a large volume is removed, the splanchnic vasodilation worsens, and the effective arterial blood volume '
      + 'falls over the following days. The kidneys respond by retaining sodium and water. Albumin holds water in the circulation by its oncotic pressure, so the '
      + 'arterial filling is better maintained. '
      + '¶ In the investigators’ multivariate analysis, renal impairment or hyponatremia after the first paracentesis, together with other complications in that '
      + 'admission, predicted death. Survival was similar in the two arms. Today’s dose is set per liter removed. The “Albumin: when to give it” talk explains the '
      + 'dose. Source: Ginès, Gastroenterology 1988; Kulkarni 2020.',
  },
  sort: {
    title: 'Albumin with cefotaxime in SBP',
    line: 'Albumin expands his plasma volume, and his MAP is {map}.',
    notes: 'In spontaneous bacterial peritonitis (SBP) the infection releases cytokines and nitric oxide, and the arterial vasodilation of cirrhosis becomes more '
      + 'severe. The arterial circulation is underfilled, and the renal perfusion falls. Albumin expands the plasma volume, and the activation of the '
      + 'renin–angiotensin–aldosterone system decreases. '
      + '¶ The infection resolved in 94% and 98% of the two arms, so the benefit of albumin was not in clearing the infection. Death at 3 months was 41% without '
      + 'albumin and 22% with it. The patient shown here has no infection, and his readings show only the effect of albumin on the circulation. The “Albumin: when '
      + 'to give it” talk gives the dose in SBP. Source: Sort, N Engl J Med 1999; Heybe and Mehta 2024.',
  },
  summary: {
    title: 'Summary of the papers',
    line: 'The table gives the pressures that each paper concerned. The papers counted bleeding, stent narrowing, renal impairment and death.',
    notes: 'Each row is one of the papers above. The 1985 study asked whether portal pressure could identify patients at risk of bleeding, and none of the 49 who had '
      + 'bled had an HVPG below the threshold it found. The propranolol studies that followed asked whether lowering the HVPG prevented a first bleed or a further '
      + 'one. In them no patient who reached that threshold had a bleed. '
      + '¶ The stent lowered the gradient directly, and the later stent studies asked whether the lower gradient persisted. With the bare stent the shunt often '
      + 'narrowed and the gradient rose, and the covered stent was tested against that problem. The albumin papers concerned renal function and the serum sodium, '
      + 'which this table does not show.',
  },
};
