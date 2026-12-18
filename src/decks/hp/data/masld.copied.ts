// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "masld",
 "level": "advanced",
 "title": "MASLD and portal hypertension",
 "minutes": 9,
 "sections": [
  [
   "The two gradients",
   [
    "The two gradients"
   ]
  ],
  [
   "Liver stiffness and weight",
   [
    "Liver stiffness and weight"
   ]
  ],
  [
   "Drugs and alcohol",
   [
    "Drugs and alcohol"
   ]
  ]
 ],
 "objectives": [
  "Explain why the HVPG can underestimate the PPG in MASLD with obesity, and why {fact:gradient.ge-10-mmhg} still counts",
  "Use ANTICIPATE-NASH instead of the {fact:stiffness.cutoff-25-kpa} rule at a BMI ≥30",
  "State which drugs are safe in MASLD cirrhosis, and what a falling LSM after weight loss means"
 ],
 "summary": "MASLD cirrhosis with obesity: what to measure when the HVPG underestimates the portal pressure gradient, and which rules and advice apply.",
 "checks": [
  [
   "A woman with MASLD cirrhosis and a BMI of 35 has an HVPG of {hvpg@under} and a PPG of {ppg@under}. Which measurement better reflects the true gradient, and does the HVPG still count?",
   "The PPG: in MASLD cirrhosis the HVPG can underestimate the gradient. An HVPG {fact:csph.hvpg} still carries a higher risk of decompensation."
  ],
  [
   "Why is an LSM of 27 kPa not enough to rule CSPH in at a BMI of 34?",
   "The {fact:stiffness.cutoff-25-kpa} rule is for viral, alcohol-associated and non-obese (BMI <30) MASLD cirrhosis. At a BMI ≥30, ANTICIPATE-NASH decides: a probability {fact:anticipate.ge-75-pct} means CSPH."
  ],
  [
   "A man with MASLD cirrhosis and no CSPH loses 12% of his weight, and two measurements show his LSM falling from {lsm@start} to {lsm@regress}. What may that mean?",
   "Not yet regression: a confirmed fall {fact:lsmfall.ge-30-pct} may mean the fibrosis has regressed by ≥1 stage, and his fall is smaller. The statement is for patients without CSPH."
  ],
  [
   "A man with MASLD cirrhosis and type 2 diabetes asks about a GLP-1-based therapy or an SGLT2 inhibitor. Can he take one, and does either treat the cirrhosis?",
   "Yes, for their approved indications (diabetes; obesity for GLP-1-based therapies). No drug is approved for MASLD cirrhosis itself."
  ]
 ],
 "topic": "more",
 "short": "MASLD and portal hypertension",
 "head": "MASLD",
 "slides": [
  {
   "id": "under",
   "preset": "masld-csph",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "vignette": "A 57-year-old woman with MASH, type 2 diabetes and a BMI of 36 has a nodular liver, splenomegaly and platelets of {plt}. No ascites; she has never bled.",
   "caseQ": "Will her HVPG reflect the full portal pressure gradient?",
   "kicker": "The two gradients",
   "site": "sin",
   "title": "In MASLD with obesity, is the HVPG the whole gradient?",
   "cite": "Baveno VIII 2.5",
   "line": "Her HVPG is {hvpg}, yet the PPG is {ppg}. Presinusoidal resistance lies upstream of the sinusoids, so the wedged hepatic venous pressure (WHVP) does not reflect it.",
   "notes": "Baveno VIII says that in compensated advanced chronic liver disease (cACLD) due to metabolic dysfunction-associated steatotic liver disease (MASLD) the HVPG may underestimate the true portal pressure gradient. One explanation is added presinusoidal resistance, in the portal venules and periportal fibrosis. That mechanism is not proven, the gap drawn here is larger than usually seen, and in patients it is smaller and variable. The BMI and the diabetes describe the patient but do not enter the calculation of the pressures. Sources: Baveno VIII 2.5.",
   "ask": [
    "Her HVPG is {hvpg} and the PPG, measured directly in the portal vein, is {ppg}. Why do they differ?",
    "Part of the resistance is presinusoidal, which the WHVP does not reflect, so the HVPG underestimates the portal pressure gradient."
   ]
  },
  {
   "id": "parts",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "xCuts": [
     10
    ],
    "param": "cirrhosis",
    "from": 0.3,
    "to": 1,
    "step": 0.05,
    "lines": [
     "ppg"
    ],
    "against": {
     "label": "No presinusoidal fibrosis",
     "params": {
      "fibrosis": {
       "R": {
        "pre": 1
       },
       "L": {
        "pre": 1
       }
      }
     },
     "own": "Her liver"
    }
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "ppg",
    "hvpg"
   ],
   "kicker": "The two gradients",
   "site": "sin",
   "title": "Which part of her PPG does the HVPG miss?",
   "cite": "Baveno VIII 2.5",
   "line": "At the same HVPG her PPG is higher. Presinusoidal resistance lies upstream of the sinusoids, so her HVPG of {hvpg} omits part of her PPG of {ppg}.",
   "notes": "Each line follows one liver across increasing degrees of fibrosis and relates the HVPG to the PPG. The lower line has no presinusoidal fibrosis, so the PPG rises with the HVPG. The upper line is her liver: in MASLD-related cACLD the HVPG may underestimate the true portal pressure gradient, and one explanation is presinusoidal fibrosis in the portal venules and periportal tissue. The vertical gap between the lines is the share of the PPG that the HVPG misses, and the ring marks her. That mechanism is not proven, and no published figure gives the size of the gap. Sources: Baveno VIII 2.5.",
   "ask": [
    "Which component of her PPG does the HVPG omit?",
    "The presinusoidal resistance, in the portal venules and periportal fibrosis. The WHVP reflects the sinusoids and everything downstream of them."
   ]
  },
  {
   "id": "still",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "tool": {
    "kind": "plane",
    "plane": {
     "base": "hvpg-ppg",
     "diag": {
      "label": "HVPG = PPG"
     }
    }
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "The two gradients",
   "site": "sin",
   "title": "What does her HVPG still say about risk?",
   "cite": "Baveno VIII 2.5",
   "line": "An HVPG of {hvpg} is {fact:csph.hvpg|pill}, which carries a significantly higher risk of decompensation. A lower HVPG carries a lower risk, but not none.",
   "notes": "Baveno VIII states both risks. Because the HVPG can underestimate the gradient in MASLD, a value just {fact:gradient.lt-10-mmhg} still carries some risk of decompensation: in milder cirrhosis the PPG can remain high. A PPG above the HVPG means that some resistance lies outside the sinusoids, and an HVPG of {fact:hvpg.ormore-10-mmhg} or more is CSPH whatever the PPG. Sources: Baveno VIII 2.5.",
   "ask": [
    "In another patient with MASLD cirrhosis and obesity the HVPG is 8 mmHg. Does that exclude an elevated portal pressure gradient?",
    "No. The HVPG can underestimate the gradient, and the risk at an HVPG {fact:hvpg.lt-10-mmhg} is lower but still present."
   ]
  },
  {
   "id": "bmi",
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "plt",
    "ssm"
   ],
   "key": [
    "plt"
   ],
   "kicker": "Liver stiffness and weight",
   "site": "sin",
   "title": "At a BMI of 30 or more, does the {fact:stiffness.cutoff-25-kpa} rule hold?",
   "cite": "Baveno VIII 1.14, 1.16",
   "line": "Her liver stiffness (LSM) is {lsm} and her platelets {plt}. The {fact:stiffness.cutoff-25-kpa} rule needs a BMI <30; ANTICIPATE-NASH, which includes the BMI, estimates the probability: {fact:nicer.ge-75-pct} means CSPH.",
   "notes": "The {fact:stiffness.cutoff-25-kpa} rule-in holds for viral, alcohol-associated and non-obese MASLD cirrhosis. Before an LSM cut-off is applied, check that it was validated in patients like this one: a BMI of 36 places her outside the population in which the rule-in was validated, so her platelet count and imaging findings carry more weight. The validated models Baveno VIII names for MASLD with obesity are ANTICIPATE-NASH, built on LSM, platelet count and BMI, and NICER; the probability is calculated separately, with the BMI. An LSM of {fact:lsm.range-15-to-25-kpa} is the indeterminate zone, where a validated model or spleen stiffness measurement (SSM) decides: an SSM {fact:ssm.rulein} rules CSPH in. Hers is below that cut-off, so her SSM does not decide her case. Sources: Baveno VIII 1.16.",
   "ask": [
    "Another patient, a man with MASH, has a BMI of 36 and an LSM of 27 kPa. Is CSPH ruled in?",
    "Not by the {fact:stiffness.cutoff-25-kpa} rule, which is for a BMI <30. ANTICIPATE-NASH decides: {fact:anticipate.ge-75-pct} means CSPH."
   ]
  },
  {
   "id": "start",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.40
   },
   "relax": 365,
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "plt",
    "ssm"
   ],
   "key": [
    "plt"
   ],
   "vignette": "A 50-year-old man with MASH cirrhosis and a BMI of 34 has an LSM of {lsm} and platelets of {plt}. He has never had ascites or bleeding, and begins a diet and exercise program.",
   "kicker": "Liver stiffness and weight",
   "site": "sin",
   "title": "Without CSPH, what does a falling LSM mean?",
   "cite": "Baveno VIII 1.15, 2.6",
   "line": "An LSM of {lsm} with platelets of {plt} rules CSPH out. Without CSPH, Baveno VIII reads a large, confirmed fall in LSM as possible fibrosis regression.",
   "notes": "The rule-out thresholds are an LSM {fact:lsm.ruleout} and platelets {fact:lsm.ruleout.platelets} LSM is measured fasting and confirmed on repeat measurement. Sources: Baveno VIII 1.4, 1.15.",
   "ask": [
    "Which patients does the regression statement cover?",
    "Patients with MASLD-related cACLD without CSPH."
   ]
  },
  {
   "id": "regress",
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.42,
     0.32
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Diet starts",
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
   "kicker": "Liver stiffness and weight",
   "site": "sin",
   "title": "How far can a 12% weight loss lower the LSM?",
   "cite": "Baveno VIII 2.13, 2.6",
   "line": "After 1 year, his LSM has fallen from {lsm@start} to {lsm}, short of the {fact:lsmfall.ge-30-pct} fall that, once confirmed, may mean the fibrosis has regressed by ≥1 stage.",
   "notes": "In MASLD-related cACLD, a weight loss of {fact:weightloss.ge-10-pct} is associated with a fall in LSM of {fact:lsmfall.ge-30-pct}. That reading holds only without CSPH, and combining it with an improving second test such as the ELF score improves accuracy. Baveno VIII prefers to read these changes as a change in the risk of liver-related events, not as a fibrosis stage. Here the fibrosis regresses evenly over the year; in patients the course is less regular. The 12% weight loss is a value chosen for this illustration. Sources: Baveno VIII 2.6 to 2.9, 2.13.",
   "ask": [
    "His LSM falls from {lsm@start} to {lsm@regress} on two measurements, and he has no CSPH. What may that mean?",
    "Not yet regression: a confirmed fall of {fact:lsmfall.ge-30-pct} may mean the fibrosis has regressed by ≥1 stage, and his fall is smaller."
   ]
  },
  {
   "id": "regress-lobule",
   "cam": "lobule",
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "kicker": "Liver stiffness and weight",
   "site": "sin",
   "title": "What has changed in the lobule a year on?",
   "line": "After a year of weight loss the septa are thinner and his LSM is {lsm}. In patients the change is slower and less even.",
   "notes": "This is the same patient one year on, seen inside the lobule. A fall in LSM is not the same as regressed fibrosis: it also follows resolving steatosis and inflammation. In patients without CSPH, Baveno VIII reads a confirmed fall of {fact:lsmfall.ge-30-pct} as possible fibrosis regression of ≥1 stage, and a second test such as the ELF score improves accuracy. It prefers to read these changes as a change in the risk of liver-related events, not as a fibrosis stage. Sources: Baveno VIII 2.6 to 2.9.",
   "ask": [
    "Does a fall in LSM prove the fibrosis has regressed?",
    "No. LSM also falls as steatosis and inflammation settle, so a confirmed fall of {fact:lsmfall.ge-30-pct} only suggests regression, best read with a second test such as the ELF score."
   ]
  },
  {
   "id": "surgery",
   "cam": "fit",
   "visual": "plane",
   "plane": "flow-ppg",
   "of": [
    {
     "preset": "cirr-comp",
     "name": "No CSPH",
     "short": "No CSPH"
    },
    {
     "preset": "masld-csph",
     "name": "CSPH",
     "short": "CSPH"
    },
    {
     "preset": "cirr-decomp",
     "name": "Decompensated",
     "short": "Decomp."
    }
   ],
   "kicker": "Liver stiffness and weight",
   "title": "How does portal pressure change the risk of bariatric surgery?",
   "cite": "Baveno VIII 2.14, 2.15, 2.16",
   "line": "Bariatric surgery adds only a modest risk without CSPH, needs an expert center with CSPH, and is generally contraindicated in decompensated cirrhosis.",
   "notes": "In MASLD-related cACLD without CSPH, metabolic and bariatric surgery may also improve histology and liver-related events. That makes MASLD cACLD an obesity-associated condition that justifies considering surgery at a lower BMI threshold. Complications are more frequent with CSPH, and the expert center works through a multidisciplinary team. The exception in decompensated cirrhosis is a highly specialized setting, such as surgery together with a liver transplant, and again the team and the center matter. The three dots are three illustrated patients on the flow-and-pressure plane, each shown as it stands; the plane does not predict surgical risk. The dashed line is a PPG of 12 mmHg, the reference after a TIPS and not a bleeding threshold (varices can bleed below it); CSPH is an HVPG of {fact:hvpg.ormore-10-mmhg} or more, and the patients are named for their HVPG. Sources: Baveno VIII 2.14 to 2.16.",
   "ask": [
    "A woman with MASLD cirrhosis and a BMI of 38 has varices and an HVPG of 12 mmHg. Can she have bariatric surgery?",
    "Only after a multidisciplinary team in an expert center weighs it. Complications are more frequent with CSPH. Sources: Baveno VIII 2.15."
   ]
  },
  {
   "id": "drugs",
   "cam": "liver",
   "tool": {
    "kind": "criteria",
    "title": "GLP-1 and SGLT2 drugs in cACLD",
    "short": "Drugs",
    "ticks": false,
    "lead": "Safe for their approved indications.",
    "rule": "Baveno VIII 2.17, 2.19",
    "rows": [
     "**Type 2 diabetes**: SGLT2 inhibitors and GLP-1-based therapies",
     "**Obesity**: GLP-1-based therapies",
     {
      "text": "**MASLD cirrhosis**: no drug is approved",
      "lit": true
     }
    ],
    "verdict": "Lifestyle change and the metabolic comorbidities come first."
   },
   "kicker": "Drugs and alcohol",
   "site": "sin",
   "title": "Are the new drugs safe, and do they treat the cirrhosis?",
   "line": "SGLT2 inhibitors and GLP-1-based therapies can be used safely in cACLD for their approved indications. No drug is approved for MASLD cirrhosis itself.",
   "notes": "Baveno VIII adds the condition that there be no contraindication; the approved indications are type 2 diabetes, and obesity as well for the GLP-1 class. Efficacy data from patients without cirrhosis should not be carried over to established cirrhosis. Management therefore rests on lifestyle, the metabolic comorbidities, preventing decompensation and referral for trials. In the US, resmetirom (approved March 2024) and semaglutide (approved August 2025) carry an indication for MASH with moderate to advanced fibrosis, F2 to F3, and both labels are written for non-cirrhotic liver, so neither covers a patient with cirrhosis; a cirrhosis indication awaits outcome trials. That status was checked on 11 December 2026 and changes quickly. No drug effect is illustrated here, so the rules are given in words. Sources: Baveno VIII 2.17, 2.18, 2.19.",
   "ask": [
    "A patient with MASLD cirrhosis and type 2 diabetes is offered a GLP-1 receptor agonist. Is it safe, and is it a treatment for the cirrhosis?",
    "It is safe for the diabetes. No drug is approved for MASLD cirrhosis itself."
   ]
  },
  {
   "id": "alcohol",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.6
   },
   "cam": "liver",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "key": [
    "hvpg"
   ],
   "vignette": "A 52-year-old man with MASH, type 2 diabetes and a BMI of 31 drinks four beers most evenings. He has compensated cirrhosis with small varices, no ascites and no history of bleeding.",
   "kicker": "Drugs and alcohol",
   "site": "sin",
   "title": "With alcohol use, is cutting down enough?",
   "cite": "Baveno VIII 2.1, 2.2",
   "line": "In another patient with CSPH, alcohol use adds to the liver injury of MASLD. In alcohol-associated disease Baveno VIII favors complete abstinence over reduction (2.2), and he is advised to stop too.",
   "notes": "Return to or continuation of alcohol use is a major driver of liver-related events in alcohol-associated cACLD, which is the setting of the abstinence statement. For cirrhosis of any cause, the advice to stop is a consensus statement carried over from earlier Baveno meetings, so a man with MASH who drinks heavily is advised to stop. The pressures shown reflect his cirrhosis only, not the alcohol. Sources: Baveno VIII 2.1, 2.2.",
   "ask": [
    "A man with MASH cirrhosis drinks four beers a night. Is cutting down enough?",
    "No. In alcohol-associated disease complete abstinence is favored over reduction, and he is advised to stop. Sources: Baveno VIII 2.2."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "ppg",
    "lsm",
    "plt"
   ],
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "under",
     "kicker": "MASLD",
     "title": "Obesity, HVPG underestimates"
    },
    {
     "id": "start",
     "kicker": "MASLD",
     "title": "No CSPH, before weight loss"
    },
    {
     "id": "regress",
     "kicker": "MASLD",
     "title": "A year after 12% weight loss",
     "vs": "start"
    },
    {
     "id": "alcohol",
     "kicker": "MASLD",
     "title": "With alcohol"
    }
   ],
   "kicker": "Summary",
   "title": "In MASLD the gradients, the rules and the advice change",
   "line": "The HVPG can underestimate the PPG, a BMI ≥30 changes the LSM rule, and weight loss lowers the LSM. Abstinence matters more than reduction.",
   "notes": "In the first patient, part of the resistance lies upstream of the sinusoids. The second patient has no CSPH, and his LSM falls from {lsm@start} to {lsm@regress}, about a quarter: short of the {fact:lsmfall.ge-30-pct} fall Baveno VIII reads as possible regression. The BMI, the drugs and the alcohol do not enter the pressures shown.",
   "ask": [
    "Which gradient in MASLD cirrhosis with obesity can be higher than the HVPG?",
    "The PPG, measured in the portal vein."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
