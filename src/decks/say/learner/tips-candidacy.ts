// Who should get a TIPS: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TIPS_CANDIDACY: Readonly<Record<string, LearnerFields>> = {
  pre: {
    title: 'Bilirubin, MELD and the preemptive TIPS',
    line: 'In this patient a covered TIPS is placed within {fact:tips.window.max}, ideally within 24, to lower the PPG of {ppg}. Once he meets the criteria, his '
      + 'bilirubin and MELD do not exclude it.',
    notes: 'A TIPS connects the portal vein to a hepatic vein, and it lowers the portal pressure directly. The portal pressure at the time of a variceal bleed strongly '
      + 'affects the outcome. A high HVPG predicts both treatment failure and death, and for this reason the patients at highest risk are considered for a TIPS '
      + 'early, before they rebleed. This is called a preemptive TIPS. '
      + '¶ Baveno VIII sets the criteria for a preemptive TIPS after bleeding from esophageal varices or gastroesophageal varices type 1 (GOV1). They are Child–Pugh '
      + 'C 10 to 13, Child–Pugh B >7 with active bleeding at the first upper endoscopy (EGD), or an HVPG of {fact:hvpg.ormore-20-mmhg} or more at the time of the '
      + 'bleed. Once these criteria are met, acute-on-chronic liver failure, overt encephalopathy and severe alcohol-associated hepatitis are not absolute '
      + 'contraindications. '
      + '¶ AASLD 2024 gives the same Child–Pugh criteria. Its text adds that mortality after a preemptive TIPS is high when the MELD score is above 19, but it is '
      + 'still lower than with standard therapy. Transplant candidacy is assessed promptly. Source: Baveno VIII 5.31, 5.33; AASLD 2024 statement 32; Augustin 2011.',
  },
  trials: {
    title: 'Trials of the preemptive TIPS',
    line: 'Two trials tested a preemptive TIPS. In the first it was placed within the window after a high-risk esophageal bleed, and in the second after a fundal '
      + 'bleed controlled with glue. Both trials favored the TIPS.',
    notes: 'Band ligation obliterates the varices and does not change the portal pressure, so the pressure that caused the bleed remains. The first trial of a '
      + 'preemptive TIPS (García-Pagán, N Engl J Med 2010) enrolled patients at high risk of treatment failure, who were Child–Pugh C or were Child–Pugh B and still '
      + 'bleeding at endoscopy. They were assigned to a covered TIPS within the window or to drugs with band ligation, and more patients were alive at a year with '
      + 'the TIPS. This trial is the basis of the Baveno VIII recommendation for esophageal and GOV1 bleeds. '
      + '¶ GAVAPROSEC (Cervoni, Lancet Gastroenterol Hepatol 2025) enrolled patients whose bleed from fundal varices (GOV2 or IGV1) was controlled with glue. They '
      + 'were assigned to a preemptive TIPS or to glue with a beta-blocker, and more patients were alive without significant rebleeding at a year with the TIPS. '
      + 'After a GOV2 or IGV1 bleed, Baveno VIII makes a TIPS, with or without embolization, as soon as possible the preferred definitive treatment. '
      + '¶ Both were small, open-label trials from expert centers, so the reported percentages are imprecise. Source: Baveno VIII 5.31, 5.41.',
  },
  'pre-age': {
    title: 'Age and the preemptive TIPS criteria',
    line: 'She qualifies on Child–Pugh, and her kidney and heart are within the trials\' limits. At 79 she is older than the age that Baveno VIII names for a '
      + 'preemptive TIPS, so for now she receives carvedilol and banding. Her PPG is {ppg}.',
    notes: 'The preemptive TIPS trials behind Baveno VIII 5.31 enrolled patients {fact:tips.preemptive.trial-age} with a creatinine under {fact:creatinine.under-3-mgdl} and no heart failure. Older '
      + 'patients and patients with severe kidney disease or heart failure were therefore not studied. The footnote of the Baveno VIII bleeding algorithm (Fig. 3) '
      + 'makes the same three conditions part of the preemptive TIPS criteria, and age above 75 is research question RA5.10. '
      + '¶ This patient meets the Child–Pugh criterion of 5.31 but not the age condition. A TIPS is reconsidered if she rebleeds or if the bleeding is not '
      + 'controlled. Source: Baveno VIII 4.13, 5.31, 5.36, 5.37, Fig. 3, RA5.10; AASLD 2024.',
  },
  late: {
    title: 'TIPS after the 72-hour window',
    line: 'He meets the preemptive criteria, but the stent can be placed only on day 5. He is Child–Pugh C, and day 5 is within {fact:tips.late.cps-c}, the window '
      + 'Baveno VIII allows, so the TIPS is placed. His PPG is {ppg}.',
    notes: 'Rebleeding and death after a variceal bleed are concentrated in the first 6 weeks. A patient who misses the preferred window therefore remains at '
      + 'risk for some time after it closes. Baveno VIII adds a new statement for this patient (level of evidence 4, a weak recommendation). A later TIPS may '
      + 'still provide benefit when it is placed inside the windows given for Child–Pugh C and for Child–Pugh B with active bleeding. ¶ The target does not '
      + 'change, because the preemptive recommendation is to place the stent within {fact:tips.window.max}, ideally {fact:interval.within-24-hours}. The later '
      + 'TIPS is meant for the patient who bleeds before a weekend or who presents to a center without TIPS on site. AASLD 2024 adds that transfer to a center '
      + 'that can place one should be considered. Source: Baveno VIII 5.31, 5.32; AASLD 2024; Augustin 2011.',
  },
  rescue: {
    title: 'Rebleeding on carvedilol and banding',
    line: 'On carvedilol and after banding, his PPG is {ppg}. The bleed has returned despite both, and this is an indication to consider a TIPS. If bleeding does not '
      + 'stop, a covered esophageal stent, preferred over balloon tamponade, is the bridge to a salvage TIPS.',
    notes: 'Carvedilol lowers the portal pressure, and band ligation obliterates the varices. A patient who rebleeds despite this secondary prophylaxis has received '
      + 'both treatments, and Baveno VIII says that a TIPS should then be considered. The prophylaxis it names is carvedilol or a nonselective beta-blocker (NSBB) '
      + 'plus banding. A TIPS placed for this reason is called a rescue TIPS. '
      + '¶ A salvage TIPS is placed for bleeding that drugs and endoscopy do not control, or that returns {fact:interval.within-5-days}, which Baveno VIII defines '
      + 'as treatment failure. It is considered case by case, regardless of age, Child–Pugh class or MELD score. A preemptive TIPS is decided in the first 72 hours '
      + 'on the criteria of Baveno VIII 5.31. A rescue TIPS comes later, after prophylaxis has failed, in a patient who did not meet them. AASLD 2024 uses the words '
      + 'differently, because it also calls a TIPS for an early rebleed despite vasoactive therapy and banding a rescue TIPS. These notes keep the Baveno VIII '
      + 'meaning. '
      + '¶ The esophageal stent that Baveno VIII describes is a dedicated covered self-expanding metal stent, and it bridges to a TIPS or a transplant. AASLD 2024 '
      + 'notes that these stents are not FDA approved in the United States. It accepts either device and recommends the stent where it is available, so most US '
      + 'centers use balloon tamponade. The “Resuscitating an acute variceal bleed” talk describes the bridge. '
      + '¶ AASLD 2024 also recommends a TIPS especially when the rebleed comes within the first 6 weeks. It recommends a TIPS as the first treatment to prevent '
      + 'rebleeding only in patients who have another indication. Source: Baveno VIII 4.13, 5.16, 5.35, 5.36, 5.37; AASLD 2024 statements 34, 35.',
  },
  ascites: {
    title: 'TIPS for recurrent ascites',
    line: 'Her ascites is {asc} with a PPG of {ppg}. Her liver, heart and kidneys pass the checks, so a TIPS is considered, and it is discussed together with liver '
      + 'transplant.',
    notes: 'Ascites is called recurrent when it returns on three or more occasions {fact:interval.within-12-months} despite sodium restriction and diuretics. It is '
      + 'called refractory when it cannot be mobilized, when it recurs early, or when it cannot be treated with diuretics because of their complications. This '
      + 'patient needs a paracentesis every two weeks on full diuretics, because paracentesis removes the fluid and leaves the sinusoidal pressure and the renal '
      + 'sodium retention unchanged. '
      + '¶ A TIPS lowers the sinusoidal pressure. Baveno VIII grades the recommendation for a TIPS in recurrent or refractory ascites level 1, strong, and '
      + 'recommends that it be discussed jointly with liver transplantation. The renal function is staged first. '
      + '¶ The covered-stent trial enrolled patients who needed repeated large-volume paracentesis. The benefit depends on careful selection, and it is largest in '
      + 'younger patients with a low MELD score, with a smaller covered stent and a complete response. Source: Baveno VIII 6.3, 6.4, 6.9; AASLD 2021; Garbuzenko and '
      + 'Arefyev 2019.',
  },
  price: {
    title: 'Ascites and liver blood flow after a TIPS',
    line: 'Two months after the TIPS the ascites is {asc} and the PSG is {ppg}. About {shunt} of the blood bypasses the liver, but the liver blood flow remains '
      + 'at {liver} of normal because the arterial flow makes up part of the difference.',
    notes: 'The stent is a low-resistance path for portal blood to the right heart. The portal pressure falls, the sinusoidal pressure falls with it, and less fluid '
      + 'filters into the liver tissue. In this patient the ascites decreases over several weeks without disappearing. '
      + '¶ The kidneys also retain less sodium. The urine sodium rises and the renin falls over the weeks after the stent is placed. Quiroga and colleagues found '
      + 'the same in 17 patients with refractory ascites a month after a TIPS, with the arterial pressure unchanged (Hepatology 1995). Many patients then need fewer '
      + 'paracenteses, but some still need them months later (Quiroga, PMID 7705810, and Piecha, PMID 32039356). In refractory ascites, patients with 8 mm covered '
      + 'stents needed repeat paracentesis more often than those with 10 mm stents, and the encephalopathy rates were similar (Miraglia, PMID 28121521). '
      + '¶ The blood that flows through the stent does not perfuse the sinusoids. When the portal flow to the sinusoids decreases, adenosine accumulates around the '
      + 'hepatic arterioles and dilates them, and the arterial flow increases. Some of this arterial blood also leaves through the stent, and the shunt fraction '
      + 'counts both the portal and the arterial blood. Source: AASLD 2021; Baveno VIII 6.5; PMID 7705810; Eipel 2010.',
  },
  reserve: {
    title: 'Fibrosis and liver blood flow after a TIPS',
    line: 'In this patient the stent leaves {liver} of normal liver blood flow and an HE risk index of {he} (0 to 1, not a chance of HE). A less fibrotic liver keeps '
      + 'more flow, and a more fibrotic liver keeps less.',
    notes: 'After a TIPS the portal blood has two paths to the systemic veins, the stent and the sinusoids, and it divides between them according to their resistance. '
      + 'Only the degree of fibrosis is varied here, and no MELD score or bilirubin is assigned. The HE risk index is calculated from the share of the blood that '
      + 'bypasses the liver and the flow that still reaches it. It was made for this illustration, it is not a validated clinical score, and it does not estimate '
      + 'the probability of encephalopathy. '
      + '¶ AASLD 2021 reports a survival benefit of TIPS in refractory ascites, which may be especially true in patients with a low MELD score.',
  },
  meld: {
    title: 'MELD and the elective TIPS',
    line: 'A MELD that does not exclude a preemptive TIPS argues against an elective one. In this patient the liver blood flow is only {liver} of normal before any '
      + 'stent.',
    notes: 'AASLD 2021 regards patients with a MELD score of 18 or more as in general poor candidates for TIPS. Baveno VIII sets no MELD threshold for TIPS, and its '
      + 'only MELD 18 is for the risk of post-banding ulcer bleeding. ALTA (2022) prefers a multidisciplinary decision to an absolute cut-off. US transplant '
      + 'allocation now uses MELD 3.0, and the score given here is the original MELD. '
      + '¶ A TIPS reduces the portal flow to the liver, and the liver depends on an increase in hepatic arterial flow to compensate. In advanced cirrhosis the '
      + 'capacity for this increase is often already diminished, and liver function can worsen. Advanced age, cardiopulmonary insufficiency and sarcopenia '
      + 'predispose to more complications and to encephalopathy. '
      + '¶ Patients with refractory ascites and liver dysfunction that precludes TIPS should be considered for liver transplant. Baveno VIII advises discussing TIPS '
      + 'and transplant together and staging the renal function. Source: Baveno VIII 5.33, 5.47, 6.4, 6.9; AASLD 2021; Roccarina 2026.',
  },
  heart: {
    title: 'Raised right atrial pressure',
    line: 'His right atrial pressure is {ra}, and the portal vein pressure is {pv}.',
    notes: 'This patient has right heart failure with tricuspid regurgitation in addition to cirrhosis. The hepatic veins have no valves, so the raised right atrial '
      + 'pressure is transmitted back through them to the sinusoids. The regurgitant jet also carries the atrial pressure back into the hepatic veins, and the '
      + 'hepatic and portal Doppler waveforms become pulsatile. The “Congestion: SOS, the heart and the IVC” talk explains these waveforms. '
      + '¶ The HVPG is the wedged hepatic vein pressure minus the free hepatic vein pressure. Right-sided congestion raises both pressures together, so in pure '
      + 'congestion the HVPG stays normal or low. In this patient it is still raised, which suggests that both the liver and the heart contribute. Source: Fortea '
      + '2020.',
  },
  'heart-2': {
    title: 'Congestion as a cause of ascites',
    line: 'The HVPG of {hvpg} and the PPG of {ppg} are measured against the same raised pressure, so they understate the portal pressure. Congestion, together with '
      + 'the sinusoidal resistance, drives the ascites.',
    notes: 'The reference for the PPG is the pressure in the inferior vena cava (IVC), and it rises with the right atrial pressure. An ascitic fluid protein '
      + '{fact:protein.gt-2p5-gdl} also points to a cardiac source, because the congested sinusoids keep their fenestrae and protein passes into the fluid. '
      + '¶ Baveno VIII names cardiac failure with encephalopathy as the risk of overshunting, and cardiopulmonary insufficiency is among the risks of complications '
      + 'after TIPS. None of the guidelines here gives a right atrial pressure above which a TIPS is refused. Source: Baveno VIII 6.5; AASLD 2021; Fortea 2020.',
  },
  'heart-stent': {
    title: 'Effect of a TIPS on the right heart',
    line: 'With the stent, the right atrial pressure rises from {ra@heart} to {ra} and the cardiac output from {co@heart} to {co}. The portosystemic gradient falls to '
      + '{ppg}, but the heart does not improve.',
    notes: 'On the first day after the stent is placed, portal blood reaches the right atrium without passing through the liver, and the cardiac preload increases. A '
      + 'failing right ventricle responds to a sudden increase in preload with a higher atrial pressure and little increase in output. A patient whose right atrial '
      + 'pressure is already high before the procedure is more likely to develop symptomatic heart failure after it. In the weeks that follow, the ascites drains '
      + 'and the right atrial pressure falls, but it stays high. '
      + '¶ For this reason a congested heart is assessed and treated first, with the cardiologist, before any shunt is placed. The absence of heart failure is also '
      + 'among the conditions for a preemptive TIPS. Source: Baveno VIII Fig. 3; Manguso 2022.',
  },
  he: {
    title: 'Previous overt encephalopathy',
    line: 'Baveno VIII advises a review of her encephalopathy history and medicines, and rifaximin is considered before the stent. Her HE risk index with the '
      + 'stent is {he} (0 to 1, not a chance of HE).',
    notes: 'The liver removes ammonia from portal blood by converting it to urea. After a TIPS part of the portal blood bypasses the liver, so more ammonia reaches the '
      + 'systemic circulation and the brain. A patient who has already had overt encephalopathy is therefore assessed with care before an elective TIPS. '
      + '¶ The recommendation to consider rifaximin is strong. The rifaximin trial enrolled patients scheduled for TIPS for ascites or to prevent rebleeding. '
      + '¶ A wider stent diverts more portal blood, so for ascites the smallest effective diameter is used. If encephalopathy returns after the stent despite '
      + 'treatment, reducing or occluding the stent may be considered. Source: Baveno VIII 6.5, 6.14, 6.15, 6.16, 6.17; AASLD 2021; Kerbert 2026.',
  },
  age: {
    title: 'Age and frailty',
    line: 'At 72 he is assessed individually, and frailty alone does not exclude a TIPS. The whole clinical picture is considered, and TIPS and liver transplant '
      + 'are discussed together.',
    notes: 'Baveno VIII addresses recurrent or refractory ascites or hydrothorax in selected adults of 70 years or more, with the benefit weighed against the risk '
      + '(weak recommendation). The age range of the preemptive TIPS trials ({fact:tips.preemptive.trial-age}) belongs to a different decision. '
      + '¶ Skeletal muscle also removes ammonia from the blood, and this path matters more when the liver removes less. A patient with sarcopenia is therefore at '
      + 'increased risk of encephalopathy. Sarcopenia and frailty can improve after TIPS, but they also predict poor outcomes, so they are weighed in the work-up. '
      + '¶ A liver tumor is not an absolute contraindication unless it lies along the TIPS tract. Source: Baveno VIII 4.15, 4.19, 6.8; Lee and Lee 2022.',
  },
  summary: {
    title: 'Summary of the decision',
    line: 'The indication is established first. The hepatic, cardiac, renal and neurologic status then determine whether the benefit outweighs the risk.',
    notes: 'In each of the nine patients the stent lowers the PPG, and a wider stent returns more portal blood directly to the right atrium. Portal decompression '
      + 'is therefore accompanied by less portal perfusion of the liver and more cardiac preload. A failing liver tolerates the loss of portal blood poorly, and '
      + 'a congested heart tolerates the extra volume poorly, so an elective TIPS for ascites is weighed against both. ¶ A preemptive or rescue TIPS for a bleed '
      + 'is placed more readily. A remote episode of encephalopathy, age and frailty are weighed with the rest, and each is a reason to exclude a TIPS only where '
      + 'the guideline states it.',
  },
};
