// Resuscitating an acute variceal bleed: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const VARICEAL_BLEED: Readonly<Record<string, LearnerFields>> = {
  before: {
    title: 'Large varices in decompensated cirrhosis',
    line: 'In this patient with decompensated cirrhosis, the portal pressure is {pv} and the varix measures {varix}. The wall of the varix is thin, and the wall '
      + 'stress is high.',
    notes: 'Esophageal varices are portosystemic collaterals that dilate when the portal pressure rises. By Laplace’s law, the stress in the wall of a varix is equal '
      + 'to the transmural pressure multiplied by the radius and divided by the wall thickness. As a varix dilates, its radius increases and its wall is stretched '
      + 'thinner, so the wall stress increases. The varix ruptures when the wall stress exceeds the strength of the wall. '
      + '¶ This patient has the features that predict a bleed, which are large varices, red wale marks at endoscopy, and Child–Pugh B or C. Primary prophylaxis '
      + 'would have been a nonselective beta-blocker (NSBB), carvedilol, or endoscopic variceal ligation (EVL). He no longer takes carvedilol, so no beta-blocker '
      + 'will blunt the increase in his heart rate when he loses blood, and this changes the presentation of the bleed. The case does not establish why he bled. '
      + 'Source: AASLD 2024; Boregowda 2019.',
  },
  tear: {
    title: 'Rupture of the varix',
    line: 'Blood fills the esophageal lumen. The heart rate usually rises first, unless a beta-blocker blunts the rise. The blood pressure has fallen only slightly so '
      + 'far.',
    notes: 'When a varix ruptures, the blood volume decreases, less blood returns to the heart, and the stroke volume falls. The fall is sensed by the baroreceptors, '
      + 'and the sympathetic nervous system is activated. The heart rate increases and the arterioles constrict, and both responses support the arterial pressure '
      + 'while blood is being lost. Hypotension develops when these responses are no longer sufficient, so it is a late sign. '
      + '¶ Hematemesis or melena in a patient with cirrhosis is considered variceal until proved otherwise. Tachycardia or hypotension points to a large bleed. The '
      + 'admission heart rate is neither sensitive nor specific for a large bleed, so a normal heart rate is not reassuring. '
      + '¶ Two large-bore IV lines are placed, blood is sent for type and crossmatch, and the endoscopist and the ICU team are called. Diuretics and any '
      + 'beta-blocker are held while the bleeding is active. Source: Carter 2015; Carter 2016.',
  },
  minutes: {
    title: 'Blood pressure and hemoglobin in the first minutes',
    line: 'Within minutes the heart rate is {hr} and the blood pressure has fallen to {map}. The hemoglobin has not changed. It falls to about {hbTo} over hours.',
    notes: 'Whole blood is lost through the rupture, so red cells and plasma leave the circulation in the same proportion. The hemoglobin concentration of the '
      + 'remaining blood is therefore unchanged at first. The first value may be close to normal even in shock, and it can underestimate the blood lost. '
      + '¶ Interstitial fluid then moves into the capillaries and restores the plasma volume, and this fluid dilutes the hemoglobin. In this patient the '
      + 'hemodilution develops over {fact:interval.range-24-to-72-hours}. In patients the timing varies. '
      + '¶ The severity of the bleed is judged by the vital signs, the urine output and the lactate. The kidney is affected early, because the renal perfusion and '
      + 'blood flow fall with the arterial pressure, long before the hemoglobin does. The patient is intubated before endoscopy when consciousness is altered, as in '
      + 'hepatic encephalopathy, or when the hematemesis is ongoing. Source: Baveno VIII 5.5; Iijima 2013.',
  },
  oct: {
    title: 'Treatment before endoscopy',
    line: 'Octreotide, ceftriaxone and the first unit of red cells are given before endoscopy. He is transfused for shock, and his hemoglobin ({hb}) has not yet '
      + 'fallen. The blood pressure is {map}.',
    notes: 'Vasoactive therapy, an antibiotic and the first unit of red cells are started together as soon as variceal bleeding is suspected, in an ICU or step-down '
      + 'unit. The initial hemoglobin has not equilibrated, so shock is the indication for this unit. The restrictive threshold of '
      + '{fact:hemoglobin.thresholdof-7-gdl} applies once he is stable. With the unit, 1 L of crystalloid is infused. '
      + '¶ Octreotide is an analog of somatostatin, which inhibits vasodilator peptides such as glucagon. The splanchnic arterioles constrict, less blood flows into '
      + 'the portal vein, and the portal pressure falls. Terlipressin and somatostatin also lower the portal pressure by decreasing the splanchnic inflow. In this '
      + 'patient octreotide lowers the portal pressure by about 1.5 mmHg at rest. During active bleeding the splanchnic flow is already reduced by the blood loss, '
      + 'and octreotide accounts for only about 0.5 mmHg of the fall. '
      + '¶ Octreotide is given as a {fact:octreotide.dose-50-ug} IV bolus, then 25 to 50 µg/h. Terlipressin is an alternative. Its dose is '
      + '{fact:terlipressin.dose-2-mg} IV {fact:interval.every-4-to-6-hours} for the first {fact:interval.range-24-to-48-hours}, then {fact:drug.dose-1-mg} '
      + '{fact:interval.every-4-to-6-hours}, and the serum sodium is monitored for hyponatremia. Its US label covers hepatorenal syndrome and not bleeding, so '
      + 'octreotide is the usual choice in the US. Baveno VIII advises continuing the vasoactive drug for 2 to 5 days or until a TIPS is placed. It allows the drug '
      + 'to be stopped as early as 24 hours after successful band ligation once a beta-blocker is started. '
      + '¶ Infection is frequent in patients with cirrhosis who bleed, because bacteria pass from the intestine to the mesenteric lymph nodes and the blood. A '
      + 'third-generation cephalosporin such as ceftriaxone {fact:ceftriaxone.dose-1-gday} IV is given for {fact:ceftriaxone.upto-5-days} (AASLD 2024) and is '
      + 'stopped earlier at discharge. This prophylaxis lowers infection, rebleeding and mortality. Baveno VIII allows a shorter course or none in Child–Pugh A. The '
      + 'ACG’s 2026 guideline on preventive care suggests {fact:bleed.antibiotic.short}, a conditional recommendation on low-certainty evidence. '
      + '¶ Ammonia is formed in the intestine when protein is digested, and blood in the intestine is a source of protein. For this reason bleeding is one of the '
      + 'main precipitants of hepatic encephalopathy. Lactulose is given orally or by enema to clear this blood and to prevent or treat overt encephalopathy (strong '
      + 'recommendation). Erythromycin acts on the motilin receptors of the stomach. A dose of {fact:erythromycin.dose-250-mg} IV, given '
      + '{fact:erythromycin.before-endoscopy} before '
      + 'endoscopy, clears blood from the stomach, and it is used when QT prolongation is absent. Source: Baveno VIII 5.5, 5.7 to 5.11, 5.20 to 5.22; AASLD 2024 '
      + 'Table 5; Kim 2014; Mallet 2017; Bellafante 2023; Faccioli 2023; Szczupak 2024.',
  },
  blood: {
    title: 'Transfusion volume and hemoglobin target',
    line: 'A second unit raises the blood pressure to {map}. The hemoglobin lags, at {hb} now and near {hbTo} after hemodilution. Once the patient is stable, red '
      + 'cells are transfused at {fact:hemoglobin.lt-7-gdl} (Villanueva), aiming for 7 to 8 (Baveno VIII).',
    notes: 'The loss of blood lowers the portal pressure, and the replacement of the lost volume raises it again. Overtransfusion returns the portal pressure toward '
      + 'its level before the bleed, and this makes early rebleeding more likely. It also worsens ascites and can cause pulmonary edema. '
      + '¶ The trial by Villanueva (NEJM 2013) compared two strategies in 921 patients with upper gastrointestinal bleeding. The restrictive strategy had a target '
      + 'of {fact:hemoglobin.range-7-to-9-gdl}, and the liberal strategy transfused below {fact:hemoglobin.below-9-gdl} to a target of 9 to 11. Rebleeding and death '
      + 'were less frequent with the restrictive strategy, and survival at 6 weeks was 95% compared with 91%. The trial excluded massive bleeding. AASLD guidance '
      + 'gives a target of about 7. Patients with heart disease or ongoing massive bleeding may need more. '
      + '¶ In cirrhosis normal saline adds sodium, so a balanced crystalloid, given with care, is a common choice. Fresh frozen plasma is not routinely recommended, '
      + 'because it does not correct the coagulopathy and it adds volume. A platelet count or fibrinogen level does not predict failure to control the bleed, so '
      + 'transfusion to correct them is not routine either. Source: Baveno VIII 5.4, 5.23, 5.24; Zanetto and Garcia-Tsao 2019.',
  },
  'blood-paper': {
    title: 'Trial of restrictive transfusion',
    line: 'The restrictive strategy lowered mortality at 6 weeks and the rate of rebleeding. The portal pressure rose only when more blood was given.',
    notes: 'Randomization in this trial (Villanueva 2013, N Engl J Med) was stratified by cirrhosis. In Child–Pugh C the trial found no difference between the two '
      + 'strategies. For these patients the reason to restrict transfusion is its effect on the portal pressure, because a survival gain was not found. The '
      + '“Landmark trials in portal hypertension” talk also covers this trial. Source: Baveno VIII 5.4; PMID 23281973.',
  },
  donts: {
    title: 'Hemostatic drugs and endoscopic devices',
    line: 'Recombinant factor VIIa and tranexamic acid are not recommended (Baveno VIII, a strong recommendation, level 2). Anticoagulants are held until the bleeding '
      + 'is controlled. Band ligation is used before clips or hemostatic powder.',
    notes: 'An anticoagulant is restarted when its indication justifies it, and the timing is individualized. Band ligation is the first endoscopic treatment for '
      + 'esophageal varices and for GOV1, which are the gastric varices that continue from the esophagus down the lesser curve. Hemoclips, over-the-scope clips, '
      + 'topical hemostatic agents and fibrin are not recommended as the first treatment. Source: Baveno VIII 5.23 to 5.26, 5.28, 5.29.',
  },
  band: {
    title: 'Endoscopy and band ligation',
    line: 'Endoscopy is performed {fact:endoscopy.within-12-hours} of presentation, after the initial resuscitation, and as soon as feasible if instability persists. '
      + 'Band ligation obliterates the varix and the bleeding stops, but the portal pressure does not fall.',
    notes: 'At endoscopy the varix is bleeding. A rubber band is placed around it, the band strangulates the vein, and the jet stops. The banded tissue then becomes '
      + 'necrotic. Band ligation controls most variceal bleeds. '
      + '¶ The varix was carrying portal blood to the systemic veins. As it is obliterated over the following days, this outflow is lost, and the HVPG rises '
      + 'slightly. '
      + '¶ Once the bleed is controlled, oral nutrition starts as soon as possible. A proton pump inhibitor (PPI) that was started before endoscopy is stopped once '
      + 'the bleed is shown to come from portal hypertension, unless there is a strong reason to continue it. Every patient has abdominal imaging, preferably '
      + 'contrast-enhanced CT or MRI. The imaging is done to exclude portal or splanchnic vein thrombosis and hepatocellular carcinoma and to map the collaterals. '
      + 'Source: Baveno VIII 5.12, 5.14, 5.18, 5.29, 5.30; Qiao 2015.',
  },
  path: {
    title: 'Algorithm after band ligation',
    line: 'In this first patient, band ligation controlled the bleeding.',
    notes: 'The figure shows the Baveno VIII algorithm for acute variceal bleeding, applied to this patient. The path depends first on whether banding controls the '
      + 'bleed, and then on the severity of the liver disease and the fitness for TIPS. '
      + '¶ When banding controls a bleed from an esophageal varix or a GOV1, some patients still have a high risk of rebleeding, and they receive a preemptive TIPS, '
      + 'ideally {fact:interval.within-24-hours}. The criteria are a Child–Pugh C score of 10 to 13, a Child–Pugh B score of 8 or 9 with active bleeding at '
      + 'endoscopy, or an HVPG of {fact:hvpg.ormore-20-mmhg} or more. The patient must also be aged {fact:tips.preemptive.trial-age}, with a '
      + 'creatinine {fact:creatinine.lt-3-mgdl} and no heart '
      + 'failure. Whether to extend the preemptive TIPS above age 75 is a research question. All other patients receive carvedilol plus EVL every '
      + '{fact:bleed.range-2-to-4-weeks} until the varices are eradicated.',
  },
  'path-2': {
    title: 'Child–Pugh C 10 and the preemptive TIPS criteria',
    line: 'Child–Pugh C 10 meets a preemptive TIPS criterion, so the algorithm leads to a TIPS within {fact:tips.window.max}.',
    notes: 'When banding does not control the bleed, a dedicated covered stent bridges to a salvage TIPS. The second patient in this talk follows that path. ¶ A '
      + 'bleed from a GOV2 or an IGV1, the varices of the gastric fundus, is high risk, and its acute and definitive treatments are planned together. The acute '
      + 'treatment is an EUS-guided coil with cyanoacrylate in experienced centers, or else cyanoacrylate injection. The definitive treatment is a TIPS, with or '
      + 'without embolization, as soon as possible for Child–Pugh C below 14, or another option after a team discussion. Source: Baveno VIII Fig. 3, 5.18, 5.31 '
      + 'to 5.33, 5.35 to 5.37, 5.39 to 5.41, RA5.10.',
  },
  tips: {
    title: 'Preemptive TIPS',
    line: 'Child–Pugh C 10 qualifies him for a covered TIPS. The shunt lowers the pressure gradient, now called the portosystemic gradient (PSG), to {ppg}. In '
      + 'eligible patients in the trial, it reduced rebleeding and mortality.',
    notes: 'In the Child–Pugh score he has 3 points for the bilirubin, 2 points each for the INR, the albumin and the ascites, and 1 point for the absence of '
      + 'encephalopathy, for a total of 10. '
      + '¶ Band ligation closed the varix that bled, and the portal pressure that dilated it is still high. A TIPS connects the portal vein to a hepatic vein, and '
      + 'portal blood flows through it to the systemic veins. The portal pressure falls, and the pressure in the remaining varices falls with it. Baveno VIII times '
      + 'the preemptive TIPS ideally {fact:interval.within-24-hours} and no later than 72 hours. '
      + '¶ The trial by García-Pagán (NEJM 2010) enrolled 63 patients with Child–Pugh C, or with Child–Pugh B and active bleeding. One-year survival was 86% with a '
      + 'preemptive TIPS and 61% with drugs and EVL. '
      + '¶ A raised bilirubin, a high MELD score, ACLF, overt encephalopathy or severe alcohol-associated hepatitis is not an absolute contraindication to a '
      + 'preemptive TIPS. Source: Baveno VIII 5.31 to 5.33.',
  },
  late: {
    title: 'TIPS after the 72-hour window',
    line: 'Some patients meet the preemptive criteria and miss the preemptive window of 72 hours. Baveno VIII says that a TIPS within {fact:tips.late.cps-c} for '
      + 'Child–Pugh C 10 to 13, or within {fact:tips.late.cps-b} for Child–Pugh B above 7 with active bleeding, may still provide benefit. This is a weak '
      + 'recommendation on limited evidence.',
    notes: 'The statement is new in Baveno VIII (level of evidence 4, weak recommendation, 88% agreement). It applies when the stent could not be placed in time, '
      + 'as when an admission falls on a weekend. It does not change the preferred timing, and Baveno VIII still recommends the TIPS as early as possible, '
      + 'ideally {fact:interval.within-24-hours}. The 2 weeks and the 1 week are outer limits, and an earlier TIPS is better. ¶ The conditions that are not '
      + 'absolute contraindications to a preemptive TIPS are the same after the window has passed. The patient in the figure is the same man after band ligation '
      + 'and before any stent. Source: Baveno VIII 5.31 to 5.33.',
  },
  controlled: {
    title: 'Control of the bleed in a second patient',
    line: 'Band ligation stopped the bleeding. Her heart rate is {hr}, and after hemodilution her hemoglobin is {hb}. Rebleeding {fact:interval.within-5-days} counts '
      + 'as treatment failure.',
    notes: 'The risk of rebleeding is highest in the first days after a variceal bleed. During these days she continues octreotide and ceftriaxone for the durations '
      + 'given above. An NSBB is started when octreotide is stopped, and EVL is then repeated on the schedule given above. Iron replacement is considered before '
      + 'discharge for anemia from blood loss. Source: Baveno VIII 5.27; AASLD 2024.',
  },
  rebleed: {
    title: 'Rebleeding on day 3',
    line: 'On day 3 she has hematemesis again, on octreotide and with the band in place. Within minutes the heart rate rises to {hr} and the blood pressure falls to '
      + '{map}.',
    notes: 'The rebleed is {fact:interval.within-5-days} of the index bleed, so the initial treatment has failed. She now has less physiologic reserve than at '
      + 'the first bleed. Resuscitation is started again, and the endoscopist and the ICU team are called back. Source: Baveno VIII 5.16.',
  },
  failure: {
    title: 'Treatment failure',
    line: 'Treatment failure is bleeding that drugs and endoscopy do not control, or rebleeding {fact:interval.within-5-days}. Packed red cells and crystalloid are '
      + 'given, and the heart rate is {hr} and the blood pressure {map}.',
    notes: 'Treatment failure, Child–Pugh class C and a high MELD score are the main risk factors for death {fact:imaging.within-6-weeks}. Enough volume is given to '
      + 'maintain organ perfusion, and red cells are transfused to a hemoglobin of {fact:hb.transfuse.target}, because extra volume raises the portal pressure. '
      + 'Repeat banding is omitted in this patient so that the effects of ongoing bleeding can be followed. Source: Baveno VIII 5.16, 5.17.',
  },
  path2: {
    title: 'Algorithm after treatment failure',
    line: 'She rebled on day 3 despite octreotide and band ligation, and the bleeding is not controlled.',
    notes: 'The figure shows the same algorithm, applied to the second patient. Once banding and drugs have failed to control an esophageal variceal bleed, the '
      + 'preemptive TIPS criteria no longer apply. A TIPS placed for this indication is called a salvage TIPS. It should be considered in every patient with '
      + 'refractory bleeding, whatever the age, Child–Pugh class or MELD score, case by case.',
  },
  'path2-2': {
    title: 'Covered stent, then a salvage TIPS',
    line: 'The algorithm leads to a covered esophageal stent as a bridge, then to a TIPS.',
    notes: 'The stent is a dedicated covered self-expanding metal stent, and it bridges to a TIPS or to liver transplantation. In the United States these stents are '
      + 'not FDA approved, so balloon tamponade is the usual bridge, according to AASLD 2024. Source: Baveno VIII 5.35 to 5.37; AASLD 2024 statement 34.',
  },
  bridge: {
    title: 'Esophageal stent and balloon tamponade',
    line: 'A covered esophageal stent is the preferred bridge to a TIPS (Baveno VIII 5.35). Balloon tamponade is used when the stent is unavailable or unsuitable. In '
      + 'this patient the gastric balloon is inflated first, against the cardia, and the bleeding stops. The blood pressure recovers to {map}.',
    notes: 'The tamponade tube has a gastric and an esophageal balloon. The patient is intubated before the tube or the stent is placed. The tube is then put under '
      + 'traction, so that the gastric balloon compresses the cardia. The esophageal balloon is inflated only if the bleeding continues. '
      + '¶ These devices can stay in place only for a limited time. AASLD 2024 gives up to a week for a stent and 24 hours at most for a balloon. Source: Baveno '
      + 'VIII 5.35; AASLD 2024 statement 34.',
  },
  rescue: {
    title: 'Salvage TIPS',
    line: 'A covered TIPS lowers the PSG to {ppg}, {fact:hvpg.lt-12-mmhg|pill}, and the bleeding stops. The liver blood flow holds at {liver} of normal and is now '
      + 'mostly hepatic arterial.',
    notes: 'The covered stent creates a channel from the portal vein to a hepatic vein, and most of the portal flow bypasses the liver through it. The portal '
      + 'pressure falls, the bleeding stops, and the balloon can be removed. When the portal flow to the liver decreases, adenosine accumulates around the '
      + 'hepatic arterioles and dilates them, so the arterial flow increases. This is the hepatic arterial buffer response. ¶ Portal blood carries ammonia from '
      + 'the intestine, and the blood that passes through the shunt reaches the systemic circulation without first passing through the liver. Hepatic '
      + 'encephalopathy is therefore the main risk after the procedure, and many centers give lactulose or rifaximin from the start. ¶ Baveno VIII recommends a '
      + 'salvage TIPS when bleeding cannot be controlled despite drugs and endoscopy, and it counts a rebleed {fact:interval.within-5-days} as the same failure. '
      + 'The TIPS for this rebleed on day 3 is therefore a salvage TIPS. A rescue TIPS is placed later, for a rebleed despite carvedilol and banding. AASLD 2024 '
      + 'also uses the word rescue for an early rebleed, and these notes do not follow that usage. Her candidacy for liver transplantation is assessed without '
      + 'delay. Source: Baveno VIII 4.13, 5.16, 5.36, 5.37; AASLD 2024 statement 35; Eipel 2010; Xu 2025.',
  },
  relation: {
    title: 'Blood volume and portal pressure',
    line: 'Blood loss lowers the portal pressure together with the blood pressure. In this patient, three units beyond the volume before the bleed raise the portal '
      + 'pressure 15% but the blood pressure only 4%.',
    notes: 'The ring in the figure is the patient before the bleed. To the left blood is removed, and to the right units of packed red cells are given when the blood '
      + 'volume is already normal. '
      + '¶ As blood is lost, the splanchnic flow decreases and the portal pressure falls. The bleeding slows in part because the portal pressure is lower, and every '
      + 'extra unit raises it again. Overtransfusion therefore adds little to the blood pressure while it increases the portal pressure and the risk of rebleeding. '
      + 'For this reason Baveno VIII and AASLD 2024 both recommend a restrictive target. Baveno VIII also notes that plasma given to correct coagulation tests adds '
      + 'volume of its own and can raise the portal pressure. '
      + '¶ The hemoglobin is not on the axis, because it falls only with hemodilution, hours after the blood is lost. Source: Baveno VIII 5.4, 5.23; AASLD 2024 '
      + 'statement 28.',
  },
  summary: {
    title: 'Summary of hemodynamics and treatment',
    line: 'The heart rate and the blood pressure follow the blood volume, and the hemoglobin lags. The portal pressure falls with the bleed and again with a TIPS. In '
      + 'the second patient the rebleed on day 3 is treatment failure.',
    notes: 'The airway is secured first. Volume is then given together with octreotide and an antibiotic, and transfusion is restrictive. Endoscopy with band ligation '
      + 'follows {fact:endoscopy.within-12-hours}, and the patients at the highest risk receive a preemptive TIPS. The portal pressure rises as the volume is '
      + 'restored, so volume is given only until the patient is hemodynamically stable.',
  },
  'summary-2': {
    title: 'Vital signs and portal pressure after banding, TIPS and the rebleed',
    line: 'The heart rate and the blood pressure follow the blood volume, and the hemoglobin lags. The portal pressure falls with the bleed and again with a TIPS. In '
      + 'the second patient the rebleed on day 3 is treatment failure.',
    notes: 'After treatment failure, a covered stent or balloon tamponade is the bridge, and a salvage TIPS is considered in every patient. Transplant candidacy is '
      + 'assessed at the same time. Source: Baveno VIII 5.37.',
  },
};
