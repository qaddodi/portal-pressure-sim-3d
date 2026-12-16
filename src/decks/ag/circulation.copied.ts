// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const CIRCULATION_DATA: CopiedDeck = {
 "id": "circulation",
 "level": "core",
 "title": "The portal circulation",
 "minutes": 8,
 "summary": "The normal portal circulation from the splanchnic bed to the right atrium, ending with the definition of portal hypertension.",
 "objectives": [
  "Trace portal blood from the gut and spleen through the lobule to the right atrium",
  "State the normal pressures from the portal vein to the right atrium",
  "Define portal hypertension and CSPH by the HVPG"
 ],
 "checks": [
  [
   "Which two veins join to form the portal vein?",
   "The splenic vein and the superior mesenteric vein, behind the pancreas."
  ],
  [
   "Why does fluid leaving the sinusoids carry protein?",
   "Sinusoids have fenestrae about 100 nm wide and no basement membrane, so plasma protein crosses into the space of Disse."
  ],
  [
   "What HVPG defines clinically significant portal hypertension (CSPH)?",
   "{fact:hvpg.ge-10-mmhg}. Normal is {fact:hvpg.range-1-to-5-mmhg}, and >5 to {fact:pressure.lt-10-mmhg} is subclinical."
  ]
 ],
 "topic": "foundations",
 "short": "The portal circulation",
 "head": "Circulation",
 "slides": [
  {
   "id": "inflow",
   "lens": "origin",
   "preset": "healthy",
   "cam": "portal",
   "labels": [
    "SMV",
    "SV",
    "CONF",
    "IMV"
   ],
   "tint": [
    "imv"
   ],
   "terms": [
    "sv",
    "smv",
    "pv"
   ],
   "glow": [
    {
     "id": "imv",
     "soft": true
    },
    {
     "id": "lgv",
     "soft": true
    }
   ],
   "tool": {
    "kind": "flows",
    "of": "inflow"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "pv"
   ],
   "kicker": "The portal circulation",
   "title": "Where does portal blood come from?",
   "line": "The splenic and superior mesenteric veins join behind the pancreas to form the portal vein, which supplies about three quarters of hepatic blood flow.",
   "notes": "Blood from the intestine passes through two capillary beds before it returns to the heart. It picks up nutrients in the intestinal mucosa and reaches "
     + "the liver through the portal vein, where it mixes in the sinusoids with blood from the hepatic artery. Portal blood drains the gastrointestinal tract "
     + "from the distal esophagus to the upper rectum, together with the spleen, pancreas and gallbladder, so it brings absorbed nutrients, toxins and "
     + "bacterial products to the liver before they reach the rest of the body. The inferior mesenteric vein most often joins the splenic vein. Portal flow is "
     + "about 1 to 1.2 L/min; the hepatic artery supplies the remaining hepatic blood flow and about half of hepatic oxygen delivery. On the figure, in the "
     + "origin view, each vein keeps the color of its source, and the colors run side by side into the portal vein.",
   "ask": [
    "Which veins form the portal vein?",
    "The superior mesenteric vein and the splenic vein, behind the neck of the pancreas."
   ]
  },
  {
   "id": "series",
   "cam": {
    "on": [
     "V_INT",
     "V_SPL",
     "V_IMV",
     "SIN_RR",
     "SIN_LL",
     "RA"
    ],
    "near": "route"
   },
   "scales": {
    "lobule": {
     "glow": [
      "lobule:sinusoid"
     ]
    },
    "sinusoid": {}
   },
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "terms": {
    "sinusoids": "sin"
   },
   "glow": [
    [
     "V_INT",
     "V_SPL",
     "V_IMV"
    ],
    [
     "SIN_RR",
     "SIN_LL"
    ]
   ],
   "glowSeq": 550,
   "steps": true,
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "The portal circulation",
   "title": "How many capillary beds does the blood cross?",
   "line": "The first bed is the intestinal and splenic capillaries {#1}, the second the hepatic sinusoids {#2}. In series, resistance in the liver or beyond raises pressure in every vein upstream.",
   "notes": "A portal system is a set of veins running between two capillary beds, here the intestinal and splenic capillaries and then the hepatic sinusoids. The "
     + "veins upstream of the liver are the portal vein, the splenic vein and the mesenteric veins, and because the two beds lie in series, resistance in the "
     + "liver raises the pressure in each of them.",
   "ask": [
    "What makes a circulation a portal system?",
    "Blood passes through two capillary beds in series before it returns to the heart."
   ]
  },
  {
   "id": "ladder",
   "lens": "drop",
   "cam": "route",
   "scales": {
    "lobule": {
     "glow": [
      "lobule:triad",
      "lobule:central"
     ]
    }
   },
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "The portal circulation",
   "title": "Normal pressures from the portal vein to the right atrium",
   "line": "The [portal vein](pv) pressure is {pv}, the [IVC](ivc) {ivc} and the [right atrium](ra) {ra}. Healthy [sinusoids](sin) offer little resistance, so the "
     + "PPG, portal vein minus IVC, is only {ppg}.",
   "notes": "The ladder runs from the splanchnic veins to the right atrium, through the three intrahepatic stations and the hepatic vein. The dashed line is the "
     + "healthy reference, used on every slide. In health the whole pressure drop from the portal vein to the IVC, the portal pressure gradient (PPG), is "
     + "{fact:ppg.le-5-mmhg}, and the hepatic venous pressure gradient (HVPG), the drop across the sinusoids, is {fact:hvpg.range-1-to-5-mmhg}. The wedged "
     + "pressure is a balloon-occlusion measurement of sinusoidal pressure; the {talk:hvpg} talk explains it.",
   "ask": [
    "What is the normal portal pressure gradient?",
    "{fact:ppg.le-5-mmhg}, because healthy sinusoids offer little resistance to flow."
   ]
  },
  {
   "id": "lobule",
   "pill": false,
   "terms": {
    "portal venules": "lobule:triad",
    "hepatic arterioles": "lobule:arteriole",
    "sinusoids": "lobule:sinusoid",
    "central vein": "lobule:central"
   },
   "cam": "lobule:fit",
   "kicker": "Inside the liver",
   "title": "Inside the lobule: which way does blood run?",
   "line": "Blood from portal venules and hepatic arterioles enters at the corners of this hexagon, about 1 mm across, crosses the sinusoids and drains to the central vein.",
   "notes": "Start in a portal tract, at a corner of the hexagon that is the classic lobule. Each portal tract holds a portal venule, a hepatic arteriole and a "
     + "bile ductule, with lymphatics, in connective tissue. Blood from the venule and the arteriole enters the sinusoids, which run between hepatocyte plates "
     + "one cell thick, and flows toward the central vein (terminal hepatic venule) in the middle; bile travels the opposite way, toward the ductule. Central "
     + "veins join into sublobular veins and then the three hepatic veins (right, middle and left), which open into the IVC just below the right atrium. The "
     + "caudate lobe drains straight into the IVC by its own small veins, which is why it hypertrophies in Budd–Chiari syndrome. In the acinus, zone 1 lies "
     + "near the portal tract and receives the most oxygen; zone 3, around the central vein, receives the least and is injured first by congestion and "
     + "hypoperfusion. Resistance can therefore arise at different points along this path: presinusoidal diseases (schistosomiasis, porto-sinusoidal vascular "
     + "disorder) raise it in the portal venules, upstream of the sinusoids, and a high right atrial pressure is transmitted back through the hepatic veins "
     + "into the sinusoids.",
   "ask": [
    "Which hepatocytes receive blood last, and so the least oxygen?",
    "Those around the central vein: blood enters at the portal tracts and leaves by the central vein. A portal tract holds a portal venule, a hepatic arteriole and a bile ductule."
   ]
  },
  {
   "id": "wall",
   "terms": {
    "fenestrae": "sinusoid:fenestrae",
    "space of Disse": "sinusoid:disse",
    "lymph": "sinusoid:lymph"
   },
   "cam": "sinusoid",
   "tool": {
    "kind": "fluid",
    "window": true,
    "forces": true
   },
   "data": "tiles",
   "tiles": [
    "sin"
   ],
   "key": [
    "sin"
   ],
   "kicker": "Inside the liver",
   "title": "What does the sinusoidal wall let through?",
   "line": "Fenestrae about 100 nm wide and no basement membrane let protein into the space of Disse, so the oncotic gradient barely opposes filtration and higher "
     + "sinusoidal pressure increases lymph formation.",
   "notes": "The fenestrae belong to the sinusoidal endothelial cells, and through them plasma, albumin and other proteins reach the hepatocytes. Fenestrae range "
     + "from 50 to 300 nm across (Szafranska and colleagues, Front Physiol 2021); the card's 100 nm is a round figure inside that range. Fluid filtered across "
     + "the wall leaves as lymph, almost as rich in protein as plasma; the liver produces an estimated 25 to 50% of the lymph that flows through the thoracic "
     + "duct (Ohtani and Ohtani, Anat Rec 2008). In portal hypertension, most ascites begins as fluid filtered across this wall. In cirrhosis the sinusoidal "
     + "wall loses its fenestrae (capillarization), so cirrhotic ascites is protein-poor; the {talk:ascites} talk returns to it. Stellate cells, which store "
     + "vitamin A and make collagen in cirrhosis, sit in the space of Disse.",
   "ask": [
    "Why does a rise in sinusoidal pressure produce so much lymph?",
    "Protein crosses the sinusoidal wall, so almost no oncotic gradient opposes filtration."
   ]
  },
  {
   "id": "define",
   "terms": [
    "varix"
   ],
   "preset": "csph",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "Definition",
   "site": "sin",
   "title": "When is the portal pressure too high?",
   "vignette": "A 52-year-old man with hepatitis C cirrhosis comes to his first hepatology visit. He has never bled or had ascites, and his platelets are {plt}.",
   "line": "In this patient with compensated cirrhosis, the HVPG is {hvpg}. An HVPG >5 to {fact:hvpg.lt-10-mmhg} is subclinical; from 10 mmHg varices and ascites can develop and risk rises.",
   "notes": "Portal hypertension is a portal pressure gradient {fact:gradient.gt-5-mmhg}; in cirrhosis it is measured as the HVPG. An HVPG {fact:csph.hvpg} is "
     + "clinically significant portal hypertension (CSPH). From there a patient can decompensate with ascites, variceal bleeding or encephalopathy. From "
     + "about 12 mmHg the risk of variceal bleeding rises. In this cirrhotic liver the largest pressure drop is across the sinusoids. The HVPG measures that "
     + "drop, so it defines portal hypertension only where the resistance is sinusoidal. In prehepatic portal hypertension (portal vein thrombosis) and "
     + "presinusoidal portal hypertension (schistosomiasis, portosinusoidal vascular disorder) the resistance is upstream of the sinusoids, which the wedged "
     + "pressure reflects, so the HVPG can be normal while the portal pressure is high.",
   "ask": [
    "What HVPG defines clinically significant portal hypertension?",
    "{fact:hvpg.ge-10-mmhg}. From there varices and decompensation can develop, and the risk rises with the gradient."
   ]
  },
  {
   "id": "path-ladder",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "path",
    "of": "ladder",
    "short": "Stages",
    "patient": {
     "s": 1,
     "rc": false
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Definition",
   "site": "sin",
   "title": "Two stages of compensated cirrhosis",
   "line": "Compensated cirrhosis has two stages, defined by the HVPG. At {hvpg} this patient is in the second stage, CSPH. Ascites, variceal bleeding or overt "
     + "hepatic encephalopathy would mark decompensation.",
   "notes": "Cirrhosis is called compensated until the patient has had a first decompensating event. The first stage is without clinically significant portal "
     + "hypertension (CSPH), the second with it. Without an HVPG, CSPH can be diagnosed from a liver stiffness "
     + "{fact:lsm.rulein} (only in viral or alcohol-related cACLD, or MASLD-related cACLD with a BMI <30; the stiffness pathway covers other cases), varices or collaterals. Ascites counts only "
     + "when it is clinically evident. Any event after the first decompensation is further decompensation and carries a higher mortality. He has never bled or "
     + "had ascites, so he is compensated, in the second stage. The {talk:recompensation} talk follows the stages in order. Sources: Baveno VIII "
     + "Fig. 2, 3.1 to 3.3.",
   "ask": [
    "Which three events mark the end of compensated cirrhosis?",
    "Clinically evident ascites, variceal bleeding and overt hepatic encephalopathy (Baveno VIII 3.3)."
   ]
  },
  {
   "id": "flowres",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "visual": "plane",
   "plane": "flow-ppg",
   "of": [
    {
     "id": "inflow",
     "name": "Healthy"
    },
    {
     "id": "define",
     "from": "inflow",
     "name": "Cirrhosis with CSPH",
     "short": "CSPH"
    }
   ],
   "kicker": "Definition",
   "title": "Healthy versus cirrhotic liver at the same flow",
   "line": "Each line from the origin is one resistance. Fibrosis moves the patient onto a steeper line, so the same portal flow produces a much higher gradient.",
   "notes": "The healthy liver carries about {pvFlow@inflow} at a PPG near {ppg@inflow}. The patient with CSPH carries about the same flow at a PPG of {ppg}, so "
     + "his resistance is about three times higher. Resistance in this sense covers the whole portal circuit: it is the PPG divided by the flow, in mmHg per "
     + "L/min. Portal pressure is proportional to the splanchnic inflow and to the resistance opposing it. Portal flow is plotted on the x-axis and the PPG on "
     + "the y-axis. Sources: AASLD 2024 p. 1181.",
   "ask": [
    "The patient and the healthy liver carry about the same flow. Why is the gradient three times higher?",
    "The resistance is three times higher: the dot lies on a steeper line."
   ]
  },
  {
   "id": "relation",
   "preset": "csph",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "curve",
    "param": "cirrhosis",
    "label": "Fibrosis",
    "unit": "% of severe",
    "from": 0,
    "to": 1,
    "step": 0.1,
    "days": 365,
    "patient": {
     "preset": "healthy"
    },
    "lines": [
     "hvpg",
     "ppg"
    ],
    "oneScale": true
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "The HVPG crosses 5, then 10 mmHg, as fibrosis progresses",
   "line": "As fibrosis progresses, the HVPG climbs through 5 mmHg, where portal hypertension begins, and 10 mmHg, where it becomes clinically significant. Here it is {hvpg}.",
   "notes": "Each point is a calculated liver at one degree of fibrosis, after a year at steady state, with the HVPG and the PPG on one scale; the points "
     + "illustrate the physiology and are not measurements from patients. In health the gradient is {fact:hvpg.range-1-to-5-mmhg}. Once portal hypertension is "
     + "clinically significant (CSPH), varices and decompensation can develop, and the risk rises with the gradient. The fibrosis axis is the model's own "
     + "scale, from none to severe. One model patient per point; real patients vary far more. The ring is the patient with CSPH from the previous slide. "
     + "Sources: AASLD 2024 p. 1181 and statement 4.",
   "ask": [
    "A liver has an HVPG of 7 mmHg. Does it have portal hypertension, and is it clinically significant?",
    "It has portal hypertension ({fact:gradient.gt-5-mmhg}), but it is not yet clinically significant ({fact:pressure.lt-10-mmhg})."
   ]
  }
 ]
};
export const CIRCULATION: CopiedDeck = expandFactsIn(CIRCULATION_DATA);
