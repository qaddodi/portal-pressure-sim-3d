// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "recompensation" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const RECOMPENSATION_DATA: CopiedDeck = {
 "id": "recompensation",
 "level": "core",
 "title": "Decompensation and recompensation",
 "minutes": 11,
 "objectives": [
  "Define decompensation and name its three defining events",
  "Explain what removing the cause does to the portal pressure",
  "State the Baveno VIII criteria for recompensation"
 ],
 "checks": [
  [
   "Name the three events that mark decompensation.",
   "Ascites, variceal bleeding and overt hepatic encephalopathy."
  ],
  [
   "What lowered the portal pressure most in this case?",
   "Removing the cause: alcohol abstinence."
  ],
  [
   "When has a patient recompensated under Baveno VIII?",
   "The cause is removed, controlled or suppressed; there is no ascites on imaging off diuretics and no clinical HE off HE therapy (lactulose, rifaximin or LOLA), if bleeding was the decompensating event, there is no recurrent variceal bleeding (carvedilol or an NSBB may be continued); these hold for {fact:interval.gt-6-months} in a row (diuretics or HE therapy given for another indication do not count against this); and liver function is consistent with Child–Pugh A5 or A6 (Baveno VIII 7.4)."
  ],
  [
   "A year after he stops drinking, the HVPG has fallen from 18 to 12 mmHg and the serum albumin has risen. Has he recompensated?",
   "Not on the numbers alone. The cause must be controlled, and he needs no ascites off diuretics and no clinical HE off HE therapy , no recurrent variceal bleeding if bleeding was a decompensating event, all for {fact:interval.gt-6-months} in a row, and liver function consistent with Child–Pugh A5 or A6 (Baveno VIII 7.4)."
  ]
 ],
 "summary": "One patient over two years: CSPH, the first ascites, diuretics, then removal of the cause and recompensation. The portal pressure falls, but recompensation is not a cure.",
 "slides": [
  {
   "id": "csph",
   "tick": "CSPH",
   "preset": "csph",
   "cam": "liver",
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "hvpg"
   ],
   "tiles": [
    "varix"
   ],
   "kicker": "Compensated",
   "site": "sin",
   "title": "Compensated cirrhosis with CSPH",
   "cite": "Baveno VIII 3.15",
   "vignette": "A 47-year-old man with alcohol-associated cirrhosis drinks about eight drinks a day. He has never had ascites or variceal bleeding, and his platelets are 90,000/µL.",
   "line": "The HVPG is {hvpg} ({fact:csph.hvpg|pill}): CSPH, with no ascites or variceal bleeding. Baveno VIII recommends starting carvedilol now; here it is withheld to show the natural history.",
   "notes": "Source: Baveno VIII 3.15. Clinically significant portal hypertension identifies the patients at risk of decompensation. The nonselective beta-blocker (NSBB) is given to prevent decompensation, and Baveno VIII also advises treating the cause. Untreated, the disease progresses.",
   "ask": [
    "What does Baveno VIII advise for compensated cirrhosis with CSPH?",
    "Treat the cause, and start a nonselective beta-blocker, preferably carvedilol, to prevent decompensation."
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
     "s": 1,
     "rc": false
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Compensated",
   "site": "sin",
   "title": "He is at the second of four stages",
   "line": "An HVPG of {hvpg} is {fact:csph.hvpg|pill}: compensated cirrhosis with CSPH. Ascites would move him to the third stage, and recompensation is the way back.",
   "notes": "Source: Baveno VIII Fig. 2, 3.1 to 3.3, 4.1, 7.4. Compensated cirrhosis means no decompensation now or before, and it has two stages, without and with CSPH (3.2). Other markers place a patient in the second stage too: a liver stiffness measurement (LSM) {fact:lsm.ge-25-kpa} (only in viral or alcohol-related cACLD, or MASLD-related cACLD with a BMI <30; the stiffness pathway covers other cases), varices or portosystemic collaterals. The first decompensation is clinically evident ascites, variceal bleeding or overt hepatic encephalopathy (3.3); further decompensation, the fourth stage, is a second decompensating event (ascites, bleeding, OHE or jaundice) or, after a first ascites, ≥3 large-volume paracenteses within {fact:figure.within-1-year}, SBP or HRS-AKI; after a variceal bleed, rebleeding; after OHE, recurrent OHE (4.1). Recompensation runs back from the decompensated stages: the cause removed, controlled or suppressed, no ascites off diuretics, no HE off treatment and no rebleeding if bleeding was a decompensating event, all for {fact:interval.gt-6-months} in a row, and Child–Pugh A5 or A6 (7.4). The next slides take him down to the third and back.",
   "ask": [
    "What separates the two stages of compensated cirrhosis?",
    "Whether clinically significant portal hypertension (CSPH) is present: an HVPG {fact:csph.hvpg}, or an LSM {fact:lsm.rulein} (viral or alcohol-related cACLD, or MASLD-related cACLD with a BMI <30; otherwise the stiffness pathway), varices or collaterals (Baveno VIII 3.2)."
   ]
  },
  {
   "id": "ascites",
   "tick": "First ascites",
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ],
    "albumin": [
     4,
     2.8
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
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "HVPG and ascites over the year"
   },
   "milestone": "Ascites",
   "data": "tiles",
   "tiles": [
    "asc",
    "hvpg"
   ],
   "key": [
    "asc"
   ],
   "delta": "csph",
   "kicker": "Decompensation",
   "site": "sin",
   "title": "Ascites is the first decompensating event",
   "line": "After a year of ongoing injury, the HVPG rises to {hvpg}, the serum albumin falls and {asc} of ascites accumulates.",
   "notes": "Decompensation is the first episode of ascites, variceal bleeding or overt hepatic encephalopathy, and ascites is the most common first event. It changes the prognosis: median survival falls from {fact:interval.gt-10-years} to about 2 years. New-onset ascites needs a diagnostic paracentesis for the SAAG, the total protein and the PMN count.",
   "ask": [
    "Name the three events that define decompensation.",
    "Ascites, variceal bleeding and overt hepatic encephalopathy."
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
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "HVPG and ascites over the month"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "hvpg"
   ],
   "key": [
    "asc"
   ],
   "delta": "ascites",
   "kicker": "Decompensation",
   "site": "sin",
   "title": "Sodium restriction and diuretics control the ascites",
   "line": "Spironolactone, furosemide and moderate sodium restriction reduce the ascites to {asc} in a month.",
   "notes": "Moderate sodium restriction means about {fact:sodium.dose-2-gday} of sodium ({fact:sodium.dose-5-g} of salt), and this regimen treats grade 2 ascites; the doses are increased stepwise to a maximum of {fact:drug.dose-400-mgday} of spironolactone and {fact:spironolactone.dose-160-mgday} of furosemide. Weight loss should not exceed about 0.5 kg/day without peripheral edema. Monitor the serum sodium, potassium and creatinine. An NSBB, preferably carvedilol, is also advised with ascites and varices, but this case leaves it out. Baveno VIII advises dose reduction or discontinuation when the systolic pressure stays {fact:carvedilol.hold.sbp} (or the MAP {fact:carvedilol.hold.map}) or HRS-AKI develops, and restarting it when these resolve.",
   "ask": [
    "What are the maximum daily doses of spironolactone and furosemide?",
    "{fact:furosemide.dose-400-mg} of spironolactone and {fact:spironolactone.dose-160-mg} of furosemide."
   ]
  },
  {
   "id": "cure",
   "lens": "since",
   "since": "ascites",
   "sinceLabel": "the first ascites",
   "tick": "Cause removed",
   "days": 365,
   "ramp": {
    "cirrhosis": [
     0.85,
     0.6
    ],
    "albumin": [
     2.8,
     3.8
    ]
   },
   "lapse": {
    "seconds": 10
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "salb"
    ],
    "title": "HVPG and albumin over the year"
   },
   "milestone": "Abstinence",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "delta": "diuretics",
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Alcohol abstinence lowers the portal pressure",
   "line": "After a year of abstinence, the serum albumin rises to {salb}, the ascites resolves and the HVPG falls to {hvpg}.",
   "notes": "Removing the cause, by alcohol abstinence, cure of hepatitis C or suppression of hepatitis B, is the most effective long-term treatment of portal hypertension. Inflammation resolves and some fibrosis regresses, so intrahepatic resistance and the HVPG fall over months to years. The fall is often incomplete: many patients still have CSPH and stay on the NSBB. The vessel coloring shows the change since the first ascites.",
   "ask": [
    "What is the most effective long-term way to lower the portal pressure?",
    "Remove the cause of the cirrhosis."
   ]
  },
  {
   "id": "recomp",
   "tick": "Off diuretics",
   "params": {
    "diuretics": false
   },
   "days": 60,
   "cam": "fit",
   "data": "tiles",
   "tool": {
    "kind": "criteria",
    "title": "Recompensation",
    "lead": "All five; the first four each for {fact:interval.gt-6-months}.",
    "rule": "Baveno VIII 7.4",
    "rows": [
     "**Cause** removed, controlled or suppressed",
     [
      "No **ascites** on imaging, off diuretics",
      "asc",
      "<",
      0.15
     ],
     "No clinical **HE**, off lactulose, rifaximin or LOLA",
     "No recurrent variceal **bleeding**, if a bleed was a decompensating event (carvedilol allowed)",
     "Liver function back to **Child–Pugh A5 or A6**"
    ]
   },
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Baveno VIII criteria for recompensation",
   "line": "He is off diuretics, and ascites has not recurred on imaging. With the cause removed and Child–Pugh A5 or A6, the cause, ascites, HE and bleeding criteria must each last {fact:interval.gt-6-months} for recompensation.",
   "notes": "Source: Baveno VIII 7.4. Baveno VIII requires all of the criteria: the cause removed, controlled or suppressed; no clinical HE off lactulose, rifaximin or LOLA; and, after a variceal bleed, no recurrent variceal bleeding (carvedilol or an NSBB may be continued). Recompensation means the disease behaves as compensated cirrhosis again; it is not a cure. The cirrhosis persists and still needs follow-up every {fact:followup.every-6-months} with hepatocellular carcinoma (HCC) surveillance and, while CSPH persists, the NSBB. If the cause recurs, decompensation can follow.",
   "ask": [
    "After recompensation, does HCC surveillance stop?",
    "No: the cirrhosis persists, so surveillance continues."
   ]
  },
  {
   "id": "path-recomp",
   "cam": "fit",
   "tool": {
    "kind": "path",
    "of": "recomp",
    "short": "Recompensation",
    "patient": {
     "ca": 0,
     "ev": 1,
     "lf": 0
    }
   },
   "data": "tiles",
   "tiles": [
    "salb"
   ],
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Two of three criteria are met: not yet recompensated",
   "line": "He is abstinent and his serum albumin is {salb}. He has been off diuretics for 60 days; once that lasts {fact:interval.gt-6-months}, the card reads Recompensated.",
   "notes": "Source: Baveno VIII 7.4, Fig. 2. All five criteria of 7.4 are needed: the cause removed, controlled or suppressed; no ascites on imaging off diuretics; no clinical HE off lactulose, rifaximin or LOLA; after a variceal bleed, no recurrent variceal bleeding (carvedilol or an NSBB may be continued); the first four held for {fact:interval.gt-6-months} in a row; and liver function back to Child–Pugh A5 or A6. Each is met here except the time: he is at 60 days. The model gives the albumin; the Child–Pugh score is the case's. The term applies to a patient who has decompensated (7.1), as he has, and it is not cirrhosis regression (7.2).",
   "ask": [
    "Which criterion is still open for him?",
    "The duration: no ascites off diuretics, no HE off lactulose or rifaximin and no rebleeding must last {fact:interval.gt-6-months} in a row, and he is at 60 days."
   ]
  },
  {
   "id": "traps",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Not recompensation on its own",
    "short": "Not enough",
    "ticks": false,
    "lead": "None of these counts by itself.",
    "rule": "Baveno VIII 7.6, 7.7, 7.8",
    "rows": [
     "Ascites gone **on diuretics**",
     "No encephalopathy **on lactulose or rifaximin**",
     "Ascites cleared or no rebleeding **after a TIPS alone**"
    ],
    "verdict": "Next step: consider stopping the drug (7.6, 7.7)."
   },
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Ascites that clears on treatment is not recompensation",
   "line": "Ascites controlled by diuretics, encephalopathy prevented by lactulose, or bleeding prevented by a TIPS is not enough. Recompensation requires no ascites off diuretics and no HE off lactulose or rifaximin.",
   "notes": "The statements are Baveno VIII 7.6 for diuretics, 7.7 for encephalopathy (lactulose, rifaximin or LOLA) and 7.8 for a TIPS. Once the cause is cured or controlled, the ascites is gone and the liver tests are back to Child–Pugh A, consider withdrawing the diuretics; that is the test. The encephalopathy drug is considered for withdrawal in the same way, once the encephalopathy has resolved (7.7). A patient with a TIPS can recompensate if every criterion in 7.4 is met.",
   "ask": [
    "His ascites has cleared on spironolactone and furosemide. Has he recompensated?",
    "Not yet. Ascites gone on diuretics is not recompensation (Baveno VIII 7.6). Withdrawal of the diuretics is considered once the cause is controlled and the liver is back to Child–Pugh A."
   ]
  },
  {
   "id": "path-stopcarv",
   "cam": "fit",
   "tool": {
    "kind": "path",
    "of": "stopcarv",
    "short": "Stopping carvedilol",
    "patient": {
     "hv": "high"
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Recompensating, but CSPH has not resolved",
   "line": "Stopping carvedilol needs CSPH to have resolved. His HVPG is {hvpg} ({fact:csph.hvpg|pill}): CSPH persists, so carvedilol is indicated. His stiffness of {lsm} makes CSPH likely, not certain.",
   "notes": "Source: Baveno VIII 7.15 to 7.19. CSPH may resolve over time in a recompensated patient (7.15); the rule on stopping carvedilol is 7.18 (weak). Resolution is confirmed by an HVPG {fact:hvpg.lt-10-mmhg} measured off carvedilol (7.16). Noninvasively, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness measurement (SSM) {fact:ssm.lt-25-kpa}, may rule CSPH out, and an LSM {fact:lsm.gt-25-kpa} may rule it in (7.19). Varices and collaterals may stay after CSPH resolves, so they prove nothing either way (7.17). He has never taken carvedilol, so his HVPG is already an off-drug reading. Neither test clears him: his spleen stiffness is {ssm}. The chart that follows shows why the pressure stays high.",
   "ask": [
    "An HVPG measured off carvedilol is 7 mmHg. May the drug be stopped?",
    "Yes: an HVPG {fact:hvpg.lt-10-mmhg} off carvedilol confirms that CSPH has resolved (7.16, 7.18). Varices that remain do not argue against it."
   ]
  },
  {
   "id": "who",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Who recompensates, and then",
    "short": "Who, and then",
    "ticks": false,
    "lead": "What helps, and what continues.",
    "rule": "Baveno VIII 7.9, 7.10, 7.11, 7.13, 7.14",
    "rows": [
     "**Milder** liver disease and portal hypertension at decompensation",
     "**Sooner** treatment of the cause after decompensation",
     "**Hepatology** follow-up every {fact:followup.every-6-months}",
     "HCC **surveillance** continues"
    ]
   },
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Treating the cause early favors recompensation",
   "line": "Milder disease and earlier treatment of the cause make recompensation more likely. The risk persists: hepatology follow-up every {fact:followup.every-6-months} and HCC surveillance continue.",
   "notes": "Baveno VIII 7.9: a higher Child–Pugh or MELD score at decompensation, or a further decompensation, makes recompensation less likely. 7.10: so do high-risk varices (portal hypertension that is more severe). 7.11: a shorter time from decompensation to treating the cause may raise the chance. 7.12: the type and number of events may matter. 7.13 covers the follow-up. 7.14: the risk of HCC is lower than in decompensated patients but not eliminated. None of these makes recompensation a cure.",
   "ask": [
    "A recompensated patient asks whether he can stop his visits every {fact:interval.every-6-months} and his HCC surveillance imaging. What do you say?",
    "No. He remains in hepatology follow-up every {fact:followup.every-6-months}, and HCC surveillance continues (Baveno VIII 7.13, 7.14)."
   ]
  },
  {
   "id": "course",
   "cam": "fit",
   "tool": {
    "kind": "trace",
    "range": "talk",
    "title": "Two years on one chart",
    "style": "milestones",
    "bands": [
     "diuretics"
    ]
   },
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Two years on one chart",
   "line": "The HVPG rose with the injury and fell once the cause was removed.",
   "notes": "The chart plots the HVPG at each step, shades the period on diuretics, and names the first ascites and abstinence above the line. Removing the cause changes the course of the disease; a drug such as carvedilol lowers the HVPG by a few mmHg more. Neither returns the pressures to normal.",
   "ask": [
    "What lowered the HVPG in this case?",
    "Removing the cause: a year of abstinence."
   ]
  },
  {
   "id": "relation",
   "cam": "liver",
   "tool": {
    "kind": "curve",
    "x": "lsm",
    "xCuts": [
     15,
     25
    ],
    "cuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.4,
    "to": 1,
    "step": 0.05,
    "days": 365,
    "lines": [
     "hvpg",
     "plt"
    ],
    "walk": true,
    "dots": [
     {
      "slide": "csph",
      "name": "Compensated",
      "on": [
       0
      ]
     },
     {
      "slide": "ascites",
      "name": "First ascites",
      "on": [
       0
      ]
     },
     {
      "slide": "cure",
      "name": "Cause removed",
      "on": [
       0
      ]
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt",
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "He is recompensating, but his HVPG stays {fact:hvpg.ge-10-mmhg}",
   "line": "Ascites moved him up the curve and a year of abstinence brought him back: LSM {lsm}, platelets {plt}, HVPG {hvpg}. That is where he began, still {fact:csph.hvpg|pill}.",
   "notes": "Liver stiffness on the x-axis, the HVPG and the platelets on the y-axis: the model's cirrhosis from mild to severe, each point settled for a year. The dots are his visits. At the first ascites he was at an HVPG of {hvpg@ascites}, an LSM of {lsm@ascites} and platelets of {plt@ascites}; the way back ran down the same curve. Recompensation moves the patient back along the curve, not off it, and it does not mean CSPH has resolved. Baveno VIII defines recompensation by the clinical criteria (7.4), and says CSPH may resolve over time (7.15), confirmed by an HVPG {fact:hvpg.lt-10-mmhg} measured off carvedilol (7.16); carvedilol is stopped only once that is confirmed (7.18). In the model CSPH persists off diuretics, so the NSBB would continue. Varices may persist after CSPH has resolved, so their presence does not show that CSPH persists (7.17). (Baveno VIII 7.4, 7.15 to 7.18, Fig. 2.) One model patient per point; real patients vary far more.",
   "ask": [
    "He has recompensated, with an HVPG still {fact:hvpg.ge-10-mmhg}. What about the beta-blocker?",
    "He never started one, so start carvedilol now: CSPH persists. Under Baveno VIII 7.18, carvedilol is stopped only when an HVPG {fact:hvpg.lt-10-mmhg} measured off the drug confirms that CSPH has resolved."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "varix",
    "asc",
    "plt"
   ],
   "asc": false,
   "rowHead": "Step",
   "vs": "first",
   "of": [
    {
     "id": "csph",
     "kicker": "Compensated",
     "title": "CSPH"
    },
    {
     "id": "ascites",
     "kicker": "Decompensated",
     "title": "First ascites"
    },
    {
     "id": "diuretics",
     "kicker": "Decompensated",
     "title": "Diuretics"
    },
    {
     "id": "cure",
     "kicker": "Recompensation",
     "title": "Cause removed"
    },
    {
     "id": "recomp",
     "kicker": "Recompensation",
     "title": "Off diuretics"
    }
   ],
   "kicker": "Summary",
   "title": "Two years, from decompensation to recompensation",
   "line": "Removing the cause lowered the portal pressure more than any drug. CSPH persists, so he starts a beta-blocker now, and HCC surveillance continues.",
   "notes": "The first decompensation is a turning point, but not always an irreversible one. Treat the ascites and the portal pressure, and above all the cause: a patient who becomes abstinent or achieves viral cure can recompensate.",
   "ask": [
    "Name the five criteria Baveno VIII sets for recompensation.",
    "The cause is removed, controlled or suppressed; no ascites on imaging off diuretics and no clinical HE off HE therapy; no recurrent variceal bleeding if bleeding was the decompensating event; these hold for {fact:interval.gt-6-months} in a row; and liver function consistent with Child–Pugh A5 or A6 (Baveno VIII 7.4)."
   ]
  }
 ],
 "topic": "more",
 "short": "Decompensation and recovery",
 "head": "Recompensation"
};
export const RECOMPENSATION: CopiedDeck = expandFactsIn(RECOMPENSATION_DATA);
