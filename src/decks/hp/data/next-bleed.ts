// The deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';
import { DRAWS } from '../../study-draws.ts';

const DECK_DATA: CopiedDeck = {
 "id": "next-bleed",
 "level": "core",
 "title": "Preventing the next variceal bleed",
 "minutes": 8,
 "objectives": [
  "Explain why EVL alone fails; add carvedilol after a first bleed",
  "Judge the response to a nonselective beta-blocker by the HVPG fall",
  "Name when a TIPS follows failed secondary prophylaxis"
 ],
 "checks": [
  [
   "Four EVL sessions eradicated the varices, yet a year later they have recurred. Why?",
   "EVL obliterates the varix but leaves the portal pressure behind it unchanged, so new varices form as the bands slough. Endoscopy {fact:eradication.every-6-to-12-months} after eradication finds them and bands them again."
  ],
  [
   "What is first-line secondary prophylaxis after a first esophageal variceal bleed?",
   "An NSBB with EVL, carvedilol preferred over propranolol (Baveno VIII 4.8)."
  ],
  [
   "In another patient after a bleed, on carvedilol the HVPG falls from 18 to 17 mmHg. Is that a response?",
   "No. After a bleed the rule is {fact:nsbb.response.after-bleed}: a 6% fall is short of {fact:nsbb.response.secondary}, and 17 mmHg is still above 12."
  ],
  [
   "He rebleeds despite carvedilol and EVL. What comes next?",
   "A covered TIPS: rebleeding despite carvedilol and EVL is the indication."
  ]
 ],
 "summary": "After a first variceal bleed: why EVL alone lets varices recur, how carvedilol lowers the portal pressure behind them, why the two together are first-line, and the TIPS that follows when they fail.",
 "topic": "treatment",
 "short": "Preventing the next bleed",
 "head": "Next bleed",
 "slides": [
  {
   "id": "after",
   "tick": "After the bleed",
   "terms": [
    "varix"
   ],
   "preset": "cirr-decomp",
   "action": {
    "kind": "band"
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "after"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis and diuretic-controlled ascites had an esophageal variceal bleed 5 days ago, controlled with "
     + "octreotide, ceftriaxone and endoscopic variceal ligation (EVL). He did not meet preemptive TIPS criteria.",
   "kicker": "After the bleed",
   "site": "sin",
   "title": "Five days after the bleed",
   "line": "One band stopped the bleeding, but the varices are still {varix} and the HVPG {hvpg}. Without secondary prophylaxis, up to 60% rebleed within a year, and the risk is highest in the first 6 weeks.",
   "notes": "Secondary prophylaxis starts before discharge, {fact:interval.within-7-days} of admission. The acute treatment did not lower the portal pressure: octreotide runs for {fact:bleed.vasoactive.days} "
     + "and then stops, and the band treats one varix, not the pressure behind it. The hepatic venous pressure gradient (HVPG) is the wedged minus the free "
     + "hepatic venous pressure, and it stays high. He is Child–Pugh B 8 and was not actively bleeding at endoscopy; the criteria are Child–Pugh C 10 to 13, "
     + "or B 8 to 9 with active bleeding. Patients who had a preemptive TIPS need no further prophylaxis; everyone else needs a plan before discharge. His "
     + "varices are esophageal. A fundal bleed (GOV2 or IGV1) is high risk and is managed differently: the {talk:gastric-varices} talk covers it. Sources: AASLD 2024.",
   "ask": [
    "How soon after a variceal bleed should secondary prophylaxis be started, and why?",
    "Within 7 days of admission, because the rebleeding risk is highest in the first 6 weeks."
   ]
  },
  {
   "id": "bands",
   "tick": "EVL alone",
   "terms": [
    "varix"
   ],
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
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Banded varices",
    "kind": "treat"
   },
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "after"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "after",
   "kicker": "EVL alone",
   "site": "sin",
   "title": "What does banding do to the portal pressure?",
   "line": "EVL {fact:bleed.evl.interval} until eradication shrinks the varices to {varix}. The portal pressure behind them does not fall: in this model the HVPG is {hvpg}, up from {hvpg@after}.",
   "notes": "Each band ligates a variceal column, which necroses and sloughs over the next days. AASLD favors the 4-week interval, to let post-banding ulcers heal. "
     + "Obliterating the collateral removes a decompressing route for portal flow, so in this model the portal pressure rises slightly. In patients the HVPG rises "
     + "right after banding and is back to its earlier level {fact:band.hvpg-return} (Avgerinos 2004). Sources: AASLD 2024 statement 20.",
   "ask": [
    "How often is EVL repeated after a variceal bleed, and until when?",
    "Every {fact:bleed.range-2-to-4-weeks} until the varices are eradicated."
   ],
   "procedure": "evl",
   "lineAhead": "Repeated EVL will shrink the varices. The portal pressure behind them will not fall."
  },
  {
   "id": "slough",
   "tick": "Bands slough",
   "days": 300,
   "question": "Will the varices recur with EVL alone?",
   "lapse": {
    "seconds": 8,
    "from": "Varices banded",
    "to": "10 months later"
   },
   "terms": [
    "varix"
   ],
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "varix"
    ],
    "title": "HVPG and varix over ten months",
    "view": {
     "scales": {
      "hvpg": [
       0,
       20,
       5
      ],
      "varix": [
       0,
       8,
       2
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "after",
   "kicker": "EVL alone",
   "site": "sin",
   "title": "Ten months without surveillance",
   "line": "Without surveillance for ten months, the varices regrow to {varix} while the HVPG stays high, at {hvpg}. So repeat endoscopy {fact:eradication.every-6-to-12-months} after eradication.",
   "notes": "EVL is a local treatment. As long as the portal pressure stays high, portal flow keeps reopening the left gastric (coronary) vein and the esophageal "
     + "collaterals, and new varices form where the old ones were. Surveillance endoscopy finds them and bands them again. This is why EVL alone is not enough "
     + "after a bleed. Post-banding ulcers form where the bands slough, and they can bleed. Baveno VIII calls this rare but serious. Management is "
     + "individualized: a vasoactive drug, endoscopic hemostasis, a temporary stent or balloon tamponade, and a rescue TIPS when needed. The risk is highest "
     + "with a MELD score >18 or after emergency banding. There is not enough evidence to give a PPI routinely to prevent these ulcers. Ulcers are one reason "
     + "the sessions are spaced {fact:bleed.range-2-to-4-weeks} apart. The model loses one banding session's effect about {fact:banding.every-50-days}, a simplification of how varices return. "
     + "Sources: Baveno VIII 5.47, 5.48; AASLD 2024 statement 20.",
   "ask": [
    "Why do varices recur after eradication by EVL?",
    "The portal pressure that caused them has not changed, so portal flow reopens the same collaterals."
   ]
  },
  {
   "id": "nsbb",
   "tick": "Carvedilol",
   "preset": "cirr-decomp",
   "params": {
    "drugs": {
     "propranolol": false,
     "carvedilol": true
    },
    "nsbbGain": 1.3
   },
   "action": {
    "kind": "band"
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "after"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "hr"
   ],
   "hvpgResp": "after",
   "key": [
    "hvpg"
   ],
   "delta": "after",
   "cite": "Baveno VIII 4.8",
   "kicker": "Carvedilol",
   "site": "sin",
   "title": "What does carvedilol do to the HVPG?",
   "line": "Once titrated, carvedilol lowers the HVPG and the heart rate to {hr}. After a bleed, a response is {fact:nsbb.response.after-bleed}.",
   "notes": "Carvedilol is started at {fact:carvedilol.dose-6p25-mgday} and increased to {fact:carvedilol.dose-12p5-mgday} if blood pressure allows. It reduces portal inflow, as propranolol does, and also "
     + "lowers intrahepatic resistance, so it lowers the HVPG more; Baveno VIII prefers it after a bleed. This man is a clear responder, with a large fall in "
     + "the HVPG; many patients respond less. HVPG is rarely measured in practice, so the response is usually assumed. Reduce or stop carvedilol if the "
     + "systolic blood pressure stays {fact:carvedilol.hold.sbp}, the MAP {fact:carvedilol.hold.map}, or hepatorenal syndrome with acute kidney injury (HRS-AKI) develops. The rule after a bleed "
     + "is from Feu and colleagues (Lancet 1995); the paper is described next. Before a bleed, the fall needed is {fact:nsbb.response.primary}, a rule Baveno VIII retains from "
     + "earlier consensus. A beta-blocker does not shrink the varices within days; its early effect is on the portal pressure, and the varix follows over "
     + "weeks. "
     + "Sources: Baveno VIII 4.6, 4.8.",
   "ask": [
    "What fall in HVPG marks a response to a beta-blocker after a bleed?",
    "{fact:nsbb.response.after-bleed}. Before any bleed the fall needed is {fact:nsbb.response.primary}."
   ]
  },
  {
   "id": "nsbb-paper",
   "sameAs": "nsbb",
   "cam": "varices",
   "tool": {
    "kind": "study",
    "draw": DRAWS.feu,
    "authors": "Feu",
    "year": 1995,
    "journal": "Lancet",
    "who": "69 patients with cirrhosis on propranolol after a variceal bleed, their HVPG measured before and at 3 months.",
    "counted": "Rebleeding over 28 months (SD 17), set against how far the HVPG had fallen at 3 months.",
    "found": "The HVPG fell 20% or more in 25: 2 of them rebled, against 23 of the other 44. None of the 8 who reached 12 mmHg or less rebled.",
    "limit": "A cohort, not a trial: it links the HVPG response to rebleeding, and does not show that changing the drug lowers the rebleeding.",
    "where": "Barcelona, Spain.",
    "result": {
     "what": "Rebled within the study",
     "numbers": [
      {
       "value": "2 of 25",
       "label": "HVPG fell 20% or more"
      },
      {
       "value": "23 of 44",
       "label": "it did not"
      }
     ]
    },
    "pmid": "7564785"
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Carvedilol",
   "site": "sin",
   "title": "What share rebled when the HVPG fell 20% or more?",
   "line": "The HVPG after three months of a beta-blocker sorted the patients: those who responded rebled far less than those who did not.",
   "notes": "The response rule after a bleed comes from Feu and colleagues (Lancet 1995). The drug was propranolol; carvedilol is not in this paper. Cumulative "
     + "rebleeding at 1, 2 and 3 years was 4%, 9% and 9% when the HVPG had fallen that far, and 28%, 39% and 66% when it had not (relative risk 0.09). Before "
     + "any bleed, Baveno VIII keeps a lower cut-off, a fall of {fact:nsbb.response.primary} or an HVPG {fact:nsbb.response.hvpg}. Sources: PMID 7564785.",
   "ask": [
    "Why is the HVPG measured again after three months of a beta-blocker?",
    "The change separates patients at low risk of rebleeding from those at high risk, on the same drug."
   ]
  },
  {
   "id": "secprop",
   "cam": "varices",
   "labels": [
    "VAR"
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
   "kicker": "Carvedilol",
   "site": "sin",
   "title": "What does his ascites add?",
   "line": "After a bleed, carvedilol with EVL comes first. His ascites is a second decompensating event, so Baveno VIII adds that TIPS and liver transplant may be considered.",
   "notes": "This is the Baveno VIII algorithm for a patient recovering from an esophageal variceal bleed who is not eligible for rescue or preemptive TIPS, "
     + "applied to this man. When the bleed is the only decompensating event, carvedilol is preferred over the other beta-blockers, with EVL, whether or not "
     + "the patient took one before (a strong recommendation). A patient who cannot receive one of the two continues the other alone (a strong "
     + "recommendation). The branch for a non-bleeding decompensating event, such as ascites or encephalopathy, is a weak recommendation. His path ends on "
     + "that branch; it does not withdraw carvedilol and EVL, which the sections that follow take up. He can take both treatments, as the case specifies. "
     + "Sources: Baveno VIII 4.8 to 4.10.",
   "ask": [
    "Which patients recovering from a variceal bleed, not eligible for a preemptive TIPS, may be considered for TIPS and transplant?",
    "Those who also had a non-bleeding decompensating event, such as ascites or encephalopathy (Baveno VIII 4.10, a weak recommendation)."
   ]
  },
  {
   "id": "both",
   "tick": "Carvedilol + EVL",
   "terms": [
    "varix"
   ],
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
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Banded varices",
    "kind": "treat"
   },
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "after"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "after",
   "kicker": "Both together",
   "site": "sin",
   "title": "Carvedilol and banding together",
   "line": "EVL shrinks the varices to {varix}. In this model the HVPG on both is {hvpg}: a little above {hvpg@nsbb} on carvedilol alone, as banding closes a collateral, "
     + "and below {hvpg@bands} on EVL alone.",
   "notes": "Compared with EVL alone, adding an NSBB lowered rebleeding in every subgroup and improved survival in Child–Pugh B and C. The two act on different "
     + "targets: EVL obliterates the varix, and carvedilol lowers the portal pressure that refills it. A patient who cannot receive one of the two continues "
     + "the other. Sources: Baveno VIII 4.8; AASLD 2024 statement 38.",
   "ask": [
    "Why combine an NSBB with EVL instead of EVL alone?",
    "EVL obliterates the varix; the NSBB lowers the portal pressure that refills it. Together they reduce rebleeding further."
   ]
  },
  {
   "id": "held",
   "days": 300,
   "lapse": {
    "seconds": 8,
    "from": "Varices banded",
    "to": "10 months later"
   },
   "terms": [
    "varix"
   ],
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "varix"
    ],
    "title": "HVPG and varix over ten months",
    "view": {
     "scales": {
      "hvpg": [
       0,
       20,
       5
      ],
      "varix": [
       0,
       8,
       2
      ]
     }
    },
    "refs": [
     {
      "line": "varix",
      "from": "slough",
      "text": "EVL alone"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "after",
   "kicker": "Both together",
   "site": "sin",
   "title": "Ten months on both",
   "line": "Ten months later, the varices have regrown only to {varix}, against {varix@slough} with EVL alone, because carvedilol keeps the portal pressure lower. Surveillance endoscopy bands any recurrent varices.",
   "notes": "On carvedilol the bands still slough, but flow through the collaterals is lower, so the varices regrow less.",
   "ask": [
    "After the same 10 months, why are the varices smaller on carvedilol than with EVL alone?",
    "Carvedilol keeps the portal pressure lower, so less flow refills the collaterals once the bands slough."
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
    "dots": [
     {
      "slide": "after",
      "name": "After the bleed",
      "on": [
       0
      ],
      "walk": "bands"
     },
     {
      "slide": "bands",
      "name": "Bands",
      "on": [
       0
      ],
      "walk": "bands"
     },
     {
      "slide": "slough",
      "on": [
       0
      ],
      "walk": "bands"
     },
     {
      "slide": "nsbb",
      "name": "Carvedilol",
      "on": [
       0
      ],
      "walk": "both"
     },
     {
      "slide": "both",
      "name": "Both",
      "on": [
       0
      ],
      "walk": "both"
     },
     {
      "slide": "held",
      "on": [
       0
      ],
      "walk": "both"
     }
    ]
   },
   "kicker": "Summary",
   "site": "sin",
   "title": "EVL shrinks the varix; carvedilol lowers the HVPG",
   "line": "EVL shrinks the varix from {varix@after} to {varix@bands} without lowering the HVPG, and ten months later it is back at {varix@slough}. Carvedilol "
     + "lowers the HVPG to {hvpg@nsbb}.",
   "notes": "The line runs through cirrhosis from mild to severe, each point being the same patient, settled for a year, at a different severity, with the varix "
     + "(left) and its wall stress as a fraction of the rupture stress (right) plotted against the HVPG, as in the {talk:varices} talk. The dots are this "
     + "patient's visits, along two paths. On the EVL path, three sessions put the varix below the line, while the model's HVPG rises to {hvpg@bands}, because "
     + "obliterating the collateral removes a decompressing route for portal flow. Ten months later the bands have sloughed and the varix is back on the line. "
     + "On the carvedilol path, with EVL added, his HVPG is {hvpg@both} and the varix {varix@both}; ten months later (the ring) the varix has regrown only to {varix@held}, "
     + "because the portal pressure is lower. EVL treats the varix and carvedilol treats the portal pressure. Real patients vary far more than this one "
     + "patient. Sources: Baveno VIII 4.8; AASLD 2024 p. 1193.",
   "ask": [
    "After EVL the varix is smaller and the HVPG has not fallen. Why does the varix recur?",
    "The portal pressure that caused it persists, so portal flow reopens the same collaterals as the bands slough."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "varix",
    "hvpg",
    "ppg"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Plan",
   "of": [
    {
     "id": "after",
     "kicker": "Baseline",
     "title": "After the bleed",
     "ref": true
    },
    {
     "id": "bands",
     "kicker": "EVL",
     "title": "EVL alone"
    },
    {
     "id": "slough",
     "kicker": "EVL",
     "title": "EVL, 10 months later"
    },
    {
     "id": "nsbb",
     "kicker": "Drug",
     "title": "Carvedilol, one band"
    },
    {
     "id": "both",
     "kicker": "Both",
     "title": "Carvedilol and EVL"
    },
    {
     "id": "held",
     "kicker": "Both",
     "title": "Both, 10 months later"
    }
   ],
   "kicker": "Summary",
   "title": "EVL treats the varix, carvedilol treats the portal pressure",
   "line": "EVL obliterates the varices but leaves the portal pressure unchanged, so the varices recur. Carvedilol lowers the pressure and slows recurrence. Rebleeding despite both calls for a TIPS.",
   "notes": "After a first esophageal variceal bleed: carvedilol (or propranolol) with EVL {fact:bleed.evl.interval} until the varices are eradicated, then surveillance "
     + "endoscopy. A TIPS can come earlier when another indication exists. A covered TIPS lowers the portosystemic gradient (PSG) to {fact:psg.target}. Carvedilol can then stop "
     + "unless it is needed for another reason: AASLD 2016 says a functional TIPS needs no other treatment for portal hypertension, and the AASLD 2024 TIPS "
     + "guidance adds a beta-blocker only if the gradient does not reach that target. Portal perfusion of the liver then falls sharply, so hepatic "
     + "encephalopathy is the main risk, and rifaximin is considered beforehand. The {talk:tips-complete} "
     + "talk follows the TIPS itself. Fundal varices (GOV2, IGV1) follow another path: cyanoacrylate, balloon-occluded retrograde transvenous obliteration "
     + "(BRTO) or a TIPS (the {talk:gastric-varices} talk). Sources: Baveno VIII 4.13, 6.16; AASLD 2016; AASLD 2024 statement 39.",
   "ask": [
    "Which two treatments are first-line after a first variceal bleed?",
    "Carvedilol or propranolol with EVL, repeated {fact:bleed.evl.interval} until the varices are eradicated."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
