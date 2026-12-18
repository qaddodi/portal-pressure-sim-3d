// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "tips-candidacy" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TIPS_CANDIDACY_DATA: CopiedDeck = {
 "id": "tips-candidacy",
 "level": "advanced",
 "title": "Who should get a TIPS",
 "minutes": 15,
 "objectives": [
  "Name who qualifies for a preemptive, a late, a rescue and an elective TIPS",
  "Know what weighs against an elective TIPS, and what does not rule one out by itself",
  "Read the gradients with the right atrial pressure before deciding"
 ],
 "checks": [
  [
   "A man bleeds from varices and banding controls it. He is Child–Pugh C 11 with a bilirubin of 6 mg/dL. Does the bilirubin rule out a preemptive TIPS?",
   "No. Once he meets the criteria, a high bilirubin and the MELD score are not absolute contraindications (Baveno VIII 5.33). Place the stent within {fact:tips.window.max}, ideally within 24."
  ],
  [
   "A woman with refractory ascites has a MELD of 22. Is she a candidate for an elective TIPS?",
   "A poor one: a high MELD argues against an elective TIPS. Evaluate her for liver transplant, with LVP and albumin meanwhile."
  ],
  [
   "In right heart failure with severe tricuspid regurgitation and ascites, the PPG is 13 mmHg and the right atrial pressure 18 mmHg. Why is a TIPS not the right first treatment?",
   "Congestion, not only sinusoidal resistance, drives the ascites, and a stent adds preload to a right atrium that is already overloaded. Treat the heart first."
  ],
  [
   "Which findings alone neither indicate nor exclude a TIPS?",
   "Frailty or sarcopenia (4.19), an age ≥70 in refractory ascites (judged case by case, 6.8), a liver tumor off the stent tract (4.15) and an old episode of encephalopathy (6.15)."
  ]
 ],
 "summary": "Nine patients, one decision each, ending on a comparison of what the stent did in each and what was decided.",
 "slides": [
  {
   "id": "pre",
   "preset": "cirr-decomp",
   "action": {
    "kind": "band"
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 54-year-old man with alcohol-associated cirrhosis bled from varices; banding controlled it. Child–Pugh C 12, bilirubin 5.2 mg/dL, MELD 23, creatinine 1.1 mg/dL.",
   "caseQ": "Is he too sick for a TIPS?",
   "tool": {
    "kind": "criteria",
    "title": "Preemptive TIPS",
    "short": "Preemptive",
    "lead": "Any one of these is enough.",
    "rule": "Baveno VIII 5.31, 5.33",
    "rows": [
     {
      "text": "Child–Pugh C",
      "cut": "C 10–13",
      "note": "C 12",
      "met": true,
      "lit": true
     },
     {
      "text": "Child–Pugh B, active bleeding at endoscopy",
      "cut": "B 8–9",
      "note": "not B"
     },
     {
      "text": "HVPG, where measured",
      "cut": "{fact:tips.preemptive.hvpg}",
      "note": "not given"
     }
    ],
    "verdict": "He qualifies."
   },
   "kicker": "Bleeding",
   "site": "sin",
   "title": "A high bilirubin and MELD do not rule out a preemptive TIPS",
   "line": "Place a covered TIPS within {fact:tips.window.max}, ideally within 24, to lower the PPG of {ppg}. Once he meets the criteria, his bilirubin and MELD do not exclude it.",
   "notes": "Baveno VIII sets the criteria for a preemptive TIPS after esophageal or gastroesophageal varix type 1 (GOV1) bleeding: Child–Pugh C 10 to 13, " +
    "Child–Pugh B above 7 with active bleeding at the first upper endoscopy (EGD), or an HVPG of {fact:hvpg.ormore-20-mmhg} or more at the time of the " +
    "bleed. Acute-on-chronic liver failure, overt encephalopathy and severe alcohol-associated hepatitis are not absolute contraindications once these " +
    "criteria are met. AASLD 2024 gives the same Child–Pugh criteria, and its text adds that mortality after a preemptive TIPS is high when the MELD score " +
    "is above 19 but still lower than with standard therapy, and that transplant candidacy is assessed promptly. Sources: Baveno VIII 5.31, 5.33; AASLD " +
    "2024 statement 32.",
   "ask": [
    "Which findings do not exclude a preemptive TIPS in a patient who meets the criteria?",
    "Acute-on-chronic liver failure, overt encephalopathy, a high bilirubin, the MELD score and severe alcohol-associated hepatitis (Baveno VIII 5.33)."
   ]
  },
  {
   "id": "trials",
   "preset": "cirr-decomp",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "tool": {
    "kind": "trialpair",
    "ids": [
     "earlytips",
     "gavaprosec"
    ]
  },
   "question": "The first preemptive TIPS trial enrolled esophageal bleeds. Does a preemptive TIPS help after a fundal bleed?",
   "kicker": "Bleeding",
   "site": "sin",
   "title": "A preemptive TIPS helped after fundal bleeds too",
   "line": "In two trials, the first tested a TIPS within the window after a high-risk esophageal bleed, the second after a fundal bleed controlled with glue. " +
    "Both favored the TIPS.",
   "notes": "The first preemptive TIPS trial (García-Pagán, N Engl J Med 2010) enrolled patients at high risk of treatment failure, Child–Pugh C or Child–Pugh B " +
    "still bleeding at endoscopy, and assigned them to a covered TIPS within the window or to drugs with band ligation; more patients were alive at a year " +
    "with the TIPS. It is the basis of the Baveno VIII recommendation for esophageal and GOV1 bleeds. GAVAPROSEC (Cervoni, Lancet Gastroenterol Hepatol " +
    "2025) took patients whose fundal (GOV2 or IGV1) bleed was controlled with glue and assigned them to a preemptive TIPS or to glue with a beta-blocker; " +
    "more patients were alive without significant rebleeding at a year with the TIPS. After a GOV2 or IGV1 bleed, Baveno VIII makes a TIPS, with or without " +
    "embolization, as soon as possible the preferred definitive treatment. Both were small, open-label trials from expert centers, so the reported shares " +
    "are imprecise and should be quoted as published, not from memory. Sources: Baveno VIII 5.31, 5.41.",
   "ask": [
    "After a fundal variceal bleed controlled with glue, what is the preferred definitive treatment?",
    "A TIPS, with or without embolization, as soon as possible (Baveno VIII 5.41), supported by GAVAPROSEC."
   ]
  },
  {
   "id": "pre-age",
   "preset": "cirr-decomp",
   "action": {
    "kind": "band"
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 79-year-old woman with MASLD cirrhosis bled from varices; banding controlled it. Child–Pugh C 12, creatinine 1.3 mg/dL, no heart failure.",
   "caseQ": "Does she get the same TIPS?",
   "tool": {
    "kind": "criteria",
    "title": "Preemptive TIPS criteria beside Child–Pugh",
    "short": "Criteria",
    "lead": "Beside the Child–Pugh criteria, from the footnote of the bleeding algorithm.",
    "rule": "Baveno VIII Fig. 3",
    "rows": [
     {
      "text": "Age",
      "cut": "{fact:tips.preemptive.trial-age}",
      "note": "79",
      "lit": true
     },
     {
      "text": "Creatinine",
      "cut": "{fact:creatinine.lt-3-mgdl}",
      "note": "1.3"
     },
     {
      "text": "No heart failure",
      "note": "none"
     }
    ]
   },
   "kicker": "Bleeding",
   "site": "sin",
   "title": "Age is one of the preemptive TIPS criteria",
   "line": "She qualifies on Child–Pugh, and her kidney and heart are within the trials' limits. At 79 she is past the age Baveno VIII names for a preemptive TIPS, so for now she has carvedilol and banding. Her PPG is {ppg}.",
   "notes": "The preemptive TIPS trials behind Baveno VIII 5.31 enrolled patients {fact:tips.preemptive.trial-age} with a creatinine under " +
    "{fact:creatinine.under-3-mgdl} and no heart failure, and so left out older patients, severe kidney disease and heart failure. The footnote of the " +
    "Baveno VIII bleeding algorithm (Fig. 3) makes the same three conditions part of the preemptive TIPS criteria, and age above 75 is research question " +
    "RA5.10. She meets the Child–Pugh criterion of 5.31 but not the age condition, so she receives carvedilol and banding, and a TIPS is reconsidered if " +
    "she rebleeds or if bleeding is not controlled. Sources: Baveno VIII 4.13, 5.31, 5.36, 5.37, Fig. 3, RA5.10; AASLD 2024.",
   "ask": [
    "Name the conditions beside the Child–Pugh criteria for a preemptive TIPS.",
    "Age {fact:tips.preemptive.trial-age}, creatinine {fact:creatinine.lt-3-mgdl} and no heart failure (the footnote of Baveno VIII Fig. 3)."
   ]
  },
  {
   "id": "late",
   "preset": "cirr-decomp",
   "action": {
    "kind": "band"
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 52-year-old man with alcohol-associated cirrhosis bled from varices on a Friday night, and banding controlled it. Child–Pugh C 10, " +
    "creatinine 1.0 mg/dL, no heart failure. The first slot for a TIPS is on day 5.",
   "caseQ": "The 72-hour window has passed. Is a TIPS still worth placing?",
   "tool": {
    "kind": "criteria",
    "title": "Past the 72-hour window",
    "short": "Late TIPS",
    "lead": "He met the preemptive criteria and missed the window.",
    "rule": "Baveno VIII 5.32",
    "rows": [
     {
      "text": "Child–Pugh C 10–13",
      "cut": "{fact:tips.within-2-weeks}",
      "note": "C 10, day 5",
      "met": true,
      "lit": true
     },
     {
      "text": "Child–Pugh B, active bleeding",
      "cut": "{fact:tips.within-1-week}",
      "note": "not B"
     }
    ],
    "verdict": "On day 5 a TIPS may still help."
   },
   "kicker": "Bleeding",
   "site": "sin",
   "title": "Past the window, a TIPS may still help",
   "line": "He met the preemptive criteria, but the stent comes on day 5. He is Child–Pugh C, and day 5 is {fact:tips.within-2-weeks}, " +
    "the window Baveno VIII allows, so the TIPS is placed. His PPG is {ppg}.",
   "notes": "Baveno VIII adds a new statement (level of evidence 4, a weak recommendation) for the patient who meets the preemptive TIPS criteria but misses the " +
    "preferred window: a later TIPS, inside the windows given for Child–Pugh C and for Child–Pugh B with active bleeding, may still provide benefit. The " +
    "window remains the target, because the preemptive recommendation asks for the stent within {fact:tips.window.max}, ideally " +
    "{fact:tips.within-24-hours}. The later-TIPS statement is meant for the patient who bleeds before a weekend or presents to a center without TIPS on " +
    "site; AASLD 2024 adds that transfer to a center that can place one should be considered. Sources: Baveno VIII 5.31, 5.32.",
   "ask": [
    "He met the preemptive criteria, but no TIPS could be placed within the window. What does Baveno VIII say?",
    "A TIPS {fact:tips.within-2-weeks} in Child–Pugh C 10 to 13, or {fact:tips.within-1-week} in Child–Pugh B above 7 with active bleeding, may still provide benefit (5.32, weak)."
   ]
  },
  {
   "id": "rescue",
   "question": "A man bled at Child–Pugh B 8 with no active bleeding at endoscopy, short of the preemptive criteria. He rebleeds on carvedilol and banding. What now?",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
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
   "days": 30,
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "TIPS after a bleed",
    "short": "After a bleed",
    "lead": "Either one is an indication.",
    "rule": "Baveno VIII 4.13, 5.35 to 5.37",
    "rows": [
     {
      "text": "**Rebleeding** despite carvedilol and **banding**",
      "note": "rebled",
      "met": true,
      "lit": true
     },
     {
      "text": "Bleeding **not controlled** by drugs and banding",
      "note": "not this"
     }
    ],
    "verdict": "He rebled on both: a rescue TIPS is considered."
   },
   "kicker": "Bleeding",
   "site": "sin",
   "title": "Rebleeding despite carvedilol and banding calls for a rescue TIPS",
   "line": "On carvedilol and after banding his PPG is {ppg}. The bleed has returned despite both, an indication to consider TIPS. Bleeding that will not stop is " +
    "bridged by a covered esophageal stent, preferred over balloon tamponade, to a salvage TIPS.",
   "notes": "Baveno VIII says a TIPS should be considered for bleeding despite secondary prophylaxis, and the prophylaxis it names is carvedilol or a nonselective " +
    "beta-blocker (NSBB) plus banding; this is a rescue TIPS. A salvage TIPS is for bleeding that drugs and endoscopy do not control, or that returns " +
    "{fact:interval.within-5-days}, which Baveno VIII defines as treatment failure; it is considered regardless of age, Child–Pugh class or MELD score, " +
    "case by case. AASLD 2024 uses the two words differently, since it also calls an early rebleed despite vasoactive therapy and banding a rescue " +
    "TIPS, and these notes keep the Baveno VIII meaning. A preemptive TIPS is decided in the first 72 hours on the criteria of Baveno VIII 5.31; a rescue " +
    "TIPS comes after prophylaxis has failed, in a patient who did not meet them. The esophageal stent that Baveno VIII describes is a dedicated covered " +
    "self-expanding metal stent, and it bridges to TIPS or transplant. AASLD 2024 notes that these stents are not FDA approved in the United States and " +
    "recommends a covered esophageal stent where available, or balloon tamponade, as the bridge, so in most US centers the bridge is balloon tamponade; the " +
    "bridge itself is described in {talk:variceal-bleed}. AASLD 2024 also recommends TIPS especially when the rebleed comes within the first 6 weeks, and " +
    "as the first treatment to prevent rebleeding only in patients who have another indication. Sources: Baveno VIII 4.13, 5.16, 5.35, 5.36, 5.37; AASLD " +
    "2024 statements 34, 35.",
   "ask": [
    "What is the difference between a rescue and a salvage TIPS?",
    "Salvage: bleeding that drugs and banding do not control, or that returns {fact:interval.within-5-days}. Rescue: a later rebleed despite carvedilol and banding."
   ]
  },
  {
   "title": "Ascites back after every paracentesis calls for TIPS",
   "line": "Her ascites is {asc} with a PPG of {ppg}. Her liver, heart and kidneys pass the checks, so TIPS is considered, and discussed together with liver transplant.",
   "cite": "Baveno VIII 6.3, 6.4",
   "ask": [
    "What does Baveno VIII advise for recurrent ascites, and what is discussed with it?",
    "Consider TIPS, and discuss TIPS and liver transplant together (6.3, 6.4)."
   ],
   "caseQ": "Is she a candidate for TIPS?",
   "site": "sin",
   "cam": "fit",
   "data": "tiles",
   "key": [
    "asc"
   ],
   "params": {
    "diuretics": false,
    "albumin": 2.5
   },
   "preset": "cirr-decomp",
   "relax": 200,
   "tiles": [
    "asc",
    "ppg"
   ],
   "tool": {
    "kind": "trial",
    "id": "covered"
   },
   "id": "ascites",
   "vignette": "A 61-year-old woman with alcohol-associated cirrhosis needs a 5 L paracentesis every two weeks on full diuretics. MELD 11, no encephalopathy, normal echocardiogram.",
   "kicker": "Ascites",
   "notes": "Baveno VIII grades the recommendation for TIPS in recurrent or refractory ascites level 1, strong, and recommends that it be discussed jointly with " +
    "liver transplantation; renal function is staged first. Recurrent ascites returns on three or more occasions {fact:interval.within-12-months} despite " +
    "sodium restriction and diuretics; refractory ascites cannot be mobilized, recurs early, or cannot be treated with diuretics because of their " +
    "complications. The covered-stent trial enrolled patients who needed repeated large-volume paracentesis, and its results are summarized with this case. " +
    "Careful selection is the key to success: the benefit is largest in younger patients with a low MELD score, with a smaller covered stent and a complete " +
    "response. Sources: Baveno VIII 6.3, 6.4, 6.9; AASLD 2021."
  },
  {
   "title": "The stent reduces the ascites but bypasses the sinusoids",
   "line": "Two months on, the ascites is {asc} and the PSG {ppg}; {shunt} of the blood bypasses the liver, yet liver blood flow holds at {liver} of normal as the artery makes up the difference.",
   "ask": [
    "What does the liver lose when a TIPS clears ascites?",
    "Portal perfusion: much of the portal blood bypasses the liver, and the artery makes up the liver's blood flow."
   ],
   "site": "sin",
   "cam": "liver",
   "data": "tiles",
   "days": 60,
   "key": [
    "asc"
   ],
   "lapse": {
    "seconds": 8,
    "from": "Before the stent",
    "to": "Two months later"
   },
   "lens": "flow",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "liver"
    ],
    "keepTiles": true,
    "title": "Ascites and liver blood flow over two months"
   },
   "id": "price",
   "kicker": "Ascites",
   "tiles": [
    "asc",
    "shunt",
    "ppg",
    "una",
    "renin"
   ],
   "delta": "ascites",
   "notes": "The stent gives portal blood a low-resistance path to the right heart. The portal pressure falls, the fluid stops forming and the ascites drains; in " +
    "this illustration the ascites falls within weeks, though not to zero. In patients it takes {fact:interval.range-4-to-6-months}, about 80% clear " +
    "it, and diuretics are used with caution meanwhile. A stent of {fact:tips.stent.range} gives less encephalopathy than a wider one without losing " +
    "control of the ascites. The share of the blood that bypasses the liver is called the shunt fraction; it counts both the portal blood and the arterial " +
    "blood that leaves through the stent. The renal measurements show why the fluid stops forming: with the stent the kidney stops retaining sodium, so the " +
    "urine sodium rises and the renin falls over the weeks. Quiroga and colleagues found the same in 17 patients with refractory ascites a month after a " +
    "TIPS: more sodium in the urine and less plasma renin, with the arterial pressure unchanged (Hepatology 1995). Sources: AASLD 2021; Baveno VIII 6.5; " +
    "PMID 7705810."
  },
  {
   "title": "Fibrosis decides how much liver blood flow a stent leaves",
   "line": "In this liver the stent leaves {liver} of normal liver blood flow and a model HE risk index of {he} (0 to 1, not a chance of HE). A less fibrotic " +
     "liver keeps more flow, a more fibrotic one keeps less.",
   "ask": [
    "Why does the same stent leave less flow in a more fibrotic liver?",
    "The fibrotic liver offers more resistance, so more of the portal blood takes the stent and less is left for the sinusoids."
   ],
   "site": "sin",
   "cam": "liver",
   "compare": [
    {
     "label": "Less fibrosis",
     "short": "Less",
     "preset": "cirr-decomp",
     "params": {
      "diuretics": false,
      "albumin": 2.5,
      "cirrhosis": 0.7,
      "tips": {
       "on": true,
       "d": 8
      }
     },
     "days": 60,
     "title": "The same stent leaves more liver blood flow in a less fibrotic liver",
     "line": "In a less fibrotic liver the stent leaves {liver} of normal liver blood flow and a model HE risk index of {he}. A more fibrotic liver keeps less flow."
    },
    {
     "label": "This liver",
     "short": "This",
     "own": true
    },
    {
     "label": "More fibrosis",
     "short": "More",
     "preset": "cirr-decomp",
     "params": {
      "diuretics": false,
      "albumin": 2.5,
      "cirrhosis": 0.95,
      "tips": {
       "on": true,
       "d": 8
      }
     },
     "days": 60,
     "title": "The same stent leaves less liver blood flow in a more fibrotic liver",
     "line": "In a more fibrotic liver the stent leaves {liver} of normal liver blood flow and a model HE risk index of {he}. A less fibrotic liver keeps more flow."
    }
   ],
   "data": "tiles",
   "key": [
    "liver"
   ],
   "lens": "flow",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tiles": [
    "liver",
    "he"
   ],
   "tool": {
    "kind": "curve",
    "param": "cirrhosis",
    "from": 0.6,
    "to": 1,
    "step": 0.05,
    "days": 60,
    "lines": [
     "liver",
     "he"
    ]
   },
   "id": "reserve",
   "kicker": "The liver",
   "notes": "The illustration varies only the degree of fibrosis; it has no MELD score or bilirubin. The HE risk index is built from the share of the blood that " +
    "bypasses the liver and the flow that still reaches it; it is a construct of this illustration, not a validated clinical score, and it does not " +
    "estimate the probability of encephalopathy. AASLD 2021 reports that the survival benefit of TIPS in refractory ascites is largest in patients with a " +
    "low MELD score, and that a high MELD makes a poor candidate (see the following case)."
  },
  {
   "id": "meld",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5,
    "cirrhosis": 0.95
   },
   "relax": 200,
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "liver"
   ],
   "key": [
    "liver"
   ],
   "vignette": "A 59-year-old man with alcohol-associated cirrhosis has refractory ascites. Bilirubin 4.1 mg/dL, INR 1.8, creatinine 1.4 mg/dL: MELD 22.",
   "caseQ": "Should he get an elective TIPS?",
   "tool": {
    "kind": "criteria",
    "title": "Before an elective TIPS",
    "short": "Elective",
    "lead": "Each makes a poor result more likely.",
    "against": true,
    "rows": [
     {
      "text": "A high **MELD score**",
      "cut": "{fact:tips.elective.meld}",
      "note": "MELD 22",
      "met": true,
      "lit": true
     },
     {
      "text": "Advanced age, **cardiopulmonary insufficiency** or **sarcopenia**",
      "note": "none"
     },
     {
      "text": "**Renal function** staged",
      "note": "creatinine 1.4"
     }
    ],
    "verdict": "A poor candidate: evaluate for liver transplant first."
   },
   "kicker": "The liver",
   "site": "sin",
   "title": "A high MELD argues against an elective TIPS",
   "line": "A MELD that does not exclude a preemptive TIPS argues against an elective one: before any stent, his liver blood flow is only {liver} of normal.",
   "notes": "AASLD 2021 regards patients with a MELD score of 18 or more as in general poor candidates for TIPS, but Baveno VIII sets no MELD threshold for TIPS " +
    "(the only MELD 18 in Baveno VIII is the risk of post-banding ulcer bleeding). Advanced age, cardiopulmonary insufficiency and sarcopenia " +
    "predispose to more complications and to encephalopathy, and patients with refractory ascites and liver dysfunction that precludes TIPS should be " +
    "considered for liver transplant. For a bleed that meets the preemptive criteria the stent is lifesaving and the alternative is worse, so the same MELD " +
    "is accepted there. Baveno VIII advises discussing TIPS and transplant together and staging renal function. Sources: Baveno VIII 5.33, 5.47, 6.4, 6.9; " +
    "AASLD 2021.",
   "ask": [
    "Why can the same MELD allow a preemptive TIPS and argue against an elective one?",
    "In a bleed that meets the criteria the stent saves lives and waiting is worse; in ascites the survival benefit is smaller and not urgent, and a failing liver is harmed by the lost portal perfusion."
   ]
  },
  {
   "id": "heart",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "contractility": 0.5,
    "tr": 0.8
   },
   "action": {
    "kind": "retain",
    "mL": 800
   },
   "days": 60,
   "lens": "pressure",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "RA"
   ],
   "sites": [
    "ra"
   ],
   "data": "tiles",
   "tiles": [
    "ra",
    "pv"
   ],
   "key": [
    "ra"
   ],
   "vignette": "A 66-year-old man with MASLD cirrhosis has ascites that returns after every paracentesis. His jugular veins are distended with large v waves, and the " +
    "echocardiogram shows severe tricuspid regurgitation with a dilated, poorly contracting right ventricle.",
   "caseQ": "Will a TIPS clear it?",
   "kicker": "The heart",
   "site": "cardiac",
   "title": "A raised right atrial pressure points to the heart",
   "line": "His right atrial pressure is {ra}, and the portal vein pressure is {pv}. The HVPG of {hvpg} and the PPG of {ppg} are measured against the same raised pressure, so they understate it: congestion, not only sinusoidal resistance, drives the ascites.",
   "notes": "Right-sided congestion lifts the free and the wedged hepatic vein pressures together, so in pure congestion the HVPG stays normal or low; in this " +
    "patient the HVPG is still raised, which suggests that both the liver and the heart contribute. The PPG understates the portal pressure itself because " +
    "the pressure in the inferior vena cava (IVC), its reference, rises with the right atrium. A high ascitic fluid protein ({fact:protein.gt-2p5-gdl}) " +
    "also points to a cardiac source. He has right heart failure with tricuspid regurgitation on top of his cirrhosis; the regurgitant jet carries the " +
    "atrial pressure back into the hepatic veins, so the hepatic and portal Doppler become pulsatile (see {talk:outflow}). Baveno VIII names cardiac " +
    "failure with encephalopathy as the risk of overshunting, and cardiopulmonary insufficiency is among the risks of complications after TIPS. None of the " +
    "guidelines here gives a right atrial pressure above which a TIPS is refused; the app's rating of it (high above {fact:pressure.above-8-mmhg}) is its " +
    "own. Sources: Baveno VIII 6.5; AASLD 2021.",
   "ask": [
    "In ascites, which reading beside the gradients tells you the heart is the cause?",
    "The right atrial pressure: it lifts the free and wedged pressures together, so the gradients stay low while the portal pressure is high."
   ]
  },
  {
   "id": "heart-stent",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 1,
   "lens": "heat",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "RA"
   ],
   "sites": [
    "ra"
   ],
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "data": "tiles",
   "tiles": [
    "ra",
    "co"
   ],
   "key": [
    "ra"
   ],
   "delta": "heart",
   "kicker": "The heart",
   "site": "cardiac",
   "title": "A stent sends more blood to a right atrium that is already full",
   "line": "With the stent, the right atrium rises from {ra@heart} to {ra} and cardiac output from {co@heart} to {co}. The portosystemic gradient falls to {ppg}, and the heart is no better.",
   "notes": "On the first day after the stent, portal blood reaches the right atrium without passing the liver. In the weeks after, the ascites drains and the " +
    "right atrium falls, but it stays high. A congested heart is assessed and treated first, with the cardiologist, before any shunt is placed. The " +
    "footnote of the Baveno VIII bleeding algorithm (Fig. 3) names the absence of heart failure among the conditions for a preemptive TIPS.",
   "ask": [
    "Why does a TIPS add load to a failing heart?",
    "It returns portal blood straight to the right atrium, so venous return and preload rise."
   ]
  },
  {
   "id": "he",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5,
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "relax": 200,
   "days": 30,
   "lens": "flow",
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "trial",
    "id": "rifaximin",
    "at": "ascites"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "liver"
   ],
   "key": [
    "he"
   ],
   "vignette": "A 63-year-old woman with refractory ascites had one episode of overt encephalopathy after a GI bleed two years ago. She takes lactulose. MELD 12.",
   "caseQ": "Does that rule out a TIPS?",
   "kicker": "The brain and age",
   "site": "sin",
   "title": "Past overt encephalopathy is a reason to prepare, not to refuse",
   "cite": "Baveno VIII 6.14 to 6.16",
   "line": "Baveno VIII asks for her encephalopathy history and medicines to be reviewed, and for rifaximin to be considered before the stent. The model's HE " +
     "risk index with the stent is {he} (0 to 1, not a chance of HE).",
   "notes": "For an elective TIPS, Baveno VIII asks for a review of the encephalopathy history and medicines and for rifaximin to be considered, and rifaximin is a " +
    "strong recommendation; it adds that a past episode is not an absolute contraindication and that the decision is individualized. The rifaximin trial " +
    "enrolled patients scheduled for TIPS for ascites or to prevent rebleeding. A smaller stent also lowers the risk. If encephalopathy returns after the " +
    "stent despite treatment, reducing or occluding the stent may be considered. Sources: Baveno VIII 6.5, 6.14, 6.15, 6.16, 6.17; AASLD 2021.",
   "ask": [
    "Is a past episode of overt encephalopathy an absolute contraindication to an elective TIPS?",
    "No. It is reviewed, rifaximin is considered, and the decision is individualized (6.14 to 6.16)."
   ]
  },
  {
   "id": "age",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5
   },
   "relax": 200,
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "ppg"
   ],
   "key": [
    "asc"
   ],
   "vignette": "A 72-year-old man has cirrhosis and refractory ascites. He is frail and has lost muscle mass. MELD 13, creatinine 1.2 mg/dL, no heart failure, no encephalopathy.",
   "caseQ": "Do age and frailty exclude a TIPS?",
   "tool": {
    "kind": "criteria",
    "title": "Age, frailty and cancer",
    "short": "Age and frailty",
    "ticks": false,
    "rule": "Baveno VIII 4.15, 4.19, 6.8",
    "rows": [
     {
      "text": "Age ≥70, refractory ascites: **case by case**",
      "note": "age 72",
      "met": true,
      "lit": true
     },
     {
      "text": "**Frailty** or sarcopenia alone: neither indicates nor excludes",
      "note": "frail"
     },
     {
      "text": "**Liver cancer**: only a tumor on the stent tract excludes",
      "note": "none"
     }
    ],
    "verdict": "A candidate to discuss, not a refusal."
   },
   "kicker": "The brain and age",
   "site": "sin",
   "title": "Age and frailty alone neither indicate nor exclude a TIPS",
   "line": "At 72 he is judged case by case, and frailty alone does not decide. What counts is the whole picture, with TIPS and liver transplant discussed together.",
   "notes": "Baveno VIII addresses recurrent or refractory ascites or hydrothorax in selected adults of 70 years or more, weighing benefit and risk (weak " +
    "recommendation). Sarcopenia and frailty can improve after TIPS but also predict poor outcomes, so they are weighed in the work-up, and a liver tumor " +
    "is not an absolute contraindication unless it lies along the TIPS tract. The age range of the preemptive TIPS trials " +
    "({fact:tips.preemptive.trial-age}) belongs to a different decision. Sources: Baveno VIII 4.15, 4.19, 6.8.",
   "ask": [
    "Do an age ≥70 and frailty exclude a TIPS for refractory ascites?",
    "No. Age is judged case by case (6.8) and frailty alone neither indicates nor excludes it (4.19)."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "ppg",
    "liver",
    "ra",
    "he"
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
     "id": "pre",
     "kicker": "Bleeding",
     "title": "Controlled bleed, Child–Pugh C 12",
     "note": "Preemptive TIPS: controlled bleed, Child–Pugh C 12"
    },
    {
     "id": "rescue",
     "kicker": "Bleeding",
     "title": "Rebleed on carvedilol and banding",
     "note": "Rescue TIPS: rebleed despite carvedilol and banding"
    },
    {
     "id": "ascites",
     "kicker": "Ascites",
     "title": "Recurrent ascites, MELD 11",
     "note": "Consider TIPS: recurrent ascites, MELD 11"
    },
    {
     "id": "meld",
     "kicker": "Ascites",
     "title": "Refractory ascites, MELD 22",
     "note": "Transplant evaluation first: MELD 22"
    },
    {
     "id": "heart",
     "kicker": "Ascites",
     "title": "Right heart failure, severe TR",
     "note": "Cardiac evaluation first: right heart failure"
    }
   ],
   "kicker": "Summary",
   "title": "The indication, liver, heart and brain decide",
   "line": "The indication comes first; hepatic, cardiac, renal and neurologic status then decide whether the benefit outweighs the risk.",
   "notes": "Across the nine patients, each stent lowers the PPG, and the wider the stent, the more portal blood it returns directly to the right atrium. Portal " +
    "decompression therefore comes with less portal perfusion of the liver and more cardiac preload. A failing liver cannot spare the portal blood and a " +
    "congested heart cannot take the extra volume, so an elective TIPS for ascites is weighed against both; a preemptive or rescue TIPS for a bleed goes " +
    "ahead more readily. A remote episode of encephalopathy, age and frailty are weighed with the rest and decide alone only when the guideline says so.",
   "ask": [
    "Which two organs does an elective TIPS for ascites stress the most?",
    "The liver, which loses portal perfusion, and the heart, which receives the shunted blood as added preload."
   ],
   "note": "Decision and reason"
  }
 ],
 "topic": "more",
 "short": "Who should get a TIPS",
 "head": "TIPS candidacy"
};
export const TIPS_CANDIDACY: CopiedDeck = expandFactsIn(TIPS_CANDIDACY_DATA);
