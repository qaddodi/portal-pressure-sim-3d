// The first paracentesis: the printed Lecture notes in the manner of a physiology textbook (Mohammad, 23 Dec 2026; docs/decisions.md). The slides keep the talk's own words.
import type { LearnerFields } from '../learner.ts';

export const FIRST_TAP: Readonly<Record<string, LearnerFields>> = {
  tap: {
    title: 'Tests on the first paracentesis',
    line: 'The first sample is sent for a cell count with differential, the ascitic albumin with a serum albumin from the same day, the total protein, and culture in '
      + 'blood culture bottles filled at the bedside. The serum–ascites albumin gradient (SAAG) is the serum albumin minus the ascitic albumin, and the map plots it '
      + 'against the protein.',
    notes: 'The neutrophil count and the culture address possible infection. The SAAG addresses the mechanism of the ascites. When the portal pressure is high, the '
      + 'hydrostatic pressure drives fluid out of the vessels until a difference in oncotic pressure balances it, and most of the oncotic pressure comes from '
      + 'albumin. For this reason a SAAG {fact:saag.ge-1p1-gdl} supports a portal hypertensive mechanism. The ascitic protein depends on the wall through which the '
      + 'fluid was filtered, and it then shifts the differential diagnosis. The fluid profile alone rarely identifies a single cause. '
      + '¶ Ascites is often called an exudate or a transudate by its protein. In 901 paired samples this classification was right 55.6% of the time, and the SAAG '
      + 'was right 96.7% of the time (Runyon, Ann Intern Med 1992). The protein misleads partly because infected cirrhotic ascites is low in protein and cardiac '
      + 'ascites is high in protein. '
      + '¶ Diagnostic paracentesis is done for new-onset ascites and for every patient with cirrhosis and ascites admitted to the hospital. Baveno VIII keeps it in '
      + 'the minimal infection work-up of every patient hospitalized with decompensation. In 30 episodes of neutrocytic ascites, blood culture bottles inoculated at '
      + 'the bedside grew bacteria in 28, and the conventional method grew them in 13 (Runyon, Gastroenterology 1988). Cytology, mycobacterial culture and amylase '
      + 'are not routine, and the clinical context decides whether they are sent. Source: Runyon, Ann Intern Med 1992, PMID 1616215; Runyon, Gastroenterology 1988, '
      + 'PMID 3049220; AASLD 2021; EASL 2018; Levitt and Levitt 2012.',
  },
  cirrhosis: {
    title: 'Fluid 1: cirrhosis',
    line: 'He has alcohol-associated cirrhosis. The SAAG of {saag}, {fact:saag.ge-1p1-gdl}, supports a portal hypertensive mechanism. The protein of {tp}, '
      + '{fact:protein.lt-2p5-gdl}, suggests that the sinusoids have capillarized. Their fenestrae have closed, so the [lymph](lymph) that leaks from the '
      + '[sinusoid](sinusoid) carries little protein.',
    notes: 'In cirrhosis the resistance lies in the sinusoids, and the high sinusoidal pressure produces the high SAAG. A low protein with a high SAAG is the cirrhotic '
      + 'pattern. In a series of 20 cirrhotic and 20 cardiac samples, only 10% of the cirrhotic fluids had a protein at or above the cut-off (Runyon, J Clin '
      + 'Gastroenterol 1988). '
      + '¶ A low protein also increases the risk of infection, because such fluid has a low opsonic activity. Among patients whose first sterile fluid had a protein '
      + 'of 1.0 g/dL or less, 7 of 47 (15%) developed spontaneous bacterial peritonitis during the admission. Among those with a higher protein, 1 of 65 (1.5%) '
      + 'developed it (Runyon, Gastroenterology 1986). The neutrophil count of this patient is far below the infection cut-off. Source: Runyon, Ann Intern Med 1992, '
      + 'PMID 1616215; Runyon, J Clin Gastroenterol 1988, PMID 3418089; Runyon, Gastroenterology 1986, PMID 3770358; Olaru-Stavila 2026.',
  },
  heart: {
    title: 'Fluid 2: cardiac ascites',
    line: 'This man is 74 years old and has ischemic cardiomyopathy and severe tricuspid regurgitation. His jugular venous pressure (JVP) reaches his earlobes. The '
      + 'SAAG of {saag} supports a portal hypertensive mechanism, which in this man is cardiac congestion. The protein of {tp}, {fact:protein.ge-2p5-gdl}, comes '
      + 'from a [sinusoid](sinusoid) that is congested but still fenestrated, so its [lymph](lymph) is rich in protein.',
    notes: 'The high right atrial pressure is transmitted back through the hepatic veins to the sinusoids, and fluid is filtered into the liver as in cirrhosis. Fluids '
      + '1 and 2 therefore both have a high SAAG. They fall in different corners of the map because the protein differs. '
      + '¶ In the same series all 20 cardiac fluids had a SAAG at or above the cut-off and a protein {fact:protein.ge-2p5-gdl}, compared with 10% of the cirrhotic '
      + 'fluids. Cardiac ascites made up 13 of 262 patients with ascites, or 5% (Runyon 1988). A high protein with a high SAAG supports a cardiac source, and the '
      + 'next step is to examine the neck veins and then to obtain an echocardiogram. Source: Runyon, J Clin Gastroenterol 1988, PMID 3418089; AASLD 2021; Fortea '
      + '2020.',
  },
  veins: {
    title: 'Fluid 3: Budd–Chiari syndrome',
    line: 'This woman is 26 years old and 3 months postpartum, with 2 months of right upper quadrant pain and a large, tender liver. Doppler shows thrombosed [hepatic '
      + 'veins](hv), which is Budd–Chiari syndrome. The block lies past [sinusoids](sin) that are not yet fibrotic, so the fluid resembles cardiac ascites, with a '
      + 'SAAG of {saag} and a protein of {tp}.',
    notes: 'In heart failure and in Budd–Chiari syndrome the pressure rises downstream of the sinusoids and is transmitted back to them. The sinusoids are '
      + 'congested and their fenestrae remain open. Over months the congested liver can become fibrotic and its sinusoids capillarized, and the protein then '
      + 'falls toward the cirrhotic range. The “Ascites: why it forms and how it is treated” talk explains this course. The published evidence for the high '
      + 'protein is small series, such as nine children with a membranous IVC obstruction, who had high-protein ascites when ascites was present (Hoffman, J '
      + 'Pediatr Gastroenterol Nutr 1987). ¶ In sinusoidal obstruction syndrome the block is inside the sinusoids, and the protein varies and is often low. In '
      + '116 patients with pyrrolizidine alkaloid–induced disease, the SAAG was high in all 23 in whom it was measured, and 53 of 71 had a protein '
      + '{fact:protein.lt-2p5-gdl} (Liu, BMC Gastroenterol 2020). ¶ Ascites with abdominal pain and a large liver, in pregnancy, after delivery or with a '
      + 'myeloproliferative neoplasm, is evaluated with Doppler of the hepatic veins. Source: Hoffman, J Pediatr Gastroenterol Nutr 1987, PMID 3316585; Liu, BMC '
      + 'Gastroenterol 2020, PMID 32019495.',
  },
  peritoneum: {
    title: 'Fluid 4: peritoneal carcinomatosis',
    line: 'This woman is 63 years old and has had 2 months of early satiety and weight loss. A SAAG {fact:saag.lt-1p1-gdl} points away from portal hypertension and '
      + 'toward the peritoneum. Cytology shows adenocarcinoma, peritoneal carcinomatosis. Her portal pressures are normal, and her fluid is placed on the map from '
      + 'the measured sample.',
    notes: 'Malignancy forms ascites by more than one mechanism, and the fluid differs with the mechanism. In 448 patients with ascites, 45 (10%) had '
      + 'malignancy-related ascites. Peritoneal carcinomatosis without massive liver metastases gave a uniformly positive cytology, a high protein and a low SAAG. '
      + 'Massive liver metastases alone gave a negative cytology, a low protein and a high SAAG. Hepatocellular carcinoma on cirrhosis gave a negative cytology with '
      + 'the cirrhotic pattern. Of the patients with peritoneal carcinomatosis, 96.7% had a positive cytology (Runyon, Hepatology 1988). Cytology is recommended to '
      + 'distinguish malignancy-related ascites from other ascites. '
      + '¶ A low SAAG does not exclude portal hypertension in a patient who already has cirrhosis. Of 76 such patients with a SAAG under 1.1 g/dL, only 29 had an '
      + 'identifiable cause, and 24 of 33 repeat paracenteses had a high SAAG (Khandwalla, Am J Gastroenterol 2009). When a low SAAG conflicts with known portal '
      + 'hypertension, the sample is repeated and a second process is sought. Source: Runyon, Hepatology 1988, PMID 3417231; Khandwalla, Am J Gastroenterol 2009, '
      + 'PMID 19491852; EASL 2018.',
  },
  tb: {
    title: 'Fluid 5: tuberculous peritonitis',
    line: 'This man is 34 years old and has had 6 weeks of fevers, night sweats and weight loss. The SAAG is {fact:saag.lt-1p1-gdl} and the fluid is lymphocytic. The '
      + 'adenosine deaminase is high, {fact:ada.ge-39-iul}, and laparoscopy finds peritoneal nodules with granulomas. His fluid, like fluid 4, is placed on the map '
      + 'from the measured sample.',
    notes: 'In 13 patients with tuberculous peritonitis and no liver disease, every fluid had a protein over 2.5 g/dL, a SAAG under 1.1 g/dL and an LDH over 90 U/L. '
      + 'The acid-fast stain was negative in every fluid examined, and the fluid culture grew the organism in 10 of the 22 cultured. Laparoscopy found nodules in '
      + '94%, and biopsy found granulomas in 93% (Shakil, Am J Med 1996). In the same series, 11 of 21 patients with chronic liver disease had a high SAAG. The map '
      + 'therefore misleads when tuberculosis develops in a patient with cirrhosis, and the LDH helps more. '
      + '¶ A meta-analysis of four prospective studies (264 patients) found that an adenosine deaminase cut-off of 39 IU/L had a sensitivity of 100% and a '
      + 'specificity of 97% (Riquelme, J Clin Gastroenterol 2006). Mahajan and colleagues later pooled 20 studies (2,291 participants) and found lower values, 90% '
      + 'and 94%. The cut-off was a source of the differences between studies, and the certainty of evidence was very low (Mahajan, Infect Chemother 2023). A high '
      + 'adenosine deaminase therefore raises the suspicion and a low one lowers it, and peritoneal biopsy and culture confirm the diagnosis. Source: Shakil, Am J '
      + 'Med 1996, PMID 8629652; Riquelme, J Clin Gastroenterol 2006, PMID 16940883; Mahajan, Infect Chemother 2023, PMID 37407244.',
  },
  infection: {
    title: 'Fluid 6: spontaneous bacterial peritonitis',
    line: 'Neutrophils {fact:pmn.ge-250-mm3} in his ascites make the diagnosis of spontaneous bacterial peritonitis (SBP). Antibiotics and albumin are started before '
      + 'the culture comes back. The SAAG of his fluid is {saag} and the protein is {tp}.',
    notes: 'In cirrhosis bacteria pass from the intestine into the mesenteric lymph nodes and the blood and can reach the ascites. The low opsonic activity of '
      + 'the fluid allows them to multiply. The diagnosis rests on the neutrophil count, and its cut-off was chosen for sensitivity. Up to one-third of patients '
      + 'have no symptoms of the infection, or only encephalopathy or AKI. Baveno VIII keeps short-term albumin for SBP and prompt antibiotics for every '
      + 'bacterial infection. The culture is taken in blood culture bottles at the bedside, before the first antibiotic dose. ¶ Infection does not change the '
      + 'mechanism that formed the ascites. In the 901 samples the protein of most infected fluids was low, and for this reason the classification as exudate or '
      + 'transudate failed (Runyon 1992). In infected ascites the SAAG was still 89% accurate (Akriviadis, Scand J Gastroenterol 1996). ¶ Peritonitis can also be '
      + 'secondary to a gut perforation. The criteria are a protein over 1 g/dL, a glucose under 50 mg/dL and an LDH over the serum upper limit of normal. At '
      + 'least two of the three identified every gut perforation, with a specificity of 45% (Akriviadis and Runyon, Gastroenterology 1990; the two-of-three rule '
      + 'is as AASLD 2009 states it). The protein of this patient, 1.0 g/dL, does not meet the protein criterion, so the glucose and the LDH are used. Source: '
      + 'AASLD 2021; EASL 2018; Runyon, Ann Intern Med 1992, PMID 1616215; Akriviadis, Scand J Gastroenterol 1996, PMID 8858753; Akriviadis and Runyon, '
      + 'Gastroenterology 1990, PMID 2293571; Olaru-Stavila 2026.',
  },
  summary: {
    title: 'Summary of the six fluids',
    line: 'The SAAG and the protein place each fluid in a corner of the map. A second result narrowed each one: the neck veins, the Doppler, the cytology, the '
      + 'adenosine deaminase with a biopsy to confirm it, and the neutrophil count.',
    notes: 'The SAAG is read first. A value {fact:saag.ge-1p1-gdl} supports a portal hypertensive mechanism, and the protein then shifts the differential diagnosis. A '
      + 'protein {fact:protein.lt-2p5-gdl} fits cirrhosis, in which the sinusoids are capillarized. A protein at or over this value fits the heart or the hepatic '
      + 'veins, with sinusoids that are still open. A low SAAG directs the work-up to the peritoneum, with cytology for carcinomatosis and adenosine deaminase for '
      + 'tuberculosis. '
      + '¶ Infection does not move the fluid on the map. The infected fluid lies on the same point as fluid 1 and is left off the map, and only the neutrophil count '
      + 'detects it. '
      + '¶ Mixed ascites is cirrhosis with a second cause, and it can keep a high SAAG (11 of 21 patients with tuberculosis and chronic liver disease, Shakil 1996). '
      + 'In a patient with cirrhosis the map therefore does not exclude tuberculosis or cancer. The filled points on the map are calculated from the patients’ '
      + 'pressures, and the two open points are measured samples.',
  },
};
