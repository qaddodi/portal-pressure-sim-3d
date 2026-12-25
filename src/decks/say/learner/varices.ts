// Collaterals and varices: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';
import { HRS_AKI } from '../../hrs-aki.ts';

export const VARICES: Readonly<Record<string, LearnerFields>> = {
  collat: {
    title: 'Formation of portosystemic collaterals',
    notes: 'The portal and systemic venous systems are connected by small veins at several points. In health these veins carry very little blood, because the portal '
      + 'pressure is only slightly higher than the systemic venous pressure. When the portal pressure gradient rises, blood flows from the portal system into the '
      + 'systemic veins through these connections. The existing channels dilate, and new vessels also form under the influence of vascular endothelial growth '
      + 'factor. '
      + '¶ The main routes are the left gastric and short gastric veins, which drain to the azygos vein at the gastroesophageal junction; the paraumbilical veins; '
      + 'the superior rectal vein, which drains to the middle and inferior rectal veins; and the retroperitoneal veins of Retzius, with splenorenal and gastrorenal '
      + 'shunts. '
      + '¶ The collaterals give the portal blood another path around the liver, but even large collaterals do not relieve portal hypertension. The splanchnic '
      + 'arterioles dilate at the same time, and the inflow into the portal system rises to fill the new channels. Source: Sharma and Rameshbabu 2012; Bolognesi '
      + '2014.',
  },
  lapse: {
    title: 'Growth of varices as the gradient rises',
    line: 'Over six months here (years in most patients), the HVPG climbs from {hvpg@collat} to {hvpg}, and small varices become large.',
    notes: 'The flow through the collaterals increases with the gradient, and the higher flow and pressure dilate the varices. By the end of this period about '
      + 'two thirds of the portal flow is shunted around the liver. The figure compresses years of disease progression into six months. In patients, about 1 in '
      + '10 small varices become large each year. ¶ The spleen drains into the same high-pressure system, so it becomes congested and enlarged. More platelets '
      + 'are held in the enlarged spleen, and the platelet count in the blood falls. This is called hypersplenism. For this reason thrombocytopenia with a high '
      + 'liver stiffness measurement (LSM) suggests CSPH. Baveno VIII uses the same two measurements for screening endoscopy, which can be avoided when the LSM '
      + 'is {fact:lsm.lt-20-kpa} and the platelet count is {fact:lsm.ruleout.platelets}.',
  },
  eso: {
    title: 'Esophageal varices',
    notes: 'Esophageal varices are dilated veins in the wall of the lower esophagus. They are the most important collaterals because they bleed. Two layers of veins '
      + 'enlarge: the palisade veins in the lamina propria, which are seen at endoscopy, and the submucosal veins beneath them. In the figure the varices and the '
      + 'azygos vein carry blood that they barely carry in health. '
      + '¶ The left gastric vein is also called the coronary vein. In health it carries blood from the lower esophagus toward the portal vein. In portal '
      + 'hypertension the flow in it reverses, and portal blood flows up to the esophageal veins and then to the azygos vein. '
      + '¶ About half of patients have varices when cirrhosis is diagnosed. At endoscopy small varices are {fact:varix.small} and large ones are {fact:varix.large}. '
      + 'Red wale marks are areas where the wall is thin. Source: Sharma and Rameshbabu 2012.',
  },
  umbilical: {
    title: 'Paraumbilical, rectal and retroperitoneal collaterals',
    notes: 'The paraumbilical veins run in the falciform ligament from the left portal vein to the abdominal wall. When they enlarge, blood flows from the umbilicus '
      + 'outward through the veins of the abdominal wall, and the dilated veins form a caput medusae. A venous hum may be heard over them (Cruveilhier–Baumgarten). '
      + 'In portal hypertension the flow runs away from the umbilicus. When the IVC is obstructed, the abdominal wall veins carry blood from the lower body around '
      + 'the obstruction, so the flow is cephalad. '
      + '¶ The superior rectal vein drains to the portal system, and the middle and inferior rectal veins drain to the systemic circulation. Rectal varices form '
      + 'where they meet. Hemorrhoids are vascular cushions, and they are no more common in portal hypertension. '
      + '¶ The retroperitoneal veins of Retzius and spontaneous splenorenal shunts carry portal blood to the IVC and the renal veins. These collaterals rarely '
      + 'bleed. Large ones divert portal blood around the liver, and the ammonia that it carries from the intestine reaches the systemic circulation. The risk of '
      + 'hepatic encephalopathy (HE) is therefore increased. Source: Sekine 2019; Nardelli 2020.',
  },
  gastric: {
    title: 'Gastric varices',
    line: 'Gastric varices continue the esophageal ones down the lesser curve (GOV1) or reach the fundus (GOV2 and IGV1). IGV2 lie elsewhere in the stomach. Fundal '
      + 'varices drain through a gastrorenal shunt to the left renal vein.',
    notes: 'The treatment of gastric varices depends on the veins that supply and drain them. GOV1 are a continuation of the esophageal varices, and they are managed '
      + 'in the same way. Fundal varices are fed mostly by the short gastric veins. AASLD 2024 states that they bleed less often than esophageal varices but more '
      + 'severely. '
      + '¶ A bleeding fundal varix is treated with cyanoacrylate and then with a TIPS, with or without embolization, as soon as possible. When a TIPS is '
      + 'contraindicated, balloon-occluded retrograde transvenous obliteration (BRTO) is an alternative. In this procedure a catheter is passed into the shunt, a '
      + 'balloon occludes it, and the varix is obliterated. Source: Baveno VIII 5.41; Kim 2026.',
  },
  relation: {
    title: 'Varix size, wall stress and the HVPG',
    line: 'At an HVPG {fact:gradient.lt-10-mmhg} the esophageal veins keep a normal caliber. Above it, varix size and wall stress rise together. In decompensated '
      + 'cirrhosis, at {hvpg}, the varix is {varix}.',
    notes: 'The wall stress rises faster than the size of the varix. By Laplace’s law it is proportional to the transmural pressure multiplied by the radius, and both '
      + 'increase as the HVPG rises. In the figure, red wale marks are drawn from about 70% of the rupture stress. '
      + '¶ Each point in the figure is the same liver at a different degree of cirrhosis, after a year at steady state. The varix diameter and the wall stress (as a '
      + 'fraction of the rupture stress) are plotted against the HVPG. On the left scale, the amber line at {fact:varix.none} marks where the varix exceeds the '
      + 'caliber of the normal vein, and the red line at 5 mm is the cut-off between a small and a large varix. The ring marks decompensated cirrhosis, and the '
      + 'point marks CSPH, the patient described first. Real patients vary far more than this single liver. Source: AASLD 2024 Fig. 2, p. 1193.',
  },
  nograd: {
    title: 'Why varices are rare in heart failure',
    line: 'Collaterals need a portal pressure gradient. In heart failure the portal and systemic venous pressures are both high, so the PPG is {ppg} and varices are '
      + 'rare.',
    notes: 'Blood flows through a collateral only when the pressure at its portal end is higher than the pressure at its systemic end. In right heart failure the high '
      + 'right atrial pressure is transmitted to the azygos vein and also to the hepatic veins, the sinusoids and the portal vein. The pressures at the two ends are '
      + 'almost equal, and the collaterals do not open. Constrictive pericarditis, which is rare, removes the gradient in the same way. '
      + '¶ In Budd–Chiari syndrome the resistance lies between the liver and the heart. The portal pressure is high, but the systemic veins that receive the '
      + 'collateral flow (the azygos vein and the right atrium) stay at normal pressure. A gradient forms, and varices develop.',
  },
  burst: {
    title: 'Wall stress and the rupture of varices',
    line: 'Large, thin-walled varices are the most likely to rupture, and rupture is rare at an HVPG {fact:hvpg.lt-12-mmhg}.',
    notes: 'A varix ruptures when the stress in its wall exceeds the strength of the wall. By Laplace’s law, the wall stress is equal to the transmural pressure '
      + 'multiplied by the radius and divided by the wall thickness. The transmural pressure is the pressure inside the varix minus the pressure in the lumen of the '
      + 'esophagus. '
      + '¶ When the portal pressure rises, the pressure in the varix rises and the varix dilates. As it dilates, its radius increases and its wall is stretched '
      + 'thinner. All three changes increase the wall stress. '
      + '¶ Red wale marks are thin areas of the wall, and they are documented at endoscopy together with the size of the varix. Large size, red wale marks and poor '
      + 'hepatic function (Child–Pugh B or C) predict bleeding. About 5% of small varices and 15% of large ones bleed each year, and an acute variceal bleed carries '
      + 'a 6-week mortality of about {fact:share.range-10-to-15-pct}. Large varices are treated with a nonselective beta-blocker (NSBB) or endoscopic variceal '
      + 'ligation (EVL). Source: AASLD 2024; Boregowda 2019.',
  },
  redwale: {
    title: 'Signs that predict a first bleed',
    line: 'The risk of a first bleed is raised by the HVPG, by a large varix, by red wale marks (red streaks that show a thin wall) and by Child–Pugh B or C.',
    notes: 'Two varices of the same size and at the same pressure can have walls of different thickness, and the one with the thinner wall is under the greater stress. '
      + 'Red wale marks show where the wall is thinnest, and they run lengthwise along the varix. The figure shows a large varix with these marks. '
      + '¶ The liver function also affects the risk. Patients with Child–Pugh B or C have a higher portal pressure and poorer hemostasis. The “What the scope sees” '
      + 'talk explains how each sign is graded at endoscopy.',
  },
  predesci: {
    title: 'Treatment of CSPH before large varices develop',
    line: 'An NSBB treats CSPH itself, and it prevents both decompensation and bleeding from large varices. A response is a fall of 10% or more or an HVPG of 12 mmHg '
      + 'or less, and carvedilol lowers the HVPG.',
    notes: 'At the CSPH stage the splanchnic inflow is already increased, and an NSBB lowers the portal pressure by reducing it. Below the CSPH threshold an NSBB is '
      + 'not expected to give such a benefit, and it is not used for it. '
      + '¶ In the PREDESCI trial, patients with compensated cirrhosis and CSPH (HVPG {fact:csph.hvpg}) but no high-risk varices were given propranolol or '
      + 'carvedilol, or placebo. The beta-blocker lowered the rate of decompensation or death, mostly by preventing ascites. Baveno VIII therefore recommends an '
      + 'NSBB, preferably carvedilol, for compensated cirrhosis with CSPH. A patient who takes one needs no screening endoscopy, because the findings would not '
      + 'change the treatment. '
      + '¶ Carvedilol is started at {fact:carvedilol.dose-6p25-mgday} and increased to {fact:carvedilol.dose-12p5-mgday} if the systolic blood pressure stays '
      + '{fact:pressure.gt-90-mmhg}. The figure shows the HVPG response. The varices do not shrink within days of starting the drug, and the figure does not include '
      + 'them. Source: Baveno VIII 3.15, 3.18.',
  },
  primary: {
    title: 'Prevention of the first bleed',
    notes: 'An NSBB decreases the cardiac output and constricts the splanchnic arterioles, so less blood flows into the portal system and the portal pressure falls. '
      + 'Carvedilol also blocks alpha-1 receptors, which lowers the resistance in the liver. Band ligation obliterates the varices and does not change the portal '
      + 'pressure. It does nothing to prevent ascites or the other nonbleeding decompensations. '
      + '¶ For this reason Baveno VIII moved the target of treatment from the varix to CSPH. An NSBB, preferably carvedilol, is recommended in compensated cirrhosis '
      + 'with CSPH to prevent decompensation and improve survival, and a patient who takes one needs no screening endoscopy. Banding is reserved for large '
      + 'esophageal (OV) and GOV1 varices in a patient who cannot take an NSBB. '
      + '¶ Two earlier trials compared carvedilol with banding (Tripathi, Hepatology 2009; Shah, J Hepatol 2014). The first found fewer first bleeds with '
      + 'carvedilol. The second found no difference, but it was too small to exclude one. Neither found that banding was better. '
      + '¶ A patient who already has ascites benefits as well. Carvedilol is reduced or stopped when the systolic pressure stays {fact:carvedilol.hold.sbp} or the '
      + 'mean arterial pressure is {fact:carvedilol.hold.map}, or with HRS-AKI. The “Carvedilol, from the first visit to stopping” talk follows one patient through '
      + 'this treatment. '
      + HRS_AKI + ' '
      + 'Source: Baveno VIII 3.15, 3.18, 3.19, 4.4, 4.6; AASLD 2024; Brujats and Villanueva 2024.',
  },
  secondary: {
    title: 'Prevention of rebleeding',
    line: 'After a bleed, the first-line treatment is an NSBB with band ligation, repeated until the varices are gone. A TIPS has two indications: a rebleed despite '
      + 'both (rescue), or a high-risk bleed at presentation, when a preemptive TIPS within {fact:tips.window.max}, ideally 24, is advised (Baveno VIII 4.8, 4.13, '
      + '5.31).',
    notes: 'This section is about a patient with decompensated cirrhosis who has bled. Prevention of another bleed is called secondary prophylaxis. The two treatments '
      + 'are combined because they act in different ways: the NSBB lowers the portal pressure, and band ligation obliterates the varices. '
      + '¶ Carvedilol is preferred over other NSBBs, whether or not the patient took one before the bleed. If only the NSBB or only banding is tolerated, that '
      + 'treatment is continued alone. '
      + '¶ A TIPS connects the portal vein to a hepatic vein and lowers the portal pressure directly. A rebleed despite both treatments is an indication for a TIPS. '
      + 'When a high-risk patient misses the preemptive window, a TIPS may still help within {fact:tips.late.cps-c} for Child–Pugh C 10 to 13, or within '
      + '{fact:tips.late.cps-b} for Child–Pugh B with active bleeding. '
      + '¶ The “Resuscitating an acute variceal bleed” talk covers the first days of the bleed, and the “Preventing the next variceal bleed” talk covers what '
      + 'follows. Source: Baveno VIII 4.8, 4.9, 4.13, 5.32; AASLD 2024.',
  },
  summary: {
    title: 'Summary: gradient, varix size and bleeding risk',
    line: 'Varices appear with CSPH and grow as the gradient increases, and their size largely determines the risk of a first bleed.',
    notes: 'Varices are not expected before CSPH, and the first ones are small. As the gradient rises, the pressure and the flow in the varices increase and they '
      + 'enlarge. The larger radius increases the wall stress, and the risk of bleeding rises with it. In natural-history studies, about 15% of large varices bled '
      + 'within a year. Red wale marks and a higher Child–Pugh class raise the risk further. Source: AASLD 2024.',
  },
};
