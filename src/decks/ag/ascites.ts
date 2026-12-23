// The deck as held here, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';
import { WHERE_SLIDES } from './ascites-where.ts';

const ASCITES_DATA: CopiedDeck = {
 "id": "ascites",
 "level": "core",
 "title": "Ascites: why it forms and how it is treated",
 "minutes": 18,
 "summary": "How ascites forms in the sinusoids, what diagnostic paracentesis shows, and what each treatment does: large-volume paracentesis with albumin, diuretics and TIPS.",
 "objectives": [
  "Explain how sinusoidal pressure and lymph flow produce ascites",
  "Read SAAG and ascitic protein: cirrhosis, heart failure or Budd–Chiari",
  "Give albumin with large-volume paracentesis; treat recurrent, refractory ascites"
 ],
 "checks": [
  [
   "What SAAG points to portal hypertension?",
   "{fact:saag.ge-1p1-gdl}."
  ],
  [
   "A high SAAG with an ascitic total protein {fact:protein.ge-2p5-gdl}. Which causes does this pattern suggest?",
   "Congestion from a posthepatic or cardiac cause, such as Budd–Chiari syndrome or heart failure: the sinusoidal fenestrae are still open and let protein through."
  ],
  [
   "How much albumin is given with large-volume paracentesis?",
   "{fact:albumin.lvp.dose} per liter of ascites removed, when {fact:albumin.gt-5-l} is removed."
  ],
  [
   "When is ascites called refractory?",
   "It recurs {fact:recurs.within-4-weeks} of LVP despite maximum diuretic doses and sodium restriction, or diuretics cannot be given because of AKI, hyponatremia or hyperkalemia."
  ],
  [
   "Ten days after a 6 L paracentesis with albumin, tense ascites has reaccumulated on full-dose diuretics. What has not changed?",
   "The sinusoidal pressure and the renal sodium retention: paracentesis removes the fluid, not its cause. Ascites that recurs on full-dose diuretics is "
     + "refractory, and TIPS is the next step to consider."
  ]
 ],
 "sections": [
  [
   "Where ascites forms",
   [
    "Ascites",
    "Where the pressure is"
   ]
  ],
  [
   "Diagnostic paracentesis",
   [
    "Diagnostic paracentesis",
    "Protein-rich ascites",
    "Telling them apart"
   ]
  ],
  [
   "Treating it",
   [
    "Tense ascites",
    "Large-volume paracentesis",
    "Two weeks later",
    "Treatment",
    "Refractory ascites",
    "Complications",
    "Summary"
   ]
  ]
 ],
 "topic": "complications",
 "short": "Ascites and its treatment",
 "head": "Ascites",
 "slides": [
  {
   "id": "start",
   "terms": {
    "space of Disse": "sinusoid:disse",
    "lymphatics": "sinusoid:lymph"
   },
   "glow": [
    "sinusoid:lumen"
   ],
   "preset": "csph",
   "cam": "sinusoid",
   "scales": {
    "lobule": {
     "glow": [
      "lobule:sinusoid"
     ]
    },
    "anatomy": {
     "cam": "fit"
    }
   },
   "tool": {
    "kind": "fluid",
    "window": true,
    "forces": true
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "asc"
   ],
   "key": [
    "sin"
   ],
   "kicker": "Ascites",
   "site": "sin",
   "title": "Where does ascites start?",
   "vignette": "A 55-year-old woman with MASH cirrhosis comes for a routine visit. She feels well and has no ascites. Her platelets are {plt}, and EGD shows small esophageal varices.",
   "line": "Sinusoidal pressure drives plasma into the space of Disse. Hepatic lymphatics drain it until filtration exceeds their capacity.",
   "notes": "Plasma crosses the fenestrated sinusoidal endothelium, and the hepatic lymphatics return it to the blood through the thoracic duct. Hepatic lymph flow can rise "
     + "many-fold; beyond lymphatic capacity, lymph weeps from the liver surface into the peritoneal cavity. The protein in this lymph draws more fluid out of the intestinal "
     + "tissue, and this fluid adds to the ascites. This patient has clinically significant portal hypertension (CSPH). Ascites "
     + "can develop once the HVPG is {fact:hvpg.ge-10-mmhg}, the CSPH threshold, and the risk rises with the gradient.",
   "ask": [
    "What drains the sinusoidal filtrate before ascites forms?",
    "The hepatic lymphatics, to the thoracic duct."
   ]
  },
  {
   "id": "lymph",
   "terms": {
    "lymphatics": "lobule:lymph",
    "portal tracts": "lobule:triad"
   },
   "cam": "lobule",
   "scales": {
    "sinusoid": {},
    "anatomy": {
     "cam": "fit"
    }
   },
   "layers": [
    "lymph"
   ],
   "tool": {
    "kind": "fluid",
    "window": true,
    "forces": true
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "asc"
   ],
   "key": [
    "sin"
   ],
   "delta": "start",
   "kicker": "Ascites",
   "site": "sin",
   "title": "How does the liver clear its lymph?",
   "line": "At {sin} sinusoidal pressure, the liver makes several times its usual lymph. The lymphatics along the portal tracts drain it all, so no ascites forms, but they are near capacity.",
   "notes": "Plasma filtered into the space of Disse flows toward the portal tracts, countercurrent to sinusoidal blood flow, and enters lymphatics that run with "
     + "the portal vein branches to the hilum, then to the cisterna chyli and the thoracic duct. A smaller share leaves along the hepatic veins and beneath "
     + "the capsule. The liver produces a quarter to a half of total body lymph, and hepatic lymph flow rises with sinusoidal pressure. The lymphatics dilate "
     + "and carry many times their usual flow before they are overwhelmed; only then does lymph weep from the liver surface into the peritoneal cavity. In the "
     + "model the liver makes more than five times the lymph of a healthy liver; any further rise in sinusoidal pressure will exceed the lymphatics' capacity.",
   "ask": [
    "Where does the sinusoidal filtrate go before ascites forms?",
    "Through the space of Disse to lymphatics in the portal tracts, then to the thoracic duct."
   ]
  },
  {
   "id": "fill",
   "preset": "csph",
   "days": 60,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ],
    "albumin": [
     4,
     2.8
    ]
   },
   "lapse": {
    "seconds": 9
   },
   "cam": "fit",
   "scales": {
    "lobule": {
     "glow": [
      "lobule:sinusoid"
     ]
    },
    "sinusoid": {}
   },
   "mark": {
    "organ": "ascites",
    "label": "Ascites {asc}"
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "sin",
     "asc"
    ],
    "keepTiles": true,
    "title": "Sinusoids and ascites over two months"
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "delta": "start",
   "kicker": "Ascites",
   "site": "sin",
   "title": "How fast does the ascites build?",
   "line": "As fibrosis advances, sinusoidal pressure rises and lymph production exceeds lymphatic capacity. "
    + "Ascites accumulates in the peritoneal cavity, and renal sodium and water retention keeps supplying the fluid.",
   "notes": "The model generates ascites from sinusoidal pressure and serum albumin; its kidney balances sodium and has no filtration rate or creatinine. The "
     + "time-lapse runs the model's disease clock over two months: cirrhosis advances and serum albumin falls from 4.0 to 2.8 g/dL over 60 days, without "
     + "diuretics. Sinusoidal pressure rises from {sin@start} to {sin}. The lymphatics dilate and carry more, yet the ascites reaches several liters. The "
     + "chart in the card follows sinusoidal pressure and ascites volume day by day; the next slide shows the fluid balance. In patients, splanchnic "
     + "vasodilation lowers the effective arterial blood volume, and the kidneys retain sodium and water through the renin–angiotensin–aldosterone system, the "
     + "sympathetic nervous system and vasopressin. Treatment: dietary sodium restriction, spironolactone with furosemide, large-volume paracentesis with "
     + "albumin, TIPS.",
   "ask": [
    "Which hormone system drives sodium retention in cirrhotic ascites, and which drug blocks it?",
    "Renin–angiotensin–aldosterone; spironolactone."
   ]
  },
  {
   "id": "balance",
   "preset": "csph",
   "days": 60,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ],
    "albumin": [
     4,
     2.8
    ]
   },
   "terms": {
    "lymphatics": "lobule:lymph",
    "portal tracts": "lobule:triad"
   },
   "cam": "lobule",
   "layers": [
    "lymph"
   ],
   "tool": {
    "kind": "fluid",
    "window": true,
    "forces": true
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "delta": "start",
   "kicker": "Ascites",
   "site": "sin",
   "title": "Where does the leak beyond lymphatic capacity go?",
   "line": "At two months, lymph production (hepatic and intestinal together) exceeds lymphatic capacity. The lymphatics along the portal tracts carry many times "
     + "their usual flow and still fall behind, so the leak weeps from the liver surface into the peritoneum. Peritoneal reabsorption returns most of it, so "
     + "the ascites grows more slowly than the leak does.",
   "notes": "In the model the liver makes about eight times the lymph of a healthy liver, more than on the first lymph slide, and the lymphatics carry about ten "
     + "times the healthy flow at their full capacity; the thoracic duct in cirrhosis can carry 8 to 20 L/day, against about 1 L/day normally. Compare the "
     + "first lymph slide, where the same lymphatics drained almost all the filtrate. The ascites has raised the intra-abdominal pressure, which opposes "
     + "filtration only slightly. In the card's lymph gauge the leak is the amber part. What reabsorption does not return is the daily accumulation of "
     + "ascites, the value under the gauge. The forces strip below it shows the net filtration pressure across the sinusoidal wall: the hydrostatic pressure "
     + "driving fluid out minus the oncotic pressure of plasma protein. These are the model's own terms. At this time point the two nearly match; a wider gap "
     + "between them, as after a paracentesis, is what makes it grow or shrink fast.",
   "ask": [
    "Why does ascites keep accumulating despite peritoneal reabsorption?",
    "The leak beyond lymphatic capacity exceeds peritoneal reabsorption, so the difference accumulates each day."
   ]
  },
  {
   "id": "saag",
   "preset": "csph",
   "days": 60,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ],
    "albumin": [
     4,
     2.8
    ]
   },
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "saag",
    "tp",
    "salb",
    "aalb"
   ],
   "key": [
    "saag"
   ],
   "kicker": "Diagnostic paracentesis",
   "title": "What does the SAAG tell us?",
   "eq": [
    "<mi>SAAG</mi><mo>=</mo><msub><mi>Albumin</mi><mtext>serum</mtext></msub><mo>−</mo><msub><mi>Albumin</mi><mtext>ascites</mtext></msub>"
   ],
   "line": "On one diagnostic paracentesis the serum albumin is {salb} and the ascitic albumin {aalb}, so the serum–ascites albumin gradient (SAAG) is {saag}. "
    + "A SAAG {fact:saag.ge-1p1-gdl} supports portal hypertension as the cause, and the ascitic total protein ({tp}) helps tell cirrhotic from cardiac ascites.",
   "notes": "Diagnostic paracentesis is done for new-onset ascites and for every patient with ascites admitted to the hospital (30 to 60 mL from the left lower "
     + "quadrant; routine correction of the INR or platelet count is not needed). "
    + "The fluid answers two separate questions. "
    + "The cell count with differential addresses infection: an ascitic PMN count {fact:pmn.ge-250-mm3} meets the definition of spontaneous bacterial peritonitis. "
    + "Send the total protein and cultures inoculated into blood culture bottles at the bedside as well. "
    + "The SAAG, calculated from serum and ascitic fluid albumin measured on the same day, addresses the mechanism: a SAAG {fact:saag.ge-1p1-gdl} supports a "
    + "portal hypertensive mechanism, with about 97% accuracy and whatever the cause of the portal hypertension. "
    + "A SAAG {fact:saag.lt-1p1-gdl} points instead to peritoneal disease or a very low serum albumin: malignancy, tuberculosis, pancreatitis, nephrotic syndrome. "
    + "The ascitic total protein then shifts the differential. "
    + "Cirrhotic ascites has a total protein {fact:protein.lt-2p5-gdl}, because sinusoidal capillarization closes the fenestrae and lays down a basement "
    + "membrane; a higher protein with a high SAAG suggests a congested liver that is not yet capillarized. "
    + "Neither value alone settles the cause, and mixed ascites occurs. "
    + "An ascitic total protein {fact:protein.lt-1p5-gdl} reflects low opsonic activity and a higher risk of spontaneous bacterial peritonitis (SBP). "
    + "Baveno VIII does not recommend long-term primary antibiotic prophylaxis to prevent further decompensation after the first decompensating event. "
    + "Whether a low-protein ascites puts a patient at high risk of a first SBP is a different question: AASLD 2021 says prophylaxis may be considered in "
    + "selected patients with low-protein ascites and advanced liver failure or impaired renal function. "
    + "Sources: AASLD 2021; Baveno VIII 4.12.",
   "ask": [
    "The SAAG is 0.8 g/dL. Does portal hypertension explain this fluid?",
    "Unlikely: a SAAG {fact:saag.lt-1p1-gdl} argues against a portal hypertensive mechanism. Look for peritoneal disease or a very low serum albumin."
   ]
  },
  {
   "id": "walls",
   "visual": "walls",
   "kicker": "Protein-rich ascites",
   "title": "Why is the protein high in some ascites?",
   "line": "A continuous splanchnic capillary retains protein. A congested sinusoid keeps its fenestrae open, so ascites in heart failure and Budd–Chiari syndrome "
     + "is protein-rich. In cirrhosis, capillarization closes the fenestrae.",
   "notes": "The intestinal capillary's continuous endothelium sits on a basement membrane, so its filtrate is protein-poor. The normal hepatic sinusoid has "
     + "fenestrae and no basement membrane, so protein crosses freely into the space of Disse and hepatic lymph has nearly the protein content of plasma. In "
     + "cirrhosis a basement membrane also forms, so the lymph and the ascites become protein-poor. Budd–Chiari syndrome gives this pattern only early, before "
     + "fibrosis.",
   "ask": [
    "Why is ascitic total protein high in heart failure and low in cirrhosis?",
    "The congested sinusoid still has open fenestrae that let protein through; in cirrhosis, capillarization has closed them and laid down a basement membrane."
   ]
  },
  {
   "id": "hf",
   "terms": {
    "lymph": "sinusoid:lymph",
    "sinusoid": "sinusoid:lumen"
   },
   "preset": "rhf",
   "cam": "sinusoid",
   "of": [
    {
     "id": "fill",
     "name": "Cirrhosis"
    },
    {
     "id": "hf",
     "name": "Right heart failure",
     "short": "Rt HF"
    },
    {
     "id": "bc",
     "name": "Budd–Chiari syndrome",
     "short": "Budd–Chiari"
    }
   ],
   "tool": {
    "kind": "saag",
    "extra": [
     {
      "name": "Peritoneal carcinomatosis",
      "saag": 0.6,
      "tp": 4.2
     }
    ],
    "own": "hf"
   },
   "data": "tiles",
   "tiles": [
    "saag",
    "tp"
   ],
   "key": [
    "tp"
   ],
   "kicker": "Protein-rich ascites",
   "site": "cardiac",
   "title": "What explains his ascites?",
   "vignette": "A 74-year-old man with ischemic cardiomyopathy and severe TR has a swollen abdomen and leg edema. His JVP is elevated to the earlobes, and his liver tests are only mildly abnormal.",
   "line": "The sinusoid wall is still fenestrated, so congestion in right heart failure (Rt HF) drives protein-rich lymph into the peritoneal cavity: SAAG "
     + "{saag}, {fact:saag.ge-1p1-gdl}, and total protein {tp}, {fact:protein.ge-2p5-gdl}.",
   "notes": "In heart failure and constrictive pericarditis the sinusoids are congested but not fibrotic, and hepatic lymph has nearly the protein content of "
     + "plasma. The high SAAG reflects portal hypertension of cardiac origin. An elevated JVP and a high BNP point to the heart.",
   "ask": [
    "Ascites with a SAAG of 1.5 g/dL and a total protein of 3.8 g/dL. What do you examine next?",
    "The heart: the JVP, an echocardiogram, BNP."
   ]
  },
  {
   "id": "bc",
   "terms": [
    "hv",
    "sin"
   ],
   "preset": "budd-chiari",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "RA"
   ],
   "mark": {
    "edges": [
     "RHV_IVC",
     "MHV_IVC",
     "LHV_IVC"
    ],
    "label": "Hepatic vein thrombosis",
    "free": true
   },
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC"
   },
   "data": "tiles",
   "tiles": [
    "saag",
    "tp"
   ],
   "key": [
    "tp"
   ],
   "kicker": "Protein-rich ascites",
   "site": "post",
   "title": "What explains her tense ascites?",
   "vignette": "A 26-year-old woman, 3 months postpartum, has had RUQ pain for 2 months and now has tense ascites. Her liver is large and tender.",
   "line": "Resistance in the hepatic veins congests a liver that is not yet fibrotic. Its sinusoids are still fenestrated, so the SAAG is high and the total protein {fact:protein.ge-2p5-gdl}.",
   "notes": "The ascites matches that of heart failure, but the JVP is normal. Over months the congested liver can become fibrotic and capillarized, and the total "
     + "protein falls toward the cirrhotic range. Ascites with abdominal pain and hepatomegaly, in a patient with a myeloproliferative neoplasm or in "
     + "pregnancy, calls for Doppler ultrasound of the hepatic veins.",
   "ask": [
    "High-SAAG, high-protein ascites and a normal JVP. Where do you look?",
    "At the hepatic veins and the IVC, for Budd–Chiari syndrome (Doppler ultrasound)."
   ]
  },
  {
   "id": "map",
   "cam": "fit",
   "of": [
    {
     "id": "fill",
     "name": "Cirrhosis"
    },
    {
     "id": "hf",
     "name": "Right heart failure",
     "short": "Rt HF"
    },
    {
     "id": "bc",
     "name": "Budd–Chiari syndrome",
     "short": "Budd–Chiari"
    }
   ],
   "tool": {
    "kind": "saag",
    "extra": [
     {
      "name": "Peritoneal carcinomatosis",
      "saag": 0.6,
      "tp": 4.2
     }
    ]
   },
   "kicker": "Telling them apart",
   "title": "Which causes fit this SAAG and protein?",
   "line": "The SAAG suggests whether portal hypertension is the likely mechanism. The ascitic total protein suggests whether the sinusoids are capillarized or still permeable.",
   "notes": "Read the SAAG first: {fact:saag.ge-1p1-gdl} supports a portal hypertensive mechanism. "
    + "Then the total protein: {fact:protein.lt-2p5-gdl} fits cirrhosis (capillarized sinusoids); a protein {fact:protein.ge-2p5-gdl} with a high SAAG fits "
    + "heart failure or early Budd–Chiari syndrome (open, congested sinusoids). "
    + "A low SAAG with a high protein points to peritoneal disease: peritoneal carcinomatosis, tuberculous peritonitis, pancreatic ascites. "
    + "A low SAAG with a low protein is rare: nephrotic syndrome. Portal vein thrombosis and presinusoidal disease have no point here. "
    + "They cause ascites less often, and the sinusoids, downstream of the resistance at near-normal pressure, do not explain it when they do (see Portal vein clots and Presinusoidal PH). "
    + "In one series of portal vein thrombosis without cirrhosis, the SAAG was high in every tapped patient (14 of 14; Spaander 2010). The points are the model's patients.",
   "ask": [
    "SAAG 0.6 g/dL, total protein 4.2 g/dL and weight loss. What is likely, and what next?",
    "Peritoneal carcinomatosis or tuberculous peritonitis: cytology, adenosine deaminase, peritoneal biopsy."
   ]
  },
  {
   "id": "tense",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false
   },
   "days": 120,
   "ramp": {
    "albumin": [
     2.8,
     2.4
    ]
   },
   "cam": "fit",
   "terms": {
    "renal veins": "lrv"
   },
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "rpp",
    "iap"
   ],
   "key": [
    "asc"
   ],
   "kicker": "Tense ascites",
   "title": "What does tense ascites do outside the abdomen?",
   "vignette": "A year after her routine visit, the woman with MASH cirrhosis is back. Her ascites was controlled on diuretics, which she stopped 4 months ago. She "
     + "now has tense ascites and orthopnea. Her serum albumin is {salb}.",
   "line": "Tense ascites raises the intra-abdominal pressure (IAP) to {iap}, which compresses the renal veins and lowers the abdominal perfusion pressure (APP) to {rpp}.",
   "notes": "The cirrhosis is decompensated, and the serum albumin is falling. The abdominal perfusion pressure is MAP − IAP (the model's kidney balances sodium "
     + "and has no filtration rate or creatinine). Tense ascites also splints the diaphragm and raises the variceal pressure. Dyspnea, early satiety and an "
     + "umbilical hernia are common. Grade 3 ascites is treated first with large-volume paracentesis (LVP).",
   "ask": [
    "Name two effects of tense ascites outside the abdomen.",
    "Dyspnea from a splinted diaphragm, and a lower abdominal perfusion pressure (MAP − IAP)."
   ]
  },
  {
   "id": "lvp",
   "action": {
    "kind": "paracentesis",
    "mL": 6500
   },
   "params": {
    "albumin": 2.74
   },
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "compare": [
    {
     "label": "At paracentesis",
     "own": true
    },
    {
     "label": "Next day, no albumin",
     "action": {
      "kind": "paracentesis",
      "albumin": false
     },
     "days": 1,
     "line": "A day after the paracentesis with no albumin, the urine sodium is {una} and renin is {renin}."
    },
    {
     "label": "Next day, albumin",
     "action": {
      "kind": "paracentesis",
      "albumin": true
     },
     "days": 1,
     "line": "With albumin given at the paracentesis, a day later the urine sodium is {una} and renin is {renin}, a smaller response."
    }
   ],
   "data": "tiles",
   "tiles": ["asc", "pv", "salb", "una", "renin"],
   "key": ["salb"],
   "delta": "tense",
   "kicker": "Large-volume paracentesis",
   "title": "What goes with a large-volume paracentesis?",
   "line": "LVP drains the whole 6 L, and the portal pressure falls slightly. When {fact:volume.gt-5-l} is removed, give {fact:albumin.lvp.dose|pill} of albumin per liter of ascites removed.",
   "notes": "In the model, albumin raises the serum albumin and the plasma oncotic pressure, and the ascites reaccumulates more slowly on \"Ascites returns in two "
     + "weeks\". The serum albumin tile rises from 2.4 g/dL. The buttons let a day pass after the paracentesis (an early trend: the clinical definition of "
     + "post-paracentesis circulatory dysfunction reads the plasma renin on the sixth day, Ginès, Gastroenterology 1996): without albumin, renin rises in "
     + "response to the fall in arterial filling and urine sodium falls; with albumin both change less. The model's kidney balances sodium but has no serum "
     + "sodium, filtration rate or creatinine, so no AKI or hyponatremia shows, and in patients the heart rate and blood pressure barely change. "
     + "The 20% albumin is given during or after the procedure; it prevents post-paracentesis circulatory dysfunction better than the synthetic colloids "
     + "dextran or polygeline. For {fact:volume.lt-5-l} removed, the BSG/BASL guideline gives a weak recommendation to consider albumin in patients with "
     + "acute-on-chronic liver failure (ACLF) or a high risk of acute kidney injury after paracentesis (section 6.2, PMID 33067334). "
     + "In a randomized trial in patients with ACLF, albumin reduced post-paracentesis circulatory dysfunction (PMID 31849085). "
     + "LVP is safe in a single session of a few hours. The slight fall in portal pressure comes from "
     + "the lower IAP, and the variceal pressure falls with it. After removal of {fact:volume.gt-5-l}, splanchnic vasodilation worsens and the effective "
     + "arterial blood volume falls over the following days: post-paracentesis circulatory dysfunction, with a rise in plasma renin, hyponatremia, AKI and "
     + "faster reaccumulation of ascites. Sources: Ginès, Gastroenterology 1996, PMID 8831595.",
   "ask": [
    "Why give albumin rather than saline after this paracentesis, and how much?",
    "It prevents post-paracentesis circulatory dysfunction better: less AKI, less hyponatremia, slower reaccumulation. "
    + "{fact:albumin.lvp.dose} per liter of ascites removed, calculated from the liters removed."
   ],
   "procedure": "paracentesis"
  },
  {
   "id": "back",
   "days": 14,
   "lapse": {
    "seconds": 7
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "asc"
    ],
    "keepTiles": true,
    "title": "Portal pressure and ascites over two weeks"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "pv"
   ],
   "key": [
    "asc"
   ],
   "delta": "tense",
   "kicker": "Two weeks later",
   "title": "What does the abdomen look like two weeks later?",
   "line": "Sinusoidal pressure and renal sodium retention are unchanged, so without diuretics the ascites reaccumulates to {asc}.",
   "notes": "Drainage relieves the abdominal pressure, but it does not change the sinusoidal pressure or the renal sodium retention. The liver and intestine "
     + "therefore still produce more lymph than the lymphatics can drain, the lymph keeps weeping from the liver surface, and the fluid reaccumulates.",
   "ask": [
    "The ascites has reaccumulated two weeks after LVP. Is this refractory ascites?",
    "No: she has had no diuretics. Ascites is refractory when it recurs {fact:recurs.within-4-weeks} despite maximum diuretic doses and sodium restriction, or when diuretics cannot be given."
   ]
  },
  {
   "id": "diuretics",
   "params": {
    "diuretics": true
   },
   "days": 28,
   "cam": "fit",
   "tool": {
    "kind": "fluid",
    "window": true,
    "forces": true
   },
   "compare": [
    {
     "label": "No diuretics",
     "params": {
      "diuretics": false
     },
     "line": "Without diuretics the kidney returns to sodium balance only once the retained fluid has collected in the peritoneal cavity, and the ascites is {asc}."
    },
    {
     "label": "Diuretics",
     "own": true,
     "params": {
      "diuretics": true
     }
    }
   ],
   "data": "tiles",
   "tiles": [
    "asc",
    "una",
    "renin"
   ],
   "kicker": "Treatment",
   "title": "What do diuretics do to the ascites?",
   "line": "Spironolactone with furosemide and a {fact:sodium.dose-2-gday} sodium restriction produce a natriuresis, so less sodium and water are retained and the ascites stabilizes at {asc}.",
   "notes": "In the model, diuretics act on the kidney's sodium balance, not on the peritoneum. The kidney tiles read the end of the four weeks: without a diuretic "
     + "the kidney is back in sodium balance, with the retained fluid now in the peritoneal cavity; on the diuretic the ascites falls and renin stays raised "
     + "as a consequence of the natriuresis. Spironolactone {fact:spironolactone.dose-100-mgday}, with furosemide {fact:furosemide.dose-40-mgday} for "
     + "recurrent ascites. EASL advises spironolactone alone for a first episode, adding furosemide if weight loss is slow or hyperkalemia develops. Both are "
     + "increased in a 100:40 ratio to 400 and {fact:drug.dose-160-mgday}. The sodium restriction is about {fact:sodium.dose-5-g} of salt; there is no fluid "
     + "restriction unless the serum sodium is <125 mEq/L. Aim for a weight loss of up to 0.5 kg/day without peripheral edema, 1 kg/day with it. Reduce or "
     + "stop for AKI, a serum sodium <125 mEq/L, hepatic encephalopathy or muscle cramps. Diuresis also concentrates the ascites, so its total protein rises.",
   "ask": [
    "Starting doses of spironolactone and furosemide?",
    "Spironolactone {fact:spironolactone.dose-100-mgday}, with furosemide {fact:furosemide.dose-40-mgday} for recurrent ascites; "
      + "both are increased in a 100:40 ratio to 400 and {fact:drug.dose-160-mgday}."
   ]
  },
  {
   "id": "refractory",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "pv"
   ],
   "key": [
    "asc"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Refractory ascites",
    "short": "Refractory",
    "ticks": false,
    "lead": "Either one makes it refractory.",
    "rows": [
     "Recurs **{fact:recurs.within-4-weeks}** on **maximum diuretic doses** and **sodium restriction**",
     "Or **diuretics cannot be given** (AKI, hyponatremia, hyperkalemia)"
    ]
   },
   "kicker": "Refractory ascites",
   "title": "Is her ascites refractory?",
   "line": "Ascites is refractory when it recurs {fact:recurs.within-4-weeks} of LVP despite maximum diuretic doses, or when diuretics cannot be given. Here it stabilizes at {asc}: not refractory.",
   "notes": "Patients with recurrent or refractory ascites should be considered for a TIPS, with the TIPS and liver transplantation discussed together. Maximum "
     + "diuretic doses are spironolactone {fact:spironolactone.dose-400-mgday} and furosemide {fact:drug.dose-160-mgday}, with about {fact:sodium.dose-2-gday} "
     + "of sodium; diuretics cannot be given when they must be stopped for AKI, a serum sodium <125 mEq/L, hyperkalemia or hepatic encephalopathy. Baveno VIII "
     + "names refractory ascites without defining it, so the definition used is the International Ascites Club's, which EASL and AASLD also use. Sources: "
     + "International Ascites Club definition of refractory ascites; Baveno VIII 6.3, 6.4.",
   "ask": [
    "Ascites recurs three weeks after LVP, on spironolactone {fact:spironolactone.dose-400-mgday} and furosemide {fact:drug.dose-160-mgday}. What is the label, and what do you consider?",
    "Refractory ascites. Consider a TIPS and discuss transplantation, if there is no recurrent hepatic encephalopathy, heart failure or severe pulmonary hypertension."
   ]
  },
  {
   "id": "path-asc",
   "cam": "fit",
   "tool": {
    "kind": "path",
    "of": "ascites",
    "short": "Ascites path",
    "patient": {
     "tips": true,
     "lt": true
    }
   },
   "kicker": "Refractory ascites",
   "title": "Where does the algorithm lead if her ascites is refractory?",
   "line": "For recurrent or refractory ascites the algorithm recommends a TIPS, with liver transplantation discussed alongside. Other branches of the algorithm "
     + "serve a patient who cannot have a TIPS.",
   "notes": "This is the Baveno VIII algorithm for recurrent or refractory ascites, applied to this patient. Considering a TIPS is the first step, and discussing a "
     + "liver transplant alongside it is the second. Renal function is assessed and chronic kidney disease staged by eGFR first. To limit overshunting, with "
     + "hepatic encephalopathy and heart failure, the stent may be dilated only to the smallest diameter that gives an adequate response, and dilated stepwise "
     + "if the ascites does not improve. If a TIPS is not possible, or is not sufficient, long-term albumin may be considered. A transplant candidate proceeds "
     + "to transplant evaluation; a patient who is not, and who cannot have a TIPS, may have a home drainage device, a tunneled peritoneal catheter or a "
     + "low-flow pump, in place of repeated large-volume paracentesis. Here a TIPS is possible and she is a transplant candidate, so the highlighted path ends "
     + "at the TIPS. The model has no transplant list and no drainage device, so only the TIPS is shown on the figure, on a later slide. Sources: Baveno "
     + "VIII 6.3 to 6.11.",
   "ask": [
    "A patient with refractory ascites cannot have a TIPS and is not a transplant candidate. What does the algorithm offer?",
    "Long-term albumin, and a home drainage device (a tunneled peritoneal catheter or a low-flow pump) instead of repeated large-volume paracentesis."
   ]
  },
  {
   "id": "tips",
   "params": {
    "tips": {
     "on": true
    }
   },
   "days": 28,
   "lapse": {
    "seconds": 7
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "asc"
    ],
    "keepTiles": true,
    "title": "Portal pressure and ascites over four weeks"
   },
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "pv",
    "una",
    "renin",
    "he"
   ],
   "key": [
    "asc"
   ],
   "delta": "tense",
   "cite": "Baveno VIII 6.3, 6.5, 6.16",
   "kicker": "Refractory ascites",
   "title": "What if her ascites becomes refractory?",
   "line": "A TIPS lowers the portosystemic gradient (PSG) to {ppg}, and here the ascites falls over weeks to {asc}. The main risk is hepatic encephalopathy, so consider rifaximin before the TIPS.",
   "notes": "Sinusoidal pressure falls, so less lymph forms, but portal perfusion of the liver falls as well. In recurrent or refractory ascites, a covered TIPS "
     + "improves survival over repeated paracentesis in selected patients. In the trial by Bureau et al (Gastroenterology 2017, 62 patients with recurrent "
     + "ascites), 1-year transplant-free survival was 93% with a covered TIPS and 52% with LVP plus albumin; the stent is dilated only as far as needed. The "
     + "usual contraindications are recurrent hepatic encephalopathy, heart failure, pulmonary hypertension and advanced liver failure. Before the procedure, "
     + "the history of overt hepatic encephalopathy and its treatment are reviewed, a prior episode is not an absolute contraindication, and rifaximin is a "
     + "strong recommendation. Resolution can take months, with diuretics continued at first. The model resolves it faster. No PSG target is set for ascites: "
     + "Baveno VIII asks for the smallest diameter that works, dilated stepwise. For variceal bleeding {fact:psg.target} is the "
     + "reference (AASLD 2024: no beta-blocker is needed after a TIPS once the gradient is under {fact:gradient.under-12-mmhg}, stated for gastric varices). "
     + "The kidney tiles show the other half: with the stent the kidney stops retaining sodium, the urine sodium rises and the renin falls over the weeks, as "
     + "Quiroga and colleagues found a month after a TIPS for refractory ascites (Hepatology 1995). Sources: Baveno VIII 6.6, 6.14, 6.15; Quiroga, "
     + "Hepatology 1995, PMID 7705810.",
   "ask": [
    "Name a contraindication to a TIPS for ascites.",
    "Recurrent hepatic encephalopathy, heart failure, pulmonary hypertension or advanced liver failure."
   ]
  },
  {
   "id": "complications",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "pv"
   ],
   "key": [
    "asc"
   ],
   "cite": "Baveno VIII 5.9, 6.18, 6.19, 6.21, 6.22, 6.24",
   "tool": {
    "kind": "criteria",
    "title": "Complications of ascites",
    "short": "Complications",
    "ticks": false,
    "lead": "Each has its own first step.",
    "rows": [
     "**SBP**: paracentesis on admission; antibiotics, albumin, then **prophylaxis**",
     "**HRS-AKI**: **terlipressin** infusion with albumin (6.18, 6.19)",
     "**Hyponatremia**: monitor serum sodium, especially on terlipressin (5.9)",
     "**Hepatic hydrothorax**: treat as ascites; a TIPS if refractory"
    ]
   },
   "kicker": "Complications",
   "title": "What do we watch for in every patient with ascites?",
   "line": "Perform a diagnostic paracentesis on every admission to exclude SBP. HRS-AKI calls for terlipressin with albumin. The model's kidney has no filtration "
     + "rate or creatinine, and it has no infection or serum sodium, so this card lists them.",
   "notes": "Spontaneous bacterial peritonitis: the admission paracentesis applies to every patient admitted with decompensation; antibiotics are started promptly and short-term albumin is given "
     + "in SBP, in AKI above stage 1A and after large-volume paracentesis. The ascitic PMN cut-off and the albumin dose for LVP are on the earlier slides. Hepatorenal syndrome with acute kidney "
     + "injury (HRS-AKI): terlipressin is preferably given as a continuous infusion starting at {fact:terlipressin.dose-2-to-3-mg} in 24 hours, which causes fewer adverse events than boluses, "
     + "and norepinephrine is the alternative when terlipressin is unavailable, contraindicated or not tolerated; transplant evaluation follows. The US label instead gives "
     + "{fact:terlipressin.label.dose} by slow IV bolus {fact:terlipressin.label.every}, and not while the oxygen saturation is {fact:terlipressin.label.spo2}. Serum sodium is monitored on "
     + "terlipressin because of the risk of hyponatremia. After an episode of SBP, antibiotic prophylaxis should be considered to prevent a recurrence, and it is stopped if the patient "
     + "recompensates. In further decompensation a PPI is withdrawn unless there is a clear indication. Hepatic hydrothorax, usually right-sided, is treated as ascites, with a TIPS when it is "
     + "refractory; a chest tube is avoided. Nonselective beta-blockers are dose-reduced or stopped when the systolic pressure stays {fact:carvedilol.hold.sbp} or the mean arterial pressure "
     + "{fact:carvedilol.hold.map}, or HRS-AKI develops. Any of these is a reason to consider liver transplantation. Sources: AASLD 2021; EASL 2018; Baveno VIII 4.6, 6.20.",
   "ask": [
    "A patient with ascites is admitted with confusion. What is the first test?",
    "A diagnostic paracentesis, to exclude spontaneous bacterial peritonitis and other infection."
   ]
  },
  {
   "id": "frailty",
   "cam": "fit",
   "cite": "Baveno VIII 4.16, 4.17, 4.18",
   "kicker": "Complications",
   "title": "What else shortens survival in decompensated cirrhosis?",
   "line": "Frailty, malnutrition and sarcopenia shorten survival in decompensated cirrhosis. Every patient gets a nutritional assessment, an individual plan and counseling on regular exercise.",
   "notes": "Baveno VIII adds myosteatosis and asks that all four conditions be assessed with a standardized tool, and it makes the nutritional assessment "
     + "structured. When a patient is frail or sarcopenic, targeted interventions are added to that counseling, because muscle mass and function can improve, "
     + "and outcomes with them; whether they change the course of further decompensation is not yet known. The model has no muscle or diet, so the figure "
     + "shows only the abdomen.",
   "ask": [
    "A patient with ascites has lost muscle mass and weight. What does Baveno VIII advise?",
    "A standardized frailty and nutrition assessment, an individual nutrition plan and exercise counseling, with targeted interventions if the patient is frail or sarcopenic (4.16 to 4.18)."
   ]
  },
  {
   "id": "path-hold",
   "cam": "fit",
   "tool": {
    "kind": "path",
    "of": "holdcarv",
    "short": "Carvedilol path",
    "patient": {
     "held": false,
     "sbp": 84,
     "hrs": true
    }
   },
   "kicker": "Complications",
   "title": "What happens to carvedilol if she develops HRS-AKI?",
   "line": "Suppose she is on carvedilol and develops HRS-AKI, with a systolic pressure of {84 mmHg}. The algorithm says dose-reduce or stop, and restart once both have resolved.",
   "notes": "In decompensated cirrhosis carvedilol, or another nonselective beta-blocker, should be dose-reduced or discontinued when the blood pressure stays "
     + "low (systolic below {fact:pressure.below-90-mmhg} or mean arterial pressure below {fact:pressure.below-65-mmhg}) and/or there is HRS-AKI. It should be "
     + "restarted and re-titrated once the HRS-AKI has resolved and/or the blood pressure has recovered. Either problem is enough. A patient whose carvedilol "
     + "is already held and who still has either problem stays off it. The model's kidney has no filtration rate or creatinine, and no systolic pressure is "
     + "set, so these values are set for the case, not read from the model; the {talk:kidney} talk shows the MAP and the abdominal perfusion pressure (MAP − "
     + "IAP) that carvedilol and hemorrhage change. Sources: Baveno VIII 4.6, 4.7.",
   "ask": [
    "A patient with ascites on carvedilol develops HRS-AKI. What do you do with the carvedilol, and when is it restarted?",
    "Reduce the dose or stop it. Restart and re-titrate once the HRS-AKI has resolved and the pressure has recovered."
   ]
  },
  {
   "id": "relation",
   "cam": "fit",
   "tool": {
    "kind": "course",
    "reading": "asc",
    "from": {
     "preset": "cirr-decomp",
     "params": {
      "diuretics": false
     },
     "days": 120,
     "ramp": {
      "albumin": [
       2.8,
       2.4
      ]
     }
    },
    "event": {
     "params": {
      "albumin": 2.74
     },
     "action": {
      "kind": "paracentesis",
      "mL": 6500
     }
    },
    "wait": 14,
    "after": 28,
    "then": [
     {
      "name": "Diuretics",
      "params": {
       "diuretics": true
      }
     },
     {
      "name": "Diuretics + TIPS",
      "params": {
       "diuretics": true,
       "tips": {
        "on": true
       }
      }
     }
    ],
    "words": {
     "event": "LVP",
     "before": "Tense ascites",
     "start": "Treatment starts",
     "rise": "Refills",
     "axis": "Weeks after LVP",
     "label": "Ascites, liters",
     "title": "Ascites after LVP",
     "short": "After LVP"
    },
    "zones": false
   },
   "data": "tiles",
   "tiles": [
    "asc"
   ],
   "kicker": "Summary",
   "title": "Ascites reaccumulates after LVP unless it is treated",
   "line": "LVP empties the abdomen, but the ascites is back to {asc@back} by week 2. Diuretics reduce it to {asc@diuretics} by week 6, and adding a TIPS reduces "
     + "it further, to {asc} at the end of the chart.",
   "notes": "The chart follows the model's patient day by day. Day 0 is the LVP: {asc@tense} removed with albumin, from the tense ascites after four months off "
     + "diuretics. The gray line is the two weeks with no treatment: the ascites reaccumulates because sinusoidal pressure and renal sodium and water "
     + "retention are unchanged. From week 2 each treatment starts from that same day: diuretics alone, and diuretics with a TIPS. The scale is plain liters "
     + "because the grades of ascites are not volumes: grade 1 is ascites seen only on ultrasound, grade 2 is moderate symmetric abdominal distension, and "
     + "grade 3 is marked abdominal distension, so the chart draws no grade lines. The timing is the model's, not a patient's; its kidney has no filtration "
     + "rate or creatinine, and the chart shows the order of events and the size of each effect. One model patient; real patients vary far more. Sources: "
     + "AASLD 2021.",
   "ask": [
    "LVP emptied her abdomen, yet the ascites is back in two weeks. What did LVP leave unchanged?",
    "The sinusoidal pressure that produces it. Diuretics remove what has formed; a TIPS lowers the pressure itself, and the ascites stays away."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "asc",
    "ppg",
    "liver"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Step",
   "of": [
    {
     "id": "tense",
     "kicker": "Baseline",
     "title": "Tense ascites"
    },
    {
     "id": "lvp",
     "kicker": "LVP",
     "title": "Paracentesis with albumin"
    },
    {
     "id": "back",
     "kicker": "No treatment",
     "title": "Two weeks on"
    },
    {
     "id": "diuretics",
     "kicker": "Drugs",
     "title": "Diuretics, 4 weeks"
    },
    {
     "id": "tips",
     "kicker": "Shunt",
     "title": "TIPS, 4 weeks"
    }
   ],
   "kicker": "Summary",
   "title": "What each ascites treatment does",
   "line": "LVP empties the abdomen, but only diuretics or a TIPS prevent the ascites from returning.",
   "notes": "LVP does not treat the cause of the ascites; albumin protects the circulation; diuretics reduce the ascites more slowly; a TIPS reduces it by lowering "
     + "the sinusoidal pressure, at the cost of portal perfusion of the liver. Every patient with refractory ascites is also evaluated for liver "
     + "transplantation. Avoid NSAIDs, ACE inhibitors and ARBs in ascites; long-term albumin is used in some centers for decompensated cirrhosis.",
   "ask": [
    "Which step acts on the mechanism rather than only the fluid?",
    "A TIPS lowers the sinusoidal pressure and diuretics counter the sodium retention; LVP does neither. Only treating the liver disease removes the cause."
   ]
  }
 ]
};
// The "Where the pressure is" slides (owner, 8 Dec) stand after the fluid balance; they are written in ascites-where.ts.
ASCITES_DATA.slides.splice(ASCITES_DATA.slides.findIndex((x) => x.id === 'balance') + 1, 0, ...WHERE_SLIDES);
export const ASCITES: CopiedDeck = expandFactsIn(ASCITES_DATA);
