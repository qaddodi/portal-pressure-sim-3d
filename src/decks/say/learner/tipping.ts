// What tips compensated cirrhosis over: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const TIPPING: Readonly<Record<string, LearnerFields>> = {
  stable: {
    title: 'Compensated cirrhosis on carvedilol',
    line: 'His HVPG is {hvpg} on carvedilol, and it was higher before the drug. He has no ascites today, but a second insult to the liver or the circulation can '
      + 'precipitate ascites, variceal bleeding or overt hepatic encephalopathy.',
    notes: 'Clinically significant portal hypertension (CSPH) means that the portal pressure is high enough for varices and decompensation to develop. Compensated '
      + 'cirrhosis with CSPH can stay stable for years, and carvedilol is given to prevent decompensation. The first overt complication establishes decompensation. '
      + 'When a patient presents with one, the complication is identified first, and then its precipitant is sought, such as an infection or a superimposed liver '
      + 'injury. '
      + '¶ The sections that follow describe the precipitants that Baveno VIII names, which are a second liver injury, an infection and surgery. Antibiotic '
      + 'prophylaxis is considered after them. Each course is calculated on carvedilol. Source: Baveno VIII 3.15.',
    caveat: 'He takes carvedilol, and his hepatitis B is treated.',
  },
  injury: {
    title: 'A second liver injury',
    line: 'A hepatitis B flare raises the resistance in his fibrotic sinusoids. After two weeks on carvedilol the HVPG is {hvpg}, and the ascites is {asc}.',
    notes: 'The necrosis and the inflammation of a flare disrupt the structure of the liver, and the resistance in the sinusoids increases. The same portal inflow '
      + 'meets this higher resistance at a higher pressure. The injured hepatocytes also synthesize less albumin, and the oncotic pressure of the plasma falls. Both '
      + 'changes increase the filtration of fluid from the sinusoids, and ascites can form. '
      + '¶ In this patient the HVPG still rises on carvedilol, but less ascites forms in two weeks than without it. This is one calculated course, and its result '
      + 'does not depend on the cause of the injury. A real flare can still decompensate a patient who takes carvedilol. Baveno VIII states that a superimposed '
      + 'acute liver injury can also precipitate acute-on-chronic liver failure (ACLF) in compensated cirrhosis. Source: Baveno VIII 3.7; Khanam and Kottilil 2021.',
  },
  infection: {
    title: 'Bacterial infection',
    line: 'In the same man, before the flare, a bacterial infection causes vasodilation. On carvedilol his heart rate rises only to {hr}, his blood pressure falls to '
      + '{map}, and the HVPG is {hvpg}.',
    notes: 'Bacterial products stimulate the release of nitric oxide and other vasodilators, which dilate the splanchnic and systemic arteries. More blood flows '
      + 'through the splanchnic organs into the portal vein. The dilation of the systemic arteries lowers the arterial pressure, and a reflex increase in the heart '
      + 'rate opposes this fall. Carvedilol blunts the reflex, so the pressure falls further than without it. '
      + '¶ Only the vasodilation is calculated here, and the MAP stays {fact:map.gt-65-mmhg}. An infection in a patient can take the MAP lower and cause AKI. '
      + '¶ Baveno VIII states that a bacterial infection in compensated cirrhosis with CSPH can precipitate decompensation or ACLF, and so worsen the natural '
      + 'history. Without CSPH its effect on the course is unclear (LoE 5). Source: Baveno VIII 3.10, 3.11; Nitsotolis 2026; Süffert 2026.',
  },
  surgery: {
    title: 'Portal pressure and the risk of surgery',
    line: 'Surgery, especially major surgery, can precipitate decompensation. After abdominal surgery, short-term mortality is higher once the HVPG is {>=16 mmHg}.',
    notes: 'The arterial pressure can fall during an operation, and the cirrhotic liver is especially prone to ischemic injury when it does. The fluid given during and '
      + 'after the operation can raise the portal pressure further. In compensated cirrhosis with CSPH, Baveno VIII names both ACLF and decompensation as '
      + 'consequences of surgery, and it states that the risk rises with the severity of portal hypertension. '
      + '¶ The HVPG threshold applies to candidates for non-hepatic abdominal surgery. It comes from an earlier Baveno consensus, and Baveno VIII keeps it. A '
      + 'preoperative TIPS lowers the portal pressure, and it may be considered before major surgery to reduce the risk of postoperative decompensation (low-quality '
      + 'evidence, weak recommendation). '
      + '¶ Periodontal disease is also associated with a higher risk of decompensation, and regular dental and periodontal care may lower it (weak recommendations). '
      + 'Source: Baveno VIII 3.12, 3.13, 3.20 (part b), 3.23; Kaltenbach and Mahmud 2023.',
  },
  antibiotic: {
    title: 'Antibiotic prophylaxis after the first ascites',
    line: 'Five months of progression on carvedilol, from the same start, bring {asc} of ascites with a protein of {tp}.',
    notes: 'Over these five months the fibrosis progresses and the serum albumin falls. The liver also synthesizes less complement, and the ascitic fluid has a low '
      + 'opsonic activity, so bacteria that reach it can multiply. The infection that results is spontaneous bacterial peritonitis (SBP), and it is itself a further '
      + 'decompensation. For this reason the Baveno VIII advice against long-term primary prophylaxis applies to SBP too. The advice is new in Baveno VIII (LoE 2), '
      + 'and it does not stop the usual treatment of an infection when one occurs. Source: Baveno VIII 4.12; Olaru-Stavila 2026.',
  },
  'antibiotic-card': {
    title: 'Low ascitic protein and primary prophylaxis of SBP',
    line: 'Baveno VIII advises against long-term antibiotics to prevent further decompensation, SBP included. His ascitic protein is {tp}, which is '
      + '{fact:protein.lt-1p5-gdl|pill}. Older guidance still allows primary SBP prophylaxis at this level if liver or kidney function is poor.',
    notes: 'This is the same man, five months after the start. The Baveno VIII statement (LoE 2, strong recommendation) covers only this preventive use after the first '
      + 'decompensating event. Other indications, such as secondary prophylaxis after an episode of SBP, do not change. '
      + '¶ AASLD 2021 still allows primary prophylaxis in selected patients. The norfloxacin trial (Fernández 2007) enrolled patients with low-protein ascites and '
      + 'no prior SBP or gastrointestinal bleed. They also had advanced liver failure (Child–Pugh score ≥9 with bilirubin {fact:bilirubin.ge-3-mgdl}) or impaired '
      + 'renal function (creatinine {fact:creatinine.ge-1p2-mgdl}, BUN ≥25 mg/dL or sodium ≤130 mEq/L). Norfloxacin decreased first SBP at one year from 60% to 7%. '
      + 'These thresholds were used in the trial, and AASLD 2021 uses strict cut-offs. Norfloxacin is not sold in the US, where ciprofloxacin is the reasonable '
      + 'alternative (AASLD 2021). '
      + '¶ The bilirubin and the renal function of this patient are not given here, so it cannot be said whether his liver or kidney function meets these criteria. '
      + 'Source: Baveno VIII 4.12; AASLD 2021; Fernández 2007.',
  },
  summary: {
    title: 'Summary of the precipitants of decompensation',
    line: 'A second liver injury, an infection or surgery can precipitate decompensation, even on carvedilol. Dental care may lower the risk. No long-term antibiotic '
      + 'is started to prevent further decompensation.',
    notes: 'Each row of the table is a separate course from the same start on carvedilol. Decompensation in compensated cirrhosis with CSPH often follows one of these '
      + 'events. '
      + '¶ The surgical threshold comes from a study of 140 patients with cirrhosis who had elective extrahepatic surgery. An HVPG above 16 mmHg was independently '
      + 'associated with death, and a still higher HVPG marked a very high risk (Reverter, J Hepatol 2019). Source: Baveno VIII 3.7, 3.10, 3.12, 3.13, 3.23, 4.12; '
      + 'Reverter, J Hepatol 2019, PMID 31330170.',
  },
};
