// TIPS: indication to follow-up: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TIPS_COMPLETE: Readonly<Record<string, LearnerFields>> = {
  path: {
    title: 'Flow of portal blood through a stent',
    line: 'Portal blood can flow through the sinusoids or through the stent. Two paths in parallel have a lower resistance than the liver alone, so the gradient, now '
      + 'the portosystemic gradient (PSG), falls to {ppg}.',
    notes: 'In cirrhosis the resistance of the liver is high, and the portal pressure must rise to maintain the flow through it. A transjugular intrahepatic '
      + 'portosystemic shunt (TIPS) is a covered stent that joins a hepatic vein to a branch of the portal vein inside the liver. The conductances of two paths in '
      + 'parallel add, so the total resistance falls, and the same portal inflow passes at a lower pressure. '
      + '¶ Part of the portal blood now bypasses the hepatocytes, so the hepatic portal perfusion falls. Portal blood carries ammonia and other substances from the '
      + 'intestine. The hepatocytes normally remove ammonia by converting it to urea, and the ammonia that passes through the stent reaches the systemic '
      + 'circulation. The “Portal pressure as a circuit” talk explains the parallel paths as a circuit. Source: Kerbert 2026.',
  },
  indications: {
    title: 'Indications for TIPS in bleeding and ascites',
    line: 'A TIPS is preemptive after a high-risk bleed, salvage when bleeding does not stop or returns within days, rescue for a later rebleed on carvedilol and '
      + 'banding, and elective for recurrent or refractory ascites. The “Who should get a TIPS” talk explains who qualifies.',
    notes: 'A TIPS can treat both bleeding and ascites because it lowers the pressure in the varices and in the sinusoids. A salvage TIPS is placed for bleeding that '
      + 'drugs and endoscopy do not control, or that returns {fact:interval.within-5-days}, which Baveno VIII calls treatment failure. A rescue TIPS is placed when '
      + 'a patient rebleeds later despite carvedilol and banding, which is the failure of secondary prophylaxis. AASLD 2024 uses both words but also calls an early '
      + 'rebleed a rescue TIPS. These notes use the Baveno VIII terms. '
      + '¶ Baveno VIII also sets the criteria for a preemptive TIPS and addresses TIPS for recurrent or refractory ascites. TIPS as the first treatment to prevent '
      + 'rebleeding is reserved for patients who have another indication, such as refractory ascites. Source: Baveno VIII 4.13, 5.16, 5.31, 5.36, 5.37, 6.3; AASLD '
      + '2024 statements 35, 39.',
  },
  covered: {
    title: 'Covered and bare stents',
    line: 'In the randomized trial by Bureau and colleagues, a covered stent narrowed far less often than a bare stent. Fewer patients rebled or reaccumulated '
      + 'ascites, and encephalopathy was no more frequent.',
    notes: 'A bare stent is an open metal mesh. Bile from the tract through the liver can leak into its lumen and cause early thrombosis, and new tissue can grow over '
      + 'its hepatic venous end. This growth is called pseudointimal hyperplasia. Both decrease the lumen, so the resistance of the stent increases and the portal '
      + 'pressure rises again. This is called shunt dysfunction, and according to the background of the trial it occurs in about half of patients with a bare stent '
      + 'in a year. '
      + '¶ Polytetrafluoroethylene (PTFE) is almost impermeable to bile, and a stent covered with it separates the blood from the tract. The trial compared '
      + 'PTFE-covered with bare stents and followed the patients with Doppler and repeat angiography. The covered stent reduced shunt dysfunction and clinical '
      + 'relapse. Survival favored the covered stent, but the difference did not reach significance in a trial of this size. Baveno VIII writes its TIPS '
      + 'recommendations for PTFE-covered stents. Source: Bureau, Gastroenterology 2004; Baveno VIII 5.31; Rajesh 2020; Saltini 2023.',
  },
  beyond: {
    title: 'Other indications for TIPS',
    line: 'Baveno VIII also considers TIPS for refractory hydrothorax, for Budd–Chiari syndrome when recanalization fails, for main portal vein thrombosis that does '
      + 'not improve on anticoagulation, and after a fundal bleed.',
    notes: 'Hepatic hydrothorax forms when ascites passes through small defects in the diaphragm into the pleural space. When the sinusoidal pressure falls, less '
      + 'ascites forms and less fluid reaches the chest. Baveno VIII addresses TIPS for a hydrothorax that is refractory to standard medical treatment. '
      + '¶ In Budd–Chiari syndrome a TIPS is the recommended next step when medical management is not enough and recanalization is not an option or has failed. The '
      + '“Budd–Chiari syndrome, step by step” talk explains the DIPS that is used when no hepatic vein can be reached. '
      + '¶ A thrombus forms more readily in the portal vein when the blood flows slowly, and a TIPS increases the flow through the vein. It is recommended for '
      + 'patients with cirrhosis whose main portal vein thrombosis does not improve on anticoagulation and who have complications of portal hypertension or are '
      + 'potential transplant candidates. It may be the first-line treatment of main portal vein thrombosis with complications when anticoagulation is '
      + 'contraindicated (weak recommendation). '
      + '¶ After a GOV2 or IGV1 bleed, a TIPS with or without variceal embolization is advised as soon as possible. The “Gastric varices” talk compares it with '
      + 'balloon-occluded retrograde transvenous obliteration (BRTO). In portal hypertensive gastropathy, a TIPS is the most effective rescue therapy for severe or '
      + 'refractory bleeding. Source: Baveno VIII 5.41, 5.44, 6.7, 8.34, 9.26, 9.27; Mendes 2026; Mejía-Quiñones 2026.',
  },
  workup: {
    title: 'Assessment before a TIPS',
    line: 'A TIPS raises preload and diverts ammonia-rich portal blood past the liver. For this reason the heart, the kidneys and prior encephalopathy are assessed '
      + 'first. The “Who should get a TIPS” talk shows each on a patient. Age ≥70 or frailty alone does not exclude a TIPS.',
    notes: 'The portal blood that passes through the stent returns directly to the systemic veins, and the preload and the cardiac output increase suddenly. A '
      + 'heart with diastolic dysfunction may not accommodate this increase, and heart failure can develop. Cardiac and renal function carry the most weight in '
      + 'the assessment. Baveno VIII advises staging the renal function before a TIPS for ascites, and reviewing the history of hepatic encephalopathy and its '
      + 'medicines. A history of overt hepatic encephalopathy is not an absolute contraindication, and rifaximin should be considered before an elective TIPS. ¶ '
      + 'Several other findings are not absolute contraindications. For a preemptive TIPS these are acute-on-chronic liver failure, overt hepatic encephalopathy, '
      + 'a high bilirubin, the MELD score and severe alcohol-associated hepatitis. A liver tumor is not an absolute contraindication unless it lies along the '
      + 'planned TIPS tract. Frailty or sarcopenia alone should neither indicate nor contraindicate a TIPS. At age 70 or over with refractory ascites, the '
      + 'decision is made case by case. TIPS and liver transplant are discussed together. Source: Baveno VIII 4.15, 4.19, 5.33, 6.4, 6.8, 6.9, 6.14, 6.15, 6.16; '
      + 'Rajesh 2020; Saltini 2023.',
  },
  play: {
    title: 'Placement of a TIPS',
    line: 'Through right internal jugular access, the catheter reaches the right hepatic vein. A needle traverses the parenchyma to the right portal vein, and a '
      + 'covered stent lines the tract.',
    notes: 'The access is transjugular, so there is no abdominal incision. The covered stent keeps the tract through the parenchyma patent. AASLD 2024 also recommends '
      + 'a PTFE-covered stent for the emergent TIPS. Once the stent is deployed, portal blood flows through it to the hepatic vein, and the portal pressure falls '
      + 'immediately. Source: Baveno VIII 5.31; AASLD 2024.',
  },
  gradient: {
    title: 'Measurement of the portosystemic gradient',
    line: 'The catheter reads the portal pressure through the 8 mm stent, and then the IVC pressure. The difference is the PSG. For a variceal bleed the reference is '
      + '{fact:hvpg.lt-12-mmhg|pill}.',
    notes: 'AASLD 2024 does not require a nonselective beta-blocker after a TIPS once the PSG is below the variceal reference (stated for gastric varices), and after a '
      + 'preemptive TIPS no further measures to prevent rebleeding are needed. For ascites no gradient target is set. Baveno VIII judges the response, with the '
      + 'smallest diameter that works. '
      + '¶ Anesthesia, vasoactive drugs and hemodynamic instability can change the immediate reading. A measurement in a stable, nonsedated patient therefore better '
      + 'reflects the long-term value. This statement comes from an earlier Baveno consensus, and Baveno VIII keeps it. Source: Baveno VIII 6.5, 6.6; AASLD 2024.',
  },
  diameter: {
    title: 'Diameter of the stent',
    line: 'At 12 mm the PSG is {ppg} and the liver blood flow is {liver} of normal. Each further millimeter lowers the PSG by less. Baveno VIII advises stepwise '
      + 'dilation only if ascites persists.',
    notes: 'The resistance of a stent decreases as its diameter increases. The PSG then falls further, and more portal blood bypasses the liver. Older age and prior '
      + 'encephalopathy increase the risk of hepatic encephalopathy after a TIPS, and poor hepatic or cardiac reserve raises the risk of organ failure. '
      + '¶ For variceal rebleeding, Wang found less spontaneous overt encephalopathy with 8 mm than with 10 mm covered stents, and similar rebleeding rates. For '
      + 'refractory ascites, Riggio found more repeat paracentesis with 8 mm and no significant difference in encephalopathy. Persistent encephalopathy may warrant '
      + 'TIPS reduction. Source: Baveno VIII 6.5, 6.6; Wang (PMID 28506905); Riggio (PMID 20537753).',
  },
  cost: {
    title: 'Portal pressure gradient and shunted flow after each treatment',
    line: 'From {ppg}, a drug lowers the PPG slightly, and the liver blood flow falls with it. Each shunt lowers the PPG further and sends portal blood around the '
      + 'liver, and the hepatic artery maintains the liver blood flow.',
    notes: 'In the figure each dot is the same patient after one treatment, calculated from his current state, and the ring marks his current position. The horizontal '
      + 'axis is the shunted share of the blood. The drugs move him a little, down and slightly to the left. After a TIPS, a mesocaval shunt or a portocaval shunt '
      + 'he is well below the {fact:ppg.under-12-mmhg} line and far to the right, because most of the portal flow bypasses the liver. A larger stent lies further '
      + 'down and to the right than a smaller one. '
      + '¶ When the portal flow through the liver decreases, the hepatic arterioles dilate and the arterial flow increases. This is the hepatic arterial buffer '
      + 'response, and it keeps the liver blood flow close to where it started. The figure describes one illustrative patient, and its values are not trial results. '
      + 'The “Children with portal vein thrombosis” talk compares the surgical shunts. Source: Eipel 2010; Rajesh 2020.',
  },
  he: {
    title: 'Hepatic encephalopathy after a TIPS',
    line: 'Infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia are sought and treated while lactulose is given. Rifaximin is added after a '
      + 'recurrence. If HE recurs or persists despite this, a large spontaneous shunt can be embolized, or the stent can be reduced or occluded.',
    notes: 'Overt hepatic encephalopathy is a recognized complication of TIPS, because more portal blood reaches the systemic circulation without first-pass hepatic '
      + 'clearance. The ammonia in this blood reaches the brain, where the astrocytes convert it to glutamine, and glutamine accumulates in these cells. Lactulose '
      + 'acidifies the contents of the bowel. Ammonia is then mostly in its ionic form, which crosses the intestinal wall less readily, and less ammonia enters the '
      + 'portal blood. In the acute episode the ACG (2026) conditionally suggests rifaximin together with lactulose. '
      + '¶ Baveno VIII makes embolization of a shunt and narrowing or closing of the TIPS a weak recommendation. It recommends embolizing large spontaneous shunts '
      + 'in any recurrent or persistent encephalopathy, together with a transplant discussion. Refractory encephalopathy after a TIPS may raise the patient’s '
      + 'transplant priority. TIPS reduction comes last because it reverses part of the portal decompression. Source: Baveno VIII 5.34, 6.12, 6.17; Kerbert 2026.',
  },
  reduce: {
    title: 'Reduction of the stent',
    line: 'A 6 mm waist sends more portal blood through the liver. The total liver blood flow stays near {liver}, and the PSG rises to {ppg}.',
    notes: 'When the stent is narrowed its resistance increases, and more of the portal blood flows through the sinusoids. The hepatic arterial flow decreases as the '
      + 'portal flow increases, so the total liver blood flow changes little. Part of the portal hypertension that the TIPS was placed to treat returns, and the '
      + 'ascites or the variceal bleeding can recur. '
      + '¶ In practice a smaller stent is placed coaxially inside the original, and occlusion is the alternative. Either is used for encephalopathy that persists '
      + 'despite lactulose and rifaximin. The waist here is focal. A coaxial stent is a longer narrowing, and '
      + 'its resistance is different. No guideline sets an end point for the reduction, and none gives a gradient or a flow that a reduction should reach. Source: '
      + 'Baveno VIII 6.17; Eipel 2010.',
  },
  summary: {
    title: 'Summary of TIPS',
    line: 'Every shunt lowers the gradient by diverting portal flow from the liver. A wider stent diverts more. A reduced stent returns flow to the liver, and the PSG '
      + 'rises.',
    notes: 'The table compares four patients with decompensated cirrhosis, each described in the preceding sections. An 8 mm stent takes the PSG below '
      + '{fact:ppg.under-12-mmhg}, and a 12 mm stent takes it only a little lower. A short 6 mm waist in a 10 mm stent leaves it about as open as an 8 mm stent. The '
      + 'last column is an index of encephalopathy risk, not a clinical score.',
  },
};
