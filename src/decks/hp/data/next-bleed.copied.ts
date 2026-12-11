// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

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
   "EVL obliterates the varix but leaves the portal pressure behind it unchanged, so new varices form as the bands slough. Endoscopy {fact:endoscopy.range-3-to-6-months} after eradication, then every {fact:eradication.every-6-to-12-months}, finds them and bands them again."
  ],
  [
   "What is first-line secondary prophylaxis after a first esophageal variceal bleed?",
   "An NSBB with EVL, carvedilol preferred over propranolol (Baveno VIII 4.8)."
  ],
  [
   "After a bleed, on carvedilol the HVPG falls from 18 to 17 mmHg. Is that a response?",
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
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis and diuretic-controlled ascites had an esophageal variceal bleed 5 days ago, controlled with octreotide, ceftriaxone and EVL. He did not meet preemptive TIPS criteria.",
   "kicker": "After the bleed",
   "site": "sin",
   "title": "Five days after the bleed",
   "line": "One band stopped the bleeding, but the varices are still {varix} and the HVPG {hvpg}. Without secondary prophylaxis, up to 60% rebleed within a year, and the risk is highest in the first 6 weeks.",
   "notes": "Secondary prophylaxis starts before discharge, within {fact:interval.within-7-days} of admission. The acute treatment did not lower the portal pressure: octreotide runs for {fact:bleed.vasoactive.days} and then stops, and the band treats one varix, not the pressure behind it. He is Child–Pugh B 8 and was not actively bleeding at endoscopy; the criteria are Child–Pugh C 10 to 13, or B 8 to 9 with active bleeding. Patients who had a preemptive TIPS need no further prophylaxis; everyone else needs a plan before discharge. (AASLD 2024, prevention of rebleeding.)",
   "ask": [
    "How soon after a variceal bleed should secondary prophylaxis be started, and why?",
    "Within 7 days of admission, because the rebleeding risk is highest in the first 6 weeks."
   ]
  },
  {
   "id": "gastric",
   "terms": [
    "varix"
   ],
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "path",
    "of": "gastric",
    "short": "Gastric bleed path",
    "patient": {
     "cp": 8,
     "fit": true
    }
   },
   "kicker": "After the bleed",
   "site": "sin",
   "title": "What if the bleed had been fundal?",
   "line": "A fundal (GOV2 or IGV1) bleed would have two phases: cyanoacrylate for hemostasis, then TIPS for secondary prophylaxis, or balloon-occluded retrograde transvenous obliteration (BRTO) when a TIPS is contraindicated.",
   "notes": "His varices are esophageal, so he undergoes EVL and then takes carvedilol. Such a bleed is high risk, and its phases start in parallel (Baveno VIII Fig. 3, 5.39 to 5.41). In experienced centers the acute phase can be EUS-guided coils with cyanoacrylate. The preemptive TIPS criteria belong to esophageal and GOV1 bleeding, which he did not meet at Child–Pugh B 8 without active bleeding. When neither TIPS nor BRTO is suitable, other endoscopic or surgical options follow after a team discussion. The {talk:gastric-varices} talk follows this path.",
   "ask": [
    "Why does a fundal bleed lead to TIPS or BRTO, when a controlled esophageal bleed in a Child–Pugh B 8 patient without active bleeding does not lead to a preemptive TIPS?",
    "A fundal (GOV2 or IGV1) bleed is high risk, so secondary prophylaxis is a TIPS, or BRTO when a TIPS is contraindicated (Baveno VIII 5.41). For an esophageal bleed the preemptive TIPS needs Child–Pugh C 10 to 13, or B 8 to 9 with active bleeding, or an HVPG {fact:tips.preemptive.hvpg}."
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
   "line": "EVL {fact:bleed.evl.interval} until eradication shrinks the varices to {varix}. The portal pressure behind them does not fall: the HVPG is {hvpg}.",
   "notes": "Each band ligates a variceal column, which necroses and sloughs over the next days. AASLD favors the 4-week interval, to let post-banding ulcers heal. Obliterating the collateral removes a decompressing route for portal flow, so the portal pressure, if anything, rises slightly; the model shows such a rise, though the evidence for it in patients is weak. (AASLD 2024 statement 20.)",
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
   "line": "Without surveillance for ten months, the varices regrow to {varix} while the HVPG stays high, at {hvpg}. Hence endoscopy {fact:endoscopy.range-3-to-6-months} after eradication, then every {fact:eradication.every-6-to-12-months}.",
   "notes": "EVL is a local treatment. As long as the portal pressure stays high, portal flow keeps reopening the left gastric (coronary) vein and the esophageal collaterals, and new varices form where the old ones were. Surveillance endoscopy finds them and bands them again. This is why EVL alone is not enough after a bleed. Post-banding ulcers form where the bands slough, and they can bleed. Baveno VIII calls this rare but serious (5.47). Management is individualized: a vasoactive drug, endoscopic hemostasis, a temporary stent or balloon tamponade, and a rescue TIPS when needed. The risk is highest with a MELD score >18 or after emergency banding. There is not enough evidence to give a PPI routinely to prevent these ulcers (5.48). Ulcers are one reason the sessions are spaced {fact:interval.range-2-to-4-weeks} apart. The model loses one banding session's effect about every {fact:banding.every-50-days}, a simplification of how varices return. (AASLD 2024 statement 20.)",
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
   "line": "Once titrated, carvedilol lowers the HVPG from {hvpg@after} to {hvpg} and the heart rate to {hr}. After a bleed, a response is {fact:nsbb.response.after-bleed}.",
   "notes": "Carvedilol is started at {fact:carvedilol.dose-6p25-mgday} and increased to {fact:carvedilol.dose-12p5-mgday} if blood pressure allows. It reduces portal inflow, as propranolol does, and also lowers intrahepatic resistance, so it lowers the HVPG more; Baveno VIII prefers it after a bleed. This man is a clear responder, as the fall on the response tile shows; many patients respond less. HVPG is rarely measured in practice, so the response is usually assumed. Reduce or stop carvedilol if the systolic blood pressure stays {fact:carvedilol.hold.sbp}, the MAP {fact:carvedilol.hold.map}, or HRS-AKI develops. (Baveno VIII 4.6, 4.8.) The rule after a bleed is from Feu and colleagues (Lancet 1995); the next slide has the paper. Before a bleed, the fall needed is {fact:nsbb.response.primary}, an earlier Baveno statement that Baveno VIII keeps. The response tile is the third tile on this slide because the fall is the point of it. A beta-blocker does not shrink the varices within days, so the varix is not shown here; in the model it follows the pressure over weeks.",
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
   "notes": "Feu 1995 (Lancet, PMID 7564785) is the source of the response rule after a bleed. Cumulative rebleeding at 1, 2 and 3 years was 4%, 9% and 9% when the " +
     "HVPG had fallen that far, and 28%, 39% and 66% when it had not (relative risk 0.09). The drug was propranolol; carvedilol is not in this paper. Before " +
     "any bleed, Baveno VIII keeps a lower cut-off, a fall of {fact:nsbb.response.primary} or an HVPG {fact:nsbb.response.hvpg}.",
   "ask": [
    "Why is the HVPG measured again after three months of a beta-blocker?",
    "The change separates the patients who will rebleed from those who will not, on the same drug."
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
   "notes": "This is the chart of Baveno VIII 4.8 to 4.10 for a patient recovering from an esophageal variceal bleed who is not eligible for rescue or preemptive TIPS, lit for the man on the slide. When the bleed is the only decompensating event, carvedilol is preferred over the other beta-blockers, with EVL, whether or not the patient took one before (4.8, strong). A patient who cannot receive one of the two continues the other alone (4.9, strong). The branch for a non-bleeding decompensating event, such as ascites or encephalopathy, is 4.10, a weak recommendation. His path ends on that branch; 4.10 does not withdraw carvedilol and EVL, which the next slides follow. He can take both treatments, which the chart takes from the case.",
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
   "line": "EVL shrinks the varices to {varix}. On both, the HVPG is {hvpg}: a little above {hvpg@nsbb} on carvedilol alone, as banding closes a collateral, and below {hvpg@bands} on EVL alone.",
   "notes": "Compared with EVL alone, adding an NSBB lowered rebleeding in every subgroup and improved survival in Child–Pugh B and C. The two act on different targets: EVL obliterates the varix, and carvedilol lowers the portal pressure that refills it. A patient who cannot receive one of the two continues the other. (Baveno VIII 4.8; AASLD 2024 statement 38.)",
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
   "notes": "The bands still slough, but collateral flow is lower.",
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
   "title": "EVL moves the varix down, carvedilol moves him left",
   "line": "EVL shrinks the varix from {varix@after} to {varix@bands} without lowering the HVPG, and ten months later it is back at {varix@slough}. Carvedilol moves him left, to {hvpg@nsbb}.",
   "notes": "The line is the model's cirrhosis from mild to severe, each point settled for a year, with the varix (left) and its wall stress as a fraction of the rupture stress (right) against the HVPG, as on the {talk:varices} talk. The dots are this talk's visits, in two walks. In the EVL walk, three sessions put the varix below the line, while the HVPG rises to {hvpg@bands}, because obliterating the collateral removes a decompressing route for portal flow. Ten months later the bands have sloughed and the varix is back on the line. With EVL as well his HVPG is {hvpg@both} and the varix {varix@both}; ten months later (the ring) the varix has regrown only to {varix@held}, because the portal pressure is lower. EVL treats the varix and carvedilol treats the portal pressure. One model patient per point; real patients vary far more. (Baveno VIII 4.8; AASLD 2024 p. 1193.)",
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
   "notes": "After a first esophageal variceal bleed: carvedilol (or propranolol) with EVL {fact:bleed.evl.interval} until the varices are eradicated, then surveillance endoscopy. A TIPS can come earlier when another indication exists. A covered TIPS lowers the portosystemic gradient (PSG) to {fact:ppg.lt-12-mmhg} and carvedilol can be stopped, since AASLD 2024 does not require a beta-blocker after it (stated for gastric varices); portal perfusion of the liver then falls sharply, so HE is the main risk, and rifaximin is considered beforehand. (Baveno VIII 4.13, 6.16; AASLD 2024 statement 39.) The {talk:tips-complete} talk follows the TIPS itself. Fundal varices (GOV2, IGV1) follow another path: cyanoacrylate, BRTO or a TIPS (the {talk:gastric-varices} talk).",
   "ask": [
    "Which two treatments are first-line after a first variceal bleed?",
    "Carvedilol or propranolol with EVL, repeated {fact:bleed.evl.interval} until the varices are eradicated."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
