// Same pressure, different kidney: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const KIDNEY: Readonly<Record<string, LearnerFields>> = {
  two: {
    title: 'Schistosomiasis and cirrhosis at a similar portal pressure',
    line: 'With his diuretics held, the man with cirrhosis has a portal vein pressure of {pv}, a urine sodium of only {una} and a renin of {renin}. He is compared '
      + 'with the man with schistosomiasis.',
    notes: 'In schistosomiasis the portal venules are obstructed upstream of the sinusoids. The portal vein pressure is high, but the pressure inside the liver stays '
      + 'near normal. The kidneys of this man excrete the sodium that he eats, less the amount that leaves by other routes, and he forms no ascites. '
      + '¶ In cirrhosis the resistance lies in the sinusoids themselves, so the pressure is high in the sinusoids and in the portal vein. The kidneys retain sodium, '
      + 'in this patient from the day his diuretics stop. '
      + '¶ In these two men the renal sodium excretion depends on the sinusoidal gradient, which is the pressure that an HVPG measures, and on the filling of the '
      + 'arteries. The next two sections describe the studies that separated the two pressures. The “Inside the lobule: the site of each disease” talk shows where '
      + 'each lesion lies.',
  },
  dogs: {
    title: 'Intrahepatic pressure and sodium retention in dogs with cirrhosis',
    line: 'On 35 mEq of sodium a day, dogs with the same cirrhosis remained in sodium balance while a side-to-side shunt kept the pressure inside the liver normal. '
      + 'The two whose shunt closed retained sodium and formed ascites.',
    notes: 'The two types of portacaval shunt have different effects on the liver. An end-to-side shunt lowers the portal vein pressure but leaves the outflow of the '
      + 'liver blocked. Earlier work had shown that dogs with the same cirrhosis and this shunt still retained sodium before ascites formed. A side-to-side shunt '
      + 'also allows the liver to drain backward through the portal vein, so the sinusoids are decompressed. '
      + '¶ The sodium intake of nine dogs was then raised to 85 mEq a day. Eight remained in balance, and one retained sodium and formed ascites. The dogs were also '
      + 'given a mineralocorticoid, which increases the renal reabsorption of sodium. The dogs that formed ascites had a narrowed shunt or a gradient left across '
      + 'it, and the dogs that escaped this effect had a widely patent shunt, although both were equally cirrhotic. '
      + '¶ The authors concluded that normalizing the pressure inside the liver removes the early renal sodium retention. They attributed the retention neither to '
      + 'portal venous hypertension nor to the ascites itself. Source: Unikowsky 1983; Garbuzenko and Arefyev 2019.',
  },
  jalan: {
    title: 'Renal blood flow during occlusion of a TIPS',
    line: 'When the shunt was occluded, the portal pressure rose and the renal blood flow fell by almost half. The blood pressure, the right atrial pressure and the '
      + 'hormones measured did not change.',
    notes: 'The cardiac output fell too, by much less. Nothing that Jalan and colleagues measured in the systemic circulation accounted for the fall in renal blood '
      + 'flow. For this reason they proposed a hepatorenal reflex, which is a signal from the liver to the renal circulation. The study did not directly measure a '
      + 'neural signal, so the reflex remains the investigators’ proposed explanation. '
      + '¶ If such a reflex operates, the kidneys retain sodium when the sinusoidal gradient rises. This would explain the difference between the man with cirrhosis '
      + 'and the man with schistosomiasis. Source: Jalan 1997.',
  },
  arteries: {
    title: 'Arterial vasodilation and the MAP in decompensated cirrhosis',
    line: 'His splanchnic and systemic arteries are dilated and underfilled. His heart rate is {hr} and cardiac output {co}. His blood pressure is still {map}, '
      + 'with the MAP in parentheses, because the cardiac output is high.',
    notes: 'The baroreceptors in the carotid arteries and the aortic arch detect the underfilling, and the renin–angiotensin–aldosterone system, the sympathetic '
      + 'nervous system and vasopressin are activated. The kidneys retain sodium and water. In this patient the renin is raised, and the urine sodium falls as soon '
      + 'as the diuretics stop. At a late stage compensatory renal vasoconstriction contributes to hepatorenal syndrome-acute kidney injury (HRS-AKI). '
      + '¶ A nonselective beta-blocker can lower a blood pressure that is already low. Baveno VIII therefore reduces or stops the drug at a systolic '
      + '{fact:carvedilol.hold.sbp} or a mean arterial pressure (MAP) {fact:carvedilol.hold.map}, or with HRS-AKI, and the decisions in the sections that follow '
      + 'depend on this blood pressure. Source: AASLD 2024, introduction and Figure 2; Baveno VIII 4.6; Badura 2023.',
  },
  pressure: {
    title: 'Abdominal perfusion pressure',
    line: 'The abdominal perfusion pressure (APP) is calculated by subtracting the intra-abdominal pressure (IAP) from the MAP.',
    notes: 'The APP drives blood through the kidneys and the other abdominal organs. The definition comes from the World Society of the Abdominal Compartment '
      + 'Syndrome (WSACS). In critically ill adults a normal IAP is about 5 to 7 mmHg, which reduces the APP only slightly. Tense ascites raises the IAP and '
      + 'lowers the APP, and paracentesis raises the APP again. Source: WSACS consensus, PMID 23673399.',
  },
  'pressure-2': {
    title: 'Abdominal perfusion pressure and renal function',
    line: 'At a blood pressure of {map} and an IAP of {iap}, the abdominal perfusion pressure (APP) is {rpp}.',
    caveat: 'The APP is a pressure and does not measure kidney function. No guideline gives it a normal range.',
    notes: 'The APP also differs from the renal perfusion pressure, which is the renal artery pressure minus the renal vein pressure. The WSACS consensus made no '
      + 'recommendation on an APP-directed resuscitation target. The Baveno VIII thresholds for the beta-blocker apply to the blood pressure itself. The decisions '
      + 'that follow therefore depend on the blood pressure and the creatinine, and the APP is given only here. No creatinine is given for this patient, and the '
      + 'pressures alone do not show whether a kidney is injured or recovering. Source: WSACS consensus, PMID 23673399; Baveno VIII 4.6.',
  },
  tense: {
    title: 'Tense ascites after four months without diuretics',
    line: 'Later he stops his diuretics. After four months {asc} of ascites has accumulated, and the IAP has risen from {iap@pressure} to {iap}, with his MAP at '
      + '{map}. His urine sodium, {una@two} the day after he stopped, is back to {una}.',
    notes: 'The IAP rises with the volume of ascites, and it rises more steeply once the ascites is tense. The MAP hardly changes, so the APP falls because the '
      + 'IAP rises. Tense ascites also compresses the renal veins and reduces the urine output. When the IAP was raised to 20 mmHg by external compression in '
      + 'humans, the renal vein pressure increased from 5.8 to 18.3 mmHg and the urine flow fell by half. ¶ In the first days without diuretics the kidneys '
      + 'excrete less sodium than he eats. The retained sodium and water refill the circulation, and the renin falls, although it stays raised. The retained '
      + 'sodium then collects in the ascites, and the urine sodium increases until it again equals the intake. At this steady state even a kidney that is '
      + 'signaled to retain sodium excretes what is eaten, and the ascites remains. The serum albumin falls over the four months, as the “Ascites: why it forms '
      + 'and how it is treated” talk explains. Source: Lee 2015.',
  },
  tap: {
    title: 'Large-volume paracentesis with albumin',
    line: 'Large-volume paracentesis (LVP) drains the ascites to {asc}, and the IAP falls to {iap}. Albumin is given with it, and his blood pressure stays close to '
      + 'its earlier value, {map} from {map@tense}.',
    notes: 'The IAP has returned to its resting level. The MAP changes little with the paracentesis, so the APP rises as the IAP falls. '
      + '¶ Without albumin, LVP can lower the effective arterial blood volume further and cause AKI. Infused albumin raises the serum albumin, and its oncotic '
      + 'pressure draws water into the vessels and expands the plasma volume. Source: AASLD 2021; EASL 2018; Heybe and Mehta 2024.',
  },
  carv: {
    title: 'Carvedilol and the blood pressure',
    line: 'Carvedilol’s α1 blockade lowers his MAP to {map:mean}.',
    notes: 'All nonselective beta-blockers (NSBBs) decrease the cardiac output. Carvedilol also blocks the α1 receptors through which norepinephrine constricts the '
      + 'arteries, and the vessels dilate. In this patient the fall in pressure is small, and the MAP stays above the Baveno VIII threshold. In a patient with a '
      + 'lower baseline MAP, or with hemorrhage or infection, the same fall can take the MAP below that threshold. Source: Baveno VIII 4.4, 4.6, 4.7; Qaqish 2024; '
      + 'Sauerbruch 2023.',
  },
  'carv-2': {
    title: 'Dose reduction and discontinuation of carvedilol',
    line: 'The dose is reduced or the drug is stopped if the systolic stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or with HRS-AKI.',
    notes: 'AASLD 2024 adds that a low systolic pressure may attenuate the survival benefit of an NSBB, possibly by lowering the renal perfusion and raising the risk '
      + 'of HRS-AKI. It suggests a switch to propranolol or nadolol for a patient whose blood pressure is low on low-dose carvedilol. Carvedilol is otherwise the '
      + 'preferred NSBB. The “Carvedilol, from the first visit to stopping” talk explains when to reduce, stop and restart it. Source: Baveno VIII 4.4, 4.6, 4.7.',
  },
  terli: {
    title: 'Terlipressin with albumin in HRS-AKI',
    line: 'Terlipressin with albumin is considered for HRS-AKI, preferably as a continuous infusion from {2 to 3 mg/24 h}. His blood pressure rises to {map}.',
    notes: 'Terlipressin is a vasopressin analog that constricts the splanchnic and systemic arteries. Blood moves from the splanchnic circulation back into the '
      + 'systemic circulation, and the MAP rises. The albumin expands the circulating volume. As the arteries are filled again, the activity of the '
      + 'renin–angiotensin–aldosterone and sympathetic nervous systems, which constrict the renal vessels, decreases. Carvedilol is held during the infusion, so his '
      + 'heart rate is slightly higher than it was on carvedilol. The blood pressure alone does not show whether the renal function recovers. '
      + '¶ The Baveno VIII recommendation for terlipressin with albumin is LoE 1, strong, and the infusion is preferred to reduce adverse events. Norepinephrine is '
      + 'the alternative when terlipressin is unavailable, contraindicated or not tolerated (LoE 1, strong). AASLD 2021 gives norepinephrine as a continuous '
      + 'infusion starting at 0.5 mg/h, up to 3 mg/h, usually in an intensive care unit. '
      + '¶ The US label gives terlipressin by bolus and not by infusion. The dose is {fact:terlipressin.label.dose} by slow IV injection '
      + '{fact:terlipressin.label.every} on days 1 to 3. On day 4 the same dose is continued if the creatinine has fallen by {fact:terlipressin.label.continue}, and '
      + '{fact:terlipressin.label.raise} is considered if it has fallen by less. The drug is stopped if the creatinine is at or above baseline, and the limit is 14 '
      + 'days. It is not started while the oxygen saturation is {fact:terlipressin.label.spo2}, or with ongoing coronary, peripheral or mesenteric ischemia. The '
      + 'infusion is off label in the US. Source: Baveno VIII 6.18 to 6.20; AASLD 2021; Liu 2025.',
  },
  staging: {
    title: 'Renal assessment before a TIPS',
    line: 'Before a TIPS for recurrent or refractory ascites, renal function is assessed in every patient, and chronic kidney disease is staged by eGFR. None of '
      + 'the pressures described here can replace this assessment.',
    notes: 'Renal function is assessed first because baseline renal dysfunction predicts a worse course after a TIPS. Baveno VIII recommends this assessment for '
      + 'risk stratification (LoE 2, strong). ¶ The shunt itself raises the venous return and the cardiac output. In patients with refractory ascites, a month '
      + 'after a TIPS the urinary sodium excretion had risen and renin, aldosterone and norepinephrine had fallen, with the arterial pressure unchanged (Quiroga '
      + '1995). The response of a given patient’s kidneys and heart cannot be predicted from the pressures. Source: Baveno VIII 6.9.',
  },
  summary: {
    title: 'Summary of the effects on the MAP and the IAP',
    line: 'When the diuretics are stopped, ascites accumulates until the urine sodium matches the diet again. Paracentesis lowers the IAP. Carvedilol lowers the MAP, '
      + 'and terlipressin with albumin raises it.',
    notes: 'A raised sinusoidal pressure may signal the kidneys to retain sodium, as the hepatorenal reflex proposes. Vasodilation of the splanchnic arteries keeps the '
      + 'MAP low, and for this reason a vasoconstrictor helps. Carvedilol lowers the MAP further. It is reduced or stopped when the blood pressure is below the '
      + 'Baveno VIII thresholds or HRS-AKI develops, and it is restarted once these have resolved. Norepinephrine is the alternative to terlipressin. Chronic kidney '
      + 'disease is staged by eGFR before a TIPS, because no pressure in the table measures renal function.',
  },
};
