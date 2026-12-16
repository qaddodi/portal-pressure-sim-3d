// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "hyperdynamic",
 "level": "foundation",
 "title": "The circulation in cirrhosis",
 "minutes": 8,
 "objectives": [
  "Describe hyperdynamic circulation: high output and rate, low pressure",
  "Explain how splanchnic vasodilation adds inflow and retains sodium, water",
  "Explain how blood loss and overtransfusion move arterial and portal pressure"
 ],
 "checks": [
  [
   "Why does the mean arterial pressure fall in cirrhosis although the cardiac output rises?",
   "The systemic vascular resistance falls by more: nitric oxide and other vasodilators dilate the arteries."
  ],
  [
   "How does splanchnic vasodilation raise the portal pressure?",
   "Dilated splanchnic arteries increase portal venous inflow, and a higher inflow through a high resistance keeps the pressure high."
  ],
  [
   "Why does the blood volume rise in cirrhosis although the arteries seem underfilled?",
   "The kidneys retain sodium and water in response to the low effective arterial blood volume, but the extra fluid sits in the dilated splanchnic circulation and the peritoneal cavity."
  ],
  [
   "Why does the portal pressure fall during variceal hemorrhage?",
   "A lower blood volume means a lower portal inflow."
  ]
 ],
 "summary": "Why cirrhosis raises the cardiac output and lowers the arterial pressure, how that drives the portal pressure, and what blood loss and transfusion do to it.",
 "topic": "more",
 "short": "The circulation in cirrhosis",
 "head": "Hyperdynamic",
 "slides": [
  {
   "id": "rest",
   "preset": "healthy",
   "cam": "fit",
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map",
    "co",
    "bv"
   ],
   "tick": "Healthy",
   "eq": [
    "<mi>MAP</mi><mo>=</mo><mi>CO</mi><mo>×</mo><mi>SVR</mi>",
    "Mean arterial pressure: cardiac output times systemic vascular resistance"
   ],
   "kicker": "Health",
   "title": "A healthy circulation at rest",
   "line": "At rest the cardiac output is {co} at a heart rate of {hr}. The blood pressure is {map}, with the MAP in parentheses, and the blood volume is {bv}.",
   "notes": "Strictly, CO × SVR gives the pressure drop from the aorta to the right atrium. Each later state changes these values. The graph plots each later state against this one: the cardiac output, the systemic vascular resistance, the mean arterial pressure and the blood volume as a percentage of healthy, and under them the portal pressure and the splanchnic arterial inflow.",
   "ask": [
    "If the cardiac output rises and the mean arterial pressure falls, what has happened to the systemic resistance?",
    "It has fallen, by more than the output rose."
   ]
  },
  {
   "id": "dilate",
   "preset": "cirr-comp",
   "params": {},
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.4,
     0.7
    ]
   },
   "lapse": {
    "seconds": 10,
    "from": "Compensated",
    "to": "Large varices"
   },
   "graph": false,
   "cam": "fit",
   "lens": "flow",
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "co",
    "map"
   ],
   "kicker": "Cirrhosis",
   "site": "sin",
   "title": "What happens to the arteries in cirrhosis?",
   "line": "Nitric oxide and other vasodilators dilate the arteries. A year later, the heart rate is {hr} and the cardiac output {co}, yet the blood pressure has not risen: {map}.",
   "notes": "Both the splanchnic and the systemic arteries are affected, and they also respond less to vasoconstrictors. Flow through the dilated splanchnic arteries is higher, and the baroreflex drives the faster heart rate. Together, a higher cardiac output, a faster heart rate and a lower systemic vascular resistance make up the hyperdynamic circulation, which develops once portal hypertension is clinically significant. Sources: AASLD 2024.",
   "ask": [
    "Name the three findings of the hyperdynamic circulation.",
    "A higher cardiac output, a faster heart rate and a lower systemic vascular resistance, so the arterial pressure does not rise."
   ]
  },
  {
   "id": "resist",
   "cam": "fit",
   "lens": "flow",
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "co",
    "svr",
    "map"
   ],
   "eq": [
    "<mi>MAP</mi><mo>=</mo><mi>CO</mi><mo>×</mo><mi>SVR</mi>",
    "Mean arterial pressure: cardiac output times systemic vascular resistance"
   ],
   "kicker": "Cirrhosis",
   "site": "sin",
   "title": "Is the heart failing?",
   "line": "The cardiac output rises to {co}, yet the blood pressure is {map}. A higher flow with no rise in pressure means the systemic vascular resistance has fallen.",
   "notes": "How can the cardiac output be high when the arterial pressure is low? Because the systemic vascular resistance has fallen enough that even the higher output cannot raise the pressure. Rearranged, SVR = MAP ÷ CO: {map:mean@rest} ÷ {co@rest} in health, and {map:mean} ÷ {co} in this patient, clearly lower. The same pattern marks vasodilation in sepsis or pregnancy, and it is the opposite of heart failure, with its low output and vasoconstriction. Both values can still be within their normal ranges (4 to 8 L/min, and a MAP {fact:map.ge-65-mmhg}): what counts is the change from baseline, not a cut-off. The heart is also affected. Cirrhotic cardiomyopathy, a latent mix of reduced contractility, diastolic dysfunction and a prolonged QT interval, shows under strain, as at TIPS insertion or transplantation (Møller and Henriksen, J Hepatol 2010). The model's heart has no such dysfunction: its high output comes from the vasodilation alone.",
   "ask": [
    "A patient with cirrhosis has a MAP of 75 mmHg and a cardiac output of 7 L/min. Is the heart failing?",
    "No. A cardiac output above normal with a low MAP means a low systemic vascular resistance (SVR): the hyperdynamic circulation."
   ]
  },
  {
   "id": "volume",
   "cam": "fit",
   "lens": "flow",
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "bv"
   ],
   "kicker": "Cirrhosis",
   "site": "sin",
   "title": "Why does the blood volume rise?",
   "line": "Dilated arteries are sensed as underfilled, so the kidneys retain sodium and water. The blood volume reaches {bv}, and ascites begins to accumulate.",
   "notes": "The fall in effective arterial blood volume activates the renin–angiotensin–aldosterone system, the sympathetic nervous system and vasopressin. The plasma volume expands, yet the arteries stay underfilled, because the extra volume sits in the dilated splanchnic circulation and leaks into the peritoneal cavity. At the end stage, renal vasoconstriction contributes to hepatorenal syndrome-acute kidney injury (HRS-AKI). In the model the kidney does retain sodium: its urine sodium and renin follow the arterial pressure and, in cirrhosis, the sinusoidal pressure gradient, and the blood volume on this slide is the result. The Kidney tab of the Tests card shows both. Sources: AASLD 2024, Figure 2.",
   "ask": [
    "Why does the blood volume rise in cirrhosis although the arteries seem underfilled?",
    "The kidneys retain sodium and water in response to the low effective arterial blood volume, but the extra fluid sits in the dilated splanchnic circulation and the peritoneal cavity."
   ]
  },
  {
   "id": "forward",
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "spl",
    "pv"
   ],
   "whatIf": {
    "label": "Splanchnic arteriolar tone",
    "param": "splanchnicTone",
    "min": 0.6,
    "max": 1.6,
    "step": 0.05,
    "ends": [
     "Dilated",
     "Constricted"
    ]
   },
   "kicker": "Cirrhosis",
   "site": "sin",
   "title": "What keeps the portal pressure up?",
   "line": "Dilated splanchnic arteries increase inflow into the [portal vein](pv) and keep its pressure at {pv}. Splanchnic vasoconstriction lowers it, as nonselective beta-blockers do.",
   "notes": "The slider sets the splanchnic arteriolar tone. Portal pressure is portal inflow × the resistance it meets. Intrahepatic resistance rises first, in the fibrotic liver; once the gradient reaches about {fact:hvpg.below-10-mmhg}, collaterals and splanchnic vasodilation follow, and the extra inflow raises the pressure further. On the chart, the lower panel shows the splanchnic arterial inflow and the portal pressure rising together from healthy, and dragging the slider moves a ring off the last state. That arterial inflow is not portal vein flow; in advanced cirrhosis much of it bypasses the liver through collaterals, so the portal vein can carry less while the inflow rises. Beta-blockers act on a circulation that is already vasodilated: Baveno VIII advises reducing or stopping carvedilol and the other NSBBs when the systolic pressure stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or in HRS-AKI, and restarting them once HRS-AKI has resolved or the pressure has recovered. Sources: AASLD 2024, Figure 2; Baveno VIII 4.6, 4.7.",
   "ask": [
    "Two factors determine the portal pressure. Name them.",
    "The resistance to portal flow (the liver and the collaterals) and the portal inflow from the splanchnic arteries."
   ]
  },
  {
   "id": "full",
   "preset": "cirr-decomp",
   "cam": "route",
   "terms": [
    "pv"
   ],
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "bv",
    "pv"
   ],
   "tick": "Decompensated",
   "vignette": "A 49-year-old woman with MASH cirrhosis has ascites controlled on spironolactone and furosemide, large esophageal varices and a serum albumin of {salb}. She couldn’t tolerate a beta-blocker.",
   "kicker": "Hemorrhage",
   "site": "sin",
   "title": "Does blood volume matter to the portal pressure?",
   "line": "The blood volume is {bv}, and the [portal vein](pv) pressure is {pv}. Volume that expands the circulation expands the portal system too.",
   "notes": "Cirrhosis dilates the splanchnic and systemic arteries, and the kidneys retain sodium and water to fill them, so the blood volume is larger than in health. The portal pressure depends on intrahepatic resistance and on portal inflow. Blood volume changes the inflow.",
   "ask": [
    "Name the two things that set the portal pressure.",
    "The resistance to portal flow and the portal inflow."
   ]
  },
  {
   "id": "loss",
   "action": {
    "kind": "hemorrhage",
    "mL": 1000
   },
   "question": "What will a liter of blood loss do to the portal pressure?",
   "cam": "route",
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "map",
    "pv"
   ],
   "delta": "full",
   "tick": "1 L loss",
   "kicker": "Hemorrhage",
   "site": "sin",
   "title": "A liter of blood loss",
   "line": "A 1 L blood loss lowers the blood pressure to {map} and raises the heart rate to {hr}. Less volume means less portal inflow: the portal pressure falls to {pv}.",
   "notes": "Blood loss also lowers the cardiac output, and pressures fall along the whole portal system. The heart rate and the arterial pressure show the loss first; the hemoglobin lags for hours, until fluid shifts into the vessels (the {talk:variceal-bleed} talk shows this beat by beat, with the transfusion target of {fact:hb.transfuse.target}). A healthy circulation tolerates the same 1 L better, because its arteries can still constrict.",
   "ask": [
    "Why does the portal pressure fall during hemorrhage?",
    "A lower blood volume means a lower portal inflow."
   ]
  },
  {
   "id": "over",
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": "route",
   "ripple": true,
   "tool": {
    "kind": "shift"
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map",
    "hb"
   ],
   "key": [
    "bv",
    "pv"
   ],
   "delta": "full",
   "tick": "Eight units",
   "kicker": "Hemorrhage",
   "site": "sin",
   "title": "Transfusing a bleeding patient",
   "line": "In the model, eight units of red cells overshoot her starting volume and raise the portal pressure to {pv}, above the prebleed {pv@full}. The hemoglobin target is {fact:hb.transfuse.target}.",
   "caveat": "This deliberately exaggerated, rapid transfusion makes the overshoot plain.",
   "notes": "This is why transfusion in variceal hemorrhage is restrictive, starting at a hemoglobin {fact:hemoglobin.lt-7-gdl}. In cirrhosis the dilated splanchnic circulation takes up the extra volume. In the trial of 921 patients with severe upper gastrointestinal bleeding, a liberal target had more further bleeding (16% against 10%) and a lower 6-week survival (91% against 95%), and the portal pressure gradient rose over the first days only with the liberal strategy; in patients with cirrhosis the survival benefit was in Child–Pugh A and B and not clear in Child–Pugh C (Villanueva, N Engl J Med 2013). The rise above the prebleed level comes from work in portal hypertensive animals (Kravetz). Plasma given to correct coagulation tests adds volume of its own. Eight units is a deliberately exaggerated, rapid transfusion, and the chart's blood volume ends above baseline. The heart rate settles below baseline, a sign of volume overload. In patients the overshoot is smaller and builds over hours; the model compresses it to show its direction. Patients with cardiovascular disease or ongoing massive hemorrhage may need more. Sources: Villanueva, PMID 23281973; Baveno VIII 5.4.",
   "ask": [
    "Why not transfuse a patient with variceal hemorrhage to a hemoglobin of 10 g/dL?",
    "Extra volume raises the portal pressure above its prebleed level, and in the 2013 trial a liberal target had more further bleeding and a lower 6-week survival."
   ]
  },
  {
   "id": "relation",
   "preset": "cirr-decomp",
   "cam": "fit",
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "xCuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.3,
    "to": 1,
    "step": 0.05,
    "days": 365,
    "lines": [
     "co",
     "map"
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "co",
    "map"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Cardiac output rises as the HVPG rises",
   "line": "As the HVPG rises, the cardiac output rises and the arterial pressure changes little. At {hvpg}, in decompensated cirrhosis, the cardiac output is {co} at a blood pressure of {map}.",
   "notes": "Each point is a calculated degree of cirrhosis, from mild to severe, settled for a year; the curve illustrates the physiology and is not a cohort of patients. Across the range the cardiac output roughly doubles and the heart rate climbs, while the MAP stays close to where it began: it dips in the middle of the range and comes back. Once portal hypertension is clinically significant, this hyperdynamic state consists of systemic vasodilation with a higher cardiac output and sodium and water retention. The ring marks the decompensated patient; because each point of the curve is a separate calculated profile, the ring need not lie on it. Real patients vary far more. Sources: AASLD 2024 Fig. 2.",
   "ask": [
    "The HVPG climbs in a patient with cirrhosis. How do the cardiac output and the mean arterial pressure change?",
    "The cardiac output rises, and the MAP changes little."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "co",
    "hr",
    "map",
    "pv"
   ],
   "asc": false,
   "vs": "first",
   "calm": [
    "co"
   ],
   "rowHead": "Patient",
   "of": [
    {
     "id": "rest",
     "kicker": "Reference",
     "title": "Healthy"
    },
    {
     "preset": "cirr-comp",
     "kicker": "Cirrhosis",
     "title": "Compensated"
    },
    {
     "preset": "csph",
     "kicker": "Cirrhosis",
     "title": "CSPH"
    },
    {
     "id": "full",
     "kicker": "Cirrhosis",
     "title": "Decompensated"
    },
    {
     "id": "loss",
     "kicker": "Hemorrhage",
     "title": "1 L blood loss",
     "vs": "full"
    },
    {
     "id": "over",
     "kicker": "Hemorrhage",
     "title": "Eight units transfused",
     "vs": "full"
    }
   ],
   "kicker": "Summary",
   "title": "The circulation from health to a bleed",
   "line": "As cirrhosis advances, the cardiac output and the heart rate rise while the arterial pressure falls only a little. A 1 L blood loss then lowers the arterial and the portal pressure.",
   "notes": "The hyperdynamic circulation increases with the portal pressure: compensated cirrhosis shows little of it, decompensated cirrhosis all of it. This circulatory state explains the lower blood pressure of advanced cirrhosis: the systemic vascular resistance falls more than the cardiac output rises, so the arterial pressure ends a little under its healthy value, not far from it and the sodium and water retention behind ascites. Every drug that lowers the portal pressure also acts on this circulation.",
   "ask": [
    "What does a 1 L blood loss do to the portal pressure in cirrhosis, and why?",
    "It lowers it, because a lower blood volume means a lower portal inflow."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
