// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "ten-years" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TEN_YEARS_DATA: CopiedDeck = {
 "id": "ten-years",
 "level": "advanced",
 "title": "One patient, ten years",
 "minutes": 15,
 "objectives": [
  "Follow one man from compensated cirrhosis to transplant evaluation, reading his HVPG",
  "Choose the treatment at each step: carvedilol, diuretics, banding, TIPS",
  "State when to refer for liver transplant evaluation, and when it becomes urgent"
 ],
 "checks": [
  [
   "When does Baveno VIII recommend starting carvedilol in compensated cirrhosis?",
   "At CSPH, an HVPG {fact:csph.hvpg}, to prevent decompensation. Without CSPH it should not be used for that purpose."
  ],
  [
   "He had a variceal bleed while taking carvedilol. Is carvedilol stopped?",
   "No. Baveno VIII 4.8 combines carvedilol with banding after a first bleed, whether or not he was taking carvedilol before."
  ],
  [
   "He rebleeds on carvedilol and repeat banding. What next?",
   "A TIPS. Baveno VIII 4.13 says to consider one when secondary prophylaxis fails."
  ],
  [
   "Two months after TIPS he has overt hepatic encephalopathy, and the PSG is low. Which comes first, TIPS reduction or lactulose?",
   "Lactulose, after a search for the precipitant. The stent is reduced only if the encephalopathy persists, because a narrower stent raises the portal pressure again."
  ]
 ],
 "sections": [
  [
   "Compensated",
   [
    "Year 0",
    "Year 2"
   ]
  ],
  [
   "Ascites",
   [
    "Year 6"
   ]
  ],
  [
   "Bleeding",
   [
    "Year 8",
    "Year 9"
   ]
  ],
  [
   "The end",
   [
    "Year 10",
    "Summary"
   ]
  ]
 ],
 "summary": "One man with cirrhosis over ten years, from the first test to transplant evaluation, with a decision at each step.",
 "slides": [
  {
   "id": "d0",
   "tick": "Year 0",
   "milestone": "Cirrhosis",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.5
   },
   "cam": "liver",
   "tool": {
    "kind": "plane",
    "plane": "csph"
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Year 0",
   "site": "sin",
   "title": "Year 0: carvedilol now?",
   "cite": "Baveno VIII 3.16",
   "vignette": "A 56-year-old man with type 2 diabetes and a BMI of 28 has a nodular liver on an ultrasound done for gallstones. He feels well, and his platelets are {plt}.",
   "caseQ": "His HVPG excludes CSPH. Does he need carvedilol?",
   "line": "His HVPG is {hvpg}, not {fact:csph.hvpg|pill}: no beta-blocker yet. He starts weight loss, glycemic control and ultrasound surveillance for hepatocellular carcinoma {fact:surveillance.every-6-months}.",
   "notes": "At year 0 he is asymptomatic, with compensated cirrhosis and an HVPG {fact:hvpg.lt-10-mmhg}. In compensated cirrhosis without clinically significant " +
    "portal hypertension, Baveno VIII advises against a beta-blocker to prevent decompensation. His liver stiffness (LSM) and platelets are in the " +
    "indeterminate zone, so HVPG measurement decides. HVPG = WHVP − FHVP (wedged minus free hepatic venous pressure). An HVPG {fact:gradient.gt-5-mmhg} is " +
    "portal hypertension; {fact:hvpg.ge-10-mmhg} is clinically significant (CSPH), where varices and decompensation can develop, and the risk rises with " +
    "the gradient. HVPG measurement is the reference standard but invasive, so most centers reserve it for trials, uncertain cases and evaluation before " +
    "liver resection. The weight-loss target is {fact:share.ge-7-to-10-pct}, with control of lipids and alcohol abstinence as well. HCC surveillance, " +
    "with or without AFP, begins at the diagnosis of cirrhosis and continues indefinitely. In this patient the injury is never removed, so every later step " +
    "over the next ten years can be shown in the same man. Fibrosis advances steadily in the model; nothing else changes until carvedilol. Sources: Baveno " +
    "VIII 3.16.",
   "ask": [
    "Does a man with compensated cirrhosis and an HVPG {fact:hvpg.lt-10-mmhg} need carvedilol?",
    "No. Baveno VIII advises against a beta-blocker to prevent decompensation without CSPH."
   ]
  },
  {
   "id": "path-ladder",
   "cam": "liver",
   "tool": {
    "kind": "path",
    "of": "ladder",
    "short": "Stages",
    "patient": {
     "s": 0,
     "rc": false
    }
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "hvpg"
   ],
   "kicker": "Year 0",
   "site": "sin",
   "title": "Where does he start on the four stages?",
   "line": "An LSM of {lsm} indicates cACLD, and with no decompensation he is compensated. His HVPG of {hvpg} does not meet {fact:csph.hvpg|pill}, so the second stage is still ahead.",
   "notes": "The compensated advanced chronic liver disease (cACLD) thresholds are an LSM {fact:lsm.ge-10-kpa} (suggested) and {fact:lsm.ge-15-kpa} (indicated). " +
    "The second stage, cACLD with CSPH, is diagnosed from the LSM, a validated model, varices, collaterals or the HVPG. Ascites, bleeding or overt " +
    "encephalopathy is the first decompensation, and a second decompensating event is further decompensation: rebleeding, recurrent overt hepatic " +
    "encephalopathy (OHE), or, after ascites, ≥3 large-volume paracenteses {fact:rebleeding.within-1-year}, SBP or HRS-AKI. This man passes through all " +
    "four stages: CSPH at year 2, ascites at year 6, and the variceal bleeds of years 8 and 9. Each stage changes the guideline recommendations, and the " +
    "later slides take them in turn. Sources: Baveno VIII Fig. 2, 1.16, 3.1, 3.2, 3.3, 4.1.",
   "ask": [
    "What places a compensated patient at the second stage, with CSPH?",
    "Evidence of CSPH: an HVPG {fact:csph.hvpg}, an LSM {fact:lsm.rulein} (viral or alcohol-related cACLD, or MASLD-related cACLD with a BMI <30; otherwise the stiffness pathway), varices or collaterals, or a model such as ANTICIPATE {fact:anticipate.rulein}."
   ]
  },
  {
   "id": "d0-liver",
   "sameAs": "d0",
   "cam": "liver",
   "tool": {
    "kind": "scores",
    "facts": {
     "bili": 0.8,
     "inr": 1.1,
     "creatinine": 0.9,
     "ascites": "none",
     "he": "none"
    }
   },
   "data": "tiles",
   "tiles": [
    "salb",
    "hvpg"
   ],
   "key": [
    "salb"
   ],
   "kicker": "Year 0",
   "site": "sin",
   "title": "How well does his liver work at year 0?",
   "line": "Child–Pugh A5: liver function is intact. His albumin is {salb}, from the model; the bilirubin, INR and creatinine are set for this man.",
   "notes": "Child–Pugh adds points for bilirubin, albumin, INR, ascites and encephalopathy; the MELD uses bilirubin, INR and creatinine. Baveno VIII uses the " +
    "Child–Pugh class twice in this story: a preemptive TIPS after a bleed depends on it, and recompensation needs Child–Pugh A5 or A6. Bilirubin, INR and " +
    "creatinine are not model outputs: they are set for this man so the score follows his story, and the card names them. The albumin is the model's. " +
    "Years 6, 8, 9 and 10 repeat the same scores, so his liver function can be followed as it worsens while his portal pressure is treated. Year 2 has no " +
    "score of its own: his albumin at that visit sits on the line between one and two points, so the class would read as a rounding choice. Sources: Pugh " +
    "1973; Kamath 2001; Baveno VIII 5.31, 7.4."
  },
  {
   "id": "y2-lsm",
   "tick": "Year 2",
   "days": 730,
   "ramp": {
    "cirrhosis": [
     0.5,
     0.68
    ]
   },
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "delta": "d0",
   "kicker": "Year 2",
   "site": "sin",
   "title": "Year 2: catheter or carvedilol?",
   "cite": "Baveno VIII 1.16",
   "line": "In non-obese MASLD, an LSM of {lsm} meets the {fact:lsm.rulein|pill} rule, and with platelets of {plt}, CSPH is ruled in without HVPG measurement. Start carvedilol.",
   "notes": "The stiffness rule-in ({fact:lsm.rulein}) holds in viral and alcohol-associated disease and in non-obese MASLD, meaning a BMI <30. In MASLD with " +
    "obesity it does not apply, and ANTICIPATE-NASH, which adds the BMI, decides. Between 15 and 25 kPa the LSM alone does not decide. Baveno VIII calls " +
    "CSPH present when a validated model (ANTICIPATE, or ANTICIPATE-NASH in MASLD, built on LSM, platelet count and BMI) puts its probability at " +
    "{fact:anticipate.ge-75-pct}, or when the spleen stiffness (SSM) with the 100 Hz probe is {fact:ssm.rulein}. Over the two years his HVPG has risen " +
    "above {fact:hvpg.above-12-mmhg}. LSM and platelet count are inexpensive and repeatable, which is why they are used to follow patients between HVPG " +
    "measurements. Sources: Baveno VIII 1.15, 1.16, 1.16a, 1.16b.",
   "ask": [
    "Another patient has an LSM of 21 kPa and platelets of 115K. How likely is CSPH?",
    "Likely, not yet ruled in: an LSM {fact:lsm.gt-20-kpa} with thrombocytopenia carries a high risk of CSPH, but ANTICIPATE stays under its rule-in line. An SSM {fact:ssm.rulein} (100 Hz probe) would rule it in."
   ]
  },
  {
   "id": "y2-hvpg",
   "tick": "HVPG",
   "days": 14,
   "cath": "result",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "d0",
   "kicker": "Year 2",
   "site": "sin",
   "title": "Year 2: what does the HVPG add?",
   "line": "Measured here to follow carvedilol, the HVPG is {hvpg}, up from {hvpg@d0} at diagnosis and past the {fact:csph.hvpg|pill} where CSPH begins. Varices and decompensation are now possible.",
   "notes": "As in a research study, the HVPG is also measured to show the effect of carvedilol on it; in practice the LSM and platelets were enough to start " +
    "carvedilol. From about 12 mmHg the risk of variceal bleeding climbs, and the risk of ascites and other decompensation rises with each mmHg. Repeat " +
    "HVPG measurements are not routine; in practice LSM, platelet count and endoscopy track this rise, and grade 1 ascites, seen only on ultrasound, may " +
    "already be present without constituting decompensation.",
   "ask": [
    "His HVPG is {hvpg} and he feels well. Does he need a drug?",
    "Yes. Baveno VIII recommends carvedilol at CSPH, to prevent decompensation."
   ]
  },
  {
   "id": "carv",
   "tick": "Carvedilol",
   "milestone": "Carvedilol",
   "when": "On carvedilol",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cath": "result",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "hvpgFall"
   ],
   "delta": "y2-hvpg",
   "hvpgResp": "y2-hvpg",
   "kicker": "Year 2",
   "site": "sin",
   "title": "Year 2: what does carvedilol do to his HVPG?",
   "cite": "Baveno VIII 3.15",
   "line": "Baveno VIII recommends carvedilol at CSPH to prevent decompensation. His HVPG falls to {hvpg}; a response is {fact:nsbb.response}.",
   "notes": "Carvedilol lowers both portal inflow and intrahepatic resistance, so it lowers the HVPG more than propranolol. Baveno VIII prefers it in compensated " +
    "cirrhosis with CSPH, as in the PREDESCI trial, and it replaces the screening endoscopy for most patients who take it. The dose is titrated " +
    "({fact:drug.dose-6p25-mg}, then {fact:drug.dose-12p5-mgday}), keeping systolic blood pressure {fact:pressure.gt-90-mmhg}. The percent fall is from the " +
    "previous measurement. Sources: Baveno VIII 3.15.",
   "ask": [
    "When does Baveno VIII recommend starting carvedilol in compensated cirrhosis?",
    "When CSPH is present, to prevent decompensation."
   ]
  },
  {
   "id": "ascites",
   "tick": "Year 6",
   "milestone": "Ascites",
   "days": 1460,
   "ramp": {
    "cirrhosis": [
     0.68,
     0.9
    ],
    "albumin": [
     4,
     2.6
    ]
   },
   "lapse": {
    "seconds": 10
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "salb"
    ],
    "keepTiles": true,
    "title": "Ascites and albumin over four years"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb",
    "hvpg"
   ],
   "key": [
    "asc"
   ],
   "delta": "carv",
   "compare": [
    {
     "label": "Carvedilol alone",
     "short": "Carv.",
     "own": true,
     "params": {
      "diuretics": false
     }
    },
    {
     "label": "Add diuretics",
     "short": "Diuretics",
     "params": {
      "diuretics": true
     }
    }
   ],
   "kicker": "Year 6",
   "site": "sin",
   "title": "Year 6: the first ascites",
   "line": "Four more years of liver injury: the HVPG is {hvpg}, serum albumin {salb}, and {asc} of ascites has accumulated despite carvedilol. Refer him for liver transplant evaluation now.",
   "notes": "Clinically evident ascites is the first decompensation, and it changes the prognosis. Grade 1 ascites, seen only on ultrasound, comes earlier and is " +
    "not decompensation; grade 2 causes moderate symmetric abdominal distension, and grade 3 is tense. After the first decompensation, Baveno VIII " +
    "recommends treating the cause, to prevent further decompensation. Transplant referral is considered at this point; listing comes later, as the disease " +
    "advances. In this patient the liver injury continues, so the later steps can follow. Sources: Baveno VIII 4.2, 4.3.",
   "ask": [
    "What is the first decompensation in this case?",
    "Ascites at year 6."
   ]
  },
  {
   "id": "diuretics",
   "tick": "Diuretics",
   "params": {
    "diuretics": true
   },
   "days": 30,
   "lapse": {
    "seconds": 6
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "salb"
    ],
    "keepTiles": true,
    "title": "Ascites and albumin over the month"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "delta": "ascites",
   "kicker": "Year 6",
   "site": "sin",
   "title": "Year 6: what else today?",
   "line": "Diuretics and less sodium reduce the ascites to {asc}. Keep carvedilol unless systolic stays {fact:carvedilol.hold.sbp} or MAP {fact:carvedilol.hold.map}, or HRS-AKI develops.",
   "notes": "Ascites with varices is a reason to keep carvedilol, not to stop it: Baveno VIII recommends it to prevent a first bleed and to lower the risk of " +
    "ascites complications. Carvedilol is also reduced or stopped for a MAP {fact:carvedilol.hold.map}, and restarted when that problem resolves. Sources: " +
    "Baveno VIII 4.4, 4.6.",
   "ask": [
    "When is carvedilol reduced or stopped in a man with ascites?",
    "When systolic blood pressure stays {fact:carvedilol.hold.sbp} (or MAP {fact:carvedilol.hold.map}), or HRS-AKI develops."
   ]
  },
  {
   "id": "diuretics-liver",
   "sameAs": "diuretics",
   "cam": "liver",
   "tool": {
    "kind": "scores",
    "facts": {
     "bili": 1.3,
     "inr": 1.3,
     "creatinine": 1.0,
     "ascites": "mild",
     "he": "none",
     "ascitesNote": "controlled on diuretics"
    }
   },
   "data": "tiles",
   "tiles": [
    "salb",
    "asc"
   ],
   "key": [
    "salb"
   ],
   "kicker": "Year 6",
   "site": "sin",
   "title": "What is his Child–Pugh class now that he has ascites?",
   "line": "Ascites on diuretics and an albumin of {salb} put him at Child–Pugh B 8, up from A5 at year 0. The MELD on the card has changed too.",
   "notes": "Controlled ascites still scores: it counts as mild, two points, because it needs diuretics. The low albumin adds the most points. Carvedilol lowers " +
     "the portal pressure but does not repair the liver, so the score follows the disease, not the drug. Bilirubin, INR and creatinine are not model " +
     "outputs: they are set for this man so the score follows his story, and the card names them. The albumin is the model's."
  },
  {
   "id": "bleed",
   "tick": "Year 8",
   "milestone": "Bleed",
   "days": 700,
   "action": [
    {
     "kind": "band"
    }
   ],
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "trace",
    "range": "talk"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "diuretics",
   "kicker": "Year 8",
   "site": "sin",
   "title": "Year 8: a first variceal bleed despite carvedilol",
   "line": "He has hematemesis from a {varix} varix. Octreotide or terlipressin, ceftriaxone and band ligation control it. He was already taking carvedilol. What prevents rebleeding?",
   "notes": "The acute bleed is managed as in the {talk:variceal-bleed} talk, with upper endoscopy (EGD) {fact:endoscopy.within-12-hours}. The treatment decision " +
    "comes afterward, once he is stable. The question is whether carvedilol has failed. He is Child–Pugh B 8 with no active bleeding at endoscopy, and his " +
    "HVPG does not reach the third criterion, {fact:hvpg.ormore-20-mmhg}, so he is not a preemptive TIPS candidate. Sources: Baveno VIII 5.31.",
   "ask": [
    "A man bleeds from varices while taking carvedilol. Has carvedilol failed?",
    "Not on that fact alone. Baveno VIII 4.8 combines carvedilol with banding whether or not he was taking carvedilol before."
   ]
  },
  {
   "id": "bands",
   "tick": "Carvedilol and bands",
   "action": [
    {
     "kind": "band"
    },
    {
     "kind": "band"
    },
    {
     "kind": "band"
    }
   ],
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "trace",
    "range": "talk"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "bleed",
   "kicker": "Year 8",
   "site": "sin",
   "title": "Year 8: what prevents the next bleed?",
   "line": "On carvedilol the HVPG is {hvpg}, up from {hvpg@bleed} at the bleed, and three banding sessions reduce the varix to {varix}.",
   "notes": "Banding obliterates the varices but leaves portal pressure unchanged; carvedilol lowers portal pressure but leaves the varices. Baveno VIII 4.8 combines them as first-line secondary prophylaxis, with carvedilol preferred, whether or not the patient was taking carvedilol before the bleed. Banding is repeated {fact:bleed.evl.interval} until eradication.",
   "ask": [
    "What is first-line prevention of variceal rebleeding?",
    "Carvedilol with banding, whether or not carvedilol was taken before the bleed."
   ],
   "procedure": "evl",
   "lineAhead": "Carvedilol continues, and three banding sessions will reduce the varix."
  },
  {
   "id": "bands-liver",
   "sameAs": "bands",
   "cam": "varices",
   "tool": {
    "kind": "scores",
    "facts": {
     "bili": 1.8,
     "inr": 1.5,
     "creatinine": 1.1,
     "ascites": "mild",
     "he": "none",
     "ascitesNote": "controlled on diuretics"
    }
   },
   "data": "tiles",
   "tiles": [
    "salb",
    "varix"
   ],
   "key": [
    "salb"
   ],
   "kicker": "Year 8",
   "site": "sin",
   "title": "Has the bleed changed his Child–Pugh class?",
   "line": "No: Child–Pugh B 8, as at year 6. The MELD on the card is higher. The class is a coarse measure; the MELD shows the change.",
   "notes": "He was not actively bleeding at endoscopy and is Child–Pugh B 8, so he does not meet the Child–Pugh criterion for a preemptive TIPS (Baveno " +
    "VIII 5.31). The class has not moved since year 6, but the INR and bilirubin have, and the MELD picks that up. That difference between the two scores " +
    "is one reason to follow both. Bilirubin, INR and creatinine are not model outputs: they are set for this man so the score follows his story, and the " +
    "card names them. The albumin is the model's."
  },
  {
   "id": "path-secprop",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "path",
    "of": "secprop",
    "short": "Next-bleed path",
    "patient": {
     "more": true,
     "can": "both"
    }
   },
   "kicker": "Year 8",
   "site": "sin",
   "title": "Is the bleed his only decompensating event?",
   "line": "The algorithm first asks whether the bleed is the only decompensating event. He developed ascites at year 6, so TIPS and transplant may be considered alongside carvedilol and banding.",
   "notes": "Baveno VIII addresses the patient recovering from an esophageal variceal bleed who is not a candidate for rescue or preemptive TIPS, as he is not. If " +
    "the bleed is the only decompensation, carvedilol with banding is first-line, and either is given alone if he cannot have both. His branch, a bleed " +
    "after another decompensating event, is covered by a weak recommendation that TIPS and transplant be considered. The transplant referral " +
    "of year 6 becomes more pressing. TIPS is considered if he rebleeds on both, as he does at year 9. Sources: Baveno VIII 4.8, 4.9, 4.10.",
   "ask": [
    "Banding and carvedilol after a bleed in a man who also had ascites. What else may be considered?",
    "TIPS and liver transplantation (Baveno VIII 4.10, weak), because the bleed is not his only decompensating event."
   ]
  },
  {
   "id": "rebleed",
   "tick": "Year 9",
   "milestone": "Rebleed",
   "days": 270,
   "cam": "liver",
   "tool": {
    "kind": "profile",
    "from": "bands",
    "fromLabel": "Year 8"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "liver"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "bands",
   "kicker": "Year 9",
   "site": "sin",
   "title": "Year 9: rebleeding despite carvedilol and banding",
   "line": "Nine months later he rebleeds on carvedilol, from varices that have recurred to {varix} since banding eradicated them.",
   "notes": "Rebleeding makes this further decompensation. Carvedilol and banding have been given appropriately and have failed, so continuing them alone is " +
    "unlikely to help. The question is what lowers portal pressure further, and Baveno VIII answers it: consider TIPS for bleeding despite secondary " +
    "prophylaxis. The HVPG and the liver blood flow at this visit are the values to compare after the stent. Sources: Baveno VIII 4.13.",
   "ask": [
    "A man rebleeds on carvedilol and repeat banding. Is TIPS considered?",
    "Yes. Baveno VIII 4.13 says to consider a TIPS when bleeding continues despite secondary prophylaxis."
   ]
  },
  {
   "id": "tips",
   "tick": "TIPS",
   "milestone": "TIPS",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "procedure": "tips",
   "cam": "liver",
   "tool": {
    "kind": "evgraph",
    "title": "PSG and liver blood flow after TIPS"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "delta": "rebleed",
   "kicker": "Year 9",
   "site": "sin",
   "title": "Year 9: what lowers the pressure further?",
   "line": "A covered TIPS lowers the gradient, now the portosystemic gradient (PSG), to {ppg}. Most portal blood now bypasses the liver, and liver blood flow, " +
    "{liver}, is mostly arterial.",
   "notes": "Baveno VIII advises considering a TIPS for bleeding despite secondary prophylaxis with carvedilol and banding. The stent creates a channel from the " +
    "portal vein to a hepatic vein, so the portosystemic gradient falls below the threshold at which varices are expected to bleed. The portal blood that " +
    "bypasses the liver also carries a risk of hepatic encephalopathy. Sources: Baveno VIII 4.13.",
   "ask": [
    "What does the liver lose with a TIPS?",
    "Most of its portal perfusion, which now bypasses the liver through the stent. The hepatic arterial buffer response makes up part of the loss."
   ],
   "lineAhead": "A covered TIPS will lower the gradient. The cost is portal perfusion: most portal blood will bypass the liver, and most of the liver's blood will come from the hepatic artery."
  },
  {
   "id": "he",
   "lens": "firstpass",
   "tick": "HE",
   "days": 60,
   "cam": "liver",
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "shunt"
   ],
   "key": [
    "he"
   ],
   "delta": "tips",
   "kicker": "Year 9",
   "site": "sin",
   "title": "Two months after TIPS he has overt hepatic encephalopathy",
   "line": "He is disoriented to time, with sleep-wake inversion and psychomotor slowing: grade 2 overt HE. {shunt} of the blood now bypasses the liver.",
   "notes": "Overt hepatic encephalopathy is a recognized complication of TIPS: more portal blood reaches the systemic circulation without first-pass hepatic clearance. The first step is not the stent: a narrower stent lowers the shunt fraction but raises portal pressure again, which brings back the risk of bleeding, so TIPS reduction comes last. The model has no ammonia or brain; the shunt fraction stands in for the risk.",
   "ask": [
    "What is the downside of TIPS reduction?",
    "Portal pressure rises again, so varices and the risk of bleeding return."
   ]
  },
  {
   "id": "he-answer",
   "tick": "Treat first",
   "cam": "liver",
   "data": "tiles",
   "tiles": [
    "shunt",
    "ppg"
   ],
   "key": [
    "shunt"
   ],
   "delta": "he",
   "tool": {
    "kind": "criteria",
    "title": "Encephalopathy after TIPS",
    "short": "After TIPS",
    "ticks": false,
    "lead": "Together first; then, if it comes back.",
    "rule": "Baveno VIII 6.17",
    "rows": [
     "Find and treat the **precipitant**",
     "**Lactulose** now, and **rifaximin** after a recurrence",
     {
      "text": "Recurrent or persistent HE despite both: **embolize** a large spontaneous shunt, or **reduce or occlude** the stent",
      "lit": true
     }
    ]
   },
   "kicker": "Year 9",
   "site": "sin",
   "title": "Year 9: what comes first for the encephalopathy?",
   "line": "Look for infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia and treat them while giving lactulose. Add rifaximin after a recurrence. If HE recurs or persists despite these measures, a large spontaneous shunt can be embolized or the stent reduced or occluded.",
   "notes": "Baveno VIII makes embolization of a shunt and narrowing or closing of the TIPS a weak recommendation, and advises that rifaximin be considered before " +
    "an elective TIPS. TIPS reduction is last because it reverses part of the portal decompression. Sources: Baveno VIII 6.16, 6.17.",
   "ask": [
    "When is the TIPS reduced for hepatic encephalopathy?",
    "Only when it persists or recurs despite removing the precipitant and giving lactulose and rifaximin."
   ]
  },
  {
   "id": "tips-recomp",
   "tick": "Not recompensated",
   "cam": "liver",
   "data": "tiles",
   "tiles": [
    "shunt",
    "ppg"
   ],
   "key": [
    "shunt"
   ],
   "delta": "he",
   "tool": {
    "kind": "criteria",
    "title": "Recompensation after TIPS",
    "short": "After TIPS",
    "ticks": false,
    "lead": "The TIPS alone does not decide it.",
    "rule": "Baveno VIII 7.4, 7.8",
    "rows": [
     "**Ascites** resolved by TIPS alone: not enough",
     "**No rebleeding** after TIPS alone: not enough",
     "Every **7.4 criterion** is still needed"
    ],
    "verdict": "Not recompensated: he is on lactulose for encephalopathy."
   },
   "kicker": "Year 9",
   "site": "sin",
   "title": "A year without bleeding: has he recompensated?",
   "line": "After TIPS, recompensation (7.8) also requires removal of the cause, no ascites or HE off treatment and no rebleeding for {fact:interval.gt-6-months} in a row, and Child–Pugh A5 or A6.",
   "notes": "The full criteria for recompensation are in Baveno VIII. Ascites cleared by the TIPS alone, or no recurrent variceal bleeding alone, is not evidence " +
    "of recompensation, and a patient free of encephalopathy only because of lactulose, rifaximin or LOLA has not recompensated either. He has had no " +
    "rebleeding since the TIPS, but he needed treatment for hepatic encephalopathy. How much of the year without bleeding can be attributed to the shunt? " +
    "It is consistent with the lower portal pressure after TIPS, but recompensation also requires that the cause of the liver disease be removed, and here " +
    "it never was. Sources: Baveno VIII 7.4, 7.7.",
   "ask": [
    "His TIPS has stopped the bleeding for a year. Has he recompensated?",
    "Not on that alone. After TIPS, every 7.4 criterion must still be met, and freedom from rebleeding alone does not count (Baveno VIII 7.8)."
   ]
  },
  {
   "id": "list",
   "tick": "Year 10",
   "milestone": "Transplant",
   "cam": "liver",
   "data": "tiles",
   "tiles": [
    "liver",
    "ppg"
   ],
   "key": [
    "liver"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Further decompensation",
    "short": "Decompensation",
    "ticks": false,
    "rule": "Baveno VIII 4.1, 6.1",
    "rows": [
     {
      "text": "≥2 events: ascites, bleeding, encephalopathy, jaundice",
      "note": "Three kinds",
      "met": true,
      "lit": true
     },
     "Or **rebleeding**, recurrent **OHE**, **≥3** LVPs {fact:rebleeding.within-1-year}, SBP or HRS-AKI"
    ],
    "verdict": "He meets the first: the listing decision is due now."
   },
   "kicker": "Year 10",
   "site": "sin",
   "title": "Year 10: four decompensating events",
   "line": "He has had ascites, two variceal bleeds and hepatic encephalopathy: further decompensation. Referred at year 6, he now faces the listing decision. The TIPS treated portal hypertension, not cirrhosis.",
   "notes": "Further decompensation carries a higher mortality than first decompensation. Baveno VIII recommends transplant evaluation for these patients and " +
    "says to consider it in everyone with decompensated cirrhosis. Sources: Baveno VIII 4.1, 4.3, 6.1.",
   "ask": [
    "When should he have been referred for transplant evaluation?",
    "At his first decompensation, the ascites of year 6 (Baveno VIII 4.3 says to consider it). Further decompensation makes the evaluation a strong recommendation (6.1)."
   ]
  },
  {
   "id": "path-ladder-end",
   "cam": "liver",
   "tool": {
    "kind": "path",
    "of": "ladder",
    "short": "Stages",
    "patient": {
     "s": 3,
     "rc": false
    }
   },
   "kicker": "Year 10",
   "site": "sin",
   "title": "Where does he end?",
   "line": "He began at stage 1 of the four, compensated. Ascites, two variceal bleeds and hepatic encephalopathy have taken him to stage 4, further decompensation, where Baveno VIII recommends transplant evaluation.",
   "notes": "The algorithm is the same as at year 0, now at its last stage. Further decompensation is a second decompensating event (ascites, bleeding, OHE or " +
    "jaundice); after a first ascites, also ≥3 large-volume paracenteses {fact:figure.within-1-year}, SBP or HRS-AKI; after a variceal bleed, rebleeding; " +
    "after OHE, recurrent OHE. It carries a higher mortality than the first decompensation, and Baveno VIII recommends transplant evaluation. Each " +
    "treatment over the ten years lowered portal pressure for a time; none moved him back a stage, and the cause was never removed. A patient who " +
    "recompensates can move back, which this man did not. Sources: Baveno VIII Fig. 2, 4.1, 6.1, 7.4.",
   "ask": [
    "Where does the algorithm place him at year 10, and what does it advise?",
    "At the fourth stage, further decompensation: liver transplant evaluation (Baveno VIII 6.1)."
   ]
  },
  {
   "id": "course",
   "cam": "fit",
   "tool": {
    "kind": "trace",
    "range": "talk",
    "title": "HVPG over ten years",
    "style": "milestones",
    "bands": [
     "carvedilol",
     "diuretics",
     "tips"
    ]
   },
   "kicker": "Summary",
   "site": "sin",
   "title": "Ten years on one chart",
   "line": "The HVPG rose with fibrosis and fell with each treatment. Carvedilol and the TIPS lowered it, but neither halted progression: he ends at stage 4, further decompensation.",
   "notes": "At diagnosis he had compensated cirrhosis with an HVPG below the CSPH threshold, and he started weight loss and HCC surveillance. By year 2 his HVPG " +
    "had risen into the CSPH range and carvedilol was started. At year 6 ascites was his first decompensation, and diuretics were added. At year 8 he bled " +
    "from varices despite carvedilol, and banding was added. At year 9 he rebled, and a covered TIPS lowered the portosystemic gradient; two months later " +
    "he developed overt hepatic encephalopathy, which was treated before any reduction of the stent. By year 10 he had had ascites, two variceal bleeds and " +
    "hepatic encephalopathy, and the transplant listing decision was in front of him. Each treatment lowered portal pressure for a time, but the cause of " +
    "the liver injury was never removed, so none halted the progression.",
   "ask": [
    "What did the TIPS treat, and what did it not?",
    "It treated the portal hypertension and the bleeding. It did not treat the underlying liver disease."
   ]
  },
  {
   "id": "relation",
   "cam": "varices",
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
    "walk": true,
    "dots": [
     {
      "slide": "d0",
      "name": "Year 0",
      "on": [
       0
      ]
     },
     {
      "slide": "y2-hvpg",
      "name": "Year 2",
      "on": [
       0
      ]
     },
     {
      "slide": "carv",
      "name": "Carvedilol",
      "on": [
       0
      ]
     },
     {
      "slide": "ascites",
      "name": "Years 6 to 9",
      "on": [
       0
      ]
     },
     {
      "slide": "bands",
      "name": "Bands",
      "on": [
       0
      ]
     },
     {
      "slide": "tips",
      "name": "TIPS",
      "on": [
       0
      ]
     }
    ]
   },
   "kicker": "Summary",
   "site": "sin",
   "title": "Ten years on one line: the varix follows the HVPG",
   "line": "Carvedilol took the HVPG from {hvpg@y2-hvpg} to {hvpg@carv}; the TIPS, a PPG of {ppg@rebleed} to a PSG of {ppg@tips}. The varix lags: both dots lie above the line; banding put it below.",
   "notes": "The line runs through the same liver at degrees of fibrosis from mild to severe cirrhosis, each point at steady state after a year, with the varix " +
    "(left) and its wall stress as a fraction of the model's tear stress (right) plotted against the HVPG, as on the {talk:varices} talk. The dots mark his " +
    "visits. A varix regresses over weeks to months; left alone, it would return to the line, down to the vein's resting caliber on the flat part, under " +
    "{fact:varix.none}, too small to count as a varix. Banding left portal pressure unchanged, and the varix grows back to the line within months (see " +
    "Preventing the next bleed). The ring marks him after the TIPS. The cause was never removed, so each treatment delayed progression and none stopped it. " +
    "Wall stress rises faster than the diameter because it grows with both the transmural pressure and the radius (Laplace's law). Baveno VIII combines " +
    "carvedilol with banding after a bleed and advises considering a TIPS when bleeding continues. Real patients vary far more than the points on this " +
    "line. Sources: Baveno VIII 4.8, 4.13; AASLD 2024 p. 1193.",
   "ask": [
    "Which of his treatments removed the varix without lowering the HVPG?",
    "Banding: it obliterates the varix but leaves portal pressure unchanged, so the varix recurs after the bands slough."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "varix",
    "asc",
    "shunt"
   ],
   "asc": false,
   "rowHead": "Step",
   "vs": "first",
   "focusRow": "tips",
   "of": [
    {
     "id": "d0",
     "kicker": "Year 0",
     "title": "Compensated"
    },
    {
     "id": "carv",
     "kicker": "Year 2",
     "title": "CSPH, carvedilol"
    },
    {
     "id": "diuretics",
     "kicker": "Year 6",
     "title": "Ascites, diuretics"
    },
    {
     "id": "bands",
     "kicker": "Year 8",
     "title": "First bleed, banding"
    },
    {
     "id": "tips",
     "kicker": "Year 9",
     "title": "Rebleed, TIPS"
    },
    {
     "id": "he",
     "kicker": "Year 9",
     "title": "Encephalopathy"
    }
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Each treatment helped for a time; none removed the cause",
   "line": "Each treatment lowered portal pressure for a time. Each decision followed a guideline, and the last is the transplant evaluation.",
   "notes": "In the table, each row is one of his visits. The HVPG, varices and ascites columns show where each treatment helped, and the shunt column shows the " +
    "shunt fraction the TIPS created. Removing the cause would have been the best treatment; in this patient it never happened.",
   "ask": [
    "Which treatment lowered the portal pressure the most in this case?",
    "The TIPS. It also sent the most portal blood past the liver."
   ]
  }
 ],
 "topic": "more",
 "short": "One patient, ten years",
 "head": "Ten years"
};
export const TEN_YEARS: CopiedDeck = expandFactsIn(TEN_YEARS_DATA);
