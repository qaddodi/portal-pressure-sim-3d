// Encephalopathy and shunting: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const ENCEPHALOPATHY: Readonly<Record<string, LearnerFields>> = {
  firstpass: {
    title: 'First-pass clearance of portal blood',
    line: 'In a healthy person, first-pass hepatic clearance removes what the intestine absorbs, and no portal blood bypasses the liver.',
    notes: 'Intestinal bacteria and protein catabolism produce ammonia, which reaches the liver in portal blood. Periportal hepatocytes convert it to urea, and '
      + 'perivenous hepatocytes convert the remainder to glutamine. Blood that bypasses the liver escapes both steps, and its ammonia reaches the brain. The neurons '
      + 'cannot remove ammonia themselves, and the astrocytes convert it to glutamine. '
      + '¶ In the figure, orange is splanchnic venous blood that has not passed through the liver, and teal is blood that has passed through the sinusoids. A '
      + 'collateral, shunt or stent stays orange. The color shows the path of the blood and does not show an ammonia level. '
      + '¶ The encephalopathy risk index is calculated from the fraction of the blood that bypasses the liver, scaled by the severity of cirrhosis. It runs from 0 '
      + 'to 1 and is labeled Low, Moderate or High. It has no clinical validation and is not a calibrated probability of HE. Source: Ott 2024.',
  },
  collat: {
    title: 'Collaterals and covert hepatic encephalopathy',
    notes: 'Cirrhosis raises the resistance of the liver, and the high portal pressure opens collaterals between the portal and the systemic veins. The ammonia in the '
      + 'blood that they carry is not cleared, and hepatic encephalopathy can develop. Its covert form is detectable only on testing, as psychomotor slowing and '
      + 'longer reaction times. '
      + '¶ Covert HE does not count as decompensation, but it predicts overt HE and motor vehicle crashes. A single test, such as animal naming, is enough to detect '
      + 'it, and lactulose treats it. The patient is asked about driving, and a precipitant is sought. Source: Nardelli 2020.',
  },
  grade: {
    title: 'Diagnosis and grading of overt encephalopathy',
    line: 'Overt HE is graded at the bedside with the West Haven criteria. A normal ammonia level argues against HE, but a high one does not confirm it.',
    notes: 'Overt HE is grade 2 or higher. The diagnosis is clinical, and it is made when a patient with cirrhosis has disorientation or asterixis and other causes are '
      + 'excluded. Covert HE includes minimal HE and grade 1. It needs a test, such as the animal naming test, the psychometric hepatic encephalopathy score (PHES) '
      + 'or the EncephalApp Stroop. '
      + '¶ The kidneys also release ammonia into the blood, and the skeletal muscles remove it, so the ammonia level does not depend on the liver alone. A venous '
      + 'ammonia level is not needed to diagnose or grade HE and should not guide treatment. A normal value in a confused patient should prompt a search for another '
      + 'cause. '
      + '¶ Grades 3 and 4 need airway protection and ICU-level monitoring. First-line treatment is lactulose, given orally or by nasogastric tube and titrated to '
      + 'two or three soft bowel movements a day. Source: Ott 2024.',
  },
  trigger: {
    title: 'Precipitants and initial treatment',
    line: 'Clinically apparent confusion in cirrhosis may be overt HE. The precipitant is identified and treated, lactulose is titrated to two or three soft bowel '
      + 'movements a day, and rifaximin is added after a recurrence.',
    notes: 'The precipitants are infection or GI bleeding, constipation or missed lactulose, sedatives or opioids, and hyponatremia, hypokalemia or dehydration. A GI '
      + 'bleed, for example, increases the release of ammonia from the intestine into the portal blood. Treating the precipitant often resolves the episode. '
      + '¶ Bacteria in the colon ferment lactulose, and the pH of the contents falls. The clinical effect of lactulose appears to come from this fall in pH and from '
      + 'a change in the intestinal bacteria. The ACG’s 2026 guideline on hepatic encephalopathy also suggests adding rifaximin to lactulose during the acute '
      + 'episode, a conditional recommendation. '
      + '¶ Baveno VIII reserves reducing the stent diameter or closing a shunt for HE that persists after the precipitants are removed and the drugs given. The '
      + 'order of treatment is the authors’ teaching, because the Baveno VIII statements refer to precipitants without listing them. Source: Baveno VIII 6.16, 6.17; '
      + 'Bloom and Tapper 2023; Ott 2024.',
  },
  prevent: {
    title: 'Prevention of recurrent overt encephalopathy',
    line: 'Sharma and colleagues gave lactulose or placebo to patients who had recovered from overt HE. Bass and colleagues gave rifaximin '
      + '{fact:rifaximin.dose-550-mg} twice daily or placebo to patients in remission after recurrent overt HE, and more than 90% of them also took lactulose.',
    notes: 'The trial by Sharma (Gastroenterology 2009) was open label and ran at one hospital in New Delhi. Of 140 patients included, 125 were analyzed, with a median '
      + 'follow-up of 14 months. Overt HE recurred in 19.6% on lactulose (12 of 61) and 46.8% on placebo (30 of 64; P = 0.001), and deaths did not differ. '
      + '¶ The trial by Bass (N Engl J Med 2010) was double blind and placebo controlled, and 299 patients took rifaximin or placebo for 6 months. Breakthrough '
      + 'overt HE occurred in 22.1% on rifaximin and 45.9% on placebo (hazard ratio 0.42, 95% confidence interval 0.28 to 0.64). Hospitalization for HE occurred in '
      + '13.6% and 22.6% (hazard ratio 0.50). '
      + '¶ The trial by Bass therefore tests rifaximin added to lactulose, and the trial by Sharma tests lactulose alone. The two cannot be compared head to head, '
      + 'because the patients, the follow-up and the blinding differ.',
  },
  srs: {
    title: 'Spontaneous splenorenal shunt and recurrent encephalopathy',
    line: 'The splenic venous flow is now hepatofugal, into the shunt. The liver blood flow is therefore {liver} of normal, and the portal venous flow comes to a '
      + 'standstill ({pvVel}).',
    notes: 'A splenorenal shunt connects the splenic vein directly to the left renal vein. A large shunt lowers the portal pressure, but it diverts splanchnic venous '
      + 'blood directly into the systemic circulation. The ammonia in this blood is not cleared, and in this patient HE recurs although he takes lactulose and '
      + 'rifaximin. '
      + '¶ When HE recurs despite both drugs, a large spontaneous portosystemic shunt is sought on contrast-enhanced CT or MRI. L-ornithine-L-aspartate (LOLA) can '
      + 'also be considered for recurrent or persistent HE (a weak recommendation). '
      + '¶ Slow portal flow is a known risk factor for portal vein thrombosis. Zocco 2009 (J Hepatol 51:682) found that a portal velocity {fact:flow.lt-15-cms} '
      + 'predicted it. Here any velocity {fact:velocity.lt-5-cms} is called stasis. This link is not stated in the Baveno VIII or AASLD guidance. The guidance also '
      + 'does not state that a large spontaneous shunt diverts the flow that keeps the portal vein patent. For this reason only the velocity is given here. Source: '
      + 'Baveno VIII 6.13; Zocco, J Hepatol 2009; Nardelli 2020.',
  },
  plug: {
    title: 'Embolization of the splenorenal shunt',
    line: 'The shunt is catheterized through the left renal vein and occluded. Immediately afterward the portal pressure gradient (PPG) is {ppg}, and the hepatic flow '
      + 'is {liver} of normal.',
    notes: 'The occlusion uses coils, a vascular plug or a sclerosant, placed at the junction of the shunt with the renal vein. The splenic venous blood then flows '
      + 'toward the liver again. The next section gives the state two months later. Source: Baveno VIII 6.12.',
  },
  embolize: {
    title: 'Portal pressure after closure of the shunt',
    line: 'Once the shunt is embolized, portal blood returns to the liver. Ascites or varices can develop. In this patient, two months later, the PPG is {ppg} and '
      + '{asc} of ascites has formed.',
    notes: 'The shunt had carried blood around the resistance of the cirrhotic liver. After the closure this blood must pass through the liver or through the remaining '
      + 'collaterals, and the portal pressure rises. The higher pressure drives more blood through these collaterals, so the risk index is a little above its value '
      + 'just after the plug was placed. Less blood bypasses the liver than before the closure. '
      + '¶ In patients the varices enlarge over weeks to months, and the ascites also accumulates slowly. Some patients then bleed from varices. EGD and abdominal '
      + 'ultrasound follow the embolization, and enlarging varices are treated as in any cirrhosis. '
      + '¶ Embolization is considered for recurrent or persistent HE despite optimal drug treatment, along with a discussion of liver transplantation, particularly '
      + 'when liver function is preserved. Source: Baveno VIII 6.12 (strong).',
  },
  tips: {
    title: 'Stent diameter and encephalopathy after a TIPS',
    line: 'The 8 mm stent lowers the portosystemic gradient (PSG) to {ppg}, under its target ({fact:hvpg.lt-12-mmhg|pill}). The liver blood flow holds at {liver} of '
      + 'normal and is now mostly arterial.',
    notes: 'A TIPS sends portal blood through the stent to the systemic veins, and its ammonia is not cleared by the liver. Overt HE follows a TIPS in about a third of '
      + 'patients. Older age, prior HE and poorer liver function raise the risk. Before the TIPS, the history of overt HE and its treatment are carefully assessed. '
      + 'A prior episode is not an absolute contraindication, and the decision is individualized. '
      + '¶ A wider stent has a lower resistance, so it sends more portal blood around the liver. In this patient the encephalopathy risk index is High at both '
      + 'diameters and rises with the stent diameter. In a randomized trial to prevent variceal rebleeding, 8 mm covered stents led to less spontaneous overt HE '
      + 'than 10 mm stents, with similar rebleeding rates (Wang, PMID 28506905). '
      + '¶ In a trial of 197 patients (Bureau, Ann Intern Med 2021), rifaximin started 14 days before a TIPS lowered the incidence of overt HE '
      + '{fact:tips.within-168-days} from 53% to 34%. Baveno VIII advises considering it before an elective TIPS. In the US rifaximin is available as '
      + '{fact:rifaximin.dose-550-mg}, and this use is off-label. Source: Baveno VIII 6.5, 6.14, 6.15, 6.16.',
  },
  narrow: {
    title: 'Reduction of the stent diameter for persistent encephalopathy',
    line: 'Six weeks later he has grade 2 HE despite lactulose and rifaximin. With a narrower stent the PSG rises toward the level that the TIPS was placed to treat, '
      + 'and the HE risk index (0 to 1, not a chance of HE) falls a little. Less blood bypasses the liver than with the 8 mm stent, but most of it still does.',
    notes: 'When a smaller stent is placed coaxially inside the first one, the resistance of the shunt increases. Less portal blood flows through it, and more enters '
      + 'the sinusoids. The stent can also be occluded. If a large spontaneous shunt is also found, embolizing it is another option. Baveno VIII allows these '
      + 'measures for HE that persists after a TIPS as a weak recommendation (spontaneous shunt embolization, or reduction or occlusion of the TIPS). Source: Baveno '
      + 'VIII 6.17.',
  },
  menu: {
    title: 'Effect of each treatment on the PPG and the shunted blood',
    line: 'The drugs lower the PPG a little, and the liver blood flow falls with it. The stents and shunts lower the PPG further and send portal blood around the '
      + 'liver, and the hepatic artery maintains the liver blood flow.',
    notes: 'When the portal flow to the liver decreases, the hepatic arterioles dilate and the arterial flow increases. The more portal blood bypasses the liver, the '
      + 'more of what the intestine absorbs reaches the brain without first-pass clearance, and this is the link to HE. '
      + '¶ Each dot in the figure is the same patient after one treatment, calculated from his current state, and the ring marks that state. The horizontal axis is '
      + 'the shunted share of the blood. The dot of the 10 mm stent lies lower and further to the right than the dot of the 8 mm stent. For this reason the '
      + 'narrowest stent that controls the indication is chosen. Source: Eipel 2010.',
  },
  relation: {
    title: 'Stent diameter and the PSG',
    notes: 'As the stent diameter increases, the PSG falls and more portal blood bypasses the liver, while the artery keeps the liver blood flow about level. Baveno '
      + 'VIII advises the smallest diameter that works, to limit overshunting (HE, heart failure). '
      + '¶ Each point in the figure is the same patient with a stent of that diameter, and the ring is the 8 mm stent. The HE risk index also rises with the '
      + 'diameter, but it is High at every diameter, so the figure gives the shunted share of the blood beside the PSG. Source: Baveno VIII 6.5.',
  },
  summary: {
    title: 'Summary of shunting and the portal gradient',
    line: 'When more portal blood bypasses the liver, the gradient is lower and the HE risk index is higher. The healthy row is the reference. The rows below it come '
      + 'from three patients with cirrhosis, so their differences are the shunt and the disease together.',
    notes: 'A spontaneous shunt and a TIPS have the same two effects, and closing or narrowing either one reverses them. The precipitant is treated and lactulose and '
      + 'rifaximin are given first. The shunt is treated only when HE recurs.',
  },
};
