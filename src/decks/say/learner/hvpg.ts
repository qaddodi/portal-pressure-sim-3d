// Measuring HVPG and PPG: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const HVPG: Readonly<Record<string, LearnerFields>> = {
  route: {
    title: 'Access through the right internal jugular vein',
    notes: 'The hepatic venous pressure gradient (HVPG) is the wedged minus the free hepatic venous pressure. The free pressure is recorded with the balloon deflated '
      + 'and the wedged pressure with it inflated. '
      + '¶ The vein is punctured under local anesthetic and ultrasound guidance, and the catheter is passed under fluoroscopy, usually into the right hepatic vein. '
      + 'The transducer is zeroed at the mid-axillary line, and each measurement is taken in triplicate. Deep sedation is avoided because it alters the '
      + 'measurements. A transjugular liver biopsy can be obtained in the same session.',
    caveat: 'His LSM is just under the rule-in cut-off ({fact:lsm.ge-25-kpa} in viral or alcohol-related cACLD). In practice, ANTICIPATE or spleen stiffness could '
      + 'establish CSPH without an HVPG. He is measured to illustrate the method.',
  },
  free: {
    title: 'Free hepatic venous pressure',
    line: 'The free hepatic vein pressure (FHVP), 2 to 4 cm from the IVC, is within about 2 mmHg of the IVC pressure. Subtracting it cancels the intra-abdominal '
      + 'pressure of ascites.',
    notes: 'The hepatic vein opens into the IVC, so the two pressures are almost equal when the tip lies free in a patent vein. A wider gap between the FHVP and the '
      + 'IVC pressure suggests malposition of the tip or an occluded hepatic vein. '
      + '¶ Tense ascites compresses the veins of the abdomen and raises the wedged and the free readings equally, so the difference between them does not change. '
      + 'For this reason the FHVP is used as the reference in place of the right atrial pressure. Source: Imai 2025.',
  },
  wedge: {
    title: 'Wedged hepatic venous pressure',
    line: 'When the balloon is inflated, flow stops, and the static column of blood equilibrates with the pressure of the upstream sinusoids. The pressure is recorded '
      + 'once the tracing is stable, after ≥1 minute, from its last 20 to 30 seconds.',
    notes: 'The measurement is valid only when the balloon occludes the vein completely and no blood leaves the occluded segment through venous communications. If '
      + 'blood continues to flow past the balloon or through a communicating vein, the column is not static, and the wedged pressure underestimates the sinusoidal '
      + 'pressure. Complete occlusion must therefore be confirmed, and venous communications excluded, before the reading is interpreted. '
      + '¶ A small injection of contrast is used for this purpose. The wedge is adequate when the contrast stays in place, with no washout through collaterals. The '
      + 'figure shows the tracing on a compressed time scale.',
  },
  'wedge-sinusoid': {
    title: 'Wedged pressure in cirrhosis',
    line: 'The occluded hepatic vein holds a static column of blood that ends in the sinusoids. In cirrhosis the sinusoids no longer intercommunicate, so the WHVP, '
      + '{whvp}, approximates the sinusoidal pressure, {sin}.',
    notes: 'The static column extends upstream from the balloon to the point where it meets flowing blood, and it takes the pressure at that point. In a healthy liver '
      + 'the sinusoids are interconnected. The pressure in the occluded region equilibrates through these connections with the neighboring sinusoids, and the wedged '
      + 'hepatic venous pressure (WHVP) is slightly lower than the portal pressure. '
      + '¶ In cirrhosis the connections between the sinusoids are disrupted, and the pressure of the column is not dissipated through them. The sinusoidal pressure '
      + 'is also close to the portal pressure. The WHVP, and therefore the HVPG, then estimates the portal pressure. When the resistance is upstream of the '
      + 'sinusoids, the WHVP does not follow the portal pressure. Source: Gunarathne 2020.',
  },
  hvpg: {
    title: 'Interpretation of the HVPG',
    line: 'In this patient the HVPG is {hvpg} ({fact:csph.hvpg|pill}), which is clinically significant portal hypertension.',
    notes: 'The HVPG is the pressure drop across the sinusoids. An HVPG of {fact:hvpg.range-1-to-5-mmhg} is normal, and an HVPG >5 to {fact:gradient.lt-10-mmhg} is '
      + 'subclinical portal hypertension. From 10 mmHg varices and decompensation can develop, and the risk rises with the gradient. At this stage Baveno VIII '
      + 'advises a nonselective beta-blocker (NSBB), preferably carvedilol, to prevent decompensation. '
      + '¶ From about 12 mmHg the risk of variceal bleeding rises steeply. This value is not a cut-off, because varix size, red wale marks and liver function '
      + 'determine the bleeding risk, and varices can bleed below it. Before nonhepatic abdominal surgery, an HVPG {fact:hvpg.ge-16-mmhg} is associated with higher '
      + 'short-term postoperative mortality. In acute variceal bleeding, an HVPG ≥20 mmHg is one of the criteria for preemptive TIPS. '
      + '¶ In MASLD cirrhosis part of the resistance is presinusoidal, and the HVPG can underestimate the directly measured portal pressure. An HVPG just under the '
      + 'threshold therefore does not exclude CSPH. '
      + '¶ The HVPG is also used to assess the response to an NSBB. A response is an HVPG of 12 mmHg or less, or a sufficient fall from the first measurement. '
      + 'Before any bleed a fall of 10% or more is sufficient, and Baveno VIII keeps this rule. After a bleed, Feu 1995 required a fall of '
      + '{fact:nsbb.response.secondary}. '
      + '¶ When the HVPG has not been measured, vibration-controlled transient elastography (VCTE) can be used. An LSM {fact:lsm.rulein} rules in CSPH only in viral '
      + 'or alcohol-related cACLD and in MASLD-related cACLD with {fact:lsm.rulein.bmi}. For other etiologies, or when the BMI is 30 or higher, the stiffness '
      + 'pathway is followed. An LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} rules out CSPH. Source: AASLD 2024 3 and 4; Baveno VIII 1.14 to '
      + '1.16, 2.5, 3.13, 5.31; Feu 1995.',
  },
  'hvpg-paper': {
    title: 'HVPG and variceal bleeding in 93 patients',
    line: 'In this 1985 cohort, none of the 49 patients who had bled from varices had an HVPG less than 12 mmHg. Endoscopy was performed in 87 patients, and all 72 '
      + 'with varices were over 12.',
    notes: 'The study related the HVPG to a history of bleeding. The HVPG was measured once in each patient, and no trial had yet aimed at an HVPG target. Of the 15 '
      + 'patients without varices, six also had a gradient lower than any patient who had bled. The mean HVPG did not differ between large and small varices (19.8 '
      + 'and 18.3 mmHg). Source: Garcia-Tsao, Hepatology 1985 (abstract read).',
  },
  where: {
    title: 'HVPG, EUS-PPG and PPG',
    line: 'The HVPG spans the sinusoids. The EUS-PPG spans the liver, from the left portal vein to the left hepatic vein. The PPG spans the portal vein to the IVC.',
    notes: 'A resistance raises the pressure upstream of it. The difference between two measurement points therefore includes only the resistance that lies between '
      + 'them, and a resistance outside the two points does not change it. The figure shows five measurement sites, and each gradient is the difference between two '
      + 'of them. '
      + '¶ The EUS-PPG is measured with one EUS-guided needle through the gastric wall. It includes the portal tracts, the sinusoids and the central veins of the '
      + 'left lobe, but it does not include the extrahepatic portal vein. The portal pressure gradient (PPG) is the portal vein pressure minus the IVC pressure, and '
      + 'it includes all the resistance between these two veins. '
      + '¶ The cut-offs for the HVPG and the EUS-PPG are 5 and 10 mmHg. A PPG {fact:gradient.gt-5-mmhg} is portal hypertension, and after a TIPS the target is '
      + '{fact:hvpg.lt-12-mmhg}. The patient in the figure is the one measured above, who has cirrhosis with CSPH. Source: AASLD 2024 Box 2.',
  },
  'wedge-low': {
    title: 'A falsely low HVPG',
    line: 'In this man with decompensated cirrhosis the catheter gives an HVPG of {hvpgLeak}. Varices and ascites form at an HVPG of {fact:hvpg.ge-10-mmhg}, so this reading does '
      + 'not agree with his disease.',
    notes: 'The HVPG estimates the portal pressure only when the balloon isolates a segment of the liver. The balloon then stops the flow in the hepatic vein, the column of blood '
      + 'behind it becomes static, and its pressure equals that of the sinusoids upstream. Any path by which blood leaves the segment lowers the wedged pressure, and the calculated '
      + 'HVPG falls with it. ¶ Venovenous collaterals between hepatic veins are the usual path in cirrhosis. They were seen in 36.5% of 222 measurements made at TIPS placement, '
      + 'and in 19.4% of 134 patients with alcohol-associated cirrhosis. Source: Ma 2020 (PMID 33261743); Zhang 2023 (PMID 38111777).',
  },
  'wedge-leak': {
    title: 'Venovenous collaterals and the wedged pressure',
    line: 'Contrast injected behind the balloon passes through a venovenous collateral into a neighboring hepatic vein. The WHVP is therefore only {whvpLeak}, '
      + 'although the portal pressure has not changed.',
    notes: 'Blood in the wedged segment follows the same path as the contrast. Flow through the sinusoids of the segment continues, pressure is lost along them, and the wedged '
      + 'pressure settles between the sinusoidal pressure and the free hepatic venous pressure. The free pressure itself does not change. ¶ The size of the error depends on the '
      + 'size of the collateral. With mild shunts the wedged pressure changes little. With moderate shunts the mean HVPG was 13.9 mmHg when the portal gradient was 25.0 mmHg, and '
      + 'with severe shunts it was 8.3 mmHg when the portal gradient was 23.5 mmHg. An HVPG recorded in this way is not valid and is not reported. Source: Ma 2020 (PMID '
      + '33261743).',
  },
  'wedge-rewedge': {
    title: 'Measurement beyond the collateral',
    line: 'The balloon is deflated, the catheter is advanced past the collateral, and the balloon is inflated again. The contrast stays in the vein, the WHVP is {whvp}, and the '
      + 'HVPG is {hvpg} rather than {hvpgLeak@wedge-low}.',
    notes: 'When the balloon lies beyond the collateral, the segment that it seals has no other outlet. The column behind the balloon becomes static again, and its pressure rises '
      + 'to that of the sinusoids. The wedge is confirmed with a second small injection of contrast that stays in place. In some patients no position gives an isolated segment, '
      + 'and the pressure is then measured in another hepatic vein or directly in the portal vein. Source: Ma 2020 (PMID 33261743); Seijo 2012 (PMID 22721839).',
  },
  presin: {
    title: 'Normal HVPG in presinusoidal disease',
    notes: 'In schistosomiasis the resistance lies in the portal venules. The pressure rises in the portal vein, and varices and splenomegaly develop. Beyond the '
      + 'venules the pressure falls, and the blood enters the sinusoids at a near-normal pressure. The WHVP reflects only this pressure downstream of the '
      + 'resistance. '
      + '¶ The same occurs in the other presinusoidal diseases, porto-sinusoidal vascular disorder and early primary biliary cholangitis. The sinusoids are near '
      + 'normal, and the WHVP and the HVPG are normal or only mildly elevated, so they underestimate the portal pressure. A normal HVPG in a patient with varices or '
      + 'splenomegaly points to a presinusoidal or prehepatic cause. ¶ This low reading is valid. The balloon isolates the segment, the column of blood behind it is static, and '
      + 'it equilibrates with sinusoids whose pressure is truly near normal. Source: Seijo 2012 (PMID 22721839).',
  },
  eus: {
    title: 'Portal pressure gradient by endoscopic ultrasound',
    line: 'In the same woman with schistosomiasis, the pressures in the left portal vein and the left hepatic vein are measured with an EUS-guided transgastric '
      + 'needle. The EUS-PPG is {eus}, and the HVPG is {hvpg}.',
    notes: 'A linear echoendoscope in the proximal stomach images the left lobe of the liver. A 25-gauge needle is passed into the left portal vein and then into the '
      + 'left hepatic vein, and each pressure is read with a compact manometer. The EUS-PPG is the portal minus the hepatic vein pressure, and one needle records '
      + 'both in one session. '
      + '¶ Because the portal vein itself is measured, the EUS-PPG includes the presinusoidal resistance that the WHVP misses, as in this woman’s schistosomiasis or '
      + 'in porto-sinusoidal vascular disorder. The procedure needs no catheter, no radiation and no contrast. Varices can be treated or a liver biopsy obtained in '
      + 'the same session. '
      + '¶ The EUS-PPG is interpreted against the HVPG cut-offs. In early series it agrees well with the HVPG in cirrhosis, but it is not yet a guideline standard. '
      + 'It is performed in expert centers under sedation, which can lower the measurements.',
  },
  'eus-ladder': {
    title: 'Resistance included in the EUS-PPG',
    notes: 'The pressure decreases along the path of the blood, and in this patient most of the decrease occurs in the portal tracts, between the left portal vein and '
      + 'the sinusoids. The EUS-PPG includes this decrease. The HVPG begins at the sinusoids, downstream of it. The PPG begins in the main portal vein and extends '
      + 'beyond the hepatic vein to the IVC. '
      + '¶ The comparison illustrates the physiology and does not establish a preferred diagnostic test. Baveno VIII lists the EUS-guided gradient in PSVD and NCPF '
      + 'as a research question. Source: Baveno VIII RA8.18, RA8.24.',
  },
  'how-ppg': {
    title: 'Direct measurement of the PPG',
    notes: 'The PPG is measured through two separate accesses. The first is the right internal jugular vein. The catheter is advanced through the SVC and the right '
      + 'atrium into the IVC, to the level of the hepatic vein ostia, and the pressure is recorded once it is stable. The same catheter can measure the right atrial '
      + 'pressure a little higher up, and this measurement is advised to rule out a posthepatic component. '
      + '¶ The second access is through the liver. Under ultrasound guidance the needle enters a branch of the right portal vein. A wire and a catheter follow it '
      + 'into the main portal vein, where the pressure is recorded. The measurement is best taken in a stable, nonsedated patient. '
      + '¶ The portal pressure can also be measured directly by endoscopic ultrasound, although it is more commonly estimated indirectly from the WHVP. The PPG '
      + 'includes the whole path from the portal vein to the IVC, so it does not depend on the sinusoids being the site of the resistance. Source: AASLD 2024; '
      + 'Baveno VIII (carried over from earlier Baveno consensus).',
  },
  plane: {
    title: 'HVPG and PPG in five patients',
    line: 'Both gradients are low in the healthy liver, and both are raised in cirrhosis. Schistosomiasis and portal vein thrombosis (PVT) raise only the PPG. Right '
      + 'heart failure raises every pressure but neither gradient.',
    notes: 'Each point is one of five patients, placed by its HVPG and its PPG. These are calculated profiles, and they are not measurements from '
      + 'study participants. The lines mark the cut-offs already given. An HVPG of {fact:hvpg.ormore-10-mmhg} or more marks CSPH, whatever the PPG. '
      + '¶ Budd–Chiari syndrome has no point in the figure, because the catheter cannot enter the thrombosed veins and there is no HVPG to plot. Source: Baveno '
      + 'VIII; AASLD 2024.',
  },
  summary: {
    title: 'Conditions in which the HVPG is reliable',
    line: 'The HVPG tracks the PPG only when the resistance is in the sinusoids or the small central veins. At other sites, the PPG (directly or by EUS) and the '
      + 'absolute pressures are measured.',
    notes: 'The sinusoids and the small central veins lie between the wedged and the free hepatic venous positions. Cirrhosis is the most common cause of '
      + 'resistance at this level. In cirrhosis the HVPG is the standard for diagnosis, prognosis and monitoring treatment. In sinusoidal obstruction syndrome an '
      + 'HVPG {fact:csph.hvpg} supports the diagnosis. ¶ With prehepatic and presinusoidal resistance the HVPG is normal. With a posthepatic or cardiac cause the '
      + 'WHVP and the FHVP rise together, and the HVPG is normal or low. The pressures shown for Budd–Chiari syndrome are those upstream of the resistance.',
  },
};
