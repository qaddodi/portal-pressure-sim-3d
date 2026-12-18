// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { EUS_LADDER } from '../../shared-slides.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';
import { DRAWS } from '../../study-draws.ts';

const DECK_DATA: CopiedDeck = {
 "id": "hvpg",
 "level": "core",
 "title": "Measuring HVPG and PPG",
 "minutes": 15,
 "summary": "How the HVPG is measured and interpreted, where it misleads, and when to measure the PPG instead.",
 "objectives": [
  "Describe how the free and wedged hepatic venous pressures are recorded",
  "Calculate the HVPG and state its 5 and 10 mmHg cut-offs",
  "Recognize when the HVPG misleads, and use the PPG then"
 ],
 "sections": [
  [
   "Recording the pressures",
   [
    "Measuring portal pressure",
    "where"
   ]
  ],
  [
   "When the HVPG misses",
   [
    "presin",
    "eus",
    "eus-ladder",
    "how-ppg",
    "ppg"
   ]
  ],
  [
   "Heart and hepatic veins",
   [
    "heart",
    "bc"
   ]
  ],
  [
   "Putting them together",
   [
    "plane",
    "summary"
   ]
  ]
 ],
 "checks": [
  [
   "How is the HVPG calculated?",
   "Wedged hepatic venous pressure minus free hepatic venous pressure (WHVP − FHVP)."
  ],
  [
   "At which HVPG levels does the risk rise?",
   "An HVPG {fact:gradient.gt-5-mmhg} is portal hypertension, {fact:hvpg.ge-10-mmhg} is CSPH, and from about {fact:ppg.under-12-mmhg} the risk of variceal bleeding rises steeply."
  ],
  [
   "When does the HVPG miss a high portal pressure, and what do you measure instead?",
   "When the resistance is prehepatic or presinusoidal, as in portal vein thrombosis or schistosomiasis. Measure the PPG, portal vein minus IVC pressure."
  ],
  [
   "WHVP is {whvp@heart}, FHVP {fhvp@heart} and right atrial pressure {ra@heart}. The HVPG is {hvpg@heart}. Is the portal pressure normal?",
   "No. Every pressure is elevated because the right atrial pressure is transmitted back to the liver, so the gradient is small while the portal pressure is {fact:pressure.gt-20-mmhg}."
  ]
 ],
 "topic": "measuring",
 "short": "Measuring HVPG and PPG",
 "head": "HVPG and PPG",
 "slides": [
  {
   "id": "route",
   "preset": "csph",
   "cath": "route",
   "kicker": "Measuring portal pressure",
   "title": "Access through the right internal jugular vein",
   "vignette": "A 57-year-old man with alcohol-associated cirrhosis has platelets of {plt} and a liver stiffness measurement (LSM) of {lsm}. He has never had ascites or variceal bleeding, and he is referred for HVPG measurement.",
   "terms": {
    "right atrium": "ra",
    "IVC": "ivc",
    "hepatic vein": "hv"
   },
   "line": "A balloon catheter is advanced from the right internal jugular vein through the superior vena cava, the right atrium and the IVC into a hepatic vein.",
   "caveat": "His LSM is just under the rule-in cut-off ({fact:lsm.rulein} in viral or alcohol-related cACLD); " +
    "in practice ANTICIPATE or spleen stiffness could establish CSPH without an HVPG. He is measured to illustrate the method.",
   "notes": "The hepatic venous pressure gradient (HVPG) is the wedged minus the free hepatic venous pressure, recorded through a balloon catheter in a hepatic vein. The vein is punctured under local anesthetic and ultrasound guidance, and the catheter is passed under fluoroscopy, usually into the right hepatic vein. The transducer is zeroed at the mid-axillary line and each measurement is taken in triplicate; deep sedation is avoided because it alters the measurements. A transjugular liver biopsy can be obtained in the same session.",
   "ask": [
    "Why the right internal jugular vein?",
    "It gives a straight path through the right atrium and the IVC into the hepatic veins."
   ]
  },
  {
   "id": "free",
   "cath": "free",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "kicker": "Measuring portal pressure",
   "title": "The FHVP is recorded with the tip free in the hepatic vein",
   "terms": {
    "hepatic vein pressure": "fhvp",
    "IVC": "ivc"
   },
   "line": "The free hepatic vein pressure (FHVP), 2 to 4 cm from the IVC, is within about 2 mmHg of the IVC pressure. Subtracting it cancels the intra-abdominal pressure of ascites.",
   "notes": "A wider gap between the FHVP and the IVC pressure suggests malposition of the tip or an occluded hepatic vein. The FHVP, rather than the right atrial pressure, is the reference because tense ascites adds its pressure to both hepatic readings.",
   "ask": [
    "Why subtract the FHVP rather than the right atrial pressure?",
    "The FHVP carries the same intra-abdominal and extrahepatic venous pressure as the wedged pressure, so subtracting it cancels them."
   ]
  },
  {
   "id": "wedge",
   "cath": "wedge",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "kicker": "Measuring portal pressure",
   "title": "What does the wedged pressure reflect?",
   "terms": {
    "sinusoids": "whvp"
   },
   "line": "Balloon inflation stops flow, so the static column of blood equilibrates with the pressure of the upstream sinusoids. Record it once the tracing is stable, after ≥1 minute, from its last 20 to 30 seconds, in triplicate. The tracing drawn here is time-compressed.",
   "notes": "A small contrast injection supports an adequate wedge when the contrast stays in place, with no washout through collaterals. Before the reading is interpreted, complete occlusion must be confirmed and venous communications excluded, because either one makes the wedged pressure underestimate the sinusoidal pressure. In cirrhosis the sinusoids no longer communicate freely with each other, so the wedged hepatic venous pressure (WHVP) closely matches the portal pressure.",
   "ask": [
    "How do you confirm adequate wedging?",
    "Inject a small amount of contrast: it stays in the vein with no washout, and the tracing loses its pulsatility."
   ]
  },
  {
   "id": "wedge-sinusoid",
   "cathKeep": true,
   "wash": true,
   "cam": "lobule:sinusoid",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "data": "tiles",
   "tiles": [
    "whvp",
    "sin"
   ],
   "key": [
    "whvp"
   ],
   "kicker": "Measuring portal pressure",
   "site": "sin",
   "title": "The wedge in cirrhosis",
   "line": "The occluded hepatic vein holds a static column that ends in the sinusoids. In cirrhosis the sinusoids no longer intercommunicate, so the WHVP, {whvp}, approximates the sinusoidal pressure, {sin}.",
   "notes": "The blood upstream of the balloon tip equilibrates with the pressure where it next meets flowing blood. The sinusoidal pressure is close to the portal pressure, which is why the WHVP, and so the HVPG, estimates the portal pressure in cirrhosis. When the resistance is upstream of the sinusoids, the WHVP does not follow the portal pressure.",
   "ask": [
    "Which structure does the wedged column of blood reflect?",
    "The sinusoids upstream of the tip, whose pressure in cirrhosis is close to the portal pressure."
   ],
   "callout": {
    "at": "sin",
    "kind": "wedge",
    "label": "WHVP {whvp}",
    "reads": [
     "sin",
     "cv"
    ],
    "lit": [
     "sin"
    ]
   }
  },
  {
   "id": "hvpg",
   "cath": "result",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "kicker": "Measuring portal pressure",
   "site": "sin",
   "title": "Reading the HVPG",
   "eq": [
    "<mi>HVPG</mi><mo>=</mo><mi class=\"eq-wedge\">WHVP</mi><mo>−</mo><mi class=\"eq-hv\">FHVP</mi>"
   ],
   "line": "In this case the HVPG is {hvpg} ({fact:csph.hvpg|pill}): clinically significant portal hypertension.",
   "notes": "The HVPG is the pressure drop across the sinusoids. An HVPG of {fact:hvpg.range-1-to-5-mmhg} is normal, and an HVPG >5 to {fact:hvpg.lt-10-mmhg} is subclinical portal hypertension. From 10 mmHg varices and decompensation can develop, and the risk rises with the gradient; Baveno VIII advises a nonselective beta-blocker (NSBB), preferably carvedilol, at this stage to prevent decompensation. From about 12 mmHg the risk of variceal bleeding rises steeply, but 12 mmHg is not a cut-off: varix size, red wale marks and liver function determine the bleeding risk, and varices can bleed below it. Before nonhepatic abdominal surgery, an HVPG {fact:hvpg.ge-16-mmhg} is associated with higher short-term postoperative mortality. In acute variceal bleeding, an HVPG {fact:tips.preemptive.hvpg} is one of the criteria for preemptive TIPS. In MASLD cirrhosis the HVPG can underestimate the directly measured portal pressure, because part of the resistance is presinusoidal, so an HVPG just under the threshold does not exclude CSPH. On an NSBB, {fact:nsbb.response} counts as a response before any bleed, a rule Baveno VIII keeps. Once a patient has bled, Feu 1995 asked for a larger fall, {fact:nsbb.response.secondary}, with the same HVPG floor. Noninvasively, by VCTE an LSM {fact:lsm.ge-25-kpa} rules in CSPH only in viral or alcohol-related cACLD and in MASLD-related cACLD with a BMI <30; for other etiologies or a BMI ≥30 follow the stiffness pathway. An LSM {fact:lsm.le-15-kpa} with platelets {fact:lsm.ruleout.platelets} rules it out. Sources: AASLD 2024 3 and 4; Baveno VIII 1.14 to 1.16, 2.5, 3.13 (carried over from an earlier Baveno consensus), 5.31.",
   "ask": [
    "On carvedilol, the HVPG falls from 18 to 13 mmHg. Is that a response?",
    "Yes, by either rule. It fell by 28%: before any bleed a response is {fact:nsbb.response}, and after a bleed {fact:nsbb.response.after-bleed}."
   ]
  },
  {
   "id": "hvpg-paper",
   "cath": "result",
   "tool": {
    "kind": "study",
    "draw": DRAWS.hvpg,
    "authors": "Garcia-Tsao",
    "year": 1985,
    "journal": "Hepatology",
    "pmid": "3873388",
    "who": "93 patients with alcohol-associated cirrhosis: 49 had bled from varices, 44 had not.",
    "counted": "HVPG by hepatic vein catheterization, against varices, their size and variceal bleeding.",
    "found": "Mean HVPG 20.4 mmHg in those who bled, 16.0 in those who had not. None who bled had an HVPG less than 12 mmHg.",
    "result": {
     "what": "Mean HVPG, mmHg",
     "numbers": [
      {
       "value": "20.4",
       "label": "in the 49 who bled"
      },
      {
       "value": "16.0",
       "label": "in the 44 who had not"
      }
     ]
    },
    "limit": "One look at each patient: it shows who had bled, not who would bleed, and only in alcohol-associated cirrhosis."
   },
   "kicker": "Measuring portal pressure",
   "site": "sin",
   "title": "HVPG and bleeding in 93 patients",
   "line": "In this 1985 cohort, none of the 49 patients who had bled from varices had an HVPG less than 12 mmHg, and all 72 with varices, of 87 examined by endoscopy, were over 12.",
   "notes": "Ask the room before the answer. " +
    "This 1985 study was the first look at the HVPG against bleeding, from one measurement in each patient and before any trial aimed at a target. " +
    "Six of the 15 patients without varices also had a gradient lower than that of any patient who had bled. " +
    "The mean HVPG did not differ between small and large varices (19.8 against 18.3 mmHg). " +
    "Source: Garcia-Tsao, Hepatology 1985 (abstract read).",
   "ask": [
    "Why can one measurement in each of 93 patients not show that lowering the HVPG protects?",
    "It shows who had bled, not what lowering the HVPG does. That took trials."
   ]
  },
  {
   "id": "where",
   "preset": "csph",
   "lens": "drop",
   "cam": "route",
   "labels": [
    "CONF",
    "LPV",
    "RHV",
    "LHV",
    "IVCS"
   ],
   "tool": {
    "kind": "profile",
    "spans": []
   },
   "kicker": "Three readings",
   "title": "HVPG, EUS-PPG and PPG",
   "line": "HVPG spans the sinusoids. EUS-PPG spans the liver, from the left portal vein to the left hepatic vein. PPG spans the portal vein to the IVC.",
   "notes": "The HVPG is the wedged minus the free hepatic venous pressure, WHVP minus FHVP. The EUS-PPG is measured with one EUS-guided needle through the gastric wall; it spans the portal tracts, the sinusoids and the central veins of the left lobe, but not the extrahepatic portal vein. The portal pressure gradient (PPG), the portal vein pressure minus the IVC pressure, includes all resistance between the portal vein and the IVC. A resistance outside a gradient's two measurement points does not change that gradient, so each gradient spans only the two of the five measurement sites that bound it. The patient is the one just measured: cirrhosis with clinically significant portal hypertension (CSPH). The cut-offs are 5 and 10 mmHg for the HVPG and the EUS-PPG, and {fact:gradient.gt-5-mmhg} (portal hypertension) for the PPG, with {fact:psg.target} the target after a TIPS. Sources: AASLD 2024 Box 2.",
   "ask": [
    "A resistance lies in the extrahepatic portal vein. Which gradient does it raise?",
    "The PPG only. The HVPG spans the sinusoids and the EUS-PPG starts at the intrahepatic left portal vein, so both lie downstream of it."
   ]
  },
  {
   "id": "presin",
   "lens": "drop",
   "terms": [
    "lobule:triad",
    "lobule:sinusoid"
   ],
   "preset": "schisto",
   "cam": "lobule:triad",
   "callout": {
    "at": "triad",
    "label": "Resistance"
   },
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "whvp",
    "hvpg"
   ],
   "kicker": "Where HVPG misleads",
   "site": "presin",
   "title": "Varices with a normal HVPG",
   "vignette": "A 34-year-old woman who grew up by the Nile has had variceal bleeding. Her liver tests are normal, she has splenomegaly, and her HVPG was normal.",
   "line": "In schistosomiasis the resistance is in the portal tracts, upstream of the sinusoids. The HVPG is {hvpg:0} and the portal pressure {pv}.",
   "notes": "The WHVP reflects only the pressure downstream of the resistance, which in schistosomiasis lies in the portal venules. In presinusoidal disease (schistosomiasis, porto-sinusoidal vascular disorder, early primary biliary cholangitis) the sinusoids are near normal, so the WHVP and the HVPG are normal or only mildly elevated and underestimate the portal pressure. A normal HVPG in a patient with varices or splenomegaly points to a presinusoidal or prehepatic cause.",
   "ask": [
    "A 30-year-old man from Egypt has varices and a normal HVPG. What is the likely cause?",
    "Schistosomiasis: presinusoidal resistance that the WHVP does not reflect."
   ]
  },
  {
   "id": "eus",
   "preset": "schisto",
   "procedure": "eus",
   "cam": "liver",
   "tool": {
    "kind": "reading"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "eus"
   ],
   "key": [
    "eus"
   ],
   "kicker": "Where HVPG misleads",
   "site": "presin",
   "title": "The EUS-guided gradient",
   "line": "In the same woman with schistosomiasis, an EUS-guided transgastric needle measures the left portal and left hepatic veins. The EUS-PPG is {eus}; the HVPG is {hvpg}.",
   "notes": "Press Next to step through it: echoendoscope placement, the portal vein, the hepatic vein and the gradient. A linear echoendoscope in the proximal stomach images the left lobe. A 25-gauge needle is passed into the left portal vein and then the left hepatic vein, each pressure is read with a compact manometer, and the EUS-PPG is the portal minus the hepatic vein pressure, from one needle in one session. Because the portal vein itself is measured, the EUS-PPG captures the presinusoidal resistance the WHVP misses, as in this woman's schistosomiasis or in porto-sinusoidal vascular disorder. The EUS approach needs no catheter, no radiation and no contrast, and varices can be treated or a liver biopsy obtained in the same session. The EUS-PPG is interpreted against the HVPG cut-offs. In early series it agrees well with the HVPG in cirrhosis, but the EUS-PPG is not yet a guideline standard, and it is performed in expert centers under sedation, which can lower the measurements.",
   "ask": [
    "Why can the EUS-PPG detect a pressure the HVPG misses?",
    "It measures the portal vein itself, upstream of a presinusoidal resistance; the WHVP reflects only the sinusoids."
   ]
  },
  {
   ...EUS_LADDER,
   "id": "eus-ladder",
   "kicker": "Where HVPG misleads"
  },
  {
   "id": "how-ppg",
   "procedure": {
    "kind": "irivc",
    "then": "irpv"
   },
   "cam": "liver",
   "tool": {
    "kind": "reading"
   },
   "kicker": "How PPG is read",
   "site": "sin",
   "title": "How is the PPG measured?",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub class=\"eq-pv\"><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub class=\"eq-ivc\"><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "A transjugular catheter measures the IVC pressure. A percutaneous transhepatic needle then measures the portal pressure directly. The difference is the PPG.",
   "notes": "Press Next to step through it: catheter placement and the IVC measurement, then the puncture, the portal vein measurement and the gradient. From the right internal jugular vein the catheter is advanced through the SVC and the right atrium into the IVC, to the level of the hepatic vein ostia, and the tip records once the pressure is stable. Measuring the right atrial pressure is advised to rule out a posthepatic component, and the same catheter can measure it a little higher up. The second access is separate: under ultrasound guidance the needle enters a branch of the right portal vein, and a wire and a catheter follow it into the main portal vein, where the tip records the pressure. Direct portal pressure measurement is possible by endoscopic ultrasound or by percutaneous access, although the portal pressure is more commonly estimated indirectly from the WHVP. The PPG does not depend on the sinusoids being the site of the resistance. A PPG {fact:gradient.gt-5-mmhg} is portal hypertension; after a TIPS the gradient is aimed at {fact:psg.target}. The measurement is best taken in a stable, nonsedated patient. Sources: AASLD 2024; Baveno VIII (carried over from earlier Baveno consensus).",
   "ask": [
    "Which two pressures make up the PPG, and how is each vessel accessed?",
    "The portal vein pressure, by percutaneous transhepatic puncture, minus the IVC pressure, by a transjugular catheter."
   ]
  },
  {
   "id": "ppg",
   "lens": "drop",
   "terms": [
    "pv",
    "sin"
   ],
   "preset": "pvt-chronic",
   "cam": "route",
   "labels": [],
   "sites": [
    "pv",
    "ivc"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "ivc"
   ],
   "kicker": "Where HVPG misleads",
   "site": "pre",
   "title": "A clot in the portal vein",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub class=\"eq-pv\"><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub class=\"eq-ivc\"><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "The HVPG stays normal because the thrombus lies upstream of the sinusoids; a direct measurement would show a PPG of {ppg}.",
   "notes": "Portal pressure can be measured directly: during TIPS, through a needle into a portal branch (transhepatic or transjugular), or by an endoscopic ultrasound-guided needle. A PPG {fact:gradient.gt-5-mmhg} is portal hypertension, and after a TIPS the portosystemic gradient (PSG) across the stent is aimed at {fact:psg.target}. In this example the portal pressure is measured at the confluence, and the large pressure drop lies at the thrombus. In practice Doppler ultrasound or CT establishes the diagnosis, and a cavernoma is not punctured for a pressure measurement; portal vein thrombosis is used because it shows the discrepancy between the two gradients most clearly. More generally, the HVPG misleads in presinusoidal disease such as PSVD or schistosomiasis, with varices and a normal WHVP.",
   "ask": [
    "Another patient has varices, a normal HVPG and a patent portal vein. Which measurement detects the resistance, and where is it obtained?",
    "The PPG, measured in the portal vein itself (at TIPS, transhepatically, or by an EUS-guided needle), upstream of the resistance."
   ],
   "vignette": "A 41-year-old man has had variceal bleeding. His liver tests are normal, and imaging shows a chronic portal vein thrombus."
  },
  {
   "id": "heart",
   "lens": "heat",
   "preset": "rhf",
   "cam": "heart",
   "labels": [
    "RHV",
    "IVCS",
    "RA"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "whvp",
    "fhvp",
    "ra"
   ],
   "key": [
    "fhvp",
    "ra",
    "hvpg"
   ],
   "kicker": "Where HVPG misleads",
   "site": "cardiac",
   "title": "Both hepatic venous pressures are high",
   "line": "[Wedged](whvp) {whvp} and [free](fhvp) {fhvp} hepatic venous pressures are both high, so the HVPG is normal. The elevated FHVP points to right heart failure (Rt HF), a cardiac cause.",
   "notes": "The HVPG is a difference, so it cancels whatever pressure the WHVP and FHVP share. Right heart failure raises the WHVP, the FHVP and the right atrial pressure by the same amount, as the rarer constrictive pericarditis also does, and the PPG stays normal too. The FHVP and the right atrial pressure should be recorded alongside the gradient. The same pattern with a normal right atrial pressure points to resistance between the hepatic veins and the heart, such as an IVC web. Congestion extends through every vein from the right atrium back to the splanchnic circulation.",
   "ask": [
    "WHVP {whvp}, FHVP {fhvp}, right atrial pressure {ra}. What is the HVPG, and where is the lesion?",
    "HVPG {hvpg}, normal. The pattern points to a cardiac cause, because every pressure is elevated."
   ]
  },
  {
   "id": "bc",
   "terms": [
    "hv",
    "ivc"
   ],
   "labels": [
    "RHV",
    "LHV",
    "IVCS"
   ],
   "preset": "budd-chiari",
   "cath": "blocked",
   "kicker": "Where HVPG misleads",
   "site": "post",
   "title": "Budd–Chiari syndrome",
   "line": "The hepatic veins or the IVC above them are thrombosed or webbed. No wedged or free reading can be taken, so the HVPG cannot be measured.",
   "notes": "Often only a hepatic vein stump remains, and where a wedge is achieved in a stump, both the wedged and the free readings lie upstream of the resistance, so the HVPG would read near zero and mislead. Doppler ultrasound, CT or MR venography make the diagnosis; venography shows a spider-web of collaterals. Treatment is stepwise: anticoagulation, angioplasty or a stent for short stenoses, TIPS, then liver transplantation.",
   "ask": [
    "Why can the HVPG not be measured here, and what shows the lesion instead?",
    "The catheter cannot enter the thrombosed veins; Doppler ultrasound and CT or MR venography show the occlusion."
   ]
  },
  {
   "id": "plane",
   "visual": "plane",
   "plane": "hvpg-ppg",
   "of": [
    {
     "preset": "healthy",
     "name": "Healthy"
    },
    {
     "id": "hvpg",
     "name": "Cirrhosis"
    },
    {
     "id": "presin",
     "name": "Schistosomiasis",
     "short": "Schisto"
    },
    {
     "id": "ppg",
     "name": "Portal vein thrombosis",
     "short": "PVT"
    },
    {
     "id": "heart",
     "name": "Right heart failure",
     "short": "Rt HF"
    }
   ],
   "kicker": "Where HVPG misleads",
   "title": "Five patients on one plane",
   "line": "The healthy liver is low on both. Schistosomiasis and portal vein thrombosis (PVT) raise only the PPG. Cirrhosis raises both. Right heart failure raises every pressure but no gradient.",
   "notes": "Each point is one of the five illustrated patients described above, placed by its HVPG and its PPG against the cut-offs used throughout (HVPG 5 and 10 mmHg, PPG {fact:gradient.gt-5-mmhg}); these are generated profiles, not study participants. An HVPG of {fact:hvpg.ormore-10-mmhg} or more marks clinically significant portal hypertension (CSPH), whatever the PPG. In both presinusoidal causes the WHVP reflects only the pressure downstream of the resistance. The EUS-PPG measures the portal gradient in such a patient with one transgastric needle into the portal and the hepatic vein. Budd–Chiari is not plotted: the catheter cannot enter the thrombosed veins, so there is no HVPG to plot. Sources: Baveno VIII; AASLD 2024.",
   "ask": [
    "A patient has varices and an HVPG of 3 mmHg. Which measurement do you obtain next?",
    "The PPG, measured in the portal vein; it is high when the resistance is prehepatic, presinusoidal or in the hepatic veins."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "whvp",
    "fhvp",
    "ivc",
    "ra",
    "hvpg",
    "ppg"
   ],
   "asc": false,
   "note": "What the HVPG shows",
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "note": "Normal",
     "ref": true
    },
    {
     "id": "hvpg",
     "kicker": "Sinusoidal",
     "title": "Cirrhosis",
     "note": "Reliable"
    },
    {
     "id": "presin",
     "kicker": "Presinusoidal",
     "title": "Schistosomiasis",
     "note": "Normal despite the resistance"
    },
    {
     "id": "ppg",
     "kicker": "Prehepatic",
     "title": "Portal vein thrombosis",
     "note": "Normal despite the resistance"
    },
    {
     "id": "heart",
     "kicker": "Cardiac",
     "title": "Right heart failure",
     "note": "Normal, all pressures high"
    },
    {
     "id": "bc",
     "kicker": "Posthepatic",
     "title": "Budd–Chiari syndrome",
     "note": "Cannot be measured",
     "blank": [
      "whvp",
      "fhvp",
      "hvpg"
     ]
    }
   ],
   "kicker": "Summary",
   "title": "When the HVPG is reliable",
   "line": "The HVPG tracks the PPG only when the resistance is in the sinusoids or small central veins. Elsewhere, measure the PPG (directly or by EUS) and the absolute pressures.",
   "notes": "The sinusoids and the small central veins lie between the wedged and the free hepatic venous positions. Cirrhosis is the most common cause of resistance at this level, and in sinusoidal obstruction syndrome an HVPG {fact:hvpg.ge-10-mmhg} supports the diagnosis. In cirrhosis the HVPG is the standard for diagnosis, prognosis and monitoring treatment. The HVPG is normal with prehepatic and presinusoidal resistance, and near zero when the WHVP and FHVP rise together (posthepatic, cardiac). The pressures shown for Budd–Chiari syndrome are those upstream of the resistance.",
   "ask": [
    "Which measurements locate the level of resistance?",
    "The HVPG with the FHVP and the right atrial pressure, and the PPG when it can be measured."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
