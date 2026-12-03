// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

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
   "An HVPG {fact:hvpg.gt-5-mmhg} is portal hypertension, {fact:hvpg.ge-10-mmhg} is CSPH, and from about {fact:hvpg.fromabout-12-mmhg} the risk of variceal bleeding rises steeply."
  ],
  [
   "When does the HVPG miss a high portal pressure, and what do you measure instead?",
   "When the resistance is prehepatic or presinusoidal, as in portal vein thrombosis or schistosomiasis. Measure the PPG, portal vein minus IVC pressure."
  ],
  [
   "WHVP is 21, FHVP 20 and right atrial pressure 19 mmHg. The HVPG is 1 mmHg. Is the portal pressure normal?",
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
   "vignette": "A 57-year-old man with alcohol-associated cirrhosis has platelets of 90,000/µL and a liver stiffness measurement (LSM) of 24 kPa. He has never had ascites or variceal bleeding, and he is referred for HVPG measurement.",
   "terms": {
    "right atrium": "ra",
    "IVC": "ivc",
    "hepatic vein": "hv"
   },
   "line": "A balloon catheter is advanced from the right internal jugular vein through the superior vena cava, the right atrium and the IVC into a hepatic vein.",
   "caveat": "His stiffness and platelets already make CSPH likely, so in practice he could start carvedilol without a catheter; he is measured here to show the method.",
   "notes": "The vein is punctured under local anesthetic and ultrasound guidance, and the catheter is passed under fluoroscopy, usually into the right hepatic vein. The transducer is zeroed at the mid-axillary line and each measurement is taken in triplicate; deep sedation is avoided because it alters the measurements. A transjugular liver biopsy can be obtained in the same session.",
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
   "notes": "A wider gap suggests malposition of the tip or an occluded hepatic vein. The FHVP is the reference rather than the right atrial pressure because tense ascites adds its pressure to both hepatic readings.",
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
   "title": "The wedged pressure reflects sinusoidal pressure",
   "terms": {
    "sinusoids": "whvp"
   },
   "line": "Balloon inflation stops flow, so the static column of blood equilibrates with the pressure of the upstream sinusoids. Record it once the tracing is stable, after ≥1 minute, from its last 20 to 30 seconds, in triplicate. The tracing drawn here is time-compressed.",
   "notes": "A small contrast injection confirms the wedge: the contrast stays in place, with no washout through collaterals. In cirrhosis the sinusoids no longer communicate freely with each other, so the wedged hepatic venous pressure (WHVP) closely matches the portal pressure.",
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
   "title": "In cirrhosis, the wedge reads the sinusoidal pressure",
   "line": "The occluded hepatic vein holds a static column that ends in the sinusoids. In cirrhosis the sinusoids no longer intercommunicate, so the WHVP, {whvp}, approximates the sinusoidal pressure, {sin}.",
   "notes": "The blood upstream of the balloon tip equilibrates with the pressure where it next meets flowing blood. The sinusoidal pressure is close to the portal pressure, which is why the WHVP, and so the HVPG, estimates the portal pressure in cirrhosis. Where the resistance lies before the sinusoids, the WHVP does not follow the portal pressure.",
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
   "title": "HVPG measures the pressure drop across the sinusoids",
   "eq": [
    "<mi>HVPG</mi><mo>=</mo><mi class=\"eq-wedge\">WHVP</mi><mo>−</mo><mi class=\"eq-hv\">FHVP</mi>"
   ],
   "line": "In this case the HVPG is {hvpg} ({fact:csph.hvpg|pill}): clinically significant portal hypertension.",
   "notes": "The hepatic venous pressure gradient is the pressure drop across the sinusoids. An HVPG of {fact:hvpg.range-1-to-5-mmhg} is normal, and an HVPG >5 to {fact:hvpg.lt-10-mmhg} is subclinical portal hypertension. From 10 mmHg varices and decompensation become possible, and the risk rises with the gradient; Baveno VIII advises a nonselective beta-blocker (NSBB), preferably carvedilol, at this stage to prevent decompensation. From about 12 mmHg the risk of variceal bleeding rises steeply, although varix size, red wale marks and liver function determine the bleeding risk: 12 mmHg is not a cut-off, and varices can bleed below it. Before nonhepatic abdominal surgery, an HVPG {fact:hvpg.ge-16-mmhg} is associated with higher short-term postoperative mortality (Baveno VII 1.19, an earlier Baveno statement that Baveno VIII leaves standing; 3.13). In acute variceal bleeding, an HVPG {fact:tips.preemptive.hvpg} is one of the criteria for preemptive TIPS (Baveno VIII 5.31). In MASLD cirrhosis the HVPG can underestimate the directly measured portal pressure, because part of the resistance is presinusoidal, so an HVPG just under the threshold does not exclude CSPH. On an NSBB, a fall of {fact:fall.ge-10-pct} from baseline, or to {fact:pressure.le-12-mmhg}, is clinically relevant (Baveno VIII Table 3, stated for primary prophylaxis). Noninvasively, by VCTE an LSM {fact:lsm.ge-25-kpa} rules in CSPH only in viral or alcohol-related cACLD and in MASLD-related cACLD with a BMI <30; for other etiologies or a BMI ≥30 follow the stiffness pathway (Baveno VIII 1.14 to 1.16); an LSM {fact:lsm.le-15-kpa} with platelets {fact:lsm.ruleout.platelets} rules it out. Sources: AASLD 2024 3 and 4; Baveno VIII 1.14 to 1.16, 2.5.",
   "ask": [
    "On carvedilol, the HVPG falls from 18 to 13 mmHg. Is that a response?",
    "Yes. It fell by 28%, more than the {fact:share.ge-10-pct} from baseline that Baveno VIII counts as a response in primary prophylaxis, and the {fact:share.ge-20-pct} used after a bleed."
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
   "title": "A gradient is the difference between two pressures",
   "line": "HVPG spans the sinusoids. EUS-PPG spans the liver, from the left portal vein to the left hepatic vein. PPG spans the portal vein to the IVC.",
   "notes": "HVPG is the wedged minus the free hepatic venous pressure, WHVP minus FHVP (AASLD 2024 Box 2). EUS-PPG is measured with one EUS-guided needle through the gastric wall; it spans the portal tracts, the sinusoids and the central veins of the left lobe, but not the extrahepatic portal vein. The PPG includes all resistance between the portal vein and the heart. A resistance outside a gradient's two measurement points does not change that gradient. The card shows the five measurement sites, and each gradient as a bracket between its two; the drops along the way appear once the pressures are measured. The patient is the one just measured: cirrhosis with clinically significant portal hypertension (CSPH). The cut-offs are the HVPG's 5 and 10 mmHg for HVPG and EUS-PPG, and {fact:ppg.ge-6-mmhg} (portal hypertension) for the PPG, with {fact:psg.target} the target after a TIPS.",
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
   "title": "Normal HVPG, high portal pressure",
   "vignette": "A 34-year-old woman who grew up by the Nile has had variceal bleeding. Her liver tests are normal, she has splenomegaly, and her HVPG was normal.",
   "line": "In schistosomiasis the resistance is in the portal tracts, upstream of the sinusoids. The HVPG is {hvpg:0} and the portal pressure {pv}.",
   "notes": "The WHVP reflects only the pressure downstream of the resistance, here the portal venules. In presinusoidal disease (schistosomiasis, porto-sinusoidal vascular disorder, early primary biliary cholangitis) the sinusoids are near normal, so the WHVP and the HVPG are normal or only mildly elevated and underestimate the portal pressure. A normal HVPG in a patient with varices or splenomegaly points to a presinusoidal or prehepatic cause.",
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
   "title": "EUS-PPG measures the gradient from inside the portal vein",
   "line": "In the same woman with schistosomiasis, an EUS-guided transgastric needle measures the left portal and left hepatic veins. The EUS-PPG is {eus}; the HVPG is {hvpg}.",
   "notes": "Press Next to step through it: echoendoscope placement, the portal vein, the hepatic vein and the gradient. A linear echoendoscope in the proximal stomach images the left lobe; the needle is 25-gauge, each vein is measured with a compact manometer, and the EUS-PPG is the portal minus the hepatic vein pressure, from one needle in one session. Because the portal vein itself is measured, the EUS-PPG captures the presinusoidal resistance the WHVP misses, here schistosomiasis, and porto-sinusoidal vascular disorder the same way. It needs no catheter, no radiation and no contrast, and varices can be treated or a liver biopsy obtained in the same session. It is interpreted against the HVPG cut-offs. In early series it agrees well with the HVPG in cirrhosis, but the EUS-PPG is not yet a guideline standard, and it is performed in expert centers under sedation, which can lower the measurements.",
   "ask": [
    "Why can the EUS-PPG detect a pressure the HVPG misses?",
    "It measures the portal vein itself, upstream of a presinusoidal resistance; the WHVP reflects only the sinusoids."
   ]
  },
  {
   "id": "eus-ladder",
   "lens": "drop",
   "terms": [
    "lobule:triad"
   ],
   "cam": "lobule:triad",
   "callout": {
    "at": "triad",
    "label": "Resistance"
   },
   "tool": {
    "kind": "profile",
    "spans": [
     "hvpg",
     "eus",
     "ppg"
    ]
   },
   "key": [
    "hvpg",
    "eus"
   ],
   "kicker": "Where HVPG misleads",
   "site": "presin",
   "title": "The EUS-PPG spans the resistance that the HVPG misses",
   "line": "The HVPG is {hvpg:0}. The EUS-PPG starts in the portal vein, upstream of the resistance, and reads {eus:0}, close to the PPG of {ppg:0}.",
   "notes": "The same patient, with the three gradients side by side. The HVPG is the wedged minus the free hepatic venous pressure, so it spans the sinusoids only. The EUS-PPG ends in the left hepatic vein, while the PPG runs on to the IVC. Baveno VIII lists the EUS-guided gradient in PSVD and NCPF as a research question (RA8.18, RA8.24), so it is not a standard test.",
   "ask": [
    "The HVPG is 3 mmHg and the EUS-PPG 15 mmHg in the same patient. Where does the resistance lie?",
    "Between the left portal vein and the wedge, in the portal tracts. The EUS-PPG spans it and the HVPG does not."
   ]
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
   "title": "PPG: the portal vein minus the IVC pressure",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub class=\"eq-pv\"><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub class=\"eq-ivc\"><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "A transjugular catheter measures the IVC pressure. A percutaneous transhepatic needle then measures the portal pressure directly. The difference is the PPG.",
   "notes": "Press Next to step through it: catheter placement and the IVC measurement, then the puncture, the portal vein measurement and the gradient. From the right internal jugular vein the catheter is advanced through the SVC and the right atrium into the IVC, to the level of the hepatic vein ostia, and the tip records once the pressure is stable. An earlier Baveno statement that Baveno VIII leaves standing advises measuring the right atrial pressure to rule out a posthepatic component, and the same catheter can measure it a little higher up. The second access is separate: under ultrasound guidance the needle enters a branch of the right portal vein, and a wire and a catheter follow it into the main portal vein, where the tip records the pressure. AASLD 2024 says direct portal pressure measurements can be done by endoscopic ultrasound or by percutaneous access, while the portal pressure is more commonly estimated indirectly by the WHVP. The PPG does not depend on the sinusoids being the site of the resistance. A PPG {fact:ppg.ge-6-mmhg} is portal hypertension; after a TIPS the gradient is aimed under {fact:psg.target}. The measurement is best taken in a stable, nonsedated patient (an earlier Baveno statement that Baveno VIII leaves standing).",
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
   "title": "The PPG detects resistance the HVPG misses",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub class=\"eq-pv\"><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub class=\"eq-ivc\"><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "The HVPG stays normal because the thrombus lies upstream of the sinusoids; a direct measurement would show a PPG of {ppg}.",
   "notes": "Portal pressure can be measured directly: during TIPS, through a needle into a portal branch (transhepatic or transjugular), or by an endoscopic ultrasound-guided needle. A PPG {fact:ppg.ge-6-mmhg} is portal hypertension, and after a TIPS the portosystemic gradient (PSG) across the stent is aimed {fact:psg.target}. In the model the portal pressure is measured at the confluence, and the large pressure drop is at the thrombus. In practice Doppler ultrasound or CT makes the diagnosis, and a cavernoma is not punctured for a pressure measurement; portal vein thrombosis is used here because it shows the discrepancy between the two gradients most clearly. At the bedside the HVPG misleads in presinusoidal disease such as PSVD or schistosomiasis, with varices and a normal WHVP.",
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
   "title": "In right heart failure every pressure is high",
   "line": "[Wedged](whvp) {whvp} and [free](fhvp) {fhvp} hepatic venous pressures are both high, so the HVPG is normal. The elevated FHVP points to right heart failure (Rt HF), a cardiac cause.",
   "notes": "The HVPG is a difference, so it cancels whatever pressure the WHVP and FHVP share. Constrictive pericarditis raises every pressure in the same way, and the PPG stays normal too. Always record the FHVP and the right atrial pressure as well. The same pattern with a normal right atrial pressure points to resistance between the hepatic veins and the heart, such as an IVC web. The figure shows congestion in every vein from the right atrium back to the splanchnic circulation.",
   "ask": [
    "WHVP 21, FHVP 20, right atrial pressure 19 mmHg. What is the HVPG, and where is the lesion?",
    "HVPG 1 mmHg, normal. The cause is cardiac: every pressure is elevated."
   ]
  },
  {
   "id": "bc",
   "terms": [
    "hv",
    "ivc"
   ],
   "preset": "budd-chiari",
   "cath": "blocked",
   "kicker": "Where HVPG misleads",
   "site": "post",
   "title": "In Budd–Chiari the catheter often cannot enter the hepatic veins",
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
   "title": "The HVPG and PPG together separate five patients",
   "line": "The healthy liver is low on both. Schistosomiasis and portal vein thrombosis (PVT) raise the PPG and leave the HVPG low. Cirrhosis raises both. In right heart failure every pressure is high, but neither gradient rises.",
   "notes": "Each point is one patient from this talk, plotted with the HVPG on the x-axis and the PPG on the y-axis, with the app's cut-offs (HVPG 5 and 10 mmHg, PPG 6 and 12 mmHg). The HVPG 10 line marks clinically significant portal hypertension (CSPH: an HVPG of {fact:hvpg.ormore-10-mmhg} or more, Baveno VIII and AASLD 2024), and an HVPG to its right is CSPH, whatever the PPG. The upper PPG line is the target for the gradient across a TIPS, the portosystemic gradient (PSG) {fact:psg.target}; it is not a cut-off for the PPG before a stent, and not a CSPH cut-off. In schistosomiasis and portal vein thrombosis the WHVP reflects only the pressure downstream of the resistance. The EUS-PPG measures the portal gradient in such a patient with one transgastric needle into the portal and the hepatic vein. Budd–Chiari is not plotted: the catheter cannot enter the thrombosed veins, so there is no HVPG to plot.",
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
   "notes": "The sinusoids and the small central veins lie between the wedged and the free hepatic venous positions. Cirrhosis is the most common cause, and in sinusoidal obstruction syndrome an HVPG {fact:hvpg.ge-10-mmhg} supports the diagnosis. In cirrhosis the HVPG is the standard for diagnosis, prognosis and monitoring treatment. The HVPG is normal with prehepatic and presinusoidal resistance, and near zero when the WHVP and FHVP rise together (posthepatic, cardiac). The model's pressures for Budd–Chiari are those upstream of the resistance.",
   "ask": [
    "Which measurements locate the level of resistance?",
    "The HVPG with the FHVP and the right atrial pressure, and the PPG when it can be measured."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
