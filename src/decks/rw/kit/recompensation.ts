// The deck "recompensation" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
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
   "Which change was followed by the largest fall in portal pressure?",
   "The largest fall followed the removal of the cause, alcohol abstinence."
  ],
  [
   "When has a patient recompensated under Baveno VIII?",
   "When all five of Baveno VIII 7.4 hold: the cause is removed, controlled or suppressed; no ascites off diuretics and no clinical HE off HE therapy; no "
     + "recurrent variceal bleeding if bleeding was the decompensating event (carvedilol or another NSBB may continue); these three for "
     + "{fact:interval.gt-6-months} in a row; and Child–Pugh A5 or A6."
  ],
  [
   "A year after he stops drinking, the HVPG has fallen from 18 to 12 mmHg and the serum albumin has risen. Has he recompensated?",
   "Not on the numbers alone. The cause must be controlled, and he needs no ascites off diuretics and no clinical HE off HE therapy, no recurrent variceal "
     + "bleeding if bleeding was a decompensating event, all for {fact:interval.gt-6-months} in a row, and liver function consistent with Child–Pugh A5 or A6 (Baveno "
     + "VIII 7.4)."
  ]
 ],
 "summary": "One patient over two years: CSPH, carvedilol, the first ascites, diuretics, then the cause removed and recompensation. The portal pressure falls, but recompensation is not a cure.",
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
   "title": "A man with CSPH who has never decompensated",
   "cite": "Baveno VIII 3.15",
   "vignette": "A 47-year-old man with alcohol-associated cirrhosis has about eight drinks a day. He has never had ascites or variceal bleeding, and his platelets are {plt}.",
   "line": "The HVPG is {hvpg} ({fact:csph.hvpg}): CSPH, with no ascites or variceal bleeding. Baveno VIII advises carvedilol, and he starts it now; he keeps drinking.",
   "notes": "Source: Baveno VIII 3.15. Clinically significant portal hypertension identifies the patients at risk of decompensation. The nonselective "
     + "beta-blocker (NSBB) is given to prevent decompensation, and Baveno VIII also advises treating the cause. He gets standard care: carvedilol from this "
     + "visit. He keeps drinking, so the injury continues.",
   "ask": [
    "What does Baveno VIII advise for compensated cirrhosis with CSPH?",
    "Treat the cause, and start a nonselective beta-blocker, preferably carvedilol, to prevent decompensation."
   ],
   "caseQ": "What does Baveno VIII advise for compensated cirrhosis with CSPH?"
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
   "title": "Where is he on the four stages?",
   "line": "An HVPG of {hvpg} is {fact:csph.hvpg|pill}: compensated cirrhosis with CSPH. Ascites would move him to the third stage, and recompensation is the way back.",
   "notes": "Source: Baveno VIII Fig. 2, 3.1 to 3.3, 4.1, 7.4. Compensated cirrhosis means no decompensation now or before, and it has two stages, without and with CSPH. "
    + "Other markers place a patient in the second stage too: a liver stiffness measurement (LSM) {fact:lsm.ge-25-kpa} (only in viral or alcohol-related "
    + "cACLD, or MASLD-related cACLD with a BMI <30; the stiffness pathway covers other cases), varices or portosystemic collaterals. "
    + "The first decompensation is clinically evident ascites, variceal bleeding or overt hepatic encephalopathy; further decompensation, the fourth stage, "
    + "is a second decompensating event (ascites, bleeding, OHE or jaundice) or, after a first ascites, ≥3 large-volume paracenteses "
    + "{fact:figure.within-1-year}, SBP or HRS-AKI; after a variceal bleed, rebleeding; after OHE, recurrent OHE. "
    + "Recompensation runs back from the decompensated stages: the cause removed, controlled or suppressed, no ascites off diuretics, no HE off treatment and "
    + "no rebleeding if bleeding was a decompensating event, all for {fact:interval.gt-6-months} in a row, and Child–Pugh A5 or A6. "
    + "The next slides take him down to the third and back.",
   "ask": [
    "What separates the two stages of compensated cirrhosis?",
    "Whether clinically significant portal hypertension (CSPH) is present: an HVPG {fact:csph.hvpg}, or an LSM {fact:lsm.rulein} (viral or alcohol-related "
      + "cACLD, or MASLD-related cACLD with a BMI <30; otherwise the stiffness pathway), varices or collaterals (Baveno VIII 3.2)."
   ],
   "question": "What separates the two stages of compensated cirrhosis?"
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
   "title": "A year of drinking, now on carvedilol",
   "line": "After a year of ongoing injury on carvedilol, the HVPG rises to {hvpg}, the serum albumin falls and {asc} of ascites accumulates.",
   "notes": "Decompensation is the first episode of ascites, variceal bleeding or overt hepatic encephalopathy, and ascites is the most common first event. It "
     + "changes the prognosis: median survival falls from {fact:interval.gt-10-years} to about 2 years. In the model carvedilol lowers the HVPG and the first "
     + "ascites is smaller, but the injury is ongoing, so he still decompensates. The button shows the same year without the drug. New-onset ascites needs a "
     + "diagnostic paracentesis for the SAAG, the total protein and the PMN count.",
   "ask": [
    "He takes carvedilol and keeps drinking for a year. Does he decompensate?",
    "Yes. In this illustration carvedilol lowers his HVPG and the first ascites is smaller than without it, but it does not offset an injury that "
      + "continues. Press No carvedilol to see the same year without it."
   ],
   "question": "He takes carvedilol and keeps drinking for a year. Does he decompensate?",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "compare": [
    {
     "label": "Carvedilol",
     "own": true
    },
    {
     "label": "No carvedilol",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     },
     "title": "The same year without carvedilol",
     "line": "Without carvedilol the same year of injury takes the HVPG to {hvpg} and {asc} of ascites accumulates."
    }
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
   "title": "His first ascites: what is the treatment?",
   "line": "Spironolactone, furosemide and moderate sodium restriction reduce the ascites to {asc} in a month.",
   "notes": "Moderate sodium restriction means about {fact:sodium.dose-2-gday} of sodium ({fact:sodium.dose-5-g} of salt), and this regimen treats grade 2 ascites; "
     + "the doses are increased stepwise to a maximum of {fact:drug.dose-400-mgday} of spironolactone and {fact:furosemide.max-160-mgday} of furosemide. "
     + "Weight loss should not exceed about 0.5 kg/day without peripheral edema. Monitor the serum sodium, potassium and creatinine. He stays on carvedilol, "
     + "the NSBB Baveno VIII prefers with ascites and varices. Baveno VIII advises dose reduction or discontinuation when the systolic pressure stays "
     + "{fact:carvedilol.hold.sbp} (or the MAP {fact:carvedilol.hold.map}) or HRS-AKI develops, and restarting it when these resolve.",
   "ask": [
    "What are the maximum daily doses of spironolactone and furosemide?",
    "{fact:spironolactone.max-400-mg} of spironolactone and {fact:spironolactone.dose-160-mg} of furosemide."
   ],
   "question": "How is his first ascites treated, and what are the top daily doses?"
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
   "title": "A year without a drink",
   "line": "After a year of abstinence, the serum albumin rises to {salb}, the ascites resolves and the HVPG falls to {hvpg}.",
   "notes": "Removing the cause, by alcohol abstinence, cure of hepatitis C or suppression of hepatitis B, is the most effective long-term treatment of portal "
     + "hypertension. Inflammation resolves and some fibrosis regresses, so intrahepatic resistance and the HVPG fall over months to years. The fall is often "
     + "incomplete: many patients still have CSPH and stay on the NSBB. The vessel coloring shows the change since the first ascites.",
   "ask": [
    "What is the most effective long-term way to lower the portal pressure?",
    "Remove the cause of the cirrhosis."
   ],
   "question": "He stops drinking for a year. What happens to his albumin, his ascites and his HVPG?"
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
   "title": "Has he recompensated?",
   "line": "He is off diuretics, with no ascites on imaging. Recompensation also needs the cause removed and no HE, all for {fact:interval.gt-6-months} in a row, and Child–Pugh A5 or A6. He is at 60 days.",
   "notes": "Source: Baveno VIII 7.4, 7.6 to 7.8. Controlling ascites with diuretics is symptom control; it does not by itself meet the criteria for recompensation. "
    + "To decide, document whether the underlying cause has been controlled, which treatments he still needs, how long complications have been absent and "
    + "whether liver function has recovered, then apply the full criteria. "
    + "Baveno VIII requires all of the criteria: the cause removed, controlled or suppressed; no ascites on imaging off diuretics; no clinical HE off lactulose, rifaximin or LOLA; "
    + "after a variceal bleed, no recurrent variceal bleeding (carvedilol or an NSBB may be continued); the first three held "
    + "for {fact:interval.gt-6-months} in a row; and liver function back to Child–Pugh A5 or A6. "
    + "Ascites that clears on diuretics, HE prevented by lactulose or rifaximin, or bleeding prevented by a TIPS is not recompensation by itself; once the "
    + "cause is controlled and liver function recovers, the diuretics are considered for withdrawal, and ascites that stays away off diuretics is the test. "
    + "Recompensation means the disease behaves as compensated cirrhosis again; it is not a cure. "
    + "The cirrhosis persists and still needs follow-up {fact:afp.every-6-months} with hepatocellular carcinoma (HCC) surveillance and, while CSPH persists, the NSBB.",
   "ask": [
    "Has he recompensated?",
    "Not yet. Every criterion holds except the time: he is at 60 days, not {fact:interval.gt-6-months} in a row (Baveno VIII 7.4)."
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
   "title": "Can carvedilol stop?",
   "line": "On carvedilol his HVPG is {hvpg}. That is an on-drug reading and says nothing about CSPH resolving. Press Off carvedilol.",
   "notes": "Source: Baveno VIII 7.15 to 7.19. CSPH may resolve over time in a recompensated patient; the rule on stopping carvedilol is a weak recommendation. "
    + "Resolution is documented by an HVPG {fact:gradient.lt-10-mmhg} measured off carvedilol. "
    + "Noninvasively, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness measurement (SSM) {fact:ssm.lt-25-kpa}, may rule CSPH out, "
    + "and an LSM {fact:lsm.gt-25-kpa} may rule it in. "
    + "Varices and collaterals may stay after CSPH resolves, so their presence does not show whether CSPH persists. "
    + "He has taken carvedilol for two years, so the HVPG on the card is an on-drug reading; the model washes the drug out over a month to show the off-drug reading. "
    + "Neither stiffness test clears him: his spleen stiffness is {ssm}. The chart that follows shows why the pressure stays high.",
   "ask": [
    "An HVPG measured off carvedilol is 7 mmHg. May the drug be stopped?",
    "Yes: an HVPG {fact:gradient.lt-10-mmhg} measured off carvedilol is the criterion for resolution of CSPH (7.16, 7.18). Varices that remain do not argue against it."
   ],
   "question": "He is recompensating on carvedilol, and the drug has held his HVPG under 10. May it be stopped on that reading?",
   "compare": [
    {
     "label": "On carvedilol",
     "own": true
    },
    {
     "label": "Off carvedilol",
     "short": "Off",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     },
     "days": 30,
     "title": "Off carvedilol, CSPH persists",
     "line": "A month off carvedilol his HVPG is {hvpg} ({fact:csph.hvpg}), so CSPH has not resolved and the drug continues. His stiffness of {lsm} makes CSPH likely too."
    }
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
     "**Hepatology** follow-up {fact:followup.every-6-months}",
     "HCC **surveillance** continues"
    ]
   },
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Who recompensates, and what continues?",
   "line": "Milder disease and earlier treatment of the cause make recompensation more likely. The risk persists: hepatology follow-up {fact:followup.every-6-months} and HCC surveillance continue.",
   "notes": "A higher Child–Pugh or MELD score at decompensation, or a further decompensation, makes recompensation less likely, as do high-risk varices (portal hypertension that is more severe). "
    + "A shorter time from decompensation to treating the cause may raise the chance, and the type and number of events may matter. "
    + "Hepatology follow-up continues, and the risk of HCC is lower than in decompensated patients but not eliminated. None of these makes recompensation a cure. "
    + "Sources: Baveno VIII 7.9 to 7.14.",
   "ask": [
    "A recompensated patient asks whether he can stop his visits {fact:surveillance.every-6-months} and his HCC surveillance imaging. What do you say?",
    "No. He remains in hepatology follow-up {fact:followup.every-6-months}, and HCC surveillance continues (Baveno VIII 7.13, 7.14)."
   ],
   "question": "A recompensated patient asks whether he can stop his visits {fact:afp.every-6-months} and his HCC surveillance imaging. What do you say?"
  },
  {
   "id": "course",
   "cam": "fit",
   "tool": {
    "kind": "trace",
    "range": "talk",
    "title": "HVPG over two years",
    "style": "milestones",
    "bands": [
     "diuretics"
    ]
   },
   "kicker": "Recompensation",
   "site": "sin",
   "title": "Two years on one chart",
   "line": "The HVPG rose with the injury and fell after the cause was removed, and stayed lower on carvedilol than without it.",
   "notes": "The chart plots the HVPG at each step, shades the period on diuretics, and names the first ascites and abstinence above the line. Removing the cause "
     + "changes the course of the disease; a drug such as carvedilol lowers the HVPG by a few mmHg more. Neither returns the pressures to normal.",
   "ask": [
    "Which change was followed by the largest fall in the HVPG?",
    "The fall followed the removal of the cause, a year of abstinence, which fits removal of the cause being the most effective long-term treatment of portal hypertension."
   ],
   "question": "Which change was followed by the largest fall in the HVPG?"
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
   "title": "Recompensated on carvedilol: has CSPH resolved?",
   "line": "Ascites moved him up the curve and a year of abstinence brought him back: LSM {lsm}, platelets {plt}. On carvedilol his HVPG reads {hvpg}; the curve is the model off the drug.",
   "notes": "Liver stiffness on the x-axis, the HVPG and the platelets on the y-axis: the model's cirrhosis from mild to severe off any drug, each point settled for a year. "
    + "The dots are his visits. He took carvedilol from his first visit, so his later dots sit under the line by the drug's effect. "
    + "At the first ascites he was at an HVPG of {hvpg@ascites}, an LSM of {lsm@ascites} and platelets of {plt@ascites}. "
    + "Recompensation moves the patient back along the curve, not off it, and it does not mean CSPH has resolved. "
    + "Baveno VIII defines recompensation by the clinical criteria and says CSPH may resolve over time, as documented by an HVPG {fact:gradient.lt-10-mmhg} "
    + "measured off carvedilol. More weakly, an LSM {fact:lsm.lt-10-kpa}, or an LSM {fact:lsm.lt-15-kpa} with an SSM {fact:ssm.lt-25-kpa}, may rule CSPH out "
    + "without an HVPG (7.19). Carvedilol is stopped only once resolution is confirmed. "
    + "Off the drug the model's CSPH persists, so the NSBB continues. Varices may persist after CSPH has resolved, so their presence does not show that CSPH persists. "
    + "Each point on the curve is the same liver at a different degree of fibrosis; real patients vary far more. Sources: Baveno VIII 7.4, 7.15 to 7.19.",
   "ask": [
    "He has recompensated, and on carvedilol his HVPG reads {fact:hvpg.below-10-mmhg}. May the beta-blocker stop?",
    "Not on that reading: it is not under {fact:hvpg.below-10-mmhg}, and it was measured on carvedilol. Resolution needs an HVPG {fact:gradient.lt-10-mmhg} off carvedilol, " +
     "or more weakly LSM {fact:lsm.lt-10-kpa}, or LSM {fact:lsm.lt-15-kpa} with SSM {fact:ssm.lt-25-kpa} (Baveno VIII 7.16, 7.19)."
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
   "line": "The largest fall in portal pressure followed removal of the cause. CSPH persists off the drug, so he stays on carvedilol, and HCC surveillance continues.",
   "notes": "The first decompensation is a turning point, but it is not always irreversible. Treat the ascites and the portal pressure, and above all the cause: a "
     + "patient who becomes abstinent or achieves viral cure can recompensate.",
   "ask": [
    "Name the five criteria Baveno VIII sets for recompensation.",
    "The cause is removed, controlled or suppressed; no ascites on imaging off diuretics and no clinical HE off HE therapy; no recurrent variceal bleeding "
      + "if bleeding was the decompensating event; these hold for {fact:interval.gt-6-months} in a row; and liver function consistent with Child–Pugh A5 or A6 (Baveno "
      + "VIII 7.4)."
   ]
  }
 ],
 "topic": "more",
 "short": "Decompensation and recovery",
 "head": "Recompensation"
};
export const RECOMPENSATION: CopiedDeck = expandFactsIn(RECOMPENSATION_DATA);
