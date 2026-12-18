// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "varices" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const VARICES_DATA: CopiedDeck = {
 "id": "varices",
 "level": "core",
 "title": "Collaterals and varices",
 "minutes": 13,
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
    "Right heart failure (Rt HF)"
   ]
  ]
 ],
 "summary": "Six months of progression, then the esophageal varices, what makes one bleed, the prophylaxis in outline, carvedilol at CSPH, and the other collateral " +
  "routes. Ends with why heart failure rarely causes varices.",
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
   "Varices rarely bleed at an HVPG {fact:hvpg.lt-12-mmhg}; above it the risk rises with the gradient, varix size and red wale marks."
  ],
  [
   "Why are varices rare in heart failure?",
   "Portal and systemic venous pressures are both high, so the PPG stays low and there is no gradient to drive collateral flow."
  ],
  [
   "On carvedilol the HVPG falls from {hvpg@collat} to {hvpg@predesci}. Is the bleeding risk gone?",
   "Much lower, not gone: the fall meets the response rule, {fact:nsbb.response}, but varices can still bleed at {fact:psg.target}, so the carvedilol is continued."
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
   "vignette": "A 59-year-old man with alcohol-associated cirrhosis continues to drink. His platelet count is {plt}, and upper endoscopy (EGD) shows small esophageal varices.",
   "line": "Collaterals open at the gastroesophageal junction, the umbilicus, the rectum and the retroperitoneum, some by recanalization of existing channels and some by neoangiogenesis.",
   "notes": "The main routes are the left gastric and short gastric veins, which drain to the azygos vein at the gastroesophageal junction; the paraumbilical "
     + "veins; the superior rectal vein to the middle and inferior rectal veins; and the retroperitoneal veins of Retzius, with splenorenal and gastrorenal "
     + "shunts as well. The portal pressure gradient drives their formation. Even large collaterals do not relieve portal hypertension, because splanchnic "
     + "inflow rises to fill them. On the flow view, vessels that carry little blood in health fill as the collaterals open.",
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
    "title": "HVPG and varix over six months"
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
   "notes": "The time-lapse compresses years of disease progression into six months; in patients about 1 in 10 small varices become large each year. Collateral "
     + "flow increases with the gradient; by the end about two thirds of portal flow is shunted. Congestive splenomegaly sequesters platelets (hypersplenism): "
     + "thrombocytopenia with a high liver stiffness measurement (LSM) suggests CSPH. Under Baveno VIII's endoscopy-sparing rule, screening endoscopy can be "
     + "avoided when LSM is {fact:lsm.lt-20-kpa} and the platelet count is {fact:lsm.ruleout.platelets}.",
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
   "notes": "Gastroesophageal varices are the collaterals that matter most, because they bleed. The varices are veins in the wall of the lower esophagus. Both "
     + "venous layers enlarge: the palisade veins in the lamina propria, which are seen at endoscopy, and the submucosal veins beneath them. The left gastric "
     + "vein is also called the coronary vein. At endoscopy small varices are {fact:varix.small} and large ones {fact:varix.large}; red wale marks are areas "
     + "of wall thinning. About half of patients have varices when cirrhosis is diagnosed. On the flow view, the varices and the azygos vein carry flow they "
     + "barely carry in health.",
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
   "title": "Fundal varices are not managed like esophageal ones",
   "line": "Gastric varices continue the esophageal ones down the lesser curve (GOV1) or reach the fundus (GOV2 and IGV1); IGV2 lie elsewhere in the stomach. "
     + "Fundal varices drain through a gastrorenal shunt to the left renal vein.",
   "notes": "GOV1 are managed like esophageal varices. A bleeding fundal varix is treated with cyanoacrylate, then a TIPS, with or without embolization, as soon as "
     + "possible; balloon-occluded retrograde transvenous obliteration (BRTO) is an alternative when a TIPS is contraindicated. AASLD 2024 adds that fundal "
     + "varices bleed less often than esophageal ones but more severely. Sources: Baveno VIII 5.41.",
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
   "line": "Wall stress rises with transmural pressure and radius and falls with wall thickness: large, thin-walled varices rupture, rarely at an HVPG {fact:hvpg.lt-12-mmhg}.",
   "notes": "By Laplace's law, wall stress rises with the transmural pressure and the radius and falls as the wall thickens, so thin-walled varices carry the "
     + "highest stress. Red wale marks are thin areas of the wall, which is why they are documented at endoscopy alongside varix size. Large size, red wale "
     + "marks and poor hepatic function (Child–Pugh B or C) predict bleeding: about 5% of small varices and 15% of large ones bleed each year, and an acute "
     + "variceal bleed carries a 6-week mortality of about {fact:share.range-10-to-15-pct}. Large varices are treated with a nonselective beta-blocker (NSBB) "
     + "or endoscopic variceal ligation (EVL). Sources: AASLD 2024.",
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
   "question": "Two varices sit at the same HVPG. What else decides which one bleeds first?",
   "title": "Size, red wale marks and liver function predict a first bleed",
   "line": "Beyond the HVPG, a large varix, red wale marks (red streaks that show a thin wall) and Child–Pugh B or C each raise the risk of a first bleed.",
   "notes": "Wall stress depends on wall thickness and also on size and pressure, so of two varices of the same size and pressure one can rupture and the other " +
   "not. At endoscopy the red wale marks run lengthwise along the varix, where its wall is thinnest, so they identify the varix with the thinner wall. A " +
   "large varix with these marks is shown. Child–Pugh B or C " +
    "adds poor hemostasis and a higher portal pressure. How each sign is graded at endoscopy is taught in the {talk:endoscopy} talk.",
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
   "line": "For large varices, or small ones with red wale marks or Child–Pugh C, carvedilol or another NSBB prevents the first bleed. Band ligation is used when "
     + "an NSBB is contraindicated or not tolerated.",
   "notes": "Baveno VIII moved the target from the varix to CSPH: an NSBB, carvedilol preferred, is recommended in compensated cirrhosis with CSPH to prevent " +
   "decompensation and improve survival, and a patient on one needs no screening endoscopy. Banding is kept for large esophageal (OV) and GOV1 varices in " +
   "the patient who cannot take an NSBB, and it does nothing to prevent ascites or the other non-bleeding decompensations. With ascites and varices, " +
   "carvedilol still prevents the first bleed, and it is reduced or stopped when the systolic pressure stays {fact:carvedilol.hold.sbp} or the mean " +
   "arterial pressure is {fact:carvedilol.hold.map}, or with HRS-AKI. Two trials compared carvedilol with banding (Tripathi, Hepatology 2009; Shah, J " +
   "Hepatol 2014): the first found fewer first bleeds on carvedilol, and the second found no difference but was too small to tell. Neither found banding " +
   "better, and only carvedilol lowers the portal pressure " +
    "behind the varix, which is why it comes first. Who gets it, and when, is taught on one patient in the {talk:carvedilol} talk. Sources: Baveno VIII 3.15, 3.18, 3.19, 4.4, 4.6; AASLD 2024.",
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
   "title": "After a bleed, an NSBB with band ligation prevents rebleeding",
   "line": "Now a patient with decompensated cirrhosis who has bled: the first-line treatment is an NSBB with band ligation, repeated until the varices are gone. "
     + "A TIPS has two indications: a rebleed despite both (rescue), or a high-risk bleed at presentation, when a preemptive TIPS within "
     + "{fact:tips.window.max}, ideally 24, is advised (Baveno VIII 4.8, 5.31).",
   "notes": "Preventing rebleeding after a variceal bleed is secondary prophylaxis. Carvedilol is preferred over other NSBBs, whether or not one was taken before " +
   "the bleed. If only one of the two treatments, the NSBB or banding, is tolerated, that one is continued alone. A rebleed despite both is an indication " +
   "for a TIPS. When a high-risk " +
    "patient misses the preemptive window, a TIPS {fact:tips.within-2-weeks} for Child–Pugh C 10 to 13, or {fact:tips.within-1-week} for " +
    "Child–Pugh B with active bleeding, may still help. The first days of the bleed are taught in the {talk:variceal-bleed} talk, and what follows " +
    "it in the {talk:next-bleed} talk. Sources: Baveno VIII 4.8, 4.9, 4.13, 5.32; AASLD 2024.",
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
    "pressure": true,
    "at": "collat",
    "facts": {
     "decompensated": false
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "map"
   ],
   "key": [
    "hvpgFall"
   ],
   "hvpgResp": "collat",
   "delta": "collat",
   "kicker": "Varices",
   "site": "sin",
   "title": "Carvedilol at CSPH prevents decompensation, not only bleeds",
   "line": "An NSBB treats CSPH itself, preventing decompensation, not only large varices. Carvedilol lowers the HVPG to {hvpg}; a response is {fact:nsbb.response}.",
   "notes": "Treating CSPH with an NSBB is the largest change in practice of the last decade. In PREDESCI, patients with compensated cirrhosis and CSPH (HVPG "
     + "{fact:csph.hvpg}) but no high-risk varices were given propranolol or carvedilol, or placebo: the beta-blocker lowered decompensation or death, mostly "
     + "by preventing ascites. Baveno VIII therefore recommends a nonselective beta-blocker, carvedilol preferred, for compensated cirrhosis with CSPH, and a "
     + "patient who takes one needs no screening endoscopy, because what it finds would not change treatment. Carvedilol is started at "
     + "{fact:carvedilol.dose-6p25-mgday} and increased to {fact:carvedilol.dose-12p5-mgday} if the systolic blood pressure stays {fact:pressure.gt-90-mmhg}. "
     + "Below the CSPH threshold an NSBB is not expected to give such benefit and is not used for it. The model shows the HVPG response; the fall in "
     + "decompensation is a trial result the model does not simulate. A beta-blocker does not shrink varices within days, so the varix is not shown here; in "
     + "the model it follows the pressure at once. Sources: Baveno VIII 3.15, 3.18.",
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
   "title": "Paraumbilical and rectal veins are portosystemic collaterals too",
   "line": "The paraumbilical vein, arising from the left portal vein, and the rectal veins carry portal flow around the liver to systemic veins.",
   "notes": "The paraumbilical veins run in the falciform ligament to the abdominal wall. When they enlarge, dilated veins radiating from the umbilicus form a "
     + "caput medusae, and a venous hum may be heard over them (Cruveilhier–Baumgarten). In portal hypertension flow runs away from the umbilicus, unlike the "
     + "cephalad flow of IVC obstruction. The superior rectal vein drains to the portal system and the middle and inferior rectal veins to the systemic "
     + "circulation, so rectal varices form where they meet. Hemorrhoids are vascular cushions and are no more common in portal hypertension. The "
     + "retroperitoneal veins of Retzius and spontaneous splenorenal shunts carry portal blood to the IVC and the renal veins. These collaterals rarely bleed, "
     + "but large ones divert portal flow, with its gut-derived ammonia, around the liver and raise the risk of hepatic encephalopathy (HE).",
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
     "line": "The block lies between the liver and the heart, so the portal pressure is high while the azygos and the right atrium stay at normal pressure: the PPG "
       + "is {ppg} and the varix measures {varix}."
    }
   ],
   "kicker": "Right heart failure (Rt HF)",
   "site": "cardiac",
   "title": "Varices are rare in heart failure: no portal pressure gradient",
   "vignette": "A 73-year-old man with severe TR has ascites, leg edema and an elevated JVP. Screening EGD shows no varices.",
   "caseQ": "His congested liver raises the portal pressure. Why are there no varices?",
   "line": "Collaterals need a portal pressure gradient, and in heart failure portal and systemic venous pressures are both high, so the PPG is {ppg} and varices are rare.",
   "notes": "Constrictive pericarditis, which is rare, removes the gradient in the same way as heart failure. In Budd–Chiari syndrome the resistance lies between "
     + "the liver and the heart, so portal pressure is high while the systemic veins that receive collateral flow (the azygos vein and the right atrium) stay "
     + "at normal pressure; a gradient forms and varices develop.",
   "ask": [
    "Why do varices form in Budd–Chiari syndrome but rarely in heart failure?",
    "In Budd–Chiari the resistance lies between the liver and the heart, so the systemic veins that receive collateral flow (the azygos, the right atrium) "
      + "stay at normal pressure and a gradient forms; in heart failure their pressure is high too."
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
   "title": "Varices grow once the HVPG exceeds {fact:hvpg.below-10-mmhg}",
   "line": "At an HVPG {fact:hvpg.lt-10-mmhg} the esophageal veins keep a normal caliber. Above it, varix size and wall stress climb together. In decompensated "
     + "cirrhosis, at {hvpg}, the varix is {varix}.",
   "notes": "Each point is the same liver at a different degree of cirrhosis, each settled for a year, with its varix diameter and its wall stress (as a fraction "
     + "of the rupture stress) read against the HVPG. The wall stress rises faster than the size, because by Laplace's law it grows with the transmural "
     + "pressure and the radius together. Red wale marks appear from about 70% of the rupture stress. On the left scale, the amber {fact:varix.none} marks "
     + "where the varix rises above the vein's own caliber, and the red 5 mm marks the cut-off between a small and a large varix. The ring marks decompensated "
     + "cirrhosis, and the point marks CSPH, the patient described first. Real patients vary far more than this single liver does. Sources: AASLD 2024 Fig. 2, "
     + "p. 1193.",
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
   "notes": "No varices are expected before CSPH, and the first ones are small. In natural-history studies, about 15% of large varices bled within a year. Red wale "
     + "marks and a higher Child–Pugh class raise the risk further. Sources: AASLD 2024.",
   "ask": [
    "Which varices count as high risk?",
    "Large varices, and varices of any size with red wale marks or in a patient with Child–Pugh C cirrhosis."
   ]
  }
 ],
 "topic": "complications",
 "short": "Collaterals and varices",
 "head": "Varices"
};
export const VARICES: CopiedDeck = expandFactsIn(VARICES_DATA);
