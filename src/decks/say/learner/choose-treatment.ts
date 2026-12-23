// Choose the treatment: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const CHOOSE_TREATMENT: Readonly<Record<string, LearnerFields>> = {
  a1: {
    title: 'Controlled variceal bleed in Child–Pugh B cirrhosis',
    line: 'Child–Pugh B 8 without active bleeding at endoscopy does not meet the criteria for a preemptive TIPS. She starts carvedilol, which lowers the PPG to {ppg}, '
      + 'with banding every {fact:bleed.range-2-to-4-weeks} until eradication.',
    notes: 'A preemptive TIPS is placed within {fact:tips.window.max}, and ideally within 24, after the bleeding has been controlled. It lowers rebleeding and death '
      + 'only in the highest-risk patients, who are at high risk of treatment failure despite the initial hemostasis. They are identified by the severity of the '
      + 'liver disease, by active bleeding at endoscopy, and by a high hepatic venous pressure gradient (HVPG), which is the wedged minus the free hepatic venous '
      + 'pressure. '
      + '¶ All other patients receive secondary prophylaxis, in which carvedilol is the preferred nonselective beta-blocker. If she rebleeds despite carvedilol and '
      + 'banding, a TIPS follows. Carvedilol and a TIPS both lower the directly measured portal pressure gradient (PPG). The TIPS lowers it much more, at the cost '
      + 'of hepatic portal perfusion. The “Preventing the next variceal bleed” talk follows this plan step by step. Source: Baveno VIII 4.8, 4.13, 5.31.',
  },
  a2: {
    title: 'Refractory ascites',
    line: 'He has no hepatic encephalopathy and a bilirubin of 1.8 mg/dL, so he is a TIPS candidate, and a covered TIPS is placed. Over four weeks the ascites falls '
      + 'to {asc}, and the liver blood flow is {liver} of normal.',
    notes: 'Ascites forms when the pressure in the sinusoids is high and more fluid is filtered than the lymphatics can return to the blood. It is refractory when it '
      + 'recurs {fact:recurs.within-4-weeks} despite maximum diuretic doses and dietary sodium restriction, or when diuretics cannot be tolerated. Large-volume '
      + 'paracentesis (LVP) with albumin, {fact:albumin.lvp.dose} per liter of ascites removed, treats it. The sinusoidal pressure does not change after LVP, so the '
      + 'ascites forms again and the procedure must be repeated. Only a lower sinusoidal pressure stops the fluid at its source. '
      + '¶ A TIPS lowers the sinusoidal pressure. Patients with recurrent or refractory ascites should be considered for a TIPS, and it is discussed together with '
      + 'liver transplant. The stent may be dilated only to the smallest diameter that controls the ascites, because a wider stent diverts more portal blood from '
      + 'the liver and increases the risk of hepatic encephalopathy and heart failure. Prior hepatic encephalopathy, an elevated bilirubin, heart failure or '
      + 'pulmonary hypertension weigh against a TIPS. Source: Baveno VIII 6.3 to 6.5; Tanaka and Iwakiri 2016.',
    caveat: 'The fall in ascites shown here is the effect of the TIPS alone, with his diuretics off. In practice his diuretics are continued at first.',
  },
  'a2-fluid': {
    title: 'Lymph formation and lymphatic drainage after a TIPS',
    line: 'When the sinusoidal pressure is lower, hepatic lymph formation falls below the lymphatic drainage capacity. Almost no lymph leaks into the peritoneal '
      + 'cavity, so ascites stops accumulating.',
    notes: 'The same man is shown four weeks after the TIPS. The lymph formed in the liver either drains through the lymphatics or leaks from the liver surface into '
      + 'the peritoneal cavity. When the leak nearly stops, the peritoneum reabsorbs more fluid than enters the cavity, and the remaining ascites decreases. Repeat '
      + 'LVP is no longer needed.',
  },
  a3: {
    title: 'Portal vein thrombosis in cirrhosis',
    line: 'Recent thrombosis that occludes {fact:share.gt-50-pct} of the main portal vein is anticoagulated for {fact:interval.ge-6-months}. He is anticoagulated, and '
      + 'the vein recanalizes. The portal flow is now {pvFlow}, and the PPG is {ppg}.',
    notes: 'In cirrhosis the high resistance of the liver slows the flow of portal blood, and a thrombus forms more readily in slowly moving blood. Portal vein '
      + 'thrombosis (PVT) is therefore far more common in cirrhosis than without it, and Baveno VIII advises looking for it at each 6-month surveillance ultrasound '
      + 'for hepatocellular carcinoma (HCC). Contrast-enhanced imaging first excludes tumor invasion. A tumor in the vein enhances in the arterial phase and expands '
      + 'the vein. '
      + '¶ Anticoagulation that is started early achieves recanalization far more often than no treatment. It should also be considered for symptomatic PVT and for '
      + 'non-tumoral PVT with HCC, and it is recommended in any potential transplant candidate with PVT. Low-molecular-weight heparin, a vitamin K antagonist or a '
      + 'direct oral anticoagulant (DOAC) may be used. A DOAC is safe in Child–Pugh A, is used with caution in B and is not used in C. Banding can be done without '
      + 'stopping heparin or a vitamin K antagonist. Anticoagulation is continued until transplant in a candidate, and long-term use is considered whether or not '
      + 'the vein recanalizes. '
      + '¶ The thrombus lies upstream of the sinusoids. In this patient it raised the PPG well above the HVPG, which barely changed. In patients on anticoagulation '
      + 'the recanalization is complete in only about half. Source: Baveno VIII 8.11, 9.16 to 9.20, 9.23, 9.24; Mejía-Quiñones 2026.',
  },
  'a3-lumen': {
    title: 'Portal vein lumen after six months of anticoagulation',
    line: 'The thrombus that occluded {fact:share.gt-50-pct} of the lumen has partly recanalized, and {clot} of the lumen is still occluded. Anticoagulation continues '
      + 'after recanalization while the prothrombotic cause persists, and the later treatment is decided on follow-up imaging.',
    notes: 'This is the portal vein of the same man, six months after anticoagulation started. Anticoagulation prevents further thrombus from forming. The natural '
      + 'fibrinolytic system dissolves the existing thrombus over days to weeks, and the vein recanalizes where this is achieved. As the lumen opens, the resistance '
      + 'of the vein decreases and the portal flow increases. Source: Mogielnicki 2026; Peracaula 2024.',
  },
  a4: {
    title: 'Acute portal vein thrombosis without liver disease',
    line: 'Therapeutic-dose anticoagulation starts at diagnosis. The earlier it starts, the more likely the vein recanalizes. A transient risk factor calls for '
      + '{fact:interval.ge-6-months}, but her homozygous factor V Leiden is permanent, so anticoagulation continues long term. The portal flow is now {pvFlow}, and '
      + 'the PPG is {ppg}.',
    notes: 'The mesenteric veins drain the intestine into the portal vein. When a thrombus extends into them, the intestinal wall becomes congested and can become '
      + 'ischemic. Recent PVT without cirrhosis therefore threatens the bowel. It also threatens the hepatic portal perfusion, because it obstructs the inflow to '
      + 'the liver. '
      + '¶ Activated protein C normally inactivates factor V and limits coagulation. Factor V Leiden is resistant to activated protein C, and its procoagulant '
      + 'activity persists. The oral contraceptive is a second risk factor in this patient, and it is stopped. Baveno VIII advises a workup for permanent and '
      + 'reversible risk factors, because several often coexist. '
      + '¶ Recent PVT rarely resolves spontaneously. When the thrombus extends to the superior mesenteric vein (SMV), the bowel is assessed for ischemia. '
      + 'Endovascular treatment is considered, in experienced centers, only if ischemia persists or worsens after {fact:interval.range-24-to-48-hours} of '
      + 'anticoagulation. Neither thrombolysis nor TIPS is first-line. The long-term dose stays therapeutic. '
      + '¶ On anticoagulation the thrombus recanalizes steadily in this patient, but part of the lumen is still occluded at six months. Among patients with recent '
      + 'PVT the vein recanalizes in only some. Source: Baveno VIII 9.5 to 9.10, 9.14, Fig. 5; Ueda 2025; Iftekhar 2026.',
  },
  'a4-lumen': {
    title: 'Recanalization after six months of anticoagulation',
    line: 'The acute thrombus has partly recanalized, and {clot} of the lumen is still occluded. With anticoagulation, complete recanalization is reached in about '
      + 'half of patients.',
    notes: 'This is the portal vein of the same woman, six months after anticoagulation started. In a meta-analysis, anticoagulation gave complete recanalization in '
      + '53% of patients, against 33% without it (Loffredo, Gastroenterology 2017). Source: PMID 28479379.',
  },
  'a4-grid': {
    title: 'Risk factors and the duration of anticoagulation',
    line: 'Her OCP use was a reversible risk factor, but homozygous factor V Leiden is a permanent major one and calls for long-term therapeutic-dose anticoagulation.',
    notes: 'For PVT without cirrhosis, two questions place the patient in one cell of the Baveno VIII grid. One is whether the thrombosis was provoked in the last 3 '
      + 'months by a reversible trigger. The other is whether any cause is permanent, and if so, whether it is major. '
      + '¶ When a permanent cause remains, the tendency to thrombosis remains with it, and anticoagulation is continued. This is a strong recommendation for the '
      + 'permanent major factors, which include a homozygous or combined thrombophilia and a myeloproliferative neoplasm. Source: Baveno VIII Fig. 5, 9.5, 9.10a, '
      + '9.10b, supplement Table S4.',
  },
  a5: {
    title: 'Budd–Chiari syndrome with ascites despite medical treatment',
    line: 'With the hepatic veins thrombosed, the shunt runs from the portal vein directly to the IVC. Two months later the portosystemic gradient (PSG) is {ppg}, and '
      + 'the ascites is {asc}.',
    notes: 'In Budd–Chiari syndrome the blood that enters the sinusoids cannot leave through the hepatic veins. The sinusoidal pressure rises, and ascites forms. The '
      + 'treatment is stepwise. Every patient receives anticoagulation, which is started as soon as possible and continued long term, including after a transplant. '
      + 'A suitable stenosis is actively sought and is treated by angioplasty or stenting. A TIPS is placed when medical treatment is not enough and recanalization '
      + 'is not possible or has failed. Liver transplant is the final step. '
      + '¶ A standard TIPS starts from a hepatic vein, and in this patient all of them are thrombosed. The stent therefore runs through the caudate lobe into the '
      + 'inferior vena cava (IVC). This is a direct intrahepatic portosystemic shunt (DIPS). The values given here are calculated without the anticoagulant, so the '
      + 'change is due to the shunt alone. Source: Baveno VIII 8.31 to 8.34; Amjad and Thuluvath 2026.',
  },
  menu: {
    title: 'Portal pressure gradient and shunted flow after each treatment',
    line: 'From {ppg}, the drugs lower the PPG a little, and the liver blood flow falls with it. Carvedilol lowers the PPG at least as much as propranolol. A TIPS or '
      + 'shunt lowers it further and diverts the most portal blood.',
    notes: 'Both drugs decrease the cardiac output and constrict the splanchnic arterioles. Less blood flows into the portal vein, so the gradient falls, and the liver '
      + 'receives less portal blood too. Carvedilol also lowers the intrahepatic resistance. In one long-term randomized comparison (Hobolth 2012) the difference '
      + 'between the two drugs was not statistically significant, while a pooled analysis of five trials (Sinagra 2014) favors carvedilol. '
      + '¶ The shunts divert portal blood from the liver, and they are reserved for patients whom drugs and banding cannot control. In the figure each dot is this '
      + 'patient’s calculated state after one treatment, and the ring is his current state. The horizontal axis is the share of portal blood diverted around the '
      + 'liver. Source: Brujats and Villanueva 2024.',
  },
  relation: {
    title: 'Effect of each treatment on the HVPG and the PPG',
    line: 'Each ring is one of the five cases before treatment, and each dot is the same case after it. Carvedilol lowers both gradients, and anticoagulation lowers '
      + 'the PPG alone. After a TIPS or a DIPS the HVPG is not read, and in Budd–Chiari syndrome it cannot be read, so those cases have no dot.',
    notes: 'The HVPG is on the x-axis and the PPG on the y-axis, with the cut-offs used throughout (HVPG 5 and 10, PPG {fact:gradient.gt-5-mmhg}). An HVPG of '
      + '{fact:hvpg.ormore-10-mmhg} or more is clinically significant portal hypertension (CSPH), whatever the PPG. '
      + '¶ The two patients with cirrhosis start from their own rings, and the ring of the man with tense ascites is slightly higher. Carvedilol lowers the portal '
      + 'inflow and, modestly, the intrahepatic resistance, so the fall is small. The TIPS creates a channel that bypasses the sinusoids, so its fall is much '
      + 'larger. The gradient read after it is the PSG. '
      + '¶ The two patients with PVT and the patient with Budd–Chiari syndrome start with a high PPG for their HVPG. In cirrhosis the thrombus adds a pressure drop '
      + 'upstream of the sinusoids, and the HVPG alone would miss it. In Budd–Chiari syndrome the hepatic veins cannot be wedged, so she has no point in the figure. '
      + 'Source: Baveno VIII 6.3, 9.19; AASLD 2024 Table 1.',
  },
  summary: {
    title: 'Summary of the choice of treatment',
    line: 'After a bleed the choice depends on the criteria for a preemptive TIPS, and in ascites on the source of the fluid. In thrombosis it depends on where the '
      + 'thrombus raises the pressure, and in Budd–Chiari syndrome on where a shunt can drain.',
    notes: 'Each row of the table shows the case after the treatment that it names. A TIPS cannot drain into a thrombosed hepatic vein, and a DIPS reaches the IVC '
      + 'instead. Prehepatic thrombosis is treated by recanalizing the vein, with or without cirrhosis.',
  },
};
