// Ascites: why it forms and how it is treated: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const ASCITES: Readonly<Record<string, LearnerFields>> = {
  start: {
    title: 'Origin of ascites in the sinusoids',
    line: 'The sinusoidal pressure drives plasma into the space of Disse. The hepatic lymphatics drain this fluid until filtration exceeds their capacity.',
    notes: 'The wall of the hepatic sinusoid is fenestrated, and plasma passes through it easily. The force that drives the plasma out is the hydrostatic pressure in '
      + 'the sinusoid, which is normally only about 5 mmHg. The fluid that enters the space of Disse is collected by the hepatic lymphatics, which return it to the '
      + 'blood through the thoracic duct. '
      + '¶ When the sinusoidal pressure increases, more plasma is filtered, and the hepatic lymph flow can rise many-fold. As long as the lymphatics carry all of '
      + 'this fluid, no ascites forms. When filtration exceeds their capacity, lymph weeps from the liver surface into the peritoneal cavity. Ascites in portal '
      + 'hypertension is therefore mostly lymph, from the liver and, to a lesser degree, the intestine. '
      + '¶ This patient has clinically significant portal hypertension (CSPH). Ascites can develop once the HVPG is {fact:gradient.ge-10-mmhg}, the CSPH threshold, '
      + 'and the risk rises with the gradient. Source: Tanaka and Iwakiri 2016.',
  },
  lymph: {
    title: 'Hepatic lymph flow',
    line: 'At {sin} sinusoidal pressure, the liver makes several times its usual lymph.',
    notes: 'The fluid in the space of Disse flows toward the portal tracts, in the direction opposite to the sinusoidal blood flow. There it enters lymphatics that run '
      + 'with the branches of the portal vein to the hilum, and then to the cisterna chyli and the thoracic duct. A smaller share leaves along the hepatic veins and '
      + 'beneath the capsule. In health the liver produces a quarter to a half of the total body lymph. '
      + '¶ The hepatic lymph flow rises with the sinusoidal pressure. The lymphatics dilate and carry many times their usual flow before their capacity is exceeded. '
      + 'At this stage the liver makes more than five times the lymph of a healthy liver, and the lymphatics still drain it. Once their capacity is exceeded, lymph '
      + 'weeps from the liver surface into the peritoneal cavity. Source: Tanaka and Iwakiri 2016.',
  },
  fill: {
    title: 'Accumulation of ascites and sodium retention',
    line: 'As fibrosis advances, the sinusoidal pressure rises and lymph production exceeds the lymphatic capacity. Ascites accumulates in the peritoneal cavity, and '
      + 'the sodium and water retained by the kidneys replace the fluid lost from the plasma.',
    notes: 'Over these two months the cirrhosis advances without diuretics. The sinusoidal pressure rises from {sin@start} to {sin}, and the serum albumin falls from '
      + '4.0 to 2.8 g/dL. The higher sinusoidal pressure increases filtration, and the lower albumin decreases the oncotic pressure that holds fluid in the blood. '
      + 'The lymphatics dilate and carry more, but filtration exceeds their capacity, and the ascites reaches several liters. '
      + '¶ This fluid comes from the plasma, and ascites could not continue to grow if the plasma were not replaced. In cirrhosis the splanchnic arterioles are '
      + 'dilated, and the effective arterial blood volume is low. The kidneys respond as they do in volume depletion. The renin–angiotensin–aldosterone system, the '
      + 'sympathetic nervous system and vasopressin are activated, and sodium and water are retained. The retained fluid restores the plasma volume, and it is '
      + 'filtered again into the liver and the peritoneal cavity. '
      + '¶ Each treatment acts on one part of this process. Dietary sodium restriction and spironolactone with furosemide reduce the sodium retention, large-volume '
      + 'paracentesis with albumin removes the fluid, and a TIPS lowers the sinusoidal pressure. The figure follows the sinusoidal pressure and the ascites volume '
      + 'day by day, and the next section shows the fluid balance. Source: Garbuzenko and Arefyev 2019.',
  },
  balance: {
    title: 'Balance between lymph production and drainage',
    line: 'At two months, lymph production (hepatic and intestinal together) exceeds the capacity of the lymphatics. The excess leaks from the liver surface into the '
      + 'peritoneal cavity.',
    notes: 'The volume of ascites depends on the balance between the fluid that enters the peritoneal cavity and the fluid that leaves it. The liver now makes about '
      + 'eight times the lymph of a healthy liver, more than in the earlier section on lymph flow. The lymphatics carry about ten times the healthy flow, which is '
      + 'their full capacity. In cirrhosis the thoracic duct can carry 8 to 20 L/day, compared with about 1 L/day normally. The lymph that they cannot carry leaks '
      + 'from the liver surface. '
      + '¶ The peritoneum reabsorbs most of the leaked fluid. The part that it does not reabsorb is the daily accumulation of ascites. In the lymph gauge the leak '
      + 'is the amber part, and the daily accumulation is the value under the gauge. '
      + '¶ The strip in the same figure shows the net filtration pressure across the sinusoidal wall, which is the hydrostatic pressure driving fluid out minus the '
      + 'oncotic pressure of the plasma protein. The ascites has raised the intra-abdominal pressure, but this opposes filtration only slightly. At this time the '
      + 'leak and the reabsorption are nearly equal, and the ascites changes slowly. When the difference between them is wider, as after a paracentesis, the ascites '
      + 'grows or shrinks quickly.',
  },
  where: {
    title: 'Sinusoidal pressure and the site of resistance',
    notes: 'The lymph of the liver is formed at the sinusoidal wall, so ascites forms where the pressure in the sinusoids is high. A high pressure in the portal vein '
      + 'is not sufficient. In this patient with schistosomiasis the pressure falls before the blood reaches them. In cirrhosis the resistance lies in the sinusoids '
      + 'themselves, and they are exposed to the high pressure. '
      + '¶ The figure shows four patients with a similar portal vein pressure, and the pressure falls at a different point in each. Porto-sinusoidal vascular '
      + 'disorder behaves like schistosomiasis. '
      + '¶ Prehepatic and presinusoidal portal hypertension cause ascites less often. When ascites occurs in these patients, the near-normal sinusoidal pressure '
      + 'does not explain it, and another cause should be sought. About a quarter of patients with portal vein thrombosis without cirrhosis have ascites at '
      + 'diagnosis (29 of 103; Spaander, Aliment Pharmacol Ther 2010), and so do about a fifth of patients with porto-sinusoidal vascular disorder and signs of '
      + 'portal hypertension (117 of 587; Magaz, J Hepatol 2025).',
  },
  'where-sin': {
    title: 'Lymph flow in presinusoidal portal hypertension',
    notes: 'A healthy liver makes about 0.5 mL/min of lymph. In schistosomiasis the liver makes about 2 mL/min, and in decompensated cirrhosis about 3.7 mL/min. The '
      + 'lymph gauge in the figure compares the lymph that the liver and the intestine make with the amount that the lymphatics can carry. Only in cirrhosis do the '
      + 'liver and the intestine together exceed this capacity. '
      + '¶ The intestinal capillaries drain into the portal vein, so they are exposed to the high portal pressure in both patients. Their wall is continuous and '
      + 'holds protein back. When filtration increases, the oncotic pressure of the plasma protein opposes it. The section on the capillary wall returns to this '
      + 'difference.',
  },
  'where-fig': {
    title: 'Two patients with a high portal vein pressure',
    line: 'Both patients have a high portal vein pressure. Only the cirrhotic liver, with its sinusoids at {sin}, makes more lymph than the lymphatics can carry, and '
      + 'the ascites is {asc}.',
    notes: 'The patient on the left has schistosomiasis, and the patient on the right has decompensated cirrhosis and takes diuretics. Both have varices and a large '
      + 'spleen, because these depend on the pressure in the portal and splenic veins. Only the patient with cirrhosis has ascites, because ascites depends on the '
      + 'pressure in the sinusoids. '
      + '¶ A patient with varices and a large spleen but no ascites is therefore likely to have a resistance before the sinusoids. The causes are a portal vein '
      + 'clot, schistosomiasis and porto-sinusoidal vascular disorder. These patients can still develop ascites, although less often, and the search should then '
      + 'include another cause.',
  },
  ladder: {
    title: 'Sites of resistance and ascites',
    line: 'The portal vein pressure is high in every patient below the first row. Only a block in or beyond the sinusoids raises the sinusoidal pressure, and only '
      + 'those patients develop ascites here.',
    notes: 'The rows follow the direction of blood flow: before the liver, at the portal tract, in the sinusoids and beyond the central vein. The pressure is high '
      + 'upstream of each block and falls beyond it. The wedged hepatic venous pressure reflects the sinusoids, and for this reason the HVPG is normal in the first '
      + 'three rows. '
      + '¶ Prehepatic and presinusoidal portal hypertension cause ascites less often, and not through the sinusoids. In portal vein thrombosis without cirrhosis, '
      + 'ascites at diagnosis predicts a worse long-term survival (Spaander 2010).',
  },
  saag: {
    title: 'Serum–ascites albumin gradient and total protein',
    notes: 'The albumin gradient between the blood and the ascites reflects the pressure that formed the ascites. When the portal pressure is high, the hydrostatic '
      + 'pressure drives fluid out until it is balanced by a difference in oncotic pressure, and most of this oncotic pressure comes from albumin. A high portal '
      + 'pressure is therefore accompanied by a large difference in albumin. This difference is the SAAG, calculated from serum and ascitic albumin measured on the '
      + 'same day. '
      + '¶ The accuracy of this cut-off is about 97%, whatever the cause of the portal hypertension. A SAAG {fact:saag.lt-1p1-gdl} points to peritoneal disease or a '
      + 'very low serum albumin, as in malignancy, tuberculosis, pancreatitis and nephrotic syndrome. '
      + '¶ The total protein depends on the permeability of the sinusoids. In cirrhosis, capillarization closes the fenestrae and lays down a basement membrane, so '
      + 'the total protein is {fact:protein.lt-2p5-gdl}. A higher protein with a high SAAG suggests a congested liver that is not yet capillarized. Neither value '
      + 'alone settles the cause, and mixed ascites occurs. '
      + '¶ Diagnostic paracentesis is done for new-onset ascites and in every patient with ascites who is admitted to the hospital (30 to 60 mL from the left lower '
      + 'quadrant). Routine correction of the INR or the platelet count is not needed. The cell count with differential, the total protein and cultures are also '
      + 'sent, and the cultures are inoculated into blood culture bottles at the bedside. An ascitic PMN count {fact:pmn.ge-250-mm3} meets the definition of '
      + 'spontaneous bacterial peritonitis (SBP). '
      + '¶ An ascitic total protein {fact:protein.lt-1p5-gdl} reflects a low opsonic activity and a higher risk of SBP. Baveno VIII does not recommend long-term '
      + 'primary antibiotic prophylaxis to prevent further decompensation after the first decompensating event. AASLD 2021 addresses a different question, the risk '
      + 'of a first SBP, and states that prophylaxis may be considered in selected patients with low-protein ascites and advanced liver failure or impaired renal '
      + 'function. Source: AASLD 2021; Baveno VIII 4.12; Levitt and Levitt 2012.',
  },
  walls: {
    title: 'Permeability of the capillary wall and ascitic protein',
    line: 'The splanchnic capillary is continuous and retains protein. The congested sinusoid keeps its fenestrae open, so the ascites of heart failure and '
      + 'Budd–Chiari syndrome is protein-rich. In cirrhosis, capillarization closes the fenestrae.',
    notes: 'The amount of protein in the ascites depends on the wall through which the fluid was filtered. The intestinal capillary has a continuous endothelium on a '
      + 'basement membrane, so its filtrate is protein-poor. The normal hepatic sinusoid has fenestrae and no basement membrane. Protein crosses freely into the '
      + 'space of Disse, and the hepatic lymph has nearly the protein content of plasma. '
      + '¶ The lymph of a congested liver therefore remains rich in protein as long as the wall is permeable. In cirrhosis the fenestrae close and a basement '
      + 'membrane forms, so the lymph and the ascites become protein-poor. In Budd–Chiari syndrome this happens later, when fibrosis develops, and the ascitic '
      + 'protein is high only early in the disease.',
  },
  hf: {
    title: 'Ascites in right heart failure',
    line: 'In right heart failure (Rt HF) the sinusoidal wall is still fenestrated, and congestion drives protein-rich lymph into the peritoneal cavity. The SAAG is '
      + '{saag}, {fact:saag.ge-1p1-gdl}, and the total protein is {tp}, {fact:protein.ge-2p5-gdl}.',
    notes: 'In right heart failure and in constrictive pericarditis the high right atrial pressure is transmitted back through the hepatic veins to the sinusoids. '
      + 'Filtration increases and ascites forms by the same mechanism as in cirrhosis. The high SAAG reflects this portal hypertension of cardiac origin. '
      + '¶ The sinusoids are congested but not fibrotic, and their fenestrae remain open. The hepatic lymph has nearly the protein content of plasma, and so the '
      + 'total protein of the ascites is high. An elevated JVP and a high BNP point to the heart. Source: Fortea 2020.',
  },
  bc: {
    title: 'Ascites in Budd–Chiari syndrome',
    line: 'The resistance in the hepatic veins congests a liver that is not yet fibrotic. The sinusoids are still fenestrated, so the SAAG is high and the total '
      + 'protein is {fact:protein.ge-2p5-gdl}.',
    notes: 'In Budd–Chiari syndrome the resistance lies in the hepatic veins, and the sinusoidal pressure rises. The ascitic fluid is the same as in heart failure, and '
      + 'the JVP distinguishes the two. In Budd–Chiari syndrome the JVP is normal, because the right atrium lies downstream of the obstruction. '
      + '¶ Over months the congested liver can become fibrotic and its sinusoids capillarized. The total protein then falls toward the cirrhotic range. Ascites with '
      + 'abdominal pain and hepatomegaly, in a patient with a myeloproliferative neoplasm or in pregnancy, calls for Doppler ultrasound of the hepatic veins.',
  },
  map: {
    title: 'Causes of ascites by SAAG and total protein',
    notes: 'The two values together separate most causes of ascites. A SAAG {fact:saag.ge-1p1-gdl} supports a portal hypertensive mechanism. Among these patients, a '
      + 'total protein {fact:protein.lt-2p5-gdl} fits cirrhosis, in which the sinusoids are capillarized, and a total protein {fact:protein.ge-2p5-gdl} fits heart '
      + 'failure or early Budd–Chiari syndrome, in which they are open and congested. '
      + '¶ A low SAAG with a high protein points to peritoneal disease, such as peritoneal carcinomatosis, tuberculous peritonitis or pancreatic ascites. A low SAAG '
      + 'with a low protein is rare and occurs in nephrotic syndrome. '
      + '¶ Portal vein thrombosis and presinusoidal disease have no point in the figure. They cause ascites less often, and the sinusoids, which lie downstream of '
      + 'the resistance at near-normal pressure, do not explain it when they do. In one series of portal vein thrombosis without cirrhosis, the SAAG was high in '
      + 'every patient who had a paracentesis (14 of 14; Spaander 2010).',
  },
  tense: {
    title: 'Effects of tense ascites',
    notes: 'As ascites accumulates, the abdominal wall is stretched and the intra-abdominal pressure rises. The renal veins are compressed, and the abdominal perfusion '
      + 'pressure (MAP − IAP), which drives blood through the kidneys and the other abdominal organs, decreases. The pressure is also transmitted to the diaphragm, '
      + 'which is splinted, and to the varices, in which the pressure rises. '
      + '¶ Dyspnea, early satiety and an umbilical hernia are common. The cirrhosis in this patient is decompensated, and her serum albumin is falling. Grade 3 '
      + 'ascites is treated first with large-volume paracentesis (LVP).',
  },
  lvp: {
    title: 'Large-volume paracentesis and albumin',
    notes: 'When the fluid is removed, the intra-abdominal pressure falls. The variceal pressure falls with the portal pressure. LVP is safe in a single session of a '
      + 'few hours. '
      + '¶ After removal of {fact:albumin.gt-5-l} the splanchnic vasodilation worsens, and the effective arterial blood volume falls over the following days. Renin '
      + 'rises in response, and the kidneys retain more sodium and water. This is called post-paracentesis circulatory dysfunction, and it leads to hyponatremia, '
      + 'AKI and earlier readmission. It is defined by the plasma renin on the sixth day (Ginès, Gastroenterology 1996). '
      + '¶ Albumin remains in the circulation and holds water there by its oncotic pressure, so the arterial filling is better maintained. The 20% albumin is given '
      + 'during or after the procedure, and it prevents post-paracentesis circulatory dysfunction better than the synthetic colloids dextran or polygeline. The '
      + 'figure shows an early trend after one day. Without albumin the renin rises and the urine sodium falls, and with albumin both change less. In patients the '
      + 'heart rate and blood pressure barely change. The ascites reaccumulates at the same rate with or without albumin, because the renal sodium retention sets '
      + 'that rate. '
      + '¶ For {fact:volume.lt-5-l} removed, the BSG/BASL guideline gives a weak recommendation to consider albumin in patients with acute-on-chronic liver failure '
      + '(ACLF) or a high risk of acute kidney injury after paracentesis (section 6.2, PMID 33067334). In a randomized trial in patients with ACLF, albumin reduced '
      + 'post-paracentesis circulatory dysfunction (PMID 31849085). Source: Ginès, Gastroenterology 1996, PMID 8831595; Kulkarni 2020.',
  },
  back: {
    title: 'Reaccumulation of ascites after paracentesis',
    notes: 'Paracentesis removes the fluid and relieves the abdominal pressure, but it does not change the sinusoidal pressure or the renal sodium retention. The liver '
      + 'and the intestine still produce more lymph than the lymphatics can drain. The kidneys still retain the sodium and water that replace the plasma lost into '
      + 'the abdomen. Lymph continues to weep from the liver surface, and the ascites reaccumulates.',
  },
  diuretics: {
    title: 'Diuretics and sodium restriction',
    notes: 'Diuretics act on the sodium balance of the kidney, not on the peritoneum. In cirrhosis with ascites, aldosterone increases the reabsorption of sodium in '
      + 'the distal nephron. Spironolactone blocks this effect. Furosemide inhibits sodium reabsorption in the ascending limb of the loop of Henle. Sodium is '
      + 'excreted with water, the plasma is replaced more slowly, and fluid from the peritoneal cavity is reabsorbed into the blood. The ascites decreases. The '
      + 'renin stays raised as a consequence of the natriuresis. Diuresis also concentrates the ascites, so its total protein rises. '
      + '¶ Spironolactone is started at {fact:spironolactone.dose-100-mgday}, with furosemide {fact:furosemide.dose-40-mgday} for recurrent ascites. For a first '
      + 'episode EASL advises spironolactone alone, with furosemide added if weight loss is slow or hyperkalemia develops. Both are increased in a 100:40 ratio to '
      + '400 and {fact:drug.dose-160-mgday}. The sodium restriction is about {fact:sodium.dose-5-g} of salt, and there is no fluid restriction unless the serum '
      + 'sodium is <125 mEq/L. '
      + '¶ The peritoneum can reabsorb only a limited volume of ascites each day, and a faster diuresis would deplete the plasma volume. The aim is a weight loss of '
      + 'up to 0.5 kg/day without peripheral edema and 1 kg/day with it. The diuretics are reduced or stopped for AKI, a serum sodium <125 mEq/L, hepatic '
      + 'encephalopathy or muscle cramps. Source: Garbuzenko and Arefyev 2019; KASL 2018.',
  },
  refractory: {
    title: 'Refractory ascites',
    line: 'Ascites is refractory when it recurs {fact:recurs.within-4-weeks} of LVP despite maximum diuretic doses, or when diuretics cannot be given. In this patient '
      + 'the ascites falls to {asc} and reaccumulates only slowly, so it is not refractory.',
    notes: 'In some patients the sodium retention is so strong that the maximum diuretic doses do not produce enough natriuresis, or the diuretics cause complications '
      + 'before those doses are reached. The maximum doses are spironolactone {fact:drug.dose-400-mgday} and furosemide {fact:drug.dose-160-mgday}, with about '
      + '{fact:sodium.dose-2-gday} of sodium. Diuretics cannot be given when they must be stopped for AKI, a serum sodium <125 mEq/L, hyperkalemia or hepatic '
      + 'encephalopathy. '
      + '¶ Patients with recurrent or refractory ascites should be considered for a TIPS, and the TIPS and liver transplantation are discussed together. Baveno VIII '
      + 'names refractory ascites without defining it. The definition given here comes from the International Ascites Club, and EASL and AASLD also use it. Source: '
      + 'International Ascites Club definition of refractory ascites; Baveno VIII 6.3, 6.4.',
  },
  'path-asc': {
    title: 'Algorithm for recurrent or refractory ascites',
    notes: 'The figure shows the Baveno VIII algorithm applied to this patient. The renal function is assessed first, and chronic kidney disease is staged by eGFR. A '
      + 'TIPS is then considered, and a liver transplant is discussed at the same time. A TIPS is possible in this patient and she is a transplant candidate, so the '
      + 'highlighted path ends at the TIPS. '
      + '¶ A stent with a larger diameter diverts more portal blood, and this can cause hepatic encephalopathy and heart failure. To limit this overshunting, the '
      + 'stent may be dilated only to the smallest diameter that gives an adequate response, and it is dilated stepwise if the ascites does not improve. Source: '
      + 'Baveno VIII 6.3 to 6.11.',
  },
  'path-asc-2': {
    title: 'Treatment when a TIPS is not possible',
    notes: 'If a TIPS is not possible, or is not sufficient, long-term albumin may be considered. A transplant candidate proceeds to transplant evaluation. A patient '
      + 'who is not a candidate, and who cannot have a TIPS, may have a home drainage device in place of repeated large-volume paracentesis. The device is a '
      + 'tunneled peritoneal catheter or a low-flow pump. Source: Baveno VIII 6.3 to 6.11.',
  },
  tips: {
    title: 'TIPS for refractory ascites',
    notes: 'A TIPS connects the portal vein to a hepatic vein, and portal blood flows through it instead of through the sinusoids. The sinusoidal pressure falls, and '
      + 'less lymph forms. The kidneys also stop retaining sodium. The urine sodium rises and the renin falls over the weeks, as Quiroga and colleagues found a '
      + 'month after a TIPS for refractory ascites (Hepatology 1995). In patients the resolution of the ascites can take months, and diuretics are continued at '
      + 'first. '
      + '¶ The portal perfusion of the liver falls as well, and blood from the intestine reaches the systemic circulation without passing through the liver. For '
      + 'this reason the history of overt hepatic encephalopathy and its treatment is reviewed before the procedure. A prior episode is not an absolute '
      + 'contraindication, and rifaximin is a strong recommendation. The usual contraindications are recurrent hepatic encephalopathy, heart failure, pulmonary '
      + 'hypertension and advanced liver failure. '
      + '¶ In recurrent or refractory ascites, a covered TIPS improves survival over repeated paracentesis in selected patients. In the trial by Bureau et al '
      + '(Gastroenterology 2017, 62 patients with recurrent ascites), the 1-year transplant-free survival was 93% with a covered TIPS and 52% with LVP plus albumin. '
      + '¶ No PSG target is set for ascites. Baveno VIII asks for the smallest diameter that works, dilated stepwise. For variceal bleeding {fact:hvpg.lt-12-mmhg} '
      + 'is the reference (AASLD 2024: no beta-blocker is needed after a TIPS once the gradient is under {fact:gradient.under-12-mmhg}, stated for gastric varices). '
      + 'Source: Baveno VIII 6.6, 6.14, 6.15; Quiroga, Hepatology 1995, PMID 7705810.',
  },
  complications: {
    title: 'Complications of ascites',
    line: 'Perform a diagnostic paracentesis on every admission to exclude SBP. HRS-AKI calls for terlipressin with albumin.',
    notes: 'Spontaneous bacterial peritonitis is an infection of the ascites. The admission paracentesis applies to every patient admitted with decompensation, and '
      + 'antibiotics are started promptly. Short-term albumin is given in SBP, in AKI above stage 1A and after large-volume paracentesis. After an episode of SBP, '
      + 'antibiotic prophylaxis should be considered to prevent a recurrence, and it is stopped if the patient recompensates. '
      + '¶ Hepatorenal syndrome with acute kidney injury (HRS-AKI) develops when the arterial vasodilation is severe and the kidneys are intensely vasoconstricted. '
      + 'Terlipressin constricts the splanchnic arterioles and raises the arterial pressure. It is preferably given as a continuous infusion starting at '
      + '{fact:terlipressin.dose-2-to-3-mg} in 24 hours, which causes fewer adverse events than boluses. The US label instead gives {fact:terlipressin.label.dose} '
      + 'by slow IV bolus {fact:terlipressin.label.every}, and not while the oxygen saturation is {fact:terlipressin.label.spo2}. Serum sodium is monitored because '
      + 'of the risk of hyponatremia. Norepinephrine is the alternative when terlipressin is unavailable, contraindicated or not tolerated. Transplant evaluation '
      + 'follows. '
      + '¶ Hepatic hydrothorax is usually right-sided and is treated as ascites, with a TIPS when it is refractory. A chest tube is avoided. '
      + '¶ In further decompensation a PPI is withdrawn unless there is a clear indication. Nonselective beta-blockers are dose-reduced or stopped when the systolic '
      + 'pressure stays {fact:carvedilol.hold.sbp} or the mean arterial pressure {fact:carvedilol.hold.map}, or when HRS-AKI develops. Any of these complications is '
      + 'a reason to consider liver transplantation. Source: AASLD 2021; EASL 2018; Baveno VIII 4.6, 6.20; KASL 2018; Liu 2025.',
  },
  frailty: {
    title: 'Frailty, malnutrition and sarcopenia',
    notes: 'Baveno VIII adds myosteatosis to these three conditions. It asks that all four are assessed with a standardized tool and that the nutritional assessment is '
      + 'structured. '
      + '¶ When a patient is frail or sarcopenic, targeted interventions are added to the counseling, because muscle mass and function can improve, and outcomes can '
      + 'improve with them. It is not yet known whether these interventions change the course of further decompensation.',
  },
  'path-hold': {
    title: 'Beta-blockers in hypotension and HRS-AKI',
    line: 'This patient is on carvedilol and develops HRS-AKI, with a systolic pressure of {84 mmHg}. The dose is reduced or the drug is stopped, and it is restarted '
      + 'once both have resolved.',
    notes: 'A nonselective beta-blocker decreases the cardiac output. In a patient with low arterial pressure this can reduce the renal perfusion further. In '
      + 'decompensated cirrhosis carvedilol, or another nonselective beta-blocker, should therefore be dose-reduced or discontinued when the blood pressure stays '
      + 'low (systolic below {fact:pressure.below-90-mmhg} or mean arterial pressure below {fact:pressure.below-65-mmhg}) and/or there is HRS-AKI. Either problem is '
      + 'enough. '
      + '¶ The drug should be restarted and re-titrated once the HRS-AKI has resolved and/or the blood pressure has recovered. A patient whose carvedilol is already '
      + 'held and who still has either problem stays off it. '
      + '¶ The systolic pressure here is set for the case. The “Same pressure, different kidney” talk shows how carvedilol and hemorrhage change the MAP and the '
      + 'abdominal perfusion pressure (MAP − IAP). Source: Baveno VIII 4.6, 4.7; Qaqish 2024.',
  },
  relation: {
    title: 'Course of ascites after paracentesis',
    notes: 'On day 0, {asc@tense} of tense ascites is removed with albumin after four months off diuretics. The gray line shows the two weeks without treatment. The '
      + 'ascites reaccumulates because the sinusoidal pressure and the renal retention of sodium and water are unchanged. '
      + '¶ From week 2 each treatment starts from the same day. With diuretics alone the sodium retention is reduced and the ascites falls. With diuretics and a '
      + 'TIPS the sinusoidal pressure is also reduced, and the ascites falls further. '
      + '¶ The scale is in liters because the grades of ascites are not volumes. Grade 1 is ascites seen only on ultrasound, grade 2 is moderate symmetric abdominal '
      + 'distension, and grade 3 is marked abdominal distension. The figure follows one calculated patient, and it shows the order of events and the size of each '
      + 'effect. Real patients vary far more, and the timing differs. Source: AASLD 2021.',
  },
  summary: {
    title: 'Summary of treatment',
    line: 'LVP removes the ascites, but only diuretics or a TIPS prevent it from returning.',
    notes: 'Ascites depends on the pressure in the sinusoids and on the retention of sodium by the kidneys. LVP changes neither, so the ascites returns, and the '
      + 'albumin given with it protects the circulation. Diuretics reduce the sodium retention, and the ascites decreases slowly. A TIPS lowers the sinusoidal '
      + 'pressure, but it also lowers the portal perfusion of the liver. '
      + '¶ Every patient with refractory ascites is also evaluated for liver transplantation. NSAIDs, ACE inhibitors and ARBs are avoided in ascites. Long-term '
      + 'albumin is used in some centers for decompensated cirrhosis.',
  },
};
