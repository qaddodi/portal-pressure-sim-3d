// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "landmark-trials",
 "level": "advanced",
 "title": "Landmark trials, replayed on the model",
 "minutes": 14,
 "sections": [
  [
   "Compensated, with CSPH",
   [
    "Compensated, with CSPH"
   ]
  ],
  [
   "The first variceal bleed",
   [
    "Variceal bleeding"
   ]
  ],
  [
   "Recurrent ascites",
   [
    "Recurrent ascites"
   ]
  ],
  [
   "After the stent",
   [
    "After the stent"
   ]
  ]
 ],
 "objectives": [
  "For each trial, name the decision it settled and who it applies to",
  "Test a patient against a trial's rules; say which the model cannot check",
  "Say what HVPG fall counts as a response; match trials to statements"
 ],
 "summary": "The trials behind beta-blockers, restrictive transfusion, preemptive TIPS and rifaximin, in the order a patient meets them: who was enrolled, and what each found.",
 "checks": [
  [
   "Which trial supports a beta-blocker in compensated cirrhosis with CSPH, and what did it prevent?",
   "PREDESCI (Lancet 2019): fewer patients on a beta-blocker decompensated or died than on placebo, mostly because fewer developed ascites. Baveno VIII 3.15."
  ],
  [
   "Why did a beta-blocker help in PREDESCI but not in the 2005 timolol trial?",
   "PREDESCI enrolled patients with CSPH (HVPG {fact:csph.hvpg}); the timolol trial enrolled patients without varices from an HVPG of 6 mmHg and found no benefit overall, with more adverse events. Varices formed mainly where the HVPG was {fact:hvpg.ge-10-mmhg}, which is why treatment starts at CSPH (Baveno VIII 3.16)."
  ],
  [
   "In a second patient after a variceal bleed, three more units of red cells take the portal vein pressure from 17 to 20 mmHg " +
     "with no change in his liver. What raised it, and what did the transfusion trial find?",
   "Intravascular volume. The trial randomized transfusion thresholds, not numbers of units, so these pressures belong to this patient. " +
     "In the trial the HVPG rose in the first 5 days only in the liberal arm, " +
     "and survival was better with a restrictive threshold of {fact:hemoglobin.thresholdof-7-gdl}."
  ],
  [
   "After an acute variceal bleed, name the three ways a patient qualifies for a preemptive TIPS.",
   "In acute variceal bleeding, a covered TIPS within {fact:tips.window.max}, ideally within 24, for Child–Pugh C 10–13, " +
     "Child–Pugh B >7 with active bleeding at endoscopy, or an HVPG {fact:tips.preemptive.hvpg} at the bleed (Baveno VIII 5.31)."
  ]
 ],
 "topic": "more",
 "short": "Landmark trials replayed",
 "head": "Landmark trials",
 "slides": [
  {
   "id": "predesci",
   "preset": "csph",
   "cam": "fit",
   "tool": {
    "kind": "criteria",
    "title": "Who PREDESCI enrolled",
    "short": "PREDESCI entry",
    "lead": "Every one of these.",
    "rows": [
     [
      "**HVPG** {fact:hvpg.ge-10-mmhg}",
      "hvpg",
      ">=",
      10
     ],
     [
      "No high-risk **varices**",
      "varix",
      "<",
      5
     ],
     [
      "No **ascites**",
      "asc",
      "<",
      0.15
     ],
     {
      "text": "Never **decompensated**",
      "note": "case history",
      "met": true
     }
    ]
   },
   "vignette": "A 50-year-old man has compensated cirrhosis with small esophageal varices. He has never had ascites, variceal bleeding or hepatic encephalopathy.",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Compensated, with CSPH",
   "site": "sin",
   "title": "CSPH and small varices: the patient PREDESCI enrolled",
   "line": "His HVPG is {hvpg} and his varices are small. PREDESCI randomized patients like him to a beta-blocker or placebo and counted who decompensated or died.",
   "notes": "PREDESCI (Villanueva, Lancet 2019) enrolled 201 patients with compensated cirrhosis and clinically significant portal hypertension (CSPH, a hepatic "
     + "venous pressure gradient (HVPG) of {fact:csph.hvpg}), without high-risk varices. Would this man have qualified? Start with disease stage, how portal "
     + "hypertension was established, and the endoscopic findings: his HVPG, his varix size and the absence of ascites can be read from his case, and that he "
     + "has never decompensated comes from his history. A trial shows the outcome: who decompensates, bleeds, develops hepatic encephalopathy (HE) or dies. "
     + "Each trial's own numbers are given with it.",
   "ask": [
    "Which patients did PREDESCI enroll?",
    "Compensated cirrhosis with CSPH (HVPG {fact:csph.hvpg}) and no high-risk varices."
   ]
  },
  {
   "id": "predesci-test",
   "params": {
    "drugs": {
     "propranolol": true
    }
   },
   "cath": "result",
   "cam": "liver",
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
   "delta": "predesci",
   "hvpgResp": "predesci",
   "response": true,
   "kicker": "Compensated, with CSPH",
   "site": "sin",
   "title": "In PREDESCI, how was the beta-blocker chosen?",
   "line": "Propranolol lowers his HVPG from {hvpg@predesci} to {hvpg}. A fall of {fact:nsbb.response.primary} on IV propranolol meant propranolol in the trial; a smaller fall meant carvedilol.",
   "notes": "In PREDESCI the HVPG was measured at baseline, then again after IV propranolol. Carvedilol also lowers intrahepatic resistance, so the beta-blocker "
     + "arm combined both drugs and PREDESCI was not a carvedilol-only trial. Baveno VIII, in its summary of earlier consensus statements, accepts that same "
     + "acute fall as identifying a responder. The propranolol effect shown for this patient is its steady effect, not the acute IV dose. Three strengths of "
     + "response are compared.",
   "ask": [
    "How did PREDESCI choose between propranolol and carvedilol?",
    "By the acute HVPG response to IV propranolol: a fall of {fact:nsbb.response.primary} meant propranolol, a smaller fall carvedilol."
   ]
  },
  {
   "id": "predesci-arms",
   "params": {
    "drugs": {
     "propranolol": true
    }
   },
   "cam": "fit",
   "lens": "since",
   "since": "predesci",
   "sinceLabel": "placebo",
   "ripple": true,
   "tool": {
    "kind": "trial",
    "id": "predesci",
    "at": "predesci",
    "facts": {
     "decompensated": false
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "predesci",
   "compare": [
    {
     "label": "Placebo",
     "slide": "predesci"
    },
    {
     "label": "Beta-blocker",
     "own": true
    }
   ],
   "kicker": "Compensated, with CSPH",
   "site": "sin",
   "title": "In CSPH, did a beta-blocker prevent decompensation?",
   "cite": "Baveno VIII 3.15",
   "line": "On propranolol, chosen by his HVPG fall, his HVPG is {hvpg}, down from {hvpg@predesci}. In PREDESCI, fewer patients on a beta-blocker decompensated, and most of the difference was ascites.",
   "notes": "In this patient propranolol lowers splanchnic inflow and the portal pressure. This patient's pressures cannot show who decompensates, so the outcome "
     + "is the trial's. The composite outcome was decompensation or death, in 16% on a beta-blocker against 27% on placebo (hazard ratio 0.51); ascites "
     + "accounted for most of the difference, with a hazard ratio of 0.44 for ascites alone. Baveno VIII recommends nonselective beta-blockers (NSBBs), "
     + "particularly carvedilol, in compensated cirrhosis with CSPH to prevent decompensation and improve survival. Sources: Baveno VIII 3.15.",
   "ask": [
    "What did PREDESCI find, and which decompensation did the beta-blocker mostly prevent?",
    "Fewer patients decompensated or died on a beta-blocker than on placebo; most of the difference was ascites."
   ]
  },
  {
   "id": "groszmann",
   "preset": "cirr-comp",
   "cam": "fit",
   "tool": {
    "kind": "trialpair",
    "ids": [
     "groszmann",
     "predesci"
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "vignette": "A 54-year-old woman has compensated cirrhosis from hepatitis C. Screening endoscopy showed no varices.",
   "kicker": "Compensated, with CSPH",
   "site": "sin",
   "title": "Did timolol prevent varices or bleeding?",
   "cite": "Baveno VIII 3.16",
   "line": "Another patient's HVPG is {hvpg}: portal hypertension, but {fact:hvpg.lt-10-mmhg|pill}. In the trial, timolol was no better than placebo and added serious adverse events.",
   "notes": "The timolol trial (Groszmann, N Engl J Med 2005) randomized 213 patients with cirrhosis, an HVPG {fact:hvpg.ge-6-mmhg} and no varices to timolol or placebo. Varices "
     + "formed less often when the baseline HVPG was {fact:hvpg.lt-10-mmhg}. Together with PREDESCI, it is why treatment starts at CSPH: below it there is little for a "
     + "beta-blocker to prevent. In this example the drug lowers the HVPG by about the same share at any starting HVPG, so what differs for her is how far she "
     + "is from the pressure at which varices and ascites form. Baveno VIII advises that, without CSPH, NSBBs should not be used to prevent decompensation or "
     + "death. Sources: Baveno VIII 3.16.",
   "ask": [
    "What did the 2005 timolol trial find in patients without varices?",
    "No fewer varices or variceal bleeds than placebo overall, and more serious adverse events. Varices formed mainly where the baseline HVPG was {fact:hvpg.ge-10-mmhg}, so patients without CSPH are not treated."
   ]
  },
  {
   "id": "bleed",
   "preset": "cirr-decomp",
   "action": [
    {
     "kind": "hemorrhage",
     "mL": 1300
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": "fit",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map"
    ]
   },
   "data": "tiles",
   "tiles": [
    "pv"
   ],
   "key": [
    "pv"
   ],
   "vignette": "A 61-year-old man with alcohol-associated cirrhosis, Child–Pugh C 11, presented with hematemesis this morning. A bleeding varix was banded and octreotide is infusing.",
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "After a variceal bleed, how much blood should he get?",
   "line": "One unit of packed red cells brings his blood pressure to {map}. His portal vein pressure is {pv}. The transfusion trial asked when to give the next unit.",
   "notes": "The transfusion trial (Villanueva, N Engl J Med 2013) randomized 921 adults with severe acute upper GI bleeding of any cause, with or without "
     + "cirrhosis, and excluded massive bleeding. One arm was transfused when the hemoglobin fell below {fact:hemoglobin.below-7-gdl} (restrictive), the other below {fact:hemoglobin.below-9-gdl} "
     + "(liberal). The hemoglobin does not fall at the moment of the bleed, because plasma and red cells are lost together; it falls over hours as plasma "
     + "refills the circulation (the {talk:variceal-bleed} talk shows it), so the blood pressure and heart rate show the early loss better than the hemoglobin "
     + "does.",
   "ask": [
    "Which two transfusion thresholds did the trial compare?",
    "A hemoglobin {fact:hemoglobin.lt-7-gdl} (restrictive) and {fact:hemoglobin.lt-9-gdl} (liberal)."
   ]
  },
  {
   "id": "transfusion-arms",
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": "fit",
   "lens": "since",
   "since": "bleed",
   "sinceLabel": "one unit",
   "ripple": true,
   "tool": {
    "kind": "trial",
    "id": "transfusion",
    "at": "bleed"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "key": [
    "pv"
   ],
   "delta": "bleed",
   "compare": [
    {
     "label": "One unit",
     "slide": "bleed"
    },
    {
     "label": "Three units",
     "own": true
    }
   ],
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "What did liberal transfusion do to survival?",
   "cite": "Baveno VIII 5.4",
   "line": "Two more units raise his portal vein pressure from {pv@bleed} to {pv}. In the trial, the HVPG rose in the first 5 days only in the liberal arm.",
   "caveat": "He is Child–Pugh C, the subgroup in which the trial found no survival difference; he illustrates the mechanism, the rise in portal pressure.",
   "notes": "Each unit expands the intravascular volume while intrahepatic resistance stays the same, so the portal pressure rises. In the trial, survival at 6 "
     + "weeks was higher with the restrictive strategy (95% against 91%), and further bleeding was less common. In cirrhosis the benefit was in Child–Pugh A "
     + "and B; in Child–Pugh C there was no difference (hazard ratio 1.04). Baveno VIII advises transfusing restrictively, to a hemoglobin of {fact:hb.transfuse.target}, "
     + "individualized to the patient. Sources: Baveno VIII 5.4.",
   "ask": [
    "Why does a liberal transfusion raise the portal pressure?",
    "It expands the intravascular volume while intrahepatic resistance is unchanged; the trial saw the HVPG rise in the liberal arm."
   ]
  },
  {
   "id": "who-tips",
   "preset": "cirr-decomp",
   "action": [
    {
     "kind": "hemorrhage",
     "mL": 1300
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "band"
    }
   ],
   "days": 1,
   "cam": "fit",
   "tool": {
    "kind": "criteria",
    "title": "Preemptive TIPS",
    "lead": "Any one of these is enough.",
    "rule": "Baveno VIII 5.31",
    "rows": [
     {
      "text": "Child–Pugh C",
      "cut": "C 10–13",
      "note": "C 11",
      "met": true,
      "lit": true
     },
     {
      "text": "Child–Pugh B, active bleeding at endoscopy",
      "cut": "B 8–9",
      "note": "not B"
     },
     [
      "**HVPG** at the bleed {fact:tips.preemptive.hvpg}",
      "hvpg",
      ">=",
      20
     ]
    ],
    "verdict": "He qualifies on the first rule: a covered TIPS within {fact:tips.window.max}."
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "Which patients qualify for a preemptive TIPS?",
   "line": "Child–Pugh C qualifies him for a preemptive TIPS. His HVPG of {hvpg} would not: that criterion needs {>=20 mmHg} at the bleed.",
   "notes": "Baveno VIII advises a preemptive covered TIPS within {fact:tips.window.max}, ideally within 24, for Child–Pugh C 10–13, Child–Pugh B >7 with active bleeding at "
     + "endoscopy, or an HVPG {fact:tips.preemptive.hvpg} at the time of the bleed. The first two come from the 2010 preemptive TIPS trial, the third from an earlier trial in "
     + "which the HVPG alone selected the patients. For this patient the HVPG is measured and the Child–Pugh class comes from his history. Sources: Baveno VIII 5.31.",
   "ask": [
    "Name the three criteria for a preemptive TIPS.",
    "Child–Pugh C 10–13; Child–Pugh B >7 with active bleeding at endoscopy; an HVPG {fact:tips.preemptive.hvpg} at the bleed."
   ]
  },
  {
   "id": "earlytips",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "lens": "since",
   "since": "who-tips",
   "sinceLabel": "no stent",
   "ripple": true,
   "tool": {
    "kind": "trial",
    "id": "earlytips",
    "at": "who-tips"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "shunt"
   ],
   "key": [
    "ppg"
   ],
   "delta": "who-tips",
   "compare": [
    {
     "label": "Drugs and EVL",
     "short": "Standard",
     "slide": "who-tips"
    },
    {
     "label": "Preemptive TIPS",
     "own": true
    }
   ],
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "Did a preemptive TIPS improve survival after a high-risk bleed?",
   "cite": "Baveno VIII 5.31",
   "line": "The stent drops his PPG of {ppg@who-tips} to a portosystemic gradient (PSG) of {ppg}, under the {12 mmHg} post-TIPS target. Shunted blood rises from {shunt@who-tips} to {shunt}.",
   "notes": "The early TIPS trial (García-Pagán, N Engl J Med 2010) randomized 63 high-risk patients, Child–Pugh C or B with active bleeding, {fact:interval.within-24-hours} of "
     + "admission, after vasoactive drugs and endoscopic therapy: a covered TIPS within {fact:trial.early-tips.window}, or continued drugs with EVL. Rebleeding or failure to "
     + "control bleeding fell from 14 of 31 to 1 of 32, and 1-year survival was 86% against 61%. AASLD 2024 does not require a beta-blocker once a TIPS brings "
     + "the PSG {fact:psg.target} (stated for gastric varices). Because the sinusoids lose portal perfusion after a TIPS, the stent is reserved for high-risk patients.",
   "ask": [
    "What did the 2010 preemptive TIPS trial find?",
    "In high-risk patients after a controlled variceal bleed, a preemptive covered TIPS improved 1-year survival over drugs and EVL."
   ]
  },
  {
   "id": "lvtips",
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "trialpair",
    "ids": [
     "earlytips",
     "lvtips"
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "delta": "who-tips",
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "Did a larger trial in Child–Pugh B and C find the same?",
   "cite": "Baveno VIII 5.31",
   "line": "This trial enrolled a wider group than today's criteria, any Child–Pugh B or C. Transplant-free survival was again better with a preemptive covered TIPS.",
   "notes": "The second preemptive TIPS trial (Lv, Lancet Gastroenterol Hepatol 2019) randomized 132 patients with Child–Pugh B or C cirrhosis and acute variceal "
     + "bleeding, two to a preemptive covered TIPS for every one to standard care, after vasoactive drugs and endoscopic therapy. The hazard ratio for "
     + "transplant-free survival was 0.50. Today's criteria are narrower than this trial's entry criteria; the stent and its mechanism are the same as in the 2010 "
     + "trial. Sources: Baveno VIII 5.31.",
   "ask": [
    "What did the 2019 preemptive TIPS trial add to the 2010 one?",
    "It enrolled any Child–Pugh B or C patient and again found better transplant-free survival with a preemptive covered TIPS."
   ]
  },
  {
   "id": "monescillo",
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "trialpair",
    "ids": [
     "monescillo",
     "earlytips"
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "delta": "who-tips",
   "kicker": "Variceal bleeding",
   "site": "sin",
   "title": "Where did the HVPG criterion come from?",
   "cite": "Baveno VIII 5.31",
   "line": "In this earlier trial the HVPG alone picked who was randomized: {>=20 mmHg} {fact:interval.within-24-hours} of admission. A preemptive TIPS lowered treatment failure.",
   "notes": "Monescillo (Hepatology 2004) measured the HVPG in 116 patients with acute variceal bleeding treated with sclerotherapy. 52 of them qualified and were randomized, 26 "
     + "to a TIPS {fact:tips.within-24-hours}. Failure rates were 50% in the control arm and 12% in the TIPS arm. The stents were uncovered and the control was "
     + "sclerotherapy, so the trial is the origin of the HVPG criterion in Baveno VIII rather than a test of today's care. This man's HVPG, read before his "
     + "stent, was below that threshold. Sources: Baveno VIII 5.31.",
   "ask": [
    "Which trial gave Baveno VIII its HVPG criterion for a preemptive TIPS?",
    "Monescillo 2004: an HVPG ≥20 mmHg {fact:tips.within-24-hours} of admission selected the patients, and a preemptive TIPS lowered treatment failure."
   ]
  },
  {
   "id": "covered",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false
   },
   "days": 120,
   "ramp": {
    "albumin": [
     2.8,
     2.5
    ]
   },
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
       2.5
      ]
     }
    },
    "event": {
     "action": {
      "kind": "paracentesis",
      "mL": 5000
     }
    },
    "wait": 7,
    "after": 21,
    "then": [
     {
      "name": "No stent",
      "params": {}
     },
     {
      "name": "Covered TIPS",
      "params": {
       "tips": {
        "on": true,
        "d": 8
       }
      }
     }
    ],
    "words": {
     "event": "LVP",
     "before": "Tense ascites",
     "start": "Stent or not",
     "rise": "Refills",
     "axis": "Weeks after LVP",
     "label": "Ascites, liters",
     "title": "Ascites after LVP",
     "short": "After LVP"
    }
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "ppg"
   ],
   "key": [
    "asc"
   ],
   "vignette": "A 60-year-old woman has cirrhosis with ascites that refills within a week of every large-volume paracentesis (LVP) despite diuretics. She has no hepatic encephalopathy.",
   "kicker": "Recurrent ascites",
   "site": "sin",
   "title": "Ascites refills within a week of every LVP: what next?",
   "line": "Her ascites is back within a week of each LVP. The covered TIPS trial enrolled patients who needed ≥2 LVPs over {fact:interval.ge-3-weeks}.",
   "notes": "The graph shows her ascites after an LVP, a week with nothing done, then either no stent or a covered TIPS from that day. The curves illustrate the "
     + "volume after the first drainage; they are not the trial's data. Paracentesis drains the ascites and leaves the portal hypertension that causes it. "
     + "Bureau (Gastroenterology 2017) randomized 62 patients with recurrent ascites in France, 29 to a covered TIPS and 33 to repeated LVP with albumin, and "
     + "followed them for a year. The primary outcome was transplant-free survival.",
   "ask": [
    "Which patients did the covered TIPS trial enroll?",
    "Cirrhosis with recurrent ascites: ≥2 large-volume paracenteses over {fact:interval.ge-3-weeks}."
   ],
   "mark": {
    "organ": "ascites",
    "label": "Ascites {asc}"
   }
  },
  {
   "id": "covered-arms",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 120,
   "ramp": {
    "albumin": [
     2.8,
     2.5
    ]
   },
   "cam": "fit",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "lens": "since",
   "since": "covered",
   "sinceLabel": "no stent",
   "ripple": true,
   "tool": {
    "kind": "trial",
    "id": "covered",
    "at": "covered"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "ppg"
   ],
   "key": [
    "asc"
   ],
   "delta": "covered",
   "compare": [
    {
     "label": "No stent",
     "slide": "covered"
    },
    {
     "label": "Covered TIPS",
     "short": "TIPS",
     "own": true
    }
   ],
   "kicker": "Recurrent ascites",
   "site": "sin",
   "title": "In recurrent ascites, did a covered TIPS improve survival?",
   "cite": "Baveno VIII 6.3",
   "line": "The stent lowers her gradient from a PPG of {ppg@covered} to a PSG of {ppg}, and the ascites stops reforming: {asc} now.",
   "notes": "The trial enrolled a small, selected group with recurrent ascites, not all patients with refractory ascites. At 1 year, transplant-free survival was 93% "
     + "after a covered TIPS and 52% with repeated LVP and albumin; the estimated probability of remaining free of encephalopathy was 65% in each group "
     + "(Bureau, Gastroenterology 2017). Encephalopathy was not the primary end point, and equal percentages do not show equal risk. With the portal pressure "
     + "down, the sinusoids no longer filter more than the lymphatics carry. The model does not simulate survival, so these results are the trial's. Baveno "
     + "VIII advises that patients with recurrent or refractory ascites should be considered for TIPS. Sources: Baveno VIII 6.3.",
   "ask": [
    "Why does ascites reaccumulate after paracentesis but not after a TIPS?",
    "Paracentesis drains it and leaves the portal hypertension that caused it; a TIPS lowers the portal pressure."
   ]
  },
  {
   "id": "rifaximin",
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
    "at": "covered"
   },
   "data": "tiles",
   "tiles": [
    "shunt",
    "he"
   ],
   "key": [
    "he"
   ],
   "delta": "covered",
   "compare": [
    {
     "label": "Before the TIPS",
     "short": "Before",
     "slide": "covered"
    },
    {
     "label": "After the TIPS",
     "short": "After",
     "own": true
    }
   ],
   "kicker": "After the stent",
   "site": "sin",
   "title": "Does rifaximin before a stent cut overt HE?",
   "cite": "Baveno VIII 6.16",
   "line": "Now {shunt} of the blood bypasses the sinusoids, and her HE risk index rises to {he} (0 to 1, an unvalidated comparison, not a probability of HE). In "
     + "the trial, rifaximin started 14 days before the TIPS lowered overt HE.",
   "notes": "The stent carries most of the portal blood straight to a hepatic vein, bypassing the sinusoids, so ammonia and other gut-derived toxins that the liver "
     + "would clear can reach the brain. In the trial (Bureau, Ann Intern Med 2021), patients receiving an elective TIPS were given rifaximin {fact:rifaximin.dose-600-mg} twice "
     + "daily, started 14 days before and continued to 168 days after the TIPS, or placebo; overt HE {fact:tips.within-168-days} occurred in 34% against 53%. Baveno VIII "
     + "advises that rifaximin should be considered to prevent HE in candidates for an elective TIPS. Sources: Baveno VIII 6.16.",
   "ask": [
    "Why does a TIPS raise the risk of hepatic encephalopathy, and what is given first?",
    "It diverts portal blood around the liver, so gut-derived toxins reach the brain; rifaximin, started 14 days before an elective TIPS."
   ]
  },
  {
   "id": "forest",
   "cam": "fit",
   "tool": {
    "kind": "forest",
    "ids": [
     "predesci",
     "lvtips",
     "transfusion",
     "rifaximin"
    ]
   },
   "kicker": "Summary",
   "title": "How large were the effects in the trials?",
   "line": "Each row is one trial's ratio and 95% CI; <1 favors the treatment. The 2010 preemptive TIPS and covered TIPS trials reported none, so they are not shown.",
   "pill": false,
   "notes": "The mark is the ratio, the line its confidence interval, and the upright line a ratio of 1, no difference between the arms. The rows are hazard ratios "
     + "and an odds ratio, each as the paper reported it. They measure different things, so they are never pooled into one number. Their outcome was survival at 1 year: 86% against 61% "
     + "with the earlier trial, 93% against 52% with the later; these are two of the largest differences among the trials discussed. The timolol and "
     + "HVPG-guided trials reported no ratio either.",
   "ask": [
    "How do you read a ratio on this chart?",
    "First identify the event and the reference arm. For the adverse events plotted, each ratio compares treatment with control, " +
      "so a value below 1 favors treatment. A confidence interval that includes 1 is compatible with no difference."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "pv",
    "liver",
    "he"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Arm",
   "of": [
    {
     "id": "predesci",
     "kicker": "PREDESCI",
     "title": "Placebo",
     "ref": true,
     "blank": [
      "he"
     ]
    },
    {
     "id": "predesci-arms",
     "kicker": "PREDESCI",
     "title": "Propranolol",
     "vs": "predesci",
     "blank": [
      "he"
     ]
    },
    {
     "id": "bleed",
     "kicker": "Transfusion",
     "title": "One unit",
     "ref": true,
     "blank": [
      "he"
     ]
    },
    {
     "id": "transfusion-arms",
     "kicker": "Transfusion",
     "title": "Three units",
     "vs": "bleed",
     "blank": [
      "he"
     ]
    },
    {
     "id": "who-tips",
     "kicker": "Preemptive TIPS",
     "title": "Drugs and EVL",
     "ref": true
    },
    {
     "id": "earlytips",
     "kicker": "Preemptive TIPS",
     "title": "Preemptive covered TIPS",
     "vs": "who-tips"
    },
    {
     "id": "covered",
     "kicker": "Ascites",
     "title": "No stent",
     "ref": true
    },
    {
     "id": "covered-arms",
     "kicker": "Ascites",
     "title": "Covered TIPS for ascites",
     "vs": "covered"
    }
   ],
   "kicker": "Summary",
   "title": "What each treatment moved, and what each trial counted",
   "line": "The model shows the pressure and flow each treatment changes. Only the trials show who decompensated, bled, developed HE or died.",
   "notes": "Each pair is a control and its treatment on the model. Propranolol lowers the HVPG; three units of red cells raise the portal vein pressure above that "
     + "of one unit; a covered TIPS lowers the portal pressure and sends most portal blood around the liver, and a TIPS raises the risk of HE, the harm the "
     + "rifaximin trial addressed. The HE column is filled only for the two TIPS pairs; for the beta-blocker and transfusion pairs the model's HE estimate "
     + "moves a little with liver flow, which is not a trial finding, so those cells are left blank. The recurrent-ascites trial's own result for "
     + "encephalopathy is given with that trial. An HVPG response to an NSBB is accepted as a surrogate: {fact:nsbb.response} "
     + "before any bleed (a criterion Baveno VIII carries forward from earlier consensus), {fact:nsbb.response.after-bleed} after one (Feu 1995); "
     + "every other outcome here is a count of patients over weeks to years, and those numbers are given with each trial.",
   "ask": [
    "What can the model show about a trial, and what can it not?",
    "It shows the mechanism, such as the fall in pressure; it cannot show how many patients decompensate, bleed or die."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
