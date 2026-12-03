// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "kidney",
 "level": "advanced",
 "title": "The kidney in cirrhosis",
 "minutes": 10,
 "objectives": [
  "State when carvedilol is reduced, stopped and restarted: systolic BP {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map} or HRS-AKI",
  "Name the drugs for HRS-AKI, and the renal assessment before a TIPS",
  "Explain why the abdominal perfusion pressure is a pressure, not kidney function"
 ],
 "checks": [
  [
   "Why is the blood pressure low in decompensated cirrhosis although the cardiac output is high?",
   "Arterial vasodilation lowers the systemic vascular resistance by more than the output rises. The kidneys sense the arteries as underfilled and retain sodium; late renal vasoconstriction is the hepatorenal syndrome."
  ],
  [
   "When is carvedilol dose-reduced or stopped, and when is it restarted?",
   "With persistently low blood pressure (systolic {fact:carvedilol.hold.sbp} or MAP {fact:carvedilol.hold.map}) or HRS-AKI. It is restarted once the HRS-AKI has resolved or the blood pressure has recovered (Baveno VIII 4.6, 4.7)."
  ],
  [
   "Which drug treats HRS-AKI, how is it given, and what is the alternative?",
   "Terlipressin with albumin, preferably as a continuous IV infusion starting at 2 to 3 mg/24 h. Norepinephrine if terlipressin is unavailable, contraindicated or not tolerated (Baveno VIII 6.18 to 6.20)."
  ],
  [
   "Why can no pressure on the card stand in for a renal assessment before a TIPS for ascites?",
   "The MAP and the APP are pressures, with no filtration behind them. Baveno VIII 6.9 asks for renal function to be assessed and chronic kidney disease staged by eGFR for risk stratification."
  ]
 ],
 "summary": "How the blood pressure guides kidney care in cirrhosis: when carvedilol is held, how HRS-AKI is treated, and the Baveno VIII steps before a TIPS.",
 "topic": "more",
 "short": "The kidney in cirrhosis",
 "head": "Kidney",
 "slides": [
  {
   "id": "arteries",
   "preset": "cirr-decomp",
   "cam": "fit",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map",
     "co"
    ]
   },
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis has ascites controlled on spironolactone and furosemide, large esophageal varices and a serum albumin of 2.3 g/dL.",
   "kicker": "Blood pressure",
   "site": "sin",
   "title": "Arterial vasodilation keeps the MAP low in decompensation",
   "line": "His splanchnic and systemic arteries are dilated and underfilled. His heart rate is {hr} and cardiac output {co}, yet his blood pressure is only {map}, with the MAP in parentheses.",
   "notes": "The kidneys retain sodium and water, and at a late stage compensatory renal vasoconstriction produces hepatorenal syndrome (AASLD 2024, introduction and Figure 2). Every decision in this talk reads this blood pressure: Baveno VIII 4.6 reduces or stops a nonselective beta-blocker at a systolic {fact:carvedilol.hold.sbp} or a MAP {fact:carvedilol.hold.map}, or with HRS-AKI. The model has the arterial vasodilation and the low MAP, and no kidneys.",
   "ask": [
    "Why is the MAP low in decompensated cirrhosis although the cardiac output is high?",
    "Arterial vasodilation lowers the systemic vascular resistance by more than the cardiac output rises."
   ]
  },
  {
   "id": "pressure",
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "rpp",
    "map",
    "iap"
   ],
   "key": [
    "rpp"
   ],
   "eq": [
    "<mi>APP</mi><mo>=</mo><mi>MAP</mi><mo>−</mo><mi>IAP</mi>",
    "Abdominal perfusion pressure: mean arterial pressure minus intra-abdominal pressure"
   ],
   "caveat": "The APP is a pressure, not kidney function: the model has no GFR, creatinine or urine output, and no guideline gives the APP a normal range.",
   "kicker": "A pressure, not a function",
   "site": "sin",
   "title": "The abdominal perfusion pressure is MAP minus IAP",
   "line": "The intra-abdominal pressure (IAP) is subtracted from the MAP. At a blood pressure of {map} and an IAP of {iap}, the abdominal perfusion pressure (APP) is {rpp}.",
   "notes": "The definition is that of the World Society of the Abdominal Compartment Syndrome (WSACS). In health the IAP is about 5 mmHg and lowers the APP little. The WSACS consensus did not support an APP-directed resuscitation target (PMID 23673399). The blood pressure itself keeps Baveno VIII 4.6's lines (systolic {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}). The tile is not renal perfusion either, and the model cannot say whether a kidney is injured or recovering. Tense ascites lowers the APP by raising the IAP, and paracentesis raises it again; this is the one slide that shows it, because the decisions that follow read the blood pressure and the creatinine, not the APP.",
   "ask": [
    "The MAP is 80 mmHg and the IAP is 15 mmHg. What is the APP?",
    "65 mmHg: the MAP minus the IAP."
   ]
  },
  {
   "id": "tense",
   "params": {
    "diuretics": false
   },
   "days": 120,
   "ramp": {
    "albumin": [
     2.8,
     2.4
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "On diuretics",
    "to": "Four months off diuretics"
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "map",
     "iap"
    ],
    "keepTiles": true,
    "title": "MAP and IAP over four months"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "map",
    "iap"
   ],
   "key": [
    "iap"
   ],
   "delta": "pressure",
   "kicker": "Tense ascites",
   "site": "sin",
   "title": "Tense ascites raises the IAP; the blood pressure barely moves",
   "line": "He stops his diuretics. Four months later, {asc} of ascites has accumulated. The IAP rises from {iap@pressure} to {iap}, while his blood pressure is {map}.",
   "notes": "The IAP rises with the volume of ascites, and more steeply once the ascites is tense. The MAP falls only slightly, so the APP falls mostly by the rise in IAP. In patients, tense ascites also compresses the renal veins and reduces urine output; the model has the pressure only: it does not estimate GFR, show urine output or diagnose HRS-AKI. The serum albumin falls over the four months, as in the {talk:ascites} talk.",
   "ask": [
    "His ascites is tense and his creatinine has risen. What comes first?",
    "Stop the diuretics and nephrotoxic drugs, expand the volume with albumin, and look for infection; if the creatinine does not respond, it is HRS-AKI. A large-volume paracentesis with albumin relieves the tense abdomen."
   ]
  },
  {
   "id": "tap",
   "action": {
    "kind": "paracentesis",
    "mL": 5100,
    "albumin": true
   },
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "map",
    "iap"
   ],
   "key": [
    "iap"
   ],
   "delta": "tense",
   "kicker": "Large-volume paracentesis",
   "site": "sin",
   "title": "Large-volume paracentesis with albumin lowers the IAP",
   "line": "Large-volume paracentesis (LVP) drains the ascites to {asc}, so the IAP falls to {iap}. Albumin is given with it, and his blood pressure holds at {map}.",
   "notes": "The IAP is back at its resting level. The albumin indication is AASLD 2021 and EASL 2018; without albumin, LVP can lower the effective arterial blood volume further and cause AKI, which the model does not show. In the model the albumin raises the serum albumin, and the APP rises as the IAP falls. The MAP changes little with the paracentesis.",
   "ask": [
    "Why is albumin given with large-volume paracentesis?",
    "It maintains the effective arterial blood volume, so arterial underfilling does not worsen and AKI is prevented."
   ],
   "procedure": "paracentesis",
   "lineAhead": "Large-volume paracentesis (LVP) will drain the ascites, so the IAP will fall. Albumin is given with it."
  },
  {
   "id": "carv",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": "tap",
   "compare": [
    {
     "label": "No beta-blocker",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     }
    },
    {
     "label": "Carvedilol",
     "own": true,
     "params": {
      "drugs": {
       "carvedilol": true
      }
     }
    }
   ],
   "kicker": "Carvedilol",
   "site": "sin",
   "title": "Carvedilol lowers the blood pressure, which sets when it is held",
   "cite": "Baveno VIII 4.4, 4.6",
   "line": "Through α1 blockade, carvedilol lowers the arterial as well as the portal pressure: his blood pressure falls to {map}. Reduce or stop it if the systolic stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or with HRS-AKI.",
   "notes": "In this case the fall is small; the MAP threshold it stays above is from Baveno VIII 4.6. In a patient with a lower baseline MAP, or with hemorrhage or infection, the same fall can take the MAP below that line. AASLD 2024 adds that a systolic pressure {fact:carvedilol.hold.sbp} may attenuate the survival benefit of a nonselective beta-blocker (NSBB), possibly by lowering renal perfusion and raising the risk of HRS-AKI, and suggests a switch to propranolol or nadolol for a patient whose blood pressure is low on low-dose carvedilol. Carvedilol is the preferred NSBB (Baveno VIII 4.4), so the question is how to use it safely; the {talk:carvedilol} talk walks through when to dose-reduce, stop and restart it (Baveno VIII 4.6, 4.7).",
   "ask": [
    "What does carvedilol do to the blood pressure, and why does that matter for the beta-blocker rule?",
    "It lowers the MAP through α1 blockade. A systolic {fact:carvedilol.hold.sbp} or a MAP {fact:carvedilol.hold.map} is a reason to dose-reduce or stop it (Baveno VIII 4.6), as is HRS-AKI."
   ]
  },
  {
   "id": "terli",
   "params": {
    "drugs": {
     "carvedilol": false,
     "terlipressin": true
    }
   },
   "action": [
    {
     "kind": "infuse",
     "fluid": "albumin"
    }
   ],
   "cam": "fit",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map",
     "co"
    ]
   },
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": "carv",
   "compare": [
    {
     "label": "Terlipressin",
     "short": "Terli.",
     "own": true
    },
    {
     "label": "No terlipressin",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false,
       "terlipressin": false
      }
     }
    }
   ],
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "Terlipressin with albumin raises the MAP in HRS-AKI",
   "cite": "Baveno VIII 6.18, 6.19, 6.20",
   "line": "Terlipressin with albumin is considered for HRS-AKI, preferably as a continuous infusion from {2 to 3 mg/24 h}; his blood pressure rises to {map}. Norepinephrine, the alternative, is not modeled.",
   "notes": "The terlipressin and albumin statement is Baveno VIII 6.18 (LoE 1, strong), and the infusion is preferred to reduce adverse events (6.19). Terlipressin constricts the splanchnic and systemic arteries, so the MAP rises; the albumin expands the circulating volume. The tiles compare with the state on carvedilol. Carvedilol is held here, which is why the heart rate is slightly higher than on carvedilol. Norepinephrine is for when terlipressin is unavailable, contraindicated or not tolerated (Baveno VIII 6.20, LoE 1, strong). The other button shows the same infusion without terlipressin. AASLD 2021 gives norepinephrine as a continuous infusion starting at 0.5 mg/h, up to 3 mg/h, usually in an intensive care unit. The model cannot show renal recovery.",
   "ask": [
    "How is terlipressin given in HRS-AKI, and what is given with it?",
    "Preferably as a continuous IV infusion, starting at 2 to 3 mg/24 h, with albumin."
   ]
  },
  {
   "id": "staging",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "map"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Evaluating for a TIPS",
    "short": "Before a TIPS",
    "ticks": false,
    "lead": "For recurrent or refractory ascites.",
    "rule": "Baveno VIII 6.9",
    "rows": [
     "**Renal function** assessed in every patient",
     "**Chronic kidney disease** staged by eGFR"
    ],
    "verdict": "The CKD stage stratifies the risk."
   },
   "kicker": "Before a TIPS",
   "site": "sin",
   "title": "Assess renal function before a TIPS for ascites",
   "line": "Before a TIPS for recurrent or refractory ascites, assess renal function in every patient and stage chronic kidney disease by eGFR. No pressure on the card can do this.",
   "notes": "Baveno VIII 6.9 asks for this for risk stratification (LoE 2, strong). Renal function is assessed first because baseline renal dysfunction predicts a worse course after a TIPS. The shunt itself raises venous return and cardiac output, and natriuresis usually improves over weeks, but how a given patient's kidneys and heart respond cannot be predicted from the pressures.",
   "ask": [
    "What renal assessment is needed before a TIPS for refractory ascites?",
    "Renal function in every patient, with chronic kidney disease staged by eGFR for risk stratification."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "map",
    "iap"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "State",
   "of": [
    {
     "id": "arteries",
     "kicker": "Start",
     "title": "Ascites on diuretics"
    },
    {
     "id": "tense",
     "kicker": "Tense ascites",
     "title": "Four months off diuretics",
     "vs": "arteries"
    },
    {
     "id": "tap",
     "kicker": "LVP",
     "title": "Paracentesis with albumin",
     "vs": "tense"
    },
    {
     "id": "carv",
     "kicker": "Drug",
     "title": "Carvedilol",
     "vs": "arteries"
    },
    {
     "id": "terli",
     "kicker": "HRS-AKI",
     "title": "Terlipressin and albumin",
     "vs": "carv"
    }
   ],
   "kicker": "Summary",
   "title": "What moves the MAP and the IAP, and when carvedilol is held",
   "line": "Tense ascites raises the IAP and paracentesis lowers it. Carvedilol lowers the MAP and terlipressin with albumin raises it. Each row's arrows compare it with the earlier row it names.",
   "notes": "Arterial vasodilation keeps the MAP low, and tense ascites raises the IAP. Terlipressin with albumin raises the MAP. Carvedilol is dose-reduced or stopped with a systolic {fact:carvedilol.hold.sbp}, a MAP {fact:carvedilol.hold.map} or HRS-AKI, and restarted once these have resolved. Norepinephrine is the alternative to terlipressin, and chronic kidney disease is staged by eGFR before a TIPS. No pressure in the table measures renal function.",
   "ask": [
    "Which treatment in this talk acts on the MAP, and which on the IAP?",
    "Carvedilol lowers the MAP and terlipressin with albumin raises it; large-volume paracentesis lowers the IAP."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
