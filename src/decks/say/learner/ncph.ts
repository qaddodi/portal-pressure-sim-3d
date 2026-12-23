// Presinusoidal portal hypertension: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const NCPH: Readonly<Record<string, LearnerFields>> = {
  patient: {
    title: 'Varices with normal liver function',
    line: 'This young adult has varices of {varix}, a spleen length of {spleen} and platelets of {plt}, but no jaundice, no ascites and normal liver tests.',
    notes: 'Noncirrhotic portal hypertension typically presents with a first variceal bleed or with incidental splenomegaly. The pressure is high in the portal vein '
      + 'and in the veins that drain into it, so varices form and the spleen becomes congested and enlarges. The enlarged spleen holds more platelets, and the '
      + 'platelet count falls. The hepatic reserve is preserved, and for this reason the bleed is usually well tolerated. '
      + '¶ Worldwide, schistosomiasis is a leading cause. Where it is absent, porto-sinusoidal vascular disorder is the most common intrahepatic cause.',
  },
  tract: {
    title: 'Obstruction of the portal venules in schistosomiasis',
    line: 'Schistosome eggs lodge in the portal venules. Granulomas and fibrosis narrow the venules, and the sinusoids downstream stay at {sin}.',
    notes: 'Adult Schistosoma mansoni and S. japonicum live in the mesenteric veins, and their eggs embolize to the liver in the portal blood. A granulomatous reaction '
      + 'forms around the trapped eggs and obliterates the small vessels. The granulomas heal as periportal (pipestem) fibrosis. '
      + '¶ The resistance of the narrowed venules increases, and the pressure rises in the portal vein upstream of them. The sinusoids and the hepatocytes lie '
      + 'downstream and are spared. This is why liver function is preserved and ascites is less common. '
      + '¶ Praziquantel treats the infection and is part of her care, but it does not reliably reverse the periportal fibrosis that has already formed. When the '
      + 'fibrosis does regress, it regresses slowly (on ultrasound from 7 months to more than 2 years after treatment). Regression is more frequent with earlier '
      + 'treatment, and it also occurs in some adults. The portal hypertension therefore persists, and she still needs variceal prophylaxis and bleeding management '
      + 'as in cirrhosis. The evidence for choosing among beta-blockers, ligation, surgery and TIPS in hepatosplenic schistosomiasis is limited. Source: Richter, '
      + 'Acta Trop 2003, PMID 12745135; Tamarozzi, PLoS Negl Trop Dis 2021, PMID 33764979.',
  },
  wedge: {
    title: 'The HVPG in presinusoidal resistance',
    line: 'The resistance is presinusoidal, so the HVPG is {hvpg}. The portal vein pressure is {pv}, which gives a PPG of {ppg} over the vena cava. The wedged '
      + 'catheter does not detect this gradient.',
    notes: 'When a balloon occludes a hepatic vein, the wedged pressure becomes equal to the pressure in the sinusoids. In presinusoidal disease the blood loses its '
      + 'pressure in the portal venules, before it reaches the sinusoids. The HVPG is therefore normal or only mildly elevated, and it underestimates the portal '
      + 'pressure, often by a wide margin. A normal HVPG in a patient with varices or splenomegaly points to a presinusoidal or prehepatic cause. '
      + '¶ The portal pressure can be measured directly at TIPS, with a percutaneous transhepatic needle or with an EUS-guided needle. The PPG given here is the '
      + 'porto-caval gradient. The EUS-guided gradient is a different subtraction, the left portal vein minus the left hepatic vein.',
  },
  eus: {
    title: 'Direct measurement by endoscopic ultrasound',
    line: 'An EUS-guided needle passed through the stomach measures the pressures in the portal and hepatic veins. In this patient the EUS-PPG is {eus} with the '
      + 'portal vein at {pv}. The HVPG was {hvpg}.',
    notes: 'A linear echoendoscope in the proximal stomach images the left lobe of the liver. The needle enters the left portal vein first and then the left hepatic '
      + 'vein, and both pressures are measured with one needle in one session. The needle measures the pressure inside the portal vein itself, so the gradient '
      + 'detects the presinusoidal resistance that the HVPG misses. '
      + '¶ The absolute portal vein pressure is read together with the gradient, because it is the pressure to which the portal system is exposed. A recent '
      + 'multicenter study of cirrhotic and noncirrhotic patients together found that its discrimination of later decompensation was comparable to the gradient’s '
      + '(Tarantino 2026). The cohort was not PSVD alone, so the study gives no PSVD threshold. '
      + '¶ The measurement is done in expert centers under sedation, which can lower the measured pressures. Its value in PSVD or noncirrhotic portal fibrosis '
      + '(NCPF) is still a research question for Baveno VIII, so it is not a standard test. Source: Baveno VIII RA8.18, RA8.24.',
  },
  'eus-ladder': {
    title: 'Segments spanned by the three gradients',
    line: 'The HVPG is {hvpg:0}. The EUS-PPG starts in the portal vein, upstream of the resistance, and is {eus:0}, close to the PPG of {ppg:0}.',
    notes: 'The three gradients begin and end at different points. The HVPG is the wedged minus the free hepatic venous pressure, and it spans the sinusoids only. The '
      + 'EUS-PPG runs from the left portal vein to the left hepatic vein, so it includes the portal tracts. The PPG begins in the portal vein and runs on to the '
      + 'inferior vena cava. The resistance in this patient lies in the portal tracts, and only the last two gradients include it. '
      + '¶ This comparison illustrates the physiology and does not establish a preferred diagnostic test. Source: Baveno VIII RA8.18, RA8.24.',
  },
  'wedge-valid': {
    title: 'Validity of a low HVPG',
    line: 'The balloon isolates the segment and the tracing is clean, so the HVPG of {hvpg} is a valid measurement. It is low because it spans only the sinusoids.',
    notes: 'A wedged pressure is valid when the segment behind the balloon is isolated. The balloon seals the hepatic vein, the column of blood behind it becomes '
      + 'static and equilibrates with the sinusoids upstream, and the tracing loses its pulsatility. In presinusoidal resistance the sinusoidal pressure is near '
      + 'normal. A clean, valid HVPG is therefore low in these patients, and it is not evidence against portal hypertension. Source: Baveno VIII; Seijo 2012 (PMID '
      + '22721839).',
  },
  'wedge-direct': {
    title: 'The direct gradient across the portal tracts',
    line: 'The portal vein pressure is {pv}, and the EUS-PPG is {eus}. The HVPG of {hvpg} does not show that gradient, because the wedged catheter lies downstream of '
      + 'the resistance.',
    notes: 'The pressure falls steeply across the narrowed portal venules. The EUS-guided gradient begins in the left portal vein, before this fall, and it crosses the '
      + 'portal tracts that the wedged catheter never samples. The hepatic vein pressure used in the subtraction is the free pressure. Source: Santopaolo 2025 (PMID '
      + '40251984); Bissonnette 2012 (PMID 22554152); Baveno VIII.',
  },
  'wedge-leak': {
    title: 'Hepatic vein communications and the wedged pressure',
    line: 'A small injection of contrast should stay in the occluded vein. In this patient it fills a neighboring hepatic vein through a communication, so the segment '
      + 'is not isolated and no HVPG is reported.',
    notes: 'Hepatic vein-to-vein communications are common in idiopathic portal hypertension and can prevent a reading (Seijo 2012, PMID 22721839; EASL vascular liver '
      + 'disease guidance). Blood leaves the occluded segment through the neighboring vein. The column of blood behind the balloon is then no longer static, and it '
      + 'no longer equilibrates with the sinusoids alone. In this situation the wedged pressure is underestimated. The tracing is unstable, the venogram shows '
      + 'contrast leaving the segment, and the reading is not reported. Source: Møller 2025.',
  },
  'wedge-rewedge': {
    title: 'Repositioning of the balloon',
    line: 'The balloon is deflated, the catheter is advanced past the communication, and the balloon is inflated again. The contrast now stays in the vein and the '
      + 'tracing settles.',
    notes: 'When the balloon lies beyond the branch, the segment that it seals no longer includes the communication. Blood cannot leave this segment, and the column '
      + 'behind the balloon becomes static again. The wedge is confirmed with a second small injection of contrast that stays in place. Source: Seijo 2012 (PMID '
      + '22721839); Baveno VIII.',
  },
  'wedge-revalid': {
    title: 'The HVPG after repositioning',
    line: 'With the segment isolated, the HVPG is {hvpg}. The portal vein pressure is still {pv} and the EUS-PPG {eus}. The difference lies upstream of the sinusoids, '
      + 'where the wedged catheter does not reach.',
    notes: 'The valid HVPG after repositioning is still low, as is usual in presinusoidal disease. The communication therefore explains why a reading was lost, but it '
      + 'does not explain the low value. '
      + '¶ The two gradients also lie in different parts of the liver. The EUS gradient lies across the left lobe, from its portal branch to its hepatic vein. The '
      + 'HVPG lies across the sinusoids of the right lobe, from the wedged to the free right hepatic vein. Source: Santopaolo 2025 (PMID 40251984); Bissonnette 2012 '
      + '(PMID 22554152); Baveno VIII.',
  },
  stiff: {
    title: 'Liver and spleen stiffness in presinusoidal disease',
    line: 'In presinusoidal disease such as schistosomiasis or PSVD, liver stiffness (LSM) stays low despite portal hypertension. In this patient it is {lsm}, '
      + '{fact:lsm.lt-10-kpa}. In cirrhosis the LSM tracks the HVPG. Varices with a normal LSM point to a noncirrhotic cause.',
    notes: 'The LSM rises with fibrosis and with hepatic congestion. In presinusoidal and prehepatic disease the parenchyma is not cirrhotic and the sinusoidal '
      + 'pressure is near normal, so the LSM is normal or only mildly elevated. ¶ The splenic vein drains into the portal vein upstream of the resistance, and '
      + 'the spleen is exposed to the high pressure. Spleen stiffness (SSM), where available, is therefore typically high, and it tracks the portal pressure. '
      + 'Baveno VIII counts an SSM {fact:ssm.gt-40-kpa} as a specific sign of portal hypertension in PSVD. ¶ The LSM and platelet rules for omitting a screening '
      + 'EGD in cirrhosis do not apply in PSVD. EGD is performed at diagnosis unless the SSM is {fact:ssm.spare} with a bilirubin {fact:bilirubin.lt-1-mgdl}. '
      + 'Source: Baveno VIII 8.44, 8.46, 8.47.',
  },
  psvd: {
    title: 'Porto-sinusoidal vascular disorder',
    line: 'In another patient, without schistosomiasis, the same picture comes from obliterative portal venopathy. The portal venules narrow, and in some tracts they '
      + 'disappear. Liver biopsy makes the diagnosis.',
    notes: 'Porto-sinusoidal vascular disorder (PSVD) replaces older names such as idiopathic noncirrhotic portal hypertension and hepatoportal sclerosis. It is '
      + 'associated with immune disorders and immunodeficiency, with thiopurines, oxaliplatin and didanosine, with HIV and with thrombophilia. Diseases that injure '
      + 'the small and medium branches of the portal vein are likely causes. When these branches are obliterated, the resistance within the liver increases. '
      + '¶ The biopsy shows no cirrhosis. Besides obliterative portal venopathy it can show nodular regenerative hyperplasia or incomplete septal fibrosis. '
      + 'Hepatosplenic schistosomiasis excludes the diagnosis. '
      + '¶ As in schistosomiasis, the HVPG and the LSM underestimate the severity of the portal hypertension. Portal vein thrombosis (PVT) can coexist, so Doppler '
      + 'ultrasound is advised {fact:afp.every-6-months} once there are signs of portal hypertension. Source: Baveno VIII Table S2, 8.40, 8.50; Jin and Choi 2023.',
  },
  'psvd-venule': {
    title: 'Obliterative portal venopathy',
    line: 'The artery and the bile duct are found first in this portal tract, and then the venule, which has narrowed to a small opening inside a thick wall. The '
      + 'tracts differ. Some are spared, some are narrowed, and one has no venule. The narrowed venule leads into its sinusoid.',
    notes: 'Obliterative portal venopathy is the lesion most often found in PSVD. A portal tract normally holds a venule, an arteriole and a bile duct, and the venule '
      + 'is the largest of the three. In this disease the venule can be narrowed or absent, so on a biopsy the artery and the duct are located first, and the venule '
      + 'is then looked for beside them. '
      + '¶ The lesion ranges from a narrowed lumen to a venule that has disappeared. A narrowed venule inside a thickened muscular wall is called muscularized. The '
      + 'tracts are affected unevenly, and a neighboring tract can look normal. The figure shows a mixture of spared, narrowed and closed tracts, and their '
      + 'proportions are not measured values. '
      + '¶ Baveno VIII counts muscularized portal venules, or stenosis of the portal venules in {fact:share.ormore-50-pct} or more of the portal tracts, as a major '
      + 'histologic criterion (8.43). A venule that has disappeared cannot carry portal blood to its sinusoids, and this is why the resistance lies upstream of '
      + 'them. Source: Baveno VIII 8.43; the 2026 multisociety consensus (Hernandez-Gea et al., Hepatol Int 2026, PMID 42207228).',
  },
  'psvd-sinusoid': {
    title: 'The sinusoid beyond a narrowed venule',
    line: 'Beyond the narrowed venule the sinusoid stays open, and in some biopsies it is patchily widened. The wedged catheter reads downstream of the block, so the '
      + 'HVPG is {hvpg} while the portal vein pressure is {pv}.',
    notes: 'In PSVD the block lies in the portal venules, and the sinusoid itself is not narrowed. The blood speeds up as it passes through the narrow lumen, loses '
      + 'pressure there, and enters the sinusoid at a near-normal pressure. For this reason the HVPG stays normal or only mildly elevated when the portal vein '
      + 'pressure is high. '
      + '¶ Patchy, nonzonal sinusoidal dilatation is among the less specific lesions in the EASL vascular liver disease guideline. Megasinusoids with fibrosis were '
      + 'one of the subtypes in a series of PSVD biopsies (Bihari et al., J Clin Pathol 2025, PMID 38242555).',
  },
  'psvd-stain': {
    title: 'Collagen in porto-sinusoidal vascular disorder',
    line: 'The collagen stays in the portal tracts, and no septa surround nodules. That absence is part of the diagnosis, and it is why the LSM is only {lsm}.',
    notes: 'The trichrome stain shows collagen, and in PSVD it shows only the collagen of the portal tracts. Thin, incomplete septa can occur, and they are one of the '
      + 'specific lesions (incomplete septal fibrosis). The portal venules are narrowed or absent (obliterative portal venopathy). A reticulin stain shows nodular '
      + 'regenerative hyperplasia better than the trichrome does. '
      + '¶ A biopsy counts as adequate at 15 mm or more with a fragment of 10 mm or more, or when an expert pathologist finds it adequate. Source: Baveno VIII 8.41.',
  },
  'psvd-nodules': {
    title: 'Nodular regenerative hyperplasia and cirrhosis on reticulin stain',
    line: 'Under reticulin both livers look nodular. The stain outlines the cell plates, and it does not show whether collagen surrounds the nodules.',
    notes: 'Nodular regenerative hyperplasia is defined by hepatocellular nodules throughout the liver with no fibrous septa between them (Wanless 1990). It is thought '
      + 'to be an adaptation of the hepatocytes to uneven blood flow. The nodules are small, with broad plates of hypertrophic hepatocytes inside them and '
      + 'compressed, atrophic plates between them. '
      + '¶ Reticulin outlines this pattern better than the trichrome does, because the network crowds along the edges of the nodules. Cirrhosis can look the same '
      + 'under reticulin. The stain that separates the two is the trichrome, which shows whether collagen runs from tract to tract. '
      + '¶ The figure shows the nodules centered on tracts that still have a venule, which follows the interpretation given by Wanless and is not a measured rule. '
      + 'Source: Wanless 1990 (PMID 2189821); Bartow et al., Am J Clin Pathol 2025 (PMID 39213447); Shui 2025.',
  },
  'psvd-nodules-trichrome': {
    title: 'Nodular regenerative hyperplasia and cirrhosis on trichrome stain',
    line: 'In nodular regenerative hyperplasia the blue collagen stays at the portal tracts. In cirrhosis it runs from tract to tract and surrounds the nodules.',
    notes: 'The figure shows the same two fields as the reticulin stain. The portal tracts contain collagen in both conditions, so collagen at the tracts does not '
      + 'distinguish them. The septa distinguish them, because cirrhosis forms bands of collagen and nodular regenerative hyperplasia forms none. For this reason a '
      + 'biopsy needs both a reticulin stain and a trichrome. Source: Wanless 1990 (PMID 2189821); Baveno VIII 8.43.',
  },
  'nrh-no-ph': {
    title: 'Nodular regenerative hyperplasia without portal hypertension',
    line: 'A patient with nodular regenerative hyperplasia on the biopsy has an HVPG of {hvpg}, a portal vein pressure of {pv} and platelets of {plt}.',
    notes: 'In 2,500 consecutive autopsies, Wanless found nodular regenerative hyperplasia in 2.6% of livers. Small portal veins were obliterated in every one of these '
      + 'livers, but only {fact:nrh.ph-autopsy} had portal hypertension. Series of patients referred because of varices or ascites show the other end of the range, '
      + 'because the patients were selected for portal hypertension. '
      + '¶ The relation between the nodules and the pressure has been interpreted in two ways. Wanless considered the nodules a response to an uneven distribution '
      + 'of blood flow. Bissonnette considered that the nodules compress the portal venules and raise the pressure. Both place the block in the portal venules. '
      + '¶ The 2026 consensus and Baveno VIII 8.40 state that PSVD or NCPF can be diagnosed with no sign of portal hypertension, and that it can coexist with other '
      + 'liver disease. Source: Wanless 1990 (PMID 2189821); Bissonnette et al., J Gastroenterol Hepatol 2012 (PMID 22554152); Baveno VIII 8.40.',
  },
  'path-psvdscope': {
    title: 'Screening endoscopy in porto-sinusoidal vascular disorder',
    line: 'Endoscopy is still needed at a spleen stiffness of {ssm}. The stiffness and platelet rules for compensated cirrhosis do not apply to PSVD, so '
      + 'screening EGD is performed at diagnosis.',
    notes: 'The same approach covers noncirrhotic portal fibrosis (NCPF). Screening can be omitted, at diagnosis and in follow-up, only when the spleen stiffness '
      + 'is {fact:ssm.spare} and the bilirubin is {fact:bilirubin.lt-1-mgdl} (<17 µmol/L), because varices are then unlikely. A patient at exactly 40 kPa or 1 '
      + 'mg/dL still has the endoscopy. ¶ This patient has a bilirubin of 0.8 mg/dL and small varices. At his spleen stiffness, EGD is indicated regardless of '
      + 'the bilirubin. After the first EGD, the examination is repeated {fact:egd.every-2-years} if it shows no varices and every year if it shows small '
      + 'varices. Source: Baveno VIII 8.46 to 8.48.',
  },
  'path-psvdscore': {
    title: 'Diagnostic score for porto-sinusoidal vascular disorder',
    line: 'A spleen stiffness of {ssm}, above {fact:ssm.above-40-kpa} without a myeloproliferative neoplasm, is a specific sign of portal hypertension and scores 3. A '
      + 'minor lesion on the biopsy adds 2, and the total of 5 is definite PSVD. A specific sign with normal histology scores 3, which is possible PSVD. Cirrhosis '
      + 'must first be excluded on an adequate biopsy.',
    notes: 'This is the diagnostic score of Baveno VIII (Fig. 4). It applies only when cirrhosis has been ruled out and no exclusion criterion is present. The '
      + 'score adds the clinical signs, the histology and the associated conditions. ¶ Clinical signs of portal hypertension score 3 if specific (medium or large '
      + 'esophageal varices, gastric varices, spontaneous portosystemic collaterals), 2 if nonspecific (clinical ascites, small esophageal varices, platelets '
      + '<150K, splenomegaly) and 0 if there is none. ¶ Histology scores 5 for a major lesion (nodular regenerative hyperplasia, muscularized portal venules, or '
      + 'stenosis of the portal venules in {fact:share.ormore-50-pct} or more of the portal tracts). It scores 2 for a minor lesion (an abnormal distribution of '
      + 'the vascular structures, stenosis in 25% to 49% of the tracts, or regenerative changes without clear nodules) and 0 if normal. All three minor criteria '
      + 'together count as a major one. A condition known to be associated with PSVD adds 1, and a concomitant cause of cirrhosis subtracts 1. ¶ A total of 5 or '
      + 'more is a definite PSVD or NCPF. A total of 3 or 4 is possible PSVD. Further tests such as a repeat biopsy or elastography are then done, and the '
      + 'patient is referred to an expert center in vascular liver disease and followed for new signs. A major lesion on the biopsy still scores 5 when there is '
      + 'no sign of portal hypertension, because the 2026 multisociety consensus allows the diagnosis without portal hypertension (Baveno VIII 8.40 and 8.42). '
      + 'Source: Baveno VIII 8.41 to 8.44.',
  },
  'psvd-care': {
    title: 'Management of porto-sinusoidal vascular disorder',
    line: 'If this patient bleeds, acute management and secondary prophylaxis follow the cirrhosis guidelines. TIPS is for recurrent or refractory bleeding, and liver '
      + 'transplant is for severe complications.',
    notes: 'Acute portal hypertensive bleeding is managed as in cirrhosis in every vascular liver disease. There is no evidence to favor endoscopic variceal ligation '
      + 'over a beta-blocker, or carvedilol over another nonselective beta-blocker. TIPS should be considered for recurrent or refractory bleeding, but there are no '
      + 'data for preemptive TIPS. '
      + '¶ At diagnosis, contrast-enhanced cross-sectional imaging shows the portal veins, any collaterals or hepatic veno-venous communications, and any nodules. '
      + 'The Doppler ultrasound {fact:afp.every-6-months} then screens for PVT. '
      + '¶ Baveno VIII gives no recommendation to anticoagulate in PSVD to prevent PVT, and its research agenda still asks whether it helps. This patient is '
      + 'therefore not anticoagulated for the PSVD alone. If the Doppler screen finds a thrombus, it is treated as PVT, since the thrombus does not rule out PSVD. '
      + 'When anticoagulation is indicated, DOACs may be the first choice, except in pregnancy, double or triple positive antiphospholipid syndrome, Child-Pugh C '
      + 'and a GFR under 30. The treatment is revisited regularly. '
      + '¶ The indications for transplant are refractory portal hypertension, hepatopulmonary syndrome, HCC or advanced liver dysfunction. They are discussed in a '
      + 'transplant center with vascular liver disease expertise. Source: Baveno VIII 8.6 to 8.9, 8.12 to 8.14, 8.40, 8.49, 8.50, 8.53, RA8.15, RA8.16.',
  },
  relation: {
    title: 'Liver stiffness and the PPG in cirrhosis and presinusoidal disease',
    line: 'Along the line, cirrhosis raises LSM, PPG and spleen length together. The schistosomiasis patient has a PPG of {ppg} and a spleen of {spleen}, but an LSM '
      + 'of only {lsm}.',
    notes: 'The line follows one calculated liver as cirrhosis progresses from none to severe, with a year at each degree to reach a steady state. Fibrosis stiffens '
      + 'the liver and also raises the resistance of the sinusoids, so the stiffness and the portal pressure increase together. The marked point is cirrhosis with '
      + 'CSPH. '
      + '¶ The ring is the schistosomiasis patient. At the same stiffness the cirrhosis line gives a PPG of about 5 mmHg and a spleen of about 11 cm. In this '
      + 'patient the pressure rises upstream of the portal tracts, and the parenchyma, which determines the LSM, is spared. PSVD gives the same picture. In PSVD and '
      + 'in chronic portal vein thrombosis the LSM is normal or only mildly elevated. An LSM {fact:lsm.lt-10-kpa} with signs of portal hypertension points to '
      + 'vascular liver disease. '
      + '¶ The points show the direction of change in one liver. They do not show the spread seen in real patients, who vary far more. Source: Baveno VIII 1.6; EASL '
      + '2025.',
  },
  summary: {
    title: 'Summary: presinusoidal resistance and cirrhosis',
    line: 'Both have a high PPG and splenomegaly. Only cirrhosis raises the HVPG and liver stiffness.',
    notes: 'A noncirrhotic cause is suspected when signs of portal hypertension come with normal liver tests. The portal venous system is imaged, a travel and '
      + 'medication history is taken, and a liver biopsy is obtained. Variceal bleeding is managed as in cirrhosis, and TIPS should be considered for recurrent or '
      + 'refractory bleeding. Source: Baveno VIII 8.12, 8.13.',
  },
};
