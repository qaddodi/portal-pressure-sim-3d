// "The first paracentesis" (id first-tap) (11 Dec 2026, deck review talk C, approved by Mohammad the same morning): ascites diagnosis for residents. Six fluids, one slide each: the room is
// given the fluid's numbers and commits first (where the fluid falls on the SAAG and protein map, or the one result that decides it), then the slide shows the patient behind it.
// Built from the Ascites talk's diagnostic paracentesis slides (saag, walls, hf, bc, map), which stay as they are. Every number is read from a source in the notes:
// the PubMed record (PMID) or the guideline's full text in the engine's literature folder (hales-engine/literature/pdf: biggins2021 is AASLD 2021, easl2018, baveno8).
// The fluids the model makes (cirrhosis, right heart failure, Budd–Chiari) are its own numbers, and the question's typed numbers are held equal to them by
// tests/first-tap.test.ts. The model has no peritoneum and no white cells: the carcinomatosis and tuberculous fluids are drawn on the map from the sample ("not modeled"),
// and the infected fluid is the cirrhotic fluid again; each slide says so.
import type { CopiedDeck, CopiedSlide } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

/** The three corners of the map, as the room picks one (short enough for the choice row). */
const HIGH_LOW = 'High SAAG, low protein', HIGH_HIGH = 'High SAAG, high protein', LOW = 'Low SAAG';

/** The fluids the model makes, named on the map as the Ascites talk names them (src/decks/names.ts). */
const CIRR = { id: 'cirrhosis', name: 'Cirrhosis' };
const HEART = { id: 'heart', name: 'Right heart failure', short: 'Rt HF' };
const VEINS = { id: 'veins', name: 'Budd–Chiari syndrome', short: 'Budd–Chiari' };
/** The fluids the model cannot make (no peritoneum): drawn from the sample, marked "not modeled" on the map. */
export const CARCINOMATOSIS = { name: 'Peritoneal carcinomatosis', saag: 0.6, tp: 4.2 };
export const TUBERCULOSIS = { name: 'Tuberculous peritonitis', saag: 0.8, tp: 4.6 };

const SLIDES: CopiedSlide[] = [
  {
    id: 'tap',
    preset: 'healthy',
    cam: 'fit',
    tool: { kind: 'saag' },
    interact: {
      prompt: 'A 55-year-old man has had 3 weeks of increasing abdominal girth. Ultrasound shows moderate ascites. You are about to do his first diagnostic paracentesis. What do you send?',
      commit: {
        kind: 'choose',
        options: [
          {
            text: 'Protein, LDH and glucose: exudate or not',
            why: 'Calling the fluid an exudate or a transudate by its protein sorted 55.6% of 901 paired samples correctly. The albumin gradient sorted 96.7%.',
          },
          {
            text: 'Everything, cytology included',
            why: 'Cytology, adenosine deaminase and amylase answer questions the first results raise. Sent with every first sample, they mostly add cost and delay.',
          },
          {
            text: 'Cell count, albumin, protein, culture', right: true,
            why: 'The neutrophil count and the culture look for infection, the albumin (with a serum albumin drawn the same day) tests for portal '
              + 'hypertension, and the protein reflects the sinusoids.',
          },
        ],
      },
    },
    kicker: 'The first paracentesis',
    title: 'What do you send on the first paracentesis?',
    line: 'Send a cell count with differential, the ascitic albumin with a serum albumin from the same day, the total protein, and culture in blood '
      + 'culture bottles filled at the bedside. The serum–ascites albumin gradient (SAAG) is the serum albumin minus the ascitic albumin; the map '
      + 'plots it against the protein.',
    notes: 'Ask the room before showing the answer, and wait. The first paracentesis answers two separate questions: the neutrophil count and '
      + 'the culture address possible infection, and the SAAG addresses the mechanism of the ascites. A SAAG {fact:saag.ge-1p1-gdl} supports a portal '
      + 'hypertensive mechanism, and the ascitic protein then shifts the differential, so the fluid profile alone rarely identifies a single cause. '
      + 'The common reflex is to call the fluid an exudate or a transudate by its protein: in 901 paired samples that split was right 55.6% of the '
      + 'time, against 96.7% for the SAAG, partly because infected cirrhotic ascites is low in protein and cardiac ascites is high (Runyon, Ann '
      + 'Intern Med 1992). Diagnostic paracentesis is done for new-onset ascites and for every patient with cirrhosis and ascites admitted to the '
      + 'hospital, and Baveno VIII keeps it in the minimal infection work-up of every patient hospitalized with decompensation. Inoculating blood '
      + 'culture bottles at the bedside grew bacteria in 28 of 30 episodes of neutrocytic ascites, against 13 of 30 by the conventional method '
      + '(Runyon, Gastroenterology 1988). Cytology, mycobacterial culture and amylase are not routine; the clinical context decides. The figure is a '
      + 'healthy patient with no ascites: this slide is about the paracentesis, and the map on the card is empty until the first fluid comes back. '
      + 'Sources: Runyon, Ann Intern Med 1992, PMID 1616215; Runyon, Gastroenterology 1988, PMID 3049220; AASLD 2021; EASL 2018.',
    ask: [
      'Why send a serum albumin with the paracentesis?',
      'The SAAG is the serum albumin minus the ascitic albumin, and both have to be drawn on the same day.',
    ],
  },
  {
    id: 'cirrhosis',
    terms: { lymph: 'sinusoid:lymph', sinusoid: 'sinusoid:lumen' },
    preset: 'cirr-decomp',
    cam: 'sinusoid',
    tool: { kind: 'saag', of: [CIRR], own: 'cirrhosis' },
    data: 'tiles',
    tiles: ['saag', 'tp'],
    key: ['tp'],
    interact: {
      prompt: 'Fluid 1 is his. Serum albumin {salb}, ascitic albumin {aalb}, total protein {tp}, neutrophils 40/mm³. Where does it fall on the map?',
      commit: {
        kind: 'choose',
        options: [
          { text: HIGH_LOW, right: true, why: 'The SAAG is 2.5 minus 0.5, or 2.0: portal hypertension. The protein of 1.0 is low.' },
          { text: HIGH_HIGH, why: 'The SAAG of 2.0 is high, but the protein of 1.0 is well under the line.' },
          { text: LOW, why: 'Subtract the ascitic albumin from the serum albumin: 2.5 minus 0.5 is 2.0, which is high.' },
        ],
      },
    },
    kicker: 'Fluid 1',
    title: 'Fluid 1: where does it fall, and why?',
    line: 'He has alcohol-associated cirrhosis. The SAAG of {saag}, {fact:saag.ge-1p1-gdl}, supports a portal hypertensive mechanism. The '
      + 'protein of {tp}, {fact:protein.lt-2p5-gdl}, suggests that the sinusoids have capillarized: their fenestrae have closed, so the '
      + '[lymph](lymph) that leaks from the [sinusoid](sinusoid) carries little protein.',
    notes: 'Walk the subtraction once, aloud: serum albumin minus ascitic albumin. The SAAG classified 96.7% of 901 samples correctly as '
      + 'portal hypertensive or not (Runyon 1992). A protein under the cut-off is the cirrhotic pattern: in a series of 20 cirrhotic and 20 cardiac '
      + 'samples, only 10% of the cirrhotic fluids had a protein at or above it (Runyon, J Clin Gastroenterol 1988). A low protein also matters for '
      + 'later: of patients whose first sterile fluid had a protein of 1.0 g/dL or less, 7 of 47 (15%) developed spontaneous bacterial peritonitis '
      + 'during the admission, against 1 of 65 (1.5%) above it (Runyon, Gastroenterology 1986). His neutrophils are far below the infection cut-off. '
      + 'The figure shows the model\'s cirrhotic sinusoid; the numbers on the card are the model\'s. Sources: Runyon, Ann Intern Med 1992, PMID '
      + '1616215; Runyon, J Clin Gastroenterol 1988, PMID 3418089; Runyon, Gastroenterology 1986, PMID 3770358.',
    ask: [
      'What does the low protein tell you about his sinusoids?',
      'They have capillarized: the fenestrae have closed and a basement membrane has formed, so little protein reaches the lymph and the ascites.',
    ],
  },
  {
    id: 'heart',
    terms: { lymph: 'sinusoid:lymph', sinusoid: 'sinusoid:lumen' },
    preset: 'rhf',
    cam: 'sinusoid',
    tool: { kind: 'saag', of: [CIRR, HEART], own: 'heart' },
    data: 'tiles',
    tiles: ['saag', 'tp'],
    key: ['tp'],
    interact: {
      prompt: 'Fluid 2, from another patient. Serum albumin {salb}, ascitic albumin {aalb}, total protein {tp}, neutrophils 60/mm³. Where does it fall on the map?',
      commit: {
        kind: 'choose',
        options: [
          { text: HIGH_LOW, why: 'The SAAG of 1.4 is high, but a protein of 4.3 is far over the line.' },
          { text: HIGH_HIGH, right: true, why: 'The SAAG is 4.0 minus 2.6, or 1.4: portal hypertension. The protein of 4.3 is high.' },
          { text: LOW, why: '4.0 minus 2.6 is 1.4, over the line: the SAAG is high, which supports portal hypertension.' },
        ],
      },
    },
    kicker: 'Fluid 2',
    title: 'Fluid 2: where does it fall, and why?',
    line: 'A 74-year-old man with ischemic cardiomyopathy and severe tricuspid regurgitation; his jugular venous pressure (JVP) reaches his '
      + 'earlobes. The SAAG of {saag} supports a portal hypertensive mechanism, which in this man is cardiac congestion. The protein of {tp}, '
      + '{fact:protein.ge-2p5-gdl}, comes from a [sinusoid](sinusoid) that is congested but still fenestrated, so its [lymph](lymph) is rich in '
      + 'protein.',
    notes: 'Both fluid 1 and fluid 2 have a high SAAG, but the protein differs, so they fall in different corners of the map. In the cardiac '
      + 'series every one of 20 cardiac fluids had a SAAG at or above the cut-off and a protein {fact:protein.ge-2p5-gdl}, against 10% of the '
      + 'cirrhotic fluids; cardiac ascites made up 13 of 262 patients with ascites, 5% (Runyon 1988). A high protein with a high SAAG supports a '
      + 'cardiac source. The next step is at the bedside: look at the neck veins, then get an echocardiogram. The figure shows the model\'s congested '
      + 'sinusoid with its fenestrae open. Sources: Runyon, J Clin Gastroenterol 1988, PMID 3418089; AASLD 2021.',
    ask: [
      'High SAAG, high protein. What do you examine first?',
      'The neck veins, then an echocardiogram.',
    ],
  },
  {
    id: 'veins',
    terms: ['hv', 'sin'],
    preset: 'budd-chiari',
    cam: 'hepatic',
    labels: ['RHV', 'RA'],
    mark: { edges: ['RHV_IVC', 'MHV_IVC', 'LHV_IVC'], label: 'Hepatic vein thrombosis', free: true },
    tool: { kind: 'saag', of: [CIRR, HEART, VEINS], own: 'veins' },
    data: 'tiles',
    tiles: ['saag', 'tp'],
    key: ['tp'],
    interact: {
      prompt: 'Fluid 3. Serum albumin {salb}, ascitic albumin {aalb}, total protein {tp}: the same corner as fluid 2. This time the JVP is normal '
        + 'and so is the echocardiogram. Where do you look?',
      commit: {
        kind: 'choose',
        options: [
          { text: 'The peritoneum, by biopsy', why: 'A high SAAG supports portal hypertension; peritoneal disease gives a low SAAG.' },
          { text: 'The hepatic veins, by Doppler', right: true, why: 'With a normal heart, the other block that keeps the sinusoids open and congested sits in the hepatic veins or the IVC.' },
          { text: 'The liver, by biopsy', why: 'Image the outflow first. A Doppler ultrasound answers this without a needle.' },
        ],
      },
    },
    kicker: 'Fluid 3',
    title: 'Fluid 3: where do you look?',
    line: 'A 26-year-old woman, 3 months postpartum, with 2 months of right upper quadrant pain and a large, tender liver. Doppler shows thrombosed '
      + '[hepatic veins](hv): Budd–Chiari syndrome. The block lies past [sinusoids](sin) that are not yet fibrotic, so the fluid looks like the '
      + 'heart\'s: SAAG {saag}, protein {tp}.',
    notes: 'Ask why two different diseases give the same fluid: in both the block is downstream of the sinusoids, and the sinusoids are '
      + 'congested but still fenestrated. Over months the congested liver can fibrose and capillarize, and the protein falls toward the cirrhotic '
      + 'range; that course is what {talk:ascites} teaches, and the published evidence for the high protein is small series (nine children with a '
      + 'membranous IVC obstruction, high-protein ascites when present: Hoffman, J Pediatr Gastroenterol Nutr 1987). Sinusoidal obstruction syndrome, '
      + 'a block inside the sinusoids, does not follow this rule: in 116 patients with pyrrolizidine alkaloid–induced disease, the SAAG was high in '
      + 'all 23 in whom it was measured, and 53 of 71 had a low protein, {fact:protein.lt-2p5-gdl} (Liu, BMC Gastroenterol 2020). '
      + 'Ascites with abdominal pain and a large liver, in pregnancy, after delivery or with a '
      + 'myeloproliferative neoplasm, calls for Doppler of the hepatic veins. The figure marks the model\'s thrombosed hepatic veins. Sources: '
      + 'Hoffman, J Pediatr Gastroenterol Nutr 1987, PMID 3316585; Liu, BMC Gastroenterol 2020, PMID 32019495.',
    ask: [
      'High SAAG, high protein and a normal JVP. Where do you look?',
      'At the hepatic veins and the IVC, by Doppler ultrasound.',
    ],
  },
  {
    id: 'peritoneum',
    preset: 'healthy',
    cam: 'fit',
    tool: { kind: 'saag', of: [CIRR, HEART, VEINS], extra: [CARCINOMATOSIS] },
    interact: {
      prompt: 'Fluid 4. Serum albumin 3.2 g/dL, ascitic albumin 2.6 g/dL, total protein 4.2 g/dL, neutrophils 90/mm³. Where does it fall on the map?',
      commit: {
        kind: 'choose',
        options: [
          { text: HIGH_LOW, why: '3.2 minus 2.6 is 0.6: under the line, which argues against portal hypertension.' },
          { text: HIGH_HIGH, why: 'The protein is high, but 3.2 minus 2.6 is a SAAG of 0.6.' },
          { text: LOW, right: true, why: 'The SAAG is 3.2 minus 2.6, or 0.6: a portal hypertensive mechanism is unlikely. Look at the peritoneum.' },
        ],
      },
    },
    kicker: 'Fluid 4',
    title: 'Fluid 4: where does it fall, and why?',
    line: 'A 63-year-old woman with 2 months of early satiety and weight loss. A SAAG {fact:saag.lt-1p1-gdl} points away from portal hypertension: '
      + 'look at the peritoneum. Cytology shows adenocarcinoma, peritoneal carcinomatosis. Her portal pressures are normal.',
    notes: 'The model has no peritoneum to seed, so it makes no ascites, and this fluid is drawn on the map from her sample. In 448 patients with ascites, 45 (10%) had malignancy-related '
      + 'ascites, and it did not give one type of fluid. Peritoneal '
      + 'carcinomatosis without massive liver metastases gave a uniformly positive cytology, a high protein and a low SAAG; massive liver metastases '
      + 'alone gave a negative cytology, a low protein and a high SAAG; hepatocellular carcinoma on cirrhosis gave a negative cytology with the '
      + 'cirrhotic pattern. Of the patients with peritoneal carcinomatosis, 96.7% had a positive cytology (Runyon, Hepatology 1988). Cytology is '
      + 'recommended to tell malignancy-related from other ascites. A low SAAG does not rule out portal hypertension in a patient who already has '
      + 'cirrhosis: of 76 such patients with a SAAG under 1.1 g/dL, only 29 had an identifiable cause, and 24 of 33 repeat paracenteses had a high '
      + 'SAAG (Khandwalla, Am J Gastroenterol 2009). If a low SAAG conflicts with known portal hypertension, repeat the sample and look for a second '
      + 'process. The point on the map is this patient\'s sample, not the model\'s. Sources: Runyon, Hepatology 1988, PMID 3417231; Khandwalla, Am J '
      + 'Gastroenterol 2009, PMID 19491852; EASL 2018.',
    ask: [
      'Low SAAG, high protein, weight loss. Which test on the fluid comes first?',
      'Cytology: it is positive in nearly every patient with peritoneal carcinomatosis.',
    ],
  },
  {
    id: 'tb',
    preset: 'healthy',
    cam: 'fit',
    tool: { kind: 'saag', of: [CIRR, HEART, VEINS], extra: [CARCINOMATOSIS, TUBERCULOSIS] },
    interact: {
      prompt: 'Fluid 5. Serum albumin 3.4 g/dL, ascitic albumin 2.6 g/dL, total protein 4.6 g/dL. White cells 1,400/mm³, 85% lymphocytes. Cytology is '
        + 'negative. What one test do you add on this fluid?',
      commit: {
        kind: 'choose',
        options: [
          { text: 'Acid-fast smear', why: 'In one series the ascitic acid-fast stain was negative in every patient with tuberculous peritonitis.' },
          { text: 'Triglycerides', why: 'Triglycerides are for a milky, chylous fluid. This one is not described as milky, and it is full of lymphocytes.' },
          {
            text: 'Adenosine deaminase', right: true,
            why: 'A low SAAG, a high protein and lymphocytes with a negative cytology point to tuberculous peritonitis, and a high ascitic adenosine '
              + 'deaminase raises the suspicion quickly. A peritoneal biopsy and culture confirm it.',
          },
        ],
      },
    },
    kicker: 'Fluid 5',
    title: 'Fluid 5: what do you add on this fluid?',
    line: 'A 34-year-old man with 6 weeks of fevers, night sweats and weight loss. The SAAG is {fact:saag.lt-1p1-gdl} and the fluid is '
      + 'lymphocytic. The adenosine deaminase is high, {fact:ada.ge-39-iul}, and laparoscopy finds peritoneal nodules with granulomas.',
    notes: 'Like fluid 4, this fluid is drawn on the map from his sample: the model has no peritoneum. In 13 patients with tuberculous peritonitis and no liver disease, every fluid had a '
      + 'protein over 2.5 g/dL, a SAAG under 1.1 g/dL '
      + 'and an LDH over 90 U/L. The acid-fast stain was negative in every fluid examined, and the fluid culture grew the organism in 10 of the '
      + '22 cultured; laparoscopy found nodules in 94% and biopsy granulomas in 93% (Shakil, Am J Med 1996). In the same series, 11 of 21 '
      + 'patients with chronic liver disease had a high SAAG: with cirrhosis underneath, the map misleads, and the LDH helps more. A meta-analysis of '
      + 'four prospective studies (264 patients) found an adenosine deaminase cut-off of 39 IU/L with a sensitivity of 100% and a specificity of 97% '
      + '(Riquelme, J Clin Gastroenterol 2006). A later meta-analysis of 20 studies (2,291 participants) found a lower sensitivity of 90% and '
      + 'specificity of 94%, with the cut-off a source of the differences between studies and a very low certainty of evidence (Mahajan, Infect '
      + 'Chemother 2023). So a high adenosine deaminase raises the suspicion and a low one lowers it; peritoneal biopsy and culture confirm. The '
      + 'point on the map is this patient\'s sample, not the model\'s. Sources: Shakil, Am J Med 1996, PMID 8629652; Riquelme, J Clin Gastroenterol '
      + '2006, PMID 16940883; Mahajan, Infect Chemother 2023, PMID 37407244.',
    ask: [
      'Lymphocytic ascites, low SAAG, negative cytology. What test on the fluid, and how do you confirm it?',
      'Adenosine deaminase; confirm with laparoscopic peritoneal biopsy and culture.',
    ],
  },
  {
    id: 'infection',
    preset: 'cirr-decomp',
    cam: 'fit',
    tool: { kind: 'saag', of: [CIRR, HEART, VEINS], extra: [CARCINOMATOSIS, TUBERCULOSIS] },
    data: 'tiles',
    tiles: ['saag', 'tp'],
    interact: {
      prompt: 'Fluid 6. The man of fluid 1, 6 months later, admitted confused with a temperature of 38.3 °C. Serum albumin {salb}, ascitic albumin {aalb}, '
        + 'total protein {tp}: the same corner as before. Neutrophils 1,100/mm³. What does the map tell you about the fever?',
      commit: {
        kind: 'choose',
        options: [
          { text: 'A protein of 1.0 excludes infection', why: 'A low-protein fluid is the most prone to infection, not protected from it.' },
          { text: 'Nothing new: the neutrophils do', right: true, why: 'Infection barely moves the SAAG or the protein. The neutrophil count makes the diagnosis.' },
          { text: 'Infection would have lowered the SAAG', why: 'The SAAG stays a marker of portal hypertension in infected fluid; that is why the exudate idea failed.' },
        ],
      },
    },
    kicker: 'Fluid 6',
    title: 'Fluid 6: what does the map add?',
    line: 'Neutrophils {fact:pmn.ge-250-mm3} in his ascites make the diagnosis: spontaneous bacterial peritonitis (SBP). Start antibiotics and albumin '
      + 'before the culture comes back. His SAAG {saag} and protein {tp} still point to portal hypertension.',
    notes: 'The model has no white cells and no bacteria, so the figure and the map show his fluid as it was. The diagnosis rests on the ascitic neutrophil count {fact:pmn.ge-250-mm3}, a '
      + 'cut-off chosen for sensitivity, and up to one-third '
      + 'of patients have no symptoms of it, or only encephalopathy or AKI. Baveno VIII keeps short-term albumin for SBP and prompt antibiotics for '
      + 'every bacterial infection. In the 901 samples the protein of most infected fluids was low, which is why the exudate split failed (Runyon '
      + '1992), and in infected ascites the SAAG was still 89% accurate (Akriviadis, Scand J Gastroenterol 1996). Ask the room when this is not '
      + 'spontaneous: at least two of three (a protein over 1 g/dL, a glucose under 50 mg/dL, an LDH over the serum upper limit of normal) '
      + 'identified every gut perforation, with a specificity of 45% (Akriviadis and Runyon, Gastroenterology 1990; the two-of-three rule is as '
      + 'AASLD 2009 states it). His protein of 1.0 does not meet the protein criterion; glucose and LDH decide. Culture '
      + 'in blood culture bottles at the bedside, before the first antibiotic dose. Sources: AASLD 2021; EASL 2018; Runyon, Ann '
      + 'Intern Med 1992, PMID 1616215; Akriviadis, Scand J Gastroenterol 1996, PMID 8858753; Akriviadis and Runyon, Gastroenterology 1990, PMID '
      + '2293571.',
    ask: [
      'Neutrophils 1,100/mm³ in cirrhotic ascites, protein 1.0 g/dL. Spontaneous or secondary?',
      'Protein alone cannot say. Check glucose and LDH; if two of the three are not met, treat as SBP and repeat the paracentesis at 48 hours.',
    ],
  },
  {
    id: 'summary',
    cam: 'fit',
    tool: { kind: 'saag', of: [CIRR, HEART, VEINS], extra: [CARCINOMATOSIS, TUBERCULOSIS] },
    kicker: 'Summary',
    title: 'Six fluids on one map',
    line: 'The SAAG and the protein put each fluid in a corner of the map. A second result narrowed each one: the neck veins, the Doppler, '
      + 'the cytology, the adenosine deaminase with a biopsy to confirm it, and the neutrophil count.',
    notes: 'Two questions are answered separately: the neutrophil count addresses infection, and the SAAG addresses the mechanism of the '
      + 'ascites. Read the SAAG first: {fact:saag.ge-1p1-gdl} supports a portal hypertensive mechanism. Then the protein shifts the differential: '
      + '{fact:protein.lt-2p5-gdl} fits cirrhosis, with capillarized sinusoids; at or over it with a high SAAG fits the heart or the hepatic veins, '
      + 'with sinusoids still open. A low SAAG sends you to the peritoneum: cytology for carcinomatosis, adenosine deaminase for tuberculosis. The '
      + 'infected fluid sits on the cirrhotic point, because infection does not move it, and is left off the map; only the neutrophil count finds it. '
      + 'Mixed ascites (cirrhosis with a second cause) can keep a high SAAG (11 of 21 with tuberculosis and chronic liver disease, Shakil 1996), '
      + 'so in a patient with cirrhosis the map does not exclude tuberculosis or cancer. The three filled points are the model\'s patients; the two open ones are samples the model cannot make.',
    ask: [
      'Which result settles fluid 6, and why is it not on the map?',
      'The neutrophil count. Infection leaves the SAAG and the protein where they were, so the point sits on fluid 1.',
    ],
  },
];

const FIRST_TAP_DATA: CopiedDeck = {
  id: 'first-tap',
  level: 'advanced',
  title: 'The first paracentesis',
  minutes: 12,
  summary: 'Six ascitic fluids, one at a time: work out the SAAG, place the fluid on the SAAG and protein map, then meet the patient behind it and the result that narrowed the diagnosis.',
  objectives: [
    'Order the right tests on a first diagnostic paracentesis',
    'Work out the SAAG and read it with the ascitic protein',
    'Name the result that narrows the diagnosis for each of six fluids',
  ],
  checks: [
    [
      'A SAAG of 1.6 g/dL with a total protein of 3.9 g/dL. Which two places do you look?',
      'The heart (the neck veins and an echocardiogram) and the hepatic veins (Doppler ultrasound).',
    ],
    [
      'Lymphocytic ascites with a low SAAG and a negative cytology. Which test on the fluid?',
      'Adenosine deaminase, then laparoscopic peritoneal biopsy and culture to confirm.',
    ],
    [
      'Cirrhotic ascites with a SAAG of 2.1 g/dL, a protein of 0.8 g/dL and neutrophils of 600/mm³. What is it?',
      'Spontaneous bacterial peritonitis: neutrophils {fact:pmn.ge-250-mm3}. The SAAG and the protein describe the mechanism and do not change this diagnosis.',
    ],
  ],
  sections: [
    ['The first paracentesis', ['The first paracentesis']],
    ['Fluids 1 to 3', ['Fluid 1', 'Fluid 2', 'Fluid 3']],
    ['Fluids 4 to 6', ['Fluid 4', 'Fluid 5', 'Fluid 6']],
    ['The map', ['Summary']],
  ],
  topic: 'complications',
  short: 'The first paracentesis',
  head: 'First paracentesis',
  slides: SLIDES,
};

export const FIRST_TAP: CopiedDeck = expandFactsIn(FIRST_TAP_DATA);
