// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "varices" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';

export const VARICES: CopiedDeck = {
 "id": "varices",
 "level": "core",
 "title": "Collaterals and varices",
 "minutes": 17,
 "sections": [
  [
   "How collaterals form",
   [
    "Collaterals"
   ]
  ],
  [
   "Esophageal varices",
   [
    "Varices"
   ]
  ],
  [
   "Other routes",
   [
    "Other collaterals"
   ]
  ],
  [
   "Heart failure",
   [
    "Heart failure"
   ]
  ]
 ],
 "summary": "Six months of progression, then the esophageal varices, carvedilol at CSPH, and the other collateral routes. Ends with why heart failure rarely causes varices.",
 "objectives": [
  "Name the main portosystemic collaterals and where they form",
  "Relate varix size and HVPG to bleeding risk",
  "Start carvedilol at CSPH to prevent decompensation, not only bleeding",
  "Choose prophylaxis before and after a first variceal bleed"
 ],
 "checks": [
  [
   "Name three places where portosystemic collaterals open.",
   "Any three of: the gastroesophageal junction, the umbilicus, the rectum and the retroperitoneum, including splenorenal and gastrorenal shunts."
  ],
  [
   "How does the risk of a variceal bleed change with the HVPG?",
   "Varices rarely bleed at an HVPG <12 mmHg; above it the risk rises with the gradient, varix size and red wale marks."
  ],
  [
   "Why are varices rare in heart failure?",
   "Portal and systemic venous pressures are both high, so the PPG stays low and there is no gradient to drive collateral flow."
  ],
  [
   "On carvedilol the HVPG falls from 11.1 to 8.5 mmHg. Is the bleeding risk gone?",
   "Much lower, not gone: the fall is ≥10% and the HVPG is now ≤12 mmHg (either meets the Baveno VIII response for primary prophylaxis), a good response, but varices can still bleed at <12 mmHg, so the carvedilol is continued."
  ],
  [
   "What prevents a first variceal bleed in a patient with large varices, and what prevents rebleeding?",
   "A first bleed: carvedilol or another NSBB, or band ligation if an NSBB cannot be given. After a bleed: an NSBB with band ligation, and a TIPS if it bleeds again or the first bleed was high-risk."
  ]
 ],
 "slides": [
  {
   "id": "collat",
   "lens": "flow",
   "preset": "csph",
   "cam": "gej",
   "glow": [
    {
     "id": "lgv",
     "soft": true
    }
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "marks": [
    {
     "edges": [
      "C1a",
      "C1b"
     ],
     "label": "Gastroesophageal junction",
     "kind": "note"
    }
   ],
   "beats": [
    {
     "cam": {
      "on": [
       "C3",
       "C4",
       "C7"
      ]
     },
     "marks": [
      {
       "edges": [
        "C3"
       ],
       "label": "Umbilicus",
       "kind": "note"
      },
      {
       "edges": [
        "C4"
       ],
       "label": "Rectum",
       "kind": "note"
      },
      {
       "edges": [
        "C7"
       ],
       "label": "Retroperitoneum",
       "kind": "note"
      }
     ]
    },
    {
     "cam": "fit",
     "marks": [
      {
       "edges": [
        "C1a",
        "C1b"
       ],
       "label": "Gastroesophageal junction",
       "kind": "note"
      },
      {
       "edges": [
        "C3"
       ],
       "label": "Umbilicus",
       "kind": "note"
      },
      {
       "edges": [
        "C4"
       ],
       "label": "Rectum",
       "kind": "note"
      },
      {
       "edges": [
        "C7"
       ],
       "label": "Retroperitoneum",
       "kind": "note"
      }
     ]
    }
   ],
   "kicker": "Collaterals",
   "site": "sin",
   "title": "Collaterals open where portal and systemic veins meet",
   "vignette": "A 59-year-old man with alcohol-associated cirrhosis continues to drink. His platelet count is 90,000/µL, and EGD shows small esophageal varices.",
   "line": "Collaterals open at the gastroesophageal junction, the umbilicus, the rectum and the retroperitoneum, some by recanalization of existing channels and some by neoangiogenesis.",
   "notes": "Portosystemic collaterals open where the portal and systemic venous beds meet: at the gastroesophageal junction (left gastric and short gastric veins to the azygos), the umbilicus (paraumbilical veins), the rectum (superior to middle and inferior rectal veins), the retroperitoneum (veins of Retzius), and through splenorenal and gastrorenal shunts. They form by recanalization of existing channels and by neoangiogenesis, driven by the portal pressure gradient. Even large collaterals do not relieve portal hypertension, because splanchnic inflow rises to fill them. On the flow view, vessels that carry little blood in health fill as the collaterals open.",
   "ask": [
    "Name four places where portosystemic collaterals form.",
    "The gastroesophageal junction, the umbilicus, the rectum, the retroperitoneum (and splenorenal and gastrorenal shunts)."
   ]
  },
  {
   "id": "lapse",
   "lens": "flow",
   "days": 180,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ]
   },
   "lapse": {
    "seconds": 10,
    "cam": "varices"
   },
   "cam": "fit",
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "varix"
    ],
    "title": "HVPG and varix over the days"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "delta": true,
   "kicker": "Collaterals",
   "site": "sin",
   "title": "Varices grow as the gradient climbs",
   "line": "Over six months in the model (years in a patient), the HVPG climbs from {hvpg@collat} to {hvpg}, and small varices become large.",
   "notes": "The time-lapse runs the model's disease clock for 180 days while the cirrhosis advances; in patients this takes years, and about 1 in 10 small varices become large each year. As the gradient rises, collateral flow increases (by the end about two thirds of portal flow is shunted) and the varices enlarge. Congestive splenomegaly sequesters platelets (hypersplenism): thrombocytopenia with a high liver stiffness measurement (LSM) suggests CSPH. Baveno VIII's endoscopy-sparing rule: screening endoscopy can be avoided when LSM is <20 kPa and the platelet count is ≥150,000/µL.",
   "ask": [
    "Over six months the HVPG climbs. What happens to the varices?",
    "They grow from small to large as the gradient rises, and more portal flow is shunted through collaterals."
   ]
  },
  {
   "id": "eso",
   "lens": "flow",
   "cam": "varices",
   "spot": [
    "@esophageal"
   ],
   "labels": [
    "LGV",
    "VAR",
    "AZY"
   ],
   "terms": [
    "lgv",
    "azy",
    "varix"
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Esophageal varices",
    "kind": "note"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "key": [
    "varix"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "Esophageal varices drain to the azygos vein",
   "line": "The left gastric vein is the main feeder of esophageal varices, which drain to the azygos vein; the short gastric veins mostly feed fundal varices.",
   "notes": "Gastroesophageal varices are the collaterals that matter most, because they bleed. Blood runs mainly from the left gastric (coronary) vein through veins in the wall of the lower esophagus to the azygos system. Both layers enlarge: the palisade veins in the lamina propria, which are seen at endoscopy, and the submucosal veins beneath them. The left gastric vein is also called the coronary vein. At endoscopy small varices are <5 mm and large ones ≥5 mm; red wale marks are areas of wall thinning. About half of patients have varices when cirrhosis is diagnosed. On the flow view, the varices and the azygos vein carry flow they barely carry in health.",
   "ask": [
    "Into which systemic vein do esophageal varices drain?",
    "The azygos vein."
   ]
  },
  {
   "id": "gastric",
   "lens": "flow",
   "cam": "gej",
   "labels": [
    "LGV"
   ],
   "terms": [
    "lgv"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "Gastric varices bleed less often than esophageal ones, but harder",
   "line": "Gastric varices continue the esophageal ones down the lesser curve (GOV1) or reach the fundus (GOV2 and IGV1); IGV2 lie elsewhere in the stomach. Fundal varices drain through a gastrorenal shunt to the left renal vein.",
   "notes": "GOV1 lie along the lesser curve and are managed like esophageal varices. GOV2 and IGV1 reach the fundus, bleed less often but more severely, and drain through a gastrorenal shunt. Treatment of a bleeding fundal varix is cyanoacrylate injection or a TIPS, with or without embolization; balloon-occluded retrograde transvenous obliteration (BRTO) is used where available (Baveno VIII; AASLD 2024).",
   "ask": [
    "Which gastric varices are managed like esophageal varices?",
    "GOV1, which continue along the lesser curve."
   ]
  },
  {
   "id": "burst",
   "terms": [
    "varix"
   ],
   "cam": [
    690,
    -10,
    890,
    170
   ],
   "kMax": 4.5,
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "xCuts": [
     12
    ],
    "cuts": "ticks",
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.3,
    "to": 1,
    "step": 0.05,
    "days": 365,
    "lines": [
     "wall"
    ],
    "dots": [
     {
      "slide": "collat",
      "name": "CSPH"
     }
    ]
   },
   "dataTitle": "Wall stress",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "Bleeding risk rises steeply from an HVPG of about 12 mmHg",
   "eq": [
    "<mi>σ</mi><mo>=</mo><mfrac><mrow><mi>P</mi><mo>⋅</mo><mi>r</mi></mrow><mrow><mi>w</mi></mrow></mfrac>",
    "Laplace: σ wall stress · P transmural pressure · r radius · w wall thickness"
   ],
   "line": "Wall stress rises with transmural pressure and radius and falls with wall thickness: large, thin-walled varices rupture, rarely at an HVPG <12 mmHg.",
   "notes": "By Laplace's law, variceal wall stress rises with the transmural pressure and the radius and falls with wall thickness. Varices rarely bleed at an HVPG <12 mmHg. Large size, red wale marks and poor hepatic function (Child–Pugh B or C) predict bleeding: about 5% of small varices and 15% of large ones bleed each year, and an acute variceal bleed carries a 6-week mortality of about 10 to 15% (AASLD 2024). Large varices are treated with an NSBB or endoscopic variceal ligation (EVL).",
   "ask": [
    "Two patients have 6 mm varices: one is Child–Pugh A without red wale marks, the other Child–Pugh C with red wale marks. Who is more likely to bleed, and why?",
    "The Child–Pugh C patient: red wale marks indicate a thinner wall, and Child–Pugh C goes with a higher portal pressure and impaired hemostasis."
   ]
  },
  {
   "id": "redwale",
   "lens": "flow",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "terms": [
    "varix"
   ],
   "key": [
    "varix"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "Size, red wale marks and liver function predict a first bleed",
   "line": "Beyond the HVPG, a large varix, red wale marks (red streaks that show a thin wall) and Child–Pugh B or C each raise the risk of a first bleed.",
   "notes": "Large size, red wale marks and Child–Pugh B or C predict bleeding. About 5% of small varices and 15% of large ones bleed each year (AASLD 2024; Baveno VIII).",
   "ask": [
    "What besides the HVPG predicts a first bleed?",
    "Varix size, red wale marks and Child–Pugh B or C."
   ]
  },
  {
   "id": "primary",
   "lens": "flow",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "terms": [
    "varix"
   ],
   "key": [
    "varix"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "A beta-blocker or band ligation prevents the first bleed",
   "line": "For medium or large varices, or small varices with red wale marks or Child–Pugh C, carvedilol or another NSBB prevents the first bleed. Endoscopic band ligation is used when an NSBB cannot be given or is not tolerated.",
   "notes": "Primary prophylaxis: an NSBB (carvedilol preferred) or endoscopic variceal ligation (EVL). EVL is the alternative when an NSBB is contraindicated or not tolerated (Baveno VIII; AASLD 2024).",
   "ask": [
    "Which treatments prevent the first variceal bleed?",
    "An NSBB, preferably carvedilol, or band ligation when an NSBB cannot be given."
   ]
  },
  {
   "id": "secondary",
   "lens": "flow",
   "preset": "cirr-decomp",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "terms": [
    "varix"
   ],
   "key": [
    "varix"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "kicker": "Varices",
   "site": "sin",
   "title": "After a bleed, an NSBB and band ligation together prevent rebleeding",
   "line": "After an acute variceal bleed the first-line treatment is an NSBB with band ligation, repeated until the varices are gone. A TIPS has two separate indications: a rebleed despite both (rescue), and a high-risk bleed at presentation, when a preemptive TIPS within 72 hours, ideally 24, is advised (Baveno VIII).",
   "notes": "Secondary prophylaxis: NSBB plus EVL; a pre-emptive TIPS within 72 hours in high-risk patients and a TIPS for rebleeding despite the combination (Baveno VIII; AASLD 2024).",
   "ask": [
    "How is a second variceal bleed prevented?",
    "An NSBB with band ligation; a TIPS if it bleeds again or the first bleed was high-risk."
   ]
  },
  {
   "id": "predesci",
   "preset": "csph",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "trial",
    "id": "predesci",
    "pressure": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hr"
   ],
   "key": [
    "hvpgFall"
   ],
   "hvpgResp": "collat",
   "delta": "collat",
   "kicker": "Varices",
   "site": "sin",
   "title": "Carvedilol at CSPH prevents decompensation, not only bleeding",
   "line": "An NSBB treats CSPH itself, preventing decompensation, not only large varices. Carvedilol lowers HVPG from {hvpg@collat} to {hvpg}; in primary prophylaxis a fall of ≥10% is a response.",
   "notes": "This is the largest change in practice of the last decade. In PREDESCI, patients with compensated cirrhosis and CSPH (HVPG ≥10 mmHg) but no high-risk varices were given propranolol or carvedilol, or placebo: the beta-blocker lowered decompensation or death, mostly by preventing ascites. Baveno VIII therefore recommends a nonselective beta-blocker, carvedilol preferred, for compensated cirrhosis with CSPH (3.15), and a patient who takes one needs no screening endoscopy, because what it finds would not change treatment (3.18). Carvedilol is started at 6.25 mg/day and increased to 12.5 mg/day if the systolic blood pressure stays >90 mmHg. Without CSPH an NSBB does not prevent decompensation and is not used for it. The model shows the HVPG response; the fall in decompensation is a trial result the model does not simulate. A beta-blocker does not shrink varices within days, so the varix is not shown here; in the model it follows the pressure at once.",
   "ask": [
    "A man with compensated cirrhosis has CSPH and only small varices. Does he need an NSBB?",
    "Yes: carvedilol, to prevent decompensation, not only bleeding. On carvedilol he needs no screening endoscopy."
   ]
  },
  {
   "id": "umbilical",
   "preset": "cirr-decomp",
   "cam": "wall",
   "labels": [
    "LPV"
   ],
   "terms": [
    "lpv",
    "pv"
   ],
   "marks": [
    {
     "edges": [
      "C3"
     ],
     "label": "Paraumbilical vein",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "liver"
   ],
   "beats": [
    {
     "cam": "rectum",
     "labels": [],
     "terms": [],
     "marks": [
      {
       "edges": [
        "C4"
       ],
       "label": "Rectal varices",
       "kind": "note"
      }
     ]
    }
   ],
   "kicker": "Other collaterals",
   "site": "sin",
   "title": "The paraumbilical and rectal veins also decompress the portal system",
   "line": "The paraumbilical vein, arising from the left portal vein, and the rectal veins carry portal flow around the liver to systemic veins.",
   "notes": "The paraumbilical veins run in the falciform ligament from the left portal vein to the abdominal wall. When they enlarge, dilated veins radiating from the umbilicus form a caput medusae, and a venous hum may be heard over them (Cruveilhier–Baumgarten). Flow runs away from the umbilicus, unlike the cephalad flow of IVC obstruction. The superior rectal vein drains to the portal system and the middle and inferior rectal veins to the systemic, so rectal varices form where they meet; hemorrhoids are vascular cushions and are no more common in portal hypertension. The retroperitoneal veins of Retzius and spontaneous splenorenal shunts carry portal blood to the IVC and the renal veins. These collaterals rarely bleed, but large ones divert portal flow, with its gut-derived ammonia, around the liver and raise the risk of hepatic encephalopathy (HE).",
   "ask": [
    "How do the abdominal wall veins distinguish portal hypertension from IVC obstruction?",
    "In portal hypertension flow radiates away from the umbilicus; in IVC obstruction it runs cephalad below it."
   ]
  },
  {
   "id": "nograd",
   "preset": "rhf",
   "cam": "varices",
   "labels": [
    "AZY"
   ],
   "glow": [
    "azy"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "compare": [
    {
     "label": "Right heart failure",
     "short": "Rt HF",
     "own": true
    },
    {
     "label": "Budd–Chiari syndrome",
     "short": "Budd–Chiari",
     "preset": "budd-chiari",
     "site": "post",
     "kicker": "Budd–Chiari syndrome",
     "title": "In Budd–Chiari syndrome a portal pressure gradient forms, and varices develop",
     "line": "The block lies between the liver and the heart, so the portal pressure is high while the azygos and the right atrium stay at normal pressure: the PPG is {ppg} and the varix measures {varix}."
    }
   ],
   "kicker": "Right heart failure (Rt HF)",
   "site": "cardiac",
   "title": "Varices are rare in heart failure because there is no portal pressure gradient",
   "vignette": "A 73-year-old man with severe TR has ascites, leg edema and an elevated JVP. Screening EGD shows no varices.",
   "line": "Collaterals need a portal pressure gradient, and in heart failure portal and systemic venous pressures are both high, so the PPG is {ppg} and varices are rare.",
   "notes": "Portosystemic collaterals open only where portal pressure exceeds systemic venous pressure. In right heart failure and constrictive pericarditis systemic venous pressure is as high as portal pressure, so there is no gradient to drive collateral flow. In Budd–Chiari syndrome the resistance lies between the liver and the heart: portal pressure is high, while the systemic veins that receive collateral flow (the azygos, the right atrium) stay at normal pressure, so a gradient forms and varices develop.",
   "ask": [
    "Why do varices form in Budd–Chiari syndrome but rarely in heart failure?",
    "In Budd–Chiari the resistance lies between the liver and the heart, so the systemic veins that receive collateral flow (the azygos, the right atrium) stay at normal pressure and a gradient forms; in heart failure their pressure is high too."
   ]
  },
  {
   "id": "relation",
   "preset": "cirr-decomp",
   "cam": [
    540,
    -170,
    980,
    360
   ],
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "xCuts": [
     10
    ],
    "cuts": "ticks",
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.3,
    "to": 1,
    "step": 0.05,
    "days": 365,
    "lines": [
     "varix",
     "wall"
    ],
    "dots": [
     {
      "slide": "collat",
      "name": "CSPH"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Varices grow once the HVPG exceeds 10 mmHg",
   "line": "At an HVPG <10 mmHg the esophageal veins keep a normal caliber. Above it, varix size and wall stress climb together. In decompensated cirrhosis, at {hvpg}, the varix is {varix}.",
   "notes": "Each point is the model's cirrhosis settled for a year, the varix diameter and its wall stress (as a fraction of the rupture stress) read against the HVPG. Collaterals form once the gradient reaches about 10 mmHg (AASLD 2024 Fig. 2), and the varix then widens with it. The wall stress rises faster than the size, because by Laplace's law it grows with the transmural pressure and the radius together (AASLD 2024 p. 1193). Red wale marks appear from about 70% of the rupture stress. On the left scale the amber 2.5 mm is where the model's varix rises above the vein's own caliber, and the red 5 mm is the cut-off between a small and a large varix. The ring is decompensated cirrhosis; the point is CSPH, the first slide's patient. (AASLD 2024 Fig. 2, p. 1193.) One model patient per point; real patients vary far more.",
   "ask": [
    "Why does the wall stress climb faster than the varix diameter?",
    "Wall stress is proportional to transmural pressure × radius, so the two rising together multiply."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "varix"
   ],
   "asc": false,
   "note": "Bleeding risk",
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "note": "None",
     "ref": true
    },
    {
     "preset": "cirr-comp",
     "site": "sin",
     "kicker": "Sinusoidal",
     "title": "Compensated, no CSPH",
     "note": "None yet: no varices"
    },
    {
     "id": "collat",
     "kicker": "Sinusoidal",
     "title": "Compensated, CSPH",
     "note": "Rising: small varices can grow"
    },
    {
     "id": "burst",
     "kicker": "Sinusoidal",
     "title": "Large varices",
     "note": "Highest: large varices"
    }
   ],
   "kicker": "Summary",
   "title": "Gradient, varix size and bleeding risk",
   "line": "Varices appear with CSPH and grow as the gradient climbs, and their size largely determines the risk of a first bleed.",
   "notes": "Read from top to bottom, the gradient and the varix grow together. Varices are a sign of clinically significant portal hypertension, so none are expected before it, small varices appear with it, and large varices follow as the gradient climbs. Large varices carry the highest risk of a first bleed: in the natural-history studies AASLD 2024 quotes, about 15% of large varices bled within a year. Red wale marks and a higher Child–Pugh class raise the risk further.",
   "ask": [
    "Which varices count as high risk?",
    "Medium or large varices, and varices of any size with red wale marks or in a patient with Child–Pugh C cirrhosis."
   ]
  }
 ],
 "topic": "complications",
 "short": "Collaterals and varices",
 "head": "Varices"
};
