// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const DAY_DATA: CopiedDeck = {
 "id": "day",
 "level": "foundation",
 "title": "A day in the portal vein",
 "minutes": 6,
 "summary": "What changes the portal pressure within hours: a meal, a 1 L saline bolus and deep breathing, in one man with CSPH, and why liver stiffness is measured fasting.",
 "objectives": [
  "Describe what a meal does to portal flow, pressure and stiffness, and why LSM is done fasting",
  "Explain why a saline bolus raises portal and IVC pressures together and leaves the gradients alone",
  "Describe how respiration and a Valsalva maneuver change the portal vein pressure and the MAP"
 ],
 "checks": [
  [
   "Why is liver stiffness measured fasting?",
   "A meal raises portal flow and portal pressure, and so liver stiffness. Baveno VIII 1.4 says liver stiffness should always be measured under fasting conditions."
  ],
  [
   "A 1 L saline bolus raises a man's portal vein pressure and his IVC pressure by the same amount. What happens to his PPG?",
   "It does not change. The PPG is the portal vein pressure minus the IVC pressure, and the saline raised both by the same amount."
  ],
  [
   "Fasting, a man with CSPH has a portal flow of {pvFlow@fasting}. After a meal it is {pvFlow@meal}. Is the increase due to a change in the liver?",
   "No. Intrahepatic resistance is unchanged. Splanchnic arteriolar vasodilation raised portal inflow, and the same resistance turned the higher flow into a higher pressure."
  ]
 ],
 "sections": [
  [
   "Before breakfast",
   [
    "Before breakfast"
   ]
  ],
  [
   "After eating",
   [
    "After eating"
   ]
  ],
  [
   "After a liter of saline",
   [
    "After a liter of saline"
   ]
  ],
  [
   "Breathing and straining",
   [
    "Breathing and straining"
   ]
  ]
 ],
 "topic": "more",
 "short": "A day in the portal vein",
 "head": "Portal day",
 "slides": [
  {
   "id": "fasting",
   "preset": "csph",
   "cam": "portal",
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "pvVel"
   ],
   "key": [
    "pv"
   ],
   "terms": [
    "pv"
   ],
   "vignette": "A 52-year-old man has cirrhosis with CSPH and no ascites. He is fasting, and his hepatologist wants to know how much ordinary daily events change his portal pressure.",
   "kicker": "Before breakfast",
   "site": "sin",
   "title": "His portal pressure before breakfast",
   "line": "Before breakfast, the portal vein pressure is {pv} and the portal venous velocity is {pvVel}. Ordinary daily events change both.",
   "notes": "Would you compare a fasting Doppler study with one obtained just after breakfast? Portal flow increases after a meal, so before attributing a difference to progression of liver disease, check when each study was performed. The first measurement is fasting: no meal, no IV fluid, quiet breathing. These fasting values are the baseline for the next slides. The Doppler sample volume is in the main portal vein. The effects shown for a meal, a liter of fluid and a Valsalva maneuver are illustrative: Baveno VIII gives one rule about timing, that liver stiffness is measured fasting, and says nothing about what any of them does to the portal pressure. In patients the HVPG follows a small daily rhythm: in ten patients with alcohol-associated cirrhosis it peaked at about 8:30 AM and fell to a low of 16.8 mmHg at 7 PM, and a survey of the time of 101 variceal bleeds found two peaks across the day (García-Pagán and colleagues, Hepatology 1994). The model has no daily rhythm, so its fasting value is a baseline, not the lowest of the day.",
   "ask": [
    "Why does it matter whether a portal pressure is measured fasting?",
    "A meal changes portal flow and pressure, so a fasting measurement is the baseline for comparison."
   ]
  },
  {
   "id": "meal",
   "days": 8,
   "ramp": {
    "meal": [
     0,
     1
    ]
   },
   "lapse": {
    "seconds": 6,
    "from": "Fasting",
    "to": "After a meal",
    "clock": "seconds"
   },
   "cam": "portal",
   "tool": {
    "kind": "flowtime",
    "clock": "meal",
    "lines": [
     "pv",
     "pvFlow"
    ],
    "keepTiles": true,
    "title": "Portal pressure and flow around a meal"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "lsm",
    "pv"
   ],
   "key": [
    "pvFlow"
   ],
   "delta": "fasting",
   "kicker": "After eating",
   "site": "sin",
   "title": "Thirty minutes after a meal",
   "cite": "Baveno VIII 1.4",
   "line": "Thirty minutes after a meal, portal flow is {pvFlow} and the portal vein pressure is {pv}. Liver stiffness is {lsm}, which is why VCTE is performed fasting.",
   "notes": "Liver stiffness is measured by vibration-controlled transient elastography (VCTE). Baveno VIII applies the fasting rule to the diagnosis of compensated advanced chronic liver disease (cACLD) and of CSPH alike. In the model a meal causes splanchnic arteriolar vasodilation, so portal inflow rises. With intrahepatic resistance unchanged, the portal pressure rises, and liver stiffness rises with it. In cirrhosis the splanchnic circulation is already vasodilated, so it responds less than in a healthy patient. The meal plays over a few seconds here. Sources: Baveno VIII 1.4.",
   "ask": [
    "Why does a meal raise liver stiffness?",
    "Postprandial splanchnic vasodilation raises portal inflow, so portal pressure rises. That is why liver stiffness is measured fasting (Baveno VIII 1.4)."
   ]
  },
  {
   "id": "fluid",
   "preset": "csph",
   "params": {},
   "action": {
    "kind": "infuse",
    "fluid": "crystalloid"
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg",
    "pvFlow"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "fasting",
   "terms": [
    "ivc"
   ],
   "kicker": "After a liter of saline",
   "site": "sin",
   "title": "A liter of saline: which pressures move?",
   "line": "Fasting, he gets 1 L of IV saline. Portal and IVC pressures rise to {pv} and {ivc}, and the HVPG stays at {hvpg}: "
    + "the sinusoids distend, so liver resistance falls as flow rises to {pvFlow}.",
   "notes": "The saline expands the whole venous compartment. The wedged and free hepatic venous pressures (WHVP, FHVP) rise with the portal vein pressure, and the HVPG is their difference. Because the wedged and free pressures rise together, the HVPG remains reliable after IV fluid, but an isolated portal vein pressure does not. The infusion runs over 10 to 15 minutes of model time. Neither guideline gives a figure for it; the numbers are the model's.",
   "ask": [
    "In the model, a 1 L saline bolus raises the WHVP and the FHVP by the same amount. What happens to the HVPG?",
    "It is unchanged, because it is the WHVP minus the FHVP. In patients, larger volume expansion can raise the HVPG, as in the liberal arm of the 2013 transfusion trial."
   ]
  },
  {
   "id": "breath",
   "preset": "csph",
   "params": {
    "respDepth": 3
   },
   "cam": "portal",
   "tool": {
    "kind": "trace",
    "range": "beats"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "key": [
    "pv"
   ],
   "compare": [
    {
     "label": "Quiet breathing",
     "short": "Quiet",
     "params": {
      "respDepth": 1
     }
    },
    {
     "label": "Deep breathing",
     "short": "Deep",
     "own": true,
     "params": {
      "respDepth": 3
     }
    }
   ],
   "kicker": "Breathing and straining",
   "site": "sin",
   "title": "Does the HVPG move with each breath?",
   "line": "With deep breathing, the portal pressure varies with each respiratory cycle. The mean portal pressure stays at {pv}, and the HVPG barely moves from {hvpg@fasting}.",
   "notes": "Each respiratory cycle changes intrathoracic and intra-abdominal pressure. The model calculates its HVPG from mean pressures. The strip on the trace is a schematic rhythm timed to the model's heart rate, not a modeled ECG. In practice the HVPG is read from the mean over a stable stretch of tracing, because the pressures swing with each breath.",
   "ask": [
    "Why does respiration barely change the HVPG?",
    "Respiration moves the WHVP and FHVP together, so their difference, the HVPG, barely changes."
   ]
  },
  {
   "id": "strain",
   "preset": "csph",
   "params": {},
   "cam": "fit",
   "strain": true,
   "terms": [
    "pv"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "map"
   ],
   "key": [
    "pv"
   ],
   "kicker": "Breathing and straining",
   "site": "sin",
   "title": "A Valsalva maneuver",
   "line": "During a Valsalva maneuver, intrathoracic and intra-abdominal pressure rise: the portal vein pressure climbs and the MAP falls. On release, both return to baseline.",
   "notes": "A Valsalva maneuver is forced expiration against a closed glottis. In the model, when held, the strain builds over 1.5 seconds, and the right atrial pressure rises with the portal vein pressure. The HVPG is lower during the strain, because the same external pressure acts on both veins it is measured across. Recovery after release takes a few seconds. The model does not record a trace of the strain. Neither guideline says what a Valsalva maneuver does to the portal pressure, so these numbers are the model's. The same physiology applies in the second stage of labor, and in coughing or straining in a patient with a hernia.",
   "ask": [
    "What does a Valsalva maneuver do to the portal vein pressure and the MAP?",
    "It raises the portal vein pressure, because the raised intrathoracic and intra-abdominal pressure is transmitted to the veins, and it lowers the MAP. Both return to baseline on release."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "hvpg",
    "pvFlow",
    "lsm"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "State",
   "of": [
    {
     "id": "fasting",
     "kicker": "Start",
     "title": "Fasting"
    },
    {
     "id": "meal",
     "kicker": "Meal",
     "title": "30 minutes after a meal"
    },
    {
     "id": "fluid",
     "kicker": "Saline",
     "title": "1 L saline bolus"
    },
    {
     "id": "breath",
     "kicker": "Breathing",
     "title": "Deep breathing"
    }
   ],
   "kicker": "Summary",
   "title": "What changes the portal pressure over a day",
   "line": "A meal raises portal flow, pressure and liver stiffness. Saline lifts portal and IVC pressures together and lowers liver resistance, so the gradient holds; breathing barely moves it.",
   "notes": "A Valsalva maneuver raises the portal pressure only while it is held, so its effect does not last. A meal acts through splanchnic vasodilation, and liver stiffness is measured fasting for that reason. Neither guideline gives a figure for these effects; the numbers are the model's. Exercise is not in the model. In 8 patients with portal hypertension, cycling at 30% of peak workload raised the HVPG from 16.7 to 19.2 mmHg and cut hepatic blood flow (García-Pagán and colleagues, Gastroenterology 1996). In a double-blind study of 23 patients, the HVPG rose from 16.7 to 19.0 mmHg on placebo and fell from 16.3 to 12.9 mmHg on propranolol (Bandi and colleagues, Hepatology 1998). Sources: Baveno VIII 1.4.",
   "ask": [
    "Which of the three, a meal, a 1 L saline bolus or deep breathing, changes the HVPG?",
    "A meal raises it, because the extra flow crosses the same resistance. In the model, saline and breathing barely change it: saline also distends the sinusoids and lowers their resistance."
   ]
  }
 ]
};
export const DAY: CopiedDeck = expandFactsIn(DAY_DATA);
