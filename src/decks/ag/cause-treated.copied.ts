// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const CAUSE_TREATED_DATA: CopiedDeck = {
 "id": "cause-treated",
 "level": "advanced",
 "title": "Treating the cause",
 "minutes": 10,
 "summary": "Four patients whose cause is treated: hepatitis C cured early, hepatitis C cured with CSPH that persists, MASH cirrhosis with weight loss, and alcohol-associated cirrhosis after abstinence. After a cure, the HVPG off carvedilol shows whether CSPH has resolved.",
 "objectives": [
  "Explain why treating the cause lowers portal pressure over months to years",
  "After a cure, the HVPG off carvedilol, not stiffness, shows whether CSPH persists",
  "Interpret LSM in MASLD with obesity, and the effect of weight loss on it"
 ],
 "checks": [
  [
   "After hepatitis C is cured in a patient who never decompensated, what shows that CSPH has resolved?",
   "An HVPG {fact:hvpg.lt-10-mmhg} measured off carvedilol. Baveno VIII gives no non-invasive rule after cure here: its LSM and SSM cut-offs are written " +
    "for recompensated patients. Sources: Baveno VIII 7.19."
  ],
  [
   "Does a cure always remove CSPH?",
   "No: when the HVPG starts high, CSPH often persists, and the beta-blocker is continued."
  ],
  [
   "Why does the {fact:stiffness.cutoff-25-kpa} rule-in not apply at a BMI ≥30?",
   "A high LSM often overestimates portal pressure in obesity, so ANTICIPATE-NASH, which adds the BMI, is used instead."
  ],
  [
   "Two years after hepatitis C cure, his LSM has fallen from {lsm@before} to {lsm@year2} and his platelets have risen to {plt@year2}. " +
    "He never decompensated. Has CSPH resolved, and what continues?",
   "Stiffness cannot say: Baveno VIII gives no non-invasive rule after cure in a patient who never decompensated (its cut-offs are for recompensated " +
    "patients), so the HVPG off carvedilol decides. HCC surveillance {fact:surveillance.every-6-months} continues in anyone who had cirrhosis. Sources: " +
    "Baveno VIII 7.19."
  ]
 ],
 "sections": [
  [
   "Hepatitis C cured",
   [
    "Hepatitis C cured"
   ]
  ],
  [
   "A higher start",
   [
    "A higher start"
   ]
  ],
  [
   "MASLD",
   [
    "MASLD"
   ]
  ],
  [
   "Alcohol stopped",
   [
    "Alcohol stopped"
   ]
  ]
 ],
 "topic": "more",
 "short": "Treating the cause",
 "head": "Treating the cause",
 "slides": [
  {
   "id": "before",
   "preset": "csph",
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt",
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "Why start carvedilol before the virus is cured?",
   "vignette": "A 52-year-old man with hepatitis C cirrhosis, diagnosed at blood donation, starts sofosbuvir-velpatasvir. He feels well and has never had ascites or bleeding.",
   "line": "His liver stiffness (LSM) of {lsm} is below the {fact:lsm.below-25-kpa} that rules CSPH in by stiffness alone; with platelets of {plt}, CSPH is likely " +
    "but not ruled in. ANTICIPATE can still rule CSPH in, and the HVPG of {hvpg} supports it, so carvedilol starts with the antivirals.",
   "notes": "Curing hepatitis C does not lower the portal pressure at once. In the indeterminate zone between 15 and 25 kPa, Baveno VIII calls CSPH present when a " +
    "validated model such as ANTICIPATE, which is built on the LSM and platelet count, puts its probability at {fact:anticipate.ormore-75-pct} or more. " +
    "Note: in the model the patient is off carvedilol, so the changes that follow come from treating the cause alone.",
   "ask": [
    "Why start carvedilol now, if the virus will soon be cured?",
    "The portal pressure falls only slowly after cure, and carvedilol lowers the risk of decompensation in the meantime."
   ]
  },
  {
   "id": "year1",
   "lens": "since",
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.45
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Cure",
    "to": "One year later"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "varix"
    ],
    "title": "HVPG and varix size over the year"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix",
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "delta": "before",
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "A year after cure: how far have the pressure and the LSM fallen?",
   "line": "The LSM is {lsm}, the platelet count has risen to {plt} and the HVPG has fallen to {hvpg}.",
   "notes": "After cure, hepatic inflammation resolves first, so the LSM falls faster than fibrosis regresses, and an early fall overstates fibrosis regression. " +
    "The HVPG falls more slowly and less completely, and in some patients with CSPH before treatment it stays {fact:pressure.ge-10-mmhg}. In this " +
    "illustration the HVPG falls at the pace of the LSM, faster than in patients: in the largest prospective series, 226 patients with CSPH before " +
    "treatment, CSPH persisted in 78% of them 24 weeks after cure (Lens and colleagues, Gastroenterology 2017). In a Vienna cohort of 41 patients with a " +
    "baseline HVPG of {fact:hvpg.ormore-10-mmhg} or more, 24% had fallen below 10 at follow-up (Mandorfer and colleagues, J Hepatol 2016). Whether " +
    "carvedilol can be stopped once CSPH resolves is not established. Sources: PMID 28734831; PMID 27242316.",
   "ask": [
    "The LSM falls quickly in the first year after cure. Has the fibrosis regressed as quickly?",
    "No: much of the early fall reflects resolving inflammation, so the LSM overstates the regression."
   ]
  },
  {
   "id": "year2",
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.45,
     0.43
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "One year",
    "to": "Two years after cure"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "ssm"
    ],
    "keepTiles": true,
    "title": "HVPG and spleen stiffness over the year"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ssm",
    "lsm",
    "plt"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "before",
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "Two years after cure: has CSPH resolved?",
   "line": "His HVPG, measured off carvedilol, is {hvpg} ({fact:hvpg.lt-10-mmhg|pill}): CSPH has resolved, though the HVPG is not normal. He never decompensated, so Baveno VIII gives no stiffness rule after cure: his LSM of {lsm} and platelets of {plt} do not decide it.",
   "notes": "After treating the cause, Baveno VIII advises reassessing CSPH. Its rules for showing that CSPH has resolved, an HVPG {fact:hvpg.lt-10-mmhg} off the " +
    "drug or an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness (SSM) {fact:ssm.lt-25-kpa}, are written for recompensated " +
    "patients. Outside recompensation those statements have no counterpart, so the pressure itself, measured off carvedilol, is the test. His HVPG stays " +
    "above the normal 5 because the pressure falls slowly and seldom reaches normal within two years. A fall in liver stiffness alone does not show that " +
    "CSPH has resolved, because stiffness also falls as inflammation subsides; the HVPG off carvedilol is the evidence that decides. HCC surveillance " +
    "{fact:surveillance.every-6-months} continues, because cirrhosis was present before the cure. If a new cause of liver injury appears, repeat the " +
    "LSM and platelet count. He belongs to the minority: in the studies cited earlier most patients with CSPH before cure still had it afterward, so the " +
    "next patient, who starts higher, shows the more usual course. Sources: Baveno VIII 3.14b, 7.16, 7.19.",
   "ask": [
    "Does he still need HCC surveillance?",
    "Yes, {fact:surveillance.every-6-months}: cirrhosis was present before the cure, and the HCC risk remains."
   ]
  },
  {
   "id": "year2-lobule",
   "cam": "lobule",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "before",
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "Two years after cure: what has changed inside the lobule?",
   "line": "Inside the lobule the fibrous septa have thinned since before cure, and the HVPG has fallen to {hvpg}. Cirrhosis was present before the cure, so HCC surveillance continues.",
   "notes": "After cure of hepatitis C, inflammation resolves first and fibrosis regresses slowly and incompletely, so a liver that was cirrhotic before treatment is not read as normal. The HVPG falls more slowly and less completely than the LSM, and in some patients with CSPH before treatment it stays {fact:pressure.ge-10-mmhg}. The surveillance interval is {fact:surveillance.intervalis-6-months}.",
   "ask": [
    "Fibrosis has thinned two years after cure. Is HCC surveillance still needed?",
    "Yes, {fact:surveillance.every-6-months}: cirrhosis was present before the cure, and the HCC risk remains."
   ],
   "compare": [
    {
     "label": "Two years after",
     "short": "After",
     "own": true
    },
    {
     "label": "Before the cure",
     "short": "Before",
     "preset": "csph",
     "line": "Before the cure the fibrous septa are wide, and the HVPG is {hvpg}. Cirrhosis is present, so HCC surveillance applies."
    }
   ]
  },
  {
   "id": "year2-plane",
   "cam": "liver",
   "tool": {
    "kind": "plane",
    "plane": "csph",
    "trail": [
     {
      "slide": "before",
      "name": "Before cure"
     },
     {
      "slide": "year1",
      "name": "1 year"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ssm"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "before",
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "Where does his trail end on the CSPH plane?",
   "line": "The trail runs from before the cure, through one year, to two years after it. It never reaches the No CSPH zone, though his HVPG is {fact:hvpg.lt-10-mmhg}.",
   "notes": "This is the same man as before. The zones of the LSM and platelet plane are the rules for untreated disease (LSM {fact:lsm.ruleout} with platelets " +
    "{fact:lsm.ruleout.platelets} rules CSPH out), and his stiffness and platelets still lie in its indeterminate zone.",
   "ask": [
    "What does the trail across the plane show?",
    "Stiffness and platelets improve but stay in the indeterminate zone; only the HVPG, {fact:hvpg.lt-10-mmhg}, shows that CSPH has resolved."
   ]
  },
  {
   "id": "path-stopcarv",
   "cam": "liver",
   "tool": {
    "kind": "path",
    "of": "stopcarv",
    "short": "Stopping carvedilol",
    "patient": {
     "hv": "low"
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Hepatitis C cured",
   "site": "sin",
   "title": "With CSPH resolved, can carvedilol be stopped?",
   "line": "His HVPG, measured off carvedilol, is {hvpg} ({fact:hvpg.lt-10-mmhg|pill}): CSPH has resolved, though the HVPG is not normal, so carvedilol may be stopped. HCC surveillance continues.",
   "notes": "After etiologic treatment CSPH can persist and should be reassessed. The statements on showing that CSPH has resolved and on stopping carvedilol (a " +
    "weak recommendation) are written for recompensated patients. He never decompensated, and Baveno VIII gives no non-invasive rule after cure in that " +
    "case: its stiffness cut-offs do not apply to him, and the older post-cure rule, an LSM cut-off with platelets, is not Baveno VIII's. So the HVPG " +
    "measured off carvedilol decides, and only the HVPG branch of the criteria applies. Varices and collaterals may persist after CSPH has resolved, so " +
    "they are no reason to keep the drug. The model shows him off carvedilol throughout. Sources: Baveno VIII 3.14b, 7.15 to 7.19.",
   "ask": [
    "His LSM is {lsm} and his SSM {ssm}. Can carvedilol be stopped?",
    "Stiffness cannot decide it: he never decompensated, and Baveno VIII gives no non-invasive rule after cure in that case (its LSM and SSM cut-offs are " +
    "for recompensated patients). Measure the HVPG off carvedilol; {fact:hvpg.lt-10-mmhg} shows CSPH has resolved. Sources: Baveno VIII 7.19."
   ]
  },
  {
   "id": "high",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.75
   },
   "days": 365,
   "cam": "liver",
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "hvpg"
   ],
   "tiles": [
    "hvpg",
    "varix",
    "asc"
   ],
   "kicker": "A higher start",
   "site": "sin",
   "title": "A higher HVPG before cure: what starts with the antivirals?",
   "vignette": "A 58-year-old woman with hepatitis C cirrhosis from a transfusion in 1987 starts sofosbuvir-velpatasvir. EGD shows large varices, and ultrasound shows a trace of ascites.",
   "caseQ": "What starts with her antivirals, and why?",
   "line": "With an HVPG of {hvpg}, large varices and a trace of ascites on ultrasound, she starts carvedilol with the antivirals, for her CSPH and her large varices.",
   "notes": "Ascites seen only on ultrasound does not count as decompensation, so she is still compensated, with CSPH and high-risk varices. Carvedilol treats both: it lowers the risk of a first variceal bleed and of decompensation. The higher the HVPG before cure, the more likely CSPH is to persist after it. In the model she is off carvedilol, so the changes that follow come from treating the cause alone.",
   "ask": [
    "Ascites seen only on ultrasound: is she decompensated?",
    "No: only clinically evident ascites marks decompensation, though even ascites seen only on ultrasound carries a worse prognosis."
   ]
  },
  {
   "id": "high2",
   "days": 730,
   "ramp": {
    "cirrhosis": [
     0.75,
     0.57
    ]
   },
   "lapse": {
    "seconds": 10,
    "from": "Cure",
    "to": "Two years later"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "ssm"
    ],
    "keepTiles": true,
    "title": "HVPG and spleen stiffness over two years"
   },
   "data": "tiles",
   "key": [
    "hvpg"
   ],
   "tiles": [
    "hvpg",
    "ssm",
    "lsm"
   ],
   "delta": "high",
   "kicker": "A higher start",
   "site": "sin",
   "title": "Two years after cure: does her CSPH persist?",
   "line": "Her LSM of {lsm} is in the indeterminate zone and cannot decide alone. The HVPG is {hvpg} ({fact:csph.hvpg|pill}): CSPH persists and she continues carvedilol.",
   "notes": "When the HVPG starts well above {fact:hvpg.below-10-mmhg}, CSPH often persists after cure, and so does the risk of decompensation. HCC surveillance {fact:surveillance.every-6-months} continues.",
   "ask": [
    "Should she stop carvedilol now that the virus is gone?",
    "No: CSPH persists, so carvedilol is continued."
   ]
  },
  {
   "id": "high2-plane",
   "cam": "liver",
   "tool": {
    "kind": "plane",
    "plane": "csph",
    "trail": [
     {
      "slide": "high",
      "name": "Before cure"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ssm"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "high",
   "kicker": "A higher start",
   "site": "sin",
   "title": "Where does her trail end, and what is her HVPG?",
   "line": "The trail runs from before the cure to two years later and ends in the indeterminate zone, but her HVPG is still {hvpg} ({fact:hvpg.ormore-10-mmhg} or more), so carvedilol is continued.",
   "notes": "This is the same woman as before, plotted on the LSM and platelet plane of the CSPH criteria. That plane describes untreated disease and her trail " +
    "ends in its indeterminate zone, so stiffness and platelets cannot settle whether CSPH persists; her HVPG does.",
   "ask": [
    "What does the trail across the plane show for her?",
    "The trail ends in the indeterminate zone, but the HVPG stays at {fact:hvpg.ormore-10-mmhg} or more, so CSPH persists."
   ]
  },
  {
   "id": "masld",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.45
   },
   "relax": 365,
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.45,
     0.35
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Weight loss starts",
    "to": "One year later"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "wt",
     "lsm"
    ],
    "given": {
     "wt": 12
    },
    "title": "Body weight and LSM over the year"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "kicker": "MASLD",
   "site": "sin",
   "title": "Does a 12% weight loss lower her LSM?",
   "vignette": "A 54-year-old woman with MASH cirrhosis and a BMI of 34 has an LSM of 15.3 kPa by VCTE. Her platelets are 134K, and she has never had ascites or bleeding.",
   "line": "A 12% weight loss over a year lowers her LSM from the indeterminate zone to {lsm} and raises her platelets to {plt}, which now rules CSPH out.",
   "notes": "At a BMI ≥30 an LSM {fact:lsm.rulein} no longer rules CSPH in, because it often overestimates portal pressure in obesity. Baveno VIII then uses " +
    "ANTICIPATE-NASH, which adds the BMI, and calls CSPH present at a probability of {fact:anticipate.ormore-75-pct} or more. In MASLD-related cACLD, " +
    "Baveno VIII links a weight loss of {fact:weightloss.ge-10-pct} with a fall in LSM of {fact:lsmfall.ge-30-pct}. A confirmed change of " +
    "{fact:share.ge-30-pct} goes with a meaningful change in the risk of liver-related events, particularly when the LSM crosses {fact:lsm.crosses-15-kpa}. " +
    "Diet and exercise come first; GLP-1-based therapies can be used for their approved indications, obesity included, and bariatric surgery suits selected " +
    "patients without CSPH, and patients with CSPH only at expert centers. The rule-out thresholds, an LSM {fact:lsm.ruleout} with platelets " +
    "{fact:lsm.ruleout.platelets}, hold whatever the etiology. Note: the model has no steatosis or body weight. On the chart, body weight falls from " +
    "100% to 88%, spread evenly over the year with fibrosis regressing in step, and the LSM line comes from the model. Sources: Baveno VIII 2.9, 2.13.",
   "ask": [
    "How much weight loss changes the LSM meaningfully?",
    "{fact:weightloss.ge-10-pct} of body weight, which goes with a fall in LSM of {fact:lsmfall.ge-30-pct}."
   ]
  },
  {
   "id": "alcohol",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.7
   },
   "relax": 365,
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.7,
     0.55
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Last drink",
    "to": "One year abstinent"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "lsm"
    ],
    "keepTiles": true,
    "title": "HVPG and LSM over the year"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Alcohol stopped",
   "site": "sin",
   "title": "What does a year of abstinence do to the HVPG?",
   "vignette": "A 49-year-old man with alcohol-associated cirrhosis and CSPH, Child–Pugh A 6, stops drinking after his first clinic visit. He has large esophageal varices and no ascites.",
   "line": "After a year of abstinence, his HVPG has fallen to {hvpg} and his LSM to {lsm}. A relapse to drinking would raise the HVPG again.",
   "notes": "Abstinence is the etiologic treatment in alcohol-associated cirrhosis, and the HVPG falls within months of the last drink, more in those who stop completely than in those who cut down. Much of the early fall in LSM reflects resolving inflammation, so the LSM is best interpreted after some months of abstinence. Support to maintain abstinence is part of the treatment; the choice of counseling and pharmacotherapy rests with an addiction specialist, because neither guideline cited here names a drug. Carvedilol is continued while CSPH persists, and HCC surveillance {fact:surveillance.every-6-months} continues for life. In the model fibrosis regresses evenly over the year, with no relapses.",
   "ask": [
    "How soon after stopping alcohol does the portal pressure fall?",
    "Within months, more with complete abstinence; a relapse raises it."
   ]
  },
  {
   "id": "allpatients",
   "cam": "fit",
   "visual": "allpatients",
   "cohort": [
    {
     "name": "Hepatitis C",
     "c": "s1",
     "slides": [
      "before",
      "year1",
      "year2"
     ]
    },
    {
     "name": "Higher start",
     "c": "s2",
     "slides": [
      "high",
      "high2"
     ]
    },
    {
     "name": "MASLD",
     "c": "s3",
     "slides": [
      "masld"
     ],
     "pace": true,
     "clear": "Ruled out"
    },
    {
     "name": "Alcohol",
     "c": "s7",
     "slides": [
      "alcohol"
     ],
     "pace": true
    }
   ],
   "kicker": "Summary",
   "title": "Which patients still have CSPH, and why?",
   "line": "Two years on, the woman who started at {hvpg@high} is still {fact:csph.hvpg|pill}. The man with alcohol-associated cirrhosis, one year in, sits at {hvpg@alcohol}, on the line.",
   "chartFoot": [
    "* Dotted: the second year, projected by the model at the first year’s rate; no slide shows it.",
    "LSM is liver stiffness in kPa, Plt platelets in K/µL. All four are off carvedilol."
   ],
   "notes": "The graph shows the HVPG of the four patients over two years against the CSPH line. The 1 and 2 year values stand on the lines, and the key gives the " +
    "HVPG, the LSM and the platelet count before treatment, at 1 year and at 2 years, the patient with the highest pressure first. The hepatitis C patients " +
    "are the ones described above. The MASLD and alcohol patients were followed for one year above; their second year assumes fibrosis regressing at the " +
    "same pace as in the first. Patients vary far more than this illustration does, and the pressure can stop falling. The patient who starts highest " +
    "continues carvedilol.",
   "ask": [
    "Which patients still have CSPH, and why?",
    "The woman who started highest: cure lowered her HVPG, but not far enough to end CSPH. The man with alcohol-associated cirrhosis sits on the CSPH line after a year of abstinence."
   ]
  },
  {
   "id": "relation",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.75
   },
   "relax": 365,
   "days": 730,
   "ramp": {
    "cirrhosis": [
     0.75,
     0.57
    ]
   },
   "cam": "liver",
   "tool": {
    "kind": "curve",
    "x": "lsm",
    "xCuts": [
     10
    ],
    "cuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.3,
    "to": 0.85,
    "step": 0.05,
    "days": 365,
    "lines": [
     "hvpg",
     "plt"
    ],
    "dots": [
     {
      "slide": "before",
      "name": "First patient",
      "on": [
       0
      ],
      "walk": "first"
     },
     {
      "slide": "year1",
      "on": [
       0
      ],
      "walk": "first"
     },
     {
      "slide": "year2",
      "name": "CSPH gone",
      "on": [
       0
      ],
      "walk": "first"
     },
     {
      "slide": "high",
      "name": "Higher start",
      "on": [
       0
      ],
      "walk": "second"
     },
     {
      "slide": "high2",
      "name": "CSPH persists",
      "on": [
       0
      ],
      "walk": "second"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Why can CSPH persist after cure?",
   "line": "Cure took the first patient from {hvpg@before} to {hvpg@year2} ({fact:hvpg.lt-10-mmhg|pill}). The second starts at {hvpg@high} and is at {hvpg} two years on, still {fact:csph.hvpg|pill}.",
   "notes": "The graph relates the LSM (horizontal axis) to the HVPG and the platelet count (vertical axis) for one liver at degrees of fibrosis from " +
    "mild to severe cirrhosis, each point at steady state after a year. Curing the cause moves a patient down this line, not off it. Both patients are " +
    "cured of hepatitis C, but in this illustration the second patient's fibrosis regresses less over the two years; the first ends below the line but not " +
    "normal. In a recompensated patient Baveno VIII counts CSPH as resolved, for the decision to stop carvedilol, at an HVPG {fact:hvpg.lt-10-mmhg}, an LSM " +
    "{fact:lsm.lt-10-kpa}, or an LSM {fact:lsm.lt-15-kpa} with an SSM {fact:ssm.lt-25-kpa}: the dashed lines mark 10 on both axes. These two never " +
    "decompensated, so Baveno VIII gives them no non-invasive rule after cure, and the HVPG off carvedilol decides. Removing the cause lowers the HVPG in " +
    "most patients, and how far it must fall to prevent decompensation is not yet established (earlier Baveno consensus, which Baveno VIII keeps). Each " +
    "point is the same liver at one degree of fibrosis, not a patient; real recoveries vary far more. The MASLD patient is left off: at a BMI ≥30 the LSM " +
    "overestimates portal pressure, so the line does not describe her. Sources: Baveno VIII 1.16, 7.16, 7.19, Fig. 2.",
   "ask": [
    "Both patients were cured of hepatitis C. Why has CSPH resolved in the man but not in the woman?",
    "She started higher, and the pressure falls only part of the way in two years, so she stays above the CSPH line; he started lower and fell below it."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "lsm",
    "plt"
   ],
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "id": "before",
     "kicker": "Hepatitis C",
     "title": "Before cure"
    },
    {
     "id": "year1",
     "kicker": "Hepatitis C",
     "title": "One year after cure",
     "vs": "before"
    },
    {
     "id": "year2",
     "kicker": "Hepatitis C",
     "title": "Two years after cure",
     "vs": "before"
    },
    {
     "id": "high",
     "kicker": "Higher start",
     "title": "Before cure",
     "ref": true
    },
    {
     "id": "high2",
     "kicker": "Higher start",
     "title": "Two years after cure",
     "vs": "high"
    },
    {
     "preset": "cirr-comp",
     "params": {
      "cirrhosis": 0.45
     },
     "relax": 365,
     "key": "masld0",
     "kicker": "MASLD",
     "title": "Before weight loss",
     "ref": true
    },
    {
     "id": "masld",
     "kicker": "MASLD",
     "title": "After 12% weight loss",
     "vs": "masld0"
    },
    {
     "preset": "csph",
     "params": {
      "cirrhosis": 0.7
     },
     "relax": 365,
     "key": "alc0",
     "kicker": "Alcohol",
     "title": "Still drinking",
     "ref": true
    },
    {
     "id": "alcohol",
     "kicker": "Alcohol",
     "title": "A year abstinent",
     "vs": "alc0"
    }
   ],
   "kicker": "Summary",
   "title": "How far the pressure falls depends on where it started",
   "line": "Treating the cause lowers the HVPG in most patients, but CSPH can persist when it starts high.",
   "notes": "Curing hepatitis C, suppressing hepatitis B, stopping alcohol or losing weight is the most effective long-term treatment of portal hypertension, but " +
    "the pressure falls over years rather than weeks. Patients whose CSPH persists keep their beta-blocker. HCC surveillance continues after any cure in a " +
    "patient who had cirrhosis. Hepatitis B behaves like hepatitis C here: entecavir or tenofovir, taken long term, suppresses the virus, and the LSM and " +
    "the HVPG fall over years; the HCC risk falls but does not disappear.",
   "ask": [
    "After cure, who still needs carvedilol?",
    "Anyone in whom CSPH persists, shown by the HVPG measured off the drug. For a patient who never decompensated, no stiffness or platelet rule decides it after cure (Baveno VIII gives none)."
   ]
  }
 ]
};
export const CAUSE_TREATED: CopiedDeck = expandFactsIn(CAUSE_TREATED_DATA);
