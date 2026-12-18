// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "same-gradient" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const SAME_GRADIENT_DATA: CopiedDeck = {
 "id": "same-gradient",
 "level": "advanced",
 "title": "Same gradient, different patient",
 "minutes": 11,
 "summary": "Four patients with the same HVPG and different PPGs, portal flow and collaterals: what the wedged pressure leaves out, and what to read beside it.",
 "objectives": [
  "Explain why one HVPG can go with different PPGs and different portal flow",
  "Recognize what the HVPG does not read: upstream resistance, flow and collaterals",
  "Name what to add to the HVPG when the patient does not fit it"
 ],
 "checks": [
  [
   "Two men have cirrhosis and an HVPG of 12 mmHg. The first has a PPG of 14 mmHg, the second 15 mmHg. Where does the second man's extra resistance lie?",
   "Upstream of the wedge, in the portal tracts or the portal vein branches. The WHVP does not reflect it, so the HVPG leaves it out."
  ],
  [
   "The portal flow rises from {pvFlow@ref} to {pvFlow@flow} and the HVPG stays at {hvpg@flow}. What changed in the liver?",
   "The sinusoidal resistance fell by about a quarter. The same gradient at a higher flow means less resistance."
  ],
  [
   "A man with cirrhosis and an HVPG of 12 mmHg has had two admissions for overt hepatic encephalopathy. His PPG is also 12 mmHg and the Doppler shows hepatofugal portal flow. What do you look for?",
   "A large spontaneous portosystemic shunt, on contrast-enhanced CT or MRI. The portal vein drains into the shunt, so the PPG falls to the level of the HVPG."
  ],
  [
   "Without an HVPG, what is accepted as enough to diagnose CSPH?",
   "Decompensation, varices, collaterals or hepatofugal flow; when compensated, also LSM {fact:lsm.rulein} (not in obese MASLD), SSM {fact:ssm.rulein} or ANTICIPATE {fact:anticipate.rulein}. Sources: Baveno VIII 1.16."
  ]
 ],
 "slides": [
  {
   "id": "ref",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.64
   },
   "relax": 365,
   "lens": "drop",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg",
    "pvFlow"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis, abstinent for two years, has small esophageal varices on EGD, platelets of {plt} and no ascites.",
   "kicker": "Reference",
   "site": "sin",
   "title": "With purely sinusoidal resistance the PPG is close to the HVPG",
   "line": "All of his resistance lies in the sinusoids, so the HVPG, {hvpg}, accounts for nearly all of the PPG, {ppg}. The portal vein carries {pvFlow}.",
   "notes": "He is the first of four men with the same hepatic venous pressure gradient (HVPG), the wedged minus the free hepatic venous pressure. Sinusoidal resistance lies between the wedged and the free hepatic vein positions, so the HVPG, the reference standard in cirrhosis, captures it. The portal pressure gradient (PPG), the directly measured portal vein pressure minus the IVC pressure, is a little higher because it also includes the small drop along the portal vein and from the hepatic vein to the IVC. An HVPG of {fact:hvpg.ormore-10-mmhg} or more is clinically significant portal hypertension. The four patients are matched to the same HVPG, to one decimal, and every other value that follows is calculated from that match. Sources: AASLD 2024 statements 3 and 4.",
   "ask": [
    "In cirrhosis with all the resistance in the sinusoids, how do the HVPG and the PPG compare?",
    "They are close, with the PPG slightly higher: the HVPG captures nearly all of the portal pressure gradient."
   ]
  },
  {
   "id": "up",
   "preset": "masld-csph",
   "params": {
    "cirrhosis": 0.674
   },
   "relax": 365,
   "lens": "drop",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "delta": "ref",
   "vignette": "A 61-year-old man with MASH, type 2 diabetes and a BMI of 34 has large esophageal varices on EGD and platelets of {plt}. No ascites.",
   "caseQ": "His HVPG matches the first man's. Will his PPG match too?",
   "kicker": "Upstream resistance",
   "site": "sin",
   "title": "Resistance upstream of the wedge raises the PPG but not the HVPG",
   "line": "In another patient with CSPH, part of the resistance lies in the portal tracts. The HVPG is {hvpg}, close to the first man's {hvpg@ref}. The PPG is {ppg}, against {ppg@ref}.",
   "notes": "In obese and MASLD-related cirrhosis the HVPG may underestimate the true portal pressure gradient, and an HVPG of {fact:hvpg.ormore-10-mmhg} or more still carries a higher risk of decompensation. One explanation places the missing part of the resistance in the portal venules and the periportal fibrosis, upstream of the sinusoids that the wedged pressure reflects. That mechanism is not proven, the gap drawn here is larger than usually seen, and in patients the gap is smaller and varies. More of his portal blood bypasses the liver than in the first man, and the liver receives less of its normal flow, although the HVPG is the same. The BMI and the diabetes describe the patient but do not enter the calculation of the pressures. Sources: Baveno VIII 2.5; AASLD 2024 statement 5.",
   "ask": [
    "Two men have an HVPG of 12 mmHg. One has a PPG of 14 mmHg and the other 16 mmHg. Which has more resistance upstream of the wedge?",
    "The second. The extra PPG reflects resistance in the portal tracts, which the WHVP does not capture."
   ]
  },
  {
   "id": "flow",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.598,
    "splanchnicTone": 0.75
   },
   "relax": 365,
   "cam": "portal",
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "pvFlow"
   ],
   "key": [
    "pvFlow"
   ],
   "delta": "ref",
   "vignette": "A 52-year-old man with hepatitis C cirrhosis has small esophageal varices on EGD, mild ascites and platelets of {plt}.",
   "caseQ": "Same HVPG. Will his portal flow match?",
   "kicker": "Portal flow",
   "site": "sin",
   "title": "The same HVPG can mean more flow through a less resistant liver",
   "line": "In another patient with CSPH, the portal vein carries {pvFlow}, against {pvFlow@ref} in the first. The HVPG is {hvpg}: the same pressure drop across more flow means the sinusoidal resistance (gradient ÷ flow) is lower.",
   "notes": "The HVPG is a pressure drop, and a pressure drop is flow times resistance. The same HVPG can therefore come from a high flow through a lower resistance, or a low flow through a higher resistance. In this man, splanchnic vasodilation, the hyperdynamic circulation of cirrhosis, sends more blood through the portal vein, so a milder cirrhosis than in the first man gives the same HVPG. With more flow the PPG is a little higher and he has more ascites. The HVPG cannot separate flow from resistance: that takes the portal vein Doppler or a measured flow, and it is why a drug that lowers inflow can lower the pressure without changing the sinusoids.",
   "ask": [
    "Two men have the same HVPG. One has 1.2 L/min of portal flow and the other 1.6 L/min. Which has the lower sinusoidal resistance?",
    "The second: the same pressure drop at a higher flow means less resistance."
   ]
  },
  {
   "id": "shunt",
   "preset": "cirr-hepatofugal",
   "params": {
    "cirrhosis": 0.903,
    "splanchnicTone": 1.33
   },
   "relax": 365,
   "lens": "direction",
   "cam": [
    "splenic",
    "portal"
   ],
   "marks": [
    {
     "edges": [
      "C6"
     ],
     "label": "Splenorenal shunt",
     "kind": "note"
    },
    {
     "edges": [
      "PV_TRUNK"
     ],
     "label": "Portal vein, reversed",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "liver",
    "ppg"
   ],
   "key": [
    "pvFlow"
   ],
   "delta": "ref",
   "vignette": "A 63-year-old man with cirrhosis on diuretics has had two admissions for overt hepatic encephalopathy. Platelets are {plt} and EGD shows no large varices.",
   "caseQ": "His HVPG is the same. What will his PPG be?",
   "kicker": "Collaterals",
   "site": "sin",
   "title": "A splenorenal shunt brings the PPG down to the HVPG",
   "line": "The shunt carries the portal blood away from the liver. The PPG is {ppg}, level with the HVPG, and the portal flow is {pvFlow}: hepatofugal.",
   "notes": "A large spontaneous splenorenal shunt, as in end-stage cirrhosis, decompresses the portal vein: the blood leaves through the shunt, the flow in the portal vein reverses (hepatofugal, away from the liver) so that it drains the sinusoids, and the portal pressure is set by the sinusoidal pressure. The hepatic vein catheter does not show this, but imaging does. Portosystemic collaterals or hepatofugal flow on imaging are enough to diagnose CSPH, with or without an HVPG. Sources: AASLD 2024 statement 6.",
   "ask": [
    "A man with an HVPG of 12 mmHg has a PPG of 12 mmHg and hepatofugal portal flow. What explains it?",
    "A large spontaneous portosystemic shunt, such as a splenorenal shunt, that drains the portal vein."
   ]
  },
  {
   "id": "cost",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV"
   ],
   "data": "tiles",
   "tiles": [
    "he",
    "varix",
    "plt",
    "liver"
   ],
   "key": [
    "he"
   ],
   "delta": "ref",
   "kicker": "Collaterals",
   "site": "sin",
   "title": "The shunt decompresses varices but cuts liver perfusion",
   "line": "The varices are {varix} and the platelets {plt}, better than in the first man. The liver gets {liver} of its normal flow, and the HE risk index (0 to 1) is in its high range.",
   "notes": "The shunt lowers the portal vein pressure, so the varices and the spleen are smaller and the platelet count is higher. These are markers followed in clinic, and here they make him look better than he is. The HE risk index, built from the shunt fraction and the hepatic blood flow, is the highest of the four. It is an index defined for this illustration, not a clinically validated score. The overt encephalopathy in his history is the clue that the pressure measurements do not give.",
   "ask": [
    "A man with an HVPG of {hvpg} has small varices, a platelet count of {plt} and recurrent encephalopathy. Is that reassuring?",
    "No. The same gradient can hide a shunt that spares the varices and the platelets while hepatic portal perfusion falls."
   ]
  },
  {
   "id": "ladders",
   "cam": "fit",
   "visual": "ladders",
   "of": [
    {
     "id": "ref",
     "name": "Sinusoidal"
    },
    {
     "id": "up",
     "name": "Upstream share"
    },
    {
     "id": "flow",
     "name": "High inflow"
    },
    {
     "id": "shunt",
     "name": "Shunt"
    }
   ],
   "kicker": "Side by side",
   "title": "Four patients, one HVPG, four pressure profiles",
   "line": "The HVPG bracket is the same in all four. Upstream the pressure differs: highest with resistance in the portal tracts, lowest when a shunt drains the blood.",
   "notes": "Each pressure profile runs from the gut to the right atrium. The HVPG bracket is the drop between the wedged and the free hepatic vein positions. In the man with a high inflow, the pressure upstream of the bracket sits a little above that of the first man.",
   "ask": [
    "Which part of the pressure profile does the HVPG read?",
    "Only the drop between the wedged and the free hepatic vein positions, the sinusoids. Everything upstream of the wedge is outside it."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "ppg",
    "pvFlow",
    "liver",
    "varix",
    "he"
   ],
   "asc": false,
   "vs": "first",
   "note": "What the HVPG leaves out",
   "rowHead": "Patient",
   "of": [
    {
     "id": "ref",
     "kicker": "Sinusoidal",
     "title": "Sinusoidal cirrhosis",
     "note": "Nothing: it tracks the PPG"
    },
    {
     "id": "up",
     "kicker": "Upstream",
     "title": "MASLD cirrhosis",
     "note": "Resistance in the portal tracts",
     "missPart": [
      "hvpg"
     ]
    },
    {
     "id": "flow",
     "kicker": "Flow",
     "title": "High inflow",
     "note": "The flow, not the resistance"
    },
    {
     "id": "shunt",
     "kicker": "Collateral",
     "title": "Splenorenal shunt",
     "note": "The shunt and the reversed flow"
    }
   ],
   "kicker": "Summary",
   "title": "One HVPG, four circulations: read it with the PPG, flow and imaging",
   "line": "The HVPG reads the sinusoids. Upstream resistance, the portal flow and a shunt sit outside it, so when the picture does not fit the HVPG, measure the rest.",
   "notes": "Across the four patients the HVPG is the same and everything else differs. The HVPG misses part of the resistance when some of it lies in the portal tracts. It cannot tell a high flow through a lower resistance from a low flow through a higher one. It does not detect a collateral at all; imaging does. A PPG, a portal vein Doppler and cross-sectional imaging show what the wedged pressure leaves out. The four patients were matched to the same HVPG; in real patients the HVPG, the PPG and the flow vary together and with the cause. Sources: Baveno VIII 2.5; AASLD 2024 statements 5 and 6.",
   "ask": [
    "A man has an HVPG of 12 mmHg. What do you add to check what the HVPG leaves out?",
    "The PPG, from a direct portal vein pressure, for resistance upstream of the wedge; a portal vein Doppler for the flow; contrast-enhanced CT or MRI for collaterals."
   ]
  }
 ],
 "topic": "more",
 "short": "Same gradient, different patient",
 "head": "Same gradient"
};
export const SAME_GRADIENT: CopiedDeck = expandFactsIn(SAME_GRADIENT_DATA);
