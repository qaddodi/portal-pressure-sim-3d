// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "tips-complete" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';
import { DRAWS } from '../../study-draws.ts';

const TIPS_COMPLETE_DATA: CopiedDeck = {
 "id": "tips-complete",
 "level": "core",
 "title": "TIPS: indication to follow-up",
 "minutes": 17,
 "objectives": [
  "Name who is offered a preemptive, a rescue, a salvage and an elective TIPS",
  "Name what is assessed before a TIPS: the heart, the kidneys and past encephalopathy",
  "Read the PSG after a TIPS, and say what a wider or a reduced stent costs"
 ],
 "checks": [
  [
   "Name the four points at which a TIPS is considered.",
   "Preemptive after a high-risk bleed, salvage for bleeding that drugs and banding do not control or that returns {fact:interval.within-5-days}, " +
    "rescue for a later rebleed despite carvedilol and banding, and elective for recurrent or refractory ascites."
  ],
  [
   "A TIPS is placed for recurrent ascites. How is the result judged?",
   "By the ascites response, with the PSG (portal vein minus IVC pressure, not the HVPG) and the risk of overshunting. Baveno VIII asks for the smallest " +
    "stent diameter that gives an adequate response and for stepwise dilation if ascites persists; it sets no gradient target. Sources: Baveno " +
    "VIII 6.5, 6.6."
  ],
  [
   "Two months after a TIPS a patient has overt encephalopathy. What comes before reducing the stent?",
   "Look for and treat the precipitant, give lactulose, and add rifaximin after a recurrence. Reduce or occlude the stent only if it persists (Baveno VIII 6.17)."
  ],
  [
   "Ascites returns six months after a TIPS and the Doppler is unremarkable. What is the next step?",
   "TIPS venography with the portosystemic gradient. Doppler can miss a stenosis."
  ]
 ],
 "summary": "TIPS from the indication to the follow-up: who should get one, how it is placed and sized, and how to follow it when the stent narrows or HE appears.",
 "sections": [
  [
   "Choosing the patient",
   [
    "Choosing the patient"
   ]
  ],
  [
   "Before the stent",
   [
    "Before the stent"
   ]
  ],
  [
   "Placing the stent",
   [
    "Placing the stent",
    "The stent as a tube"
   ]
  ],
  [
   "After the stent",
   [
    "After the stent"
   ]
  ],
  [
   "Other shunts",
   [
    "Other shunts"
   ]
  ]
 ],
 "slides": [
  {
   "id": "path",
   "lens": "flow",
   "preset": "cirr-decomp",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 30,
   "cam": "fit",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "shunt"
   ],
   "key": [
    "ppg"
   ],
   "compare": [
    {
     "label": "No stent",
     "params": {
      "tips": {
       "on": false
      }
     },
     "title": "Without a stent every liter of portal blood crosses the sinusoids",
     "line": "Without the stent the PPG is {ppg} and all of the portal blood must cross the sinusoids, whose resistance holds the pressure up."
    },
    {
     "label": "TIPS 8 mm",
     "short": "8 mm",
     "own": true
    }
   ],
   "vignette": "A 56-year-old man with alcohol-associated cirrhosis and large esophageal varices had a stent placed a month ago for ascites that kept coming back.",
   "kicker": "Choosing the patient",
   "site": "sin",
   "title": "A stent gives portal blood a second path past the liver",
   "line": "Blood leaving the gut can cross the sinusoids or the stent. Two paths in parallel resist less than the liver alone, so the gradient, now the portosystemic gradient (PSG), falls to {ppg}.",
   "notes": "A covered stent joins a hepatic vein to a portal vein branch inside the liver. Paths in parallel add their conductances, which is why the total " +
    "resistance falls for the same inflow. The cost is the blood that no longer crosses the sinusoids: hepatic portal perfusion falls, and ammonia and " +
    "other gut-derived substances reach the systemic circulation. The next slides say who should have the stent and what it costs. The circuit view of the " +
    "same idea is in the {talk:circuit} talk. The buttons compare the same patient with and without the stent.",
   "ask": [
    "Why does a stent lower the portal pressure?",
    "It is a second, low-resistance path in parallel with the liver, so the total resistance falls and most portal blood takes it."
   ]
  },
  {
   "id": "indications",
   "lens": "flow",
   "cam": "fit",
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
    "title": "When TIPS is considered",
    "short": "Indications",
    "ticks": false,
    "lead": "Four points, each with its own criteria.",
    "rule": "Baveno VIII 5.31, 4.13, 5.36, 6.3",
    "rows": [
     "**Preemptive**: a high-risk bleed, within **72 hours**",
     "**Salvage**: bleeding **not controlled**, or back {fact:interval.within-5-days}",
     "**Rescue**: a **later rebleed** despite carvedilol and **banding**",
     "**Elective**: **recurrent or refractory ascites**"
    ]
   },
   "kicker": "Choosing the patient",
   "site": "sin",
   "title": "TIPS for high-risk, recurrent or uncontrolled bleeds, or ascites",
   "line": "Preemptive after a high-risk bleed, salvage when bleeding will not stop or returns within days, rescue for a later rebleed on carvedilol and banding, and elective for recurrent " +
    "or refractory ascites. Who qualifies, patient by patient, is taught in the {talk:tips-candidacy} talk.",
   "notes": "Each word has one meaning here, taken from Baveno VIII. Salvage TIPS is for bleeding that drugs and endoscopy do not control, or that returns " +
    "{fact:interval.within-5-days}, which Baveno VIII calls treatment failure. Rescue TIPS is for a later rebleed despite carvedilol and banding, the " +
    "failure of secondary prophylaxis. Baveno VIII also sets the criteria for a preemptive TIPS and addresses TIPS for recurrent or refractory ascites. " +
    "AASLD 2024 uses both words but also calls an early rebleed a rescue TIPS; these notes call it salvage, following Baveno VIII. TIPS as the first " +
    "treatment to prevent rebleeding is kept for patients who have another indication, such as refractory ascites. Each of the next slides takes one. " +
    "Sources: Baveno VIII 4.13, 5.16, 5.31, 5.36, 5.37, 6.3; AASLD 2024 statements 35, 39.",
   "ask": [
    "Name the four points at which TIPS is considered.",
    "Preemptive after a high-risk bleed, salvage for uncontrolled or early rebleeding, rescue for a later rebleed, and elective for recurrent or refractory ascites."
   ],
   "marks": [
    {
     "edges": [
      "C1a"
     ],
     "label": "Bleed: preemptive, salvage, rescue"
    },
    {
     "organ": "ascites",
     "label": "Ascites: elective"
    }
   ],
   "ghostStent": true
  },
  {
   "id": "covered",
   "lens": "flow",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "tool": {
    "kind": "study",
    "draw": DRAWS.tips,
    "authors": "Bureau",
    "year": 2004,
    "journal": "Gastroenterology",
    "who": "80 patients with cirrhosis needing a TIPS for uncontrolled bleeding, recurrent bleeding or refractory ascites, randomized to a covered or a bare stent",
    "counted": "Shunt dysfunction (the lumen narrowed by more than half, or a gradient {fact:pressure.gt-12-mmhg}) and clinical relapse, over a median of 300 days",
    "found": "Dysfunction in 13% with the covered stent against 44% with the bare one; clinical relapse in 8% against 29%; no more encephalopathy",
    "limit": "Too small to show a survival difference: 65% against 41% at 2 years was not significant",
    "where": "Led from Toulouse, France",
    "result": {
     "what": "Shunt dysfunction",
     "numbers": [
      {
       "value": "13%",
       "label": "covered stent (39)"
      },
      {
       "value": "44%",
       "label": "bare stent (41)"
      }
     ]
    },
    "pmid": "14762784"
   },
   "kicker": "Choosing the stent",
   "site": "sin",
   "title": "A covered stent stays open far more often than a bare one",
   "line": "In the trial that settled it, a covered stent narrowed far less often than a bare one, and fewer patients rebled or reaccumulated ascites, with no more encephalopathy.",
   "notes": "Bare stents failed often: the trial's own background puts dysfunction at about half of patients in a year. Bureau and colleagues randomized " +
    "patients to a stent covered with polytetrafluoroethylene (PTFE) or a bare stent and followed them with Doppler and repeat angiography. The covered " +
    "stent cut dysfunction and clinical relapse without more encephalopathy; survival favored it but did not reach significance in a trial this size. " +
    "Baveno VIII writes its TIPS recommendations for PTFE-covered stents. Sources: Bureau, Gastroenterology 2004; Baveno VIII 5.31.",
   "ask": [
    "What did the covered stent change in the Bureau trial?",
    "Fewer shunt dysfunctions and clinical relapses, with no more encephalopathy; survival was not significantly different."
   ]
  },
  {
   "id": "beyond",
   "lens": "flow",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "ppg",
    "asc"
   ],
   "key": [
    "ppg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Other indications",
    "short": "Other indications",
    "ticks": false,
    "lead": "Three have their own talk.",
    "rule": "Baveno VIII 6.7, 8.34, 9.26, 5.41",
    "rows": [
     "**Refractory hepatic hydrothorax**",
     "**Budd–Chiari**: recanalization fails or is not possible",
     "**Main portal vein thrombosis** that does not improve on anticoagulation",
     "**Gastric varix** bleed (GOV2 or IGV1), with or without embolization"
    ]
   },
   "kicker": "Choosing the patient",
   "site": "sin",
   "title": "TIPS also treats refractory hydrothorax and Budd–Chiari",
   "line": "Baveno VIII considers TIPS for refractory hydrothorax, Budd–Chiari syndrome when recanalization fails, main portal vein thrombosis that does not improve on anticoagulation, and a fundal bleed.",
   "notes": "Baveno VIII addresses hepatic hydrothorax refractory to standard medical treatment (the model draws no chest). In Budd–Chiari syndrome, when medical " +
    "management is not enough and recanalization is not an option or has failed, TIPS is the recommended next step; the {talk:budd-chiari} talk shows the " +
    "DIPS used when no hepatic vein can be reached. TIPS is also recommended for patients with cirrhosis whose main portal vein thrombosis does not improve " +
    "on anticoagulation and who have complications of portal hypertension or are potential transplant candidates, and it may be first-line in main portal " +
    "vein thrombosis with complications and a contraindication to anticoagulation (weak). After a GOV2 or IGV1 bleed, TIPS with or without variceal " +
    "embolization is advised as soon as possible; the last slides compare it with balloon-occluded retrograde transvenous obliteration (BRTO). Baveno VIII " +
    "adds that TIPS is the most effective rescue therapy for severe or refractory bleeding from portal hypertensive gastropathy. Sources: Baveno " +
    "VIII 5.41, 5.44, 6.7, 8.34, 9.26, 9.27.",
   "ask": [
    "Name three indications for TIPS other than a variceal bleed or ascites.",
    "Refractory hepatic hydrothorax, Budd–Chiari syndrome when recanalization fails, and main portal vein thrombosis that does not improve on anticoagulation."
   ]
  },
  {
   "id": "workup",
   "lens": "flow",
   "cam": "liver",
   "data": "tiles",
   "tiles": [
    "asc",
    "ppg"
   ],
   "key": [
    "asc"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Pre-TIPS evaluation",
    "short": "Pre-TIPS",
    "ticks": false,
    "rows": [
     "No **heart failure**",
     "**Renal function** staged (eGFR)",
     "Prior **hepatic encephalopathy** reviewed, **rifaximin** considered",
     "**Age** ≥70 or **frailty** alone: neither excludes it; weighed case by case"
    ]
   },
   "kicker": "Before the stent",
   "site": "sin",
   "title": "First assess the heart, kidneys and HE risk",
   "line": "A TIPS raises preload and diverts ammonia-rich portal blood past the liver. Assess the heart, kidneys and prior encephalopathy; the " +
    "{talk:tips-candidacy} talk shows each on a patient. Age ≥70 or frailty alone does not exclude it.",
   "notes": "Baveno VIII asks for renal function to be staged before TIPS for ascites and for the history of hepatic encephalopathy and its medicines to be " +
    "reviewed. A history of overt hepatic encephalopathy is not an absolute contraindication, and rifaximin should be considered before an elective TIPS. " +
    "Not absolute contraindications are, for a preemptive TIPS, acute-on-chronic liver failure, overt hepatic encephalopathy, a high bilirubin, the MELD " +
    "score and severe alcohol-associated hepatitis; a liver tumor, unless it lies along the planned TIPS tract; frailty or sarcopenia alone, which should " +
    "neither indicate nor contraindicate a TIPS; and age 70 or over with refractory ascites, which is judged case by case. Cardiac and renal function carry " +
    "the most weight, and TIPS and liver transplant are discussed together. Sources: Baveno VIII 4.15, 4.19, 5.33, 6.4, 6.8, 6.9, 6.14, 6.15, 6.16.",
   "ask": [
    "A woman with refractory ascites is referred for TIPS. Which three areas do you assess first?",
    "The heart, the kidneys and the brain: heart failure, renal function, and the history of hepatic encephalopathy, with rifaximin considered."
   ]
  },
  {
   "id": "play",
   "lens": "flow",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5
   },
   "relax": 200,
   "cam": "liver",
   "labels": [
    "CONF"
   ],
   "procedure": "tips",
   "tool": {
    "kind": "evgraph",
    "title": "PSG and liver blood flow after TIPS"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Placing the stent",
   "site": "sin",
   "title": "A TIPS is placed from the jugular vein to the portal vein",
   "line": "Through right internal jugular access, the catheter reaches the right hepatic vein. A needle traverses the parenchyma to the right portal vein, and a covered stent lines the tract.",
   "notes": "The access is transjugular, so there is no abdominal incision. The covered stent keeps the tract patent: Baveno VIII specifies polytetrafluoroethylene " +
    "(PTFE)-covered stents, and AASLD 2024 also recommends a PTFE-covered stent for the emergent TIPS. Once the stent is deployed, portal pressure falls " +
    "immediately. Sources: Baveno VIII 5.31; AASLD 2024.",
   "ask": [
    "Which type of stent does Baveno VIII specify for preemptive TIPS?",
    "A polytetrafluoroethylene (PTFE)-covered stent."
   ]
  },
  {
   "id": "gradient",
   "lens": "flow",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 1,
   "procedure": "tipsgrad",
   "cam": "liver",
   "tool": {
    "kind": "reading"
   },
   "kicker": "Placing the stent",
   "site": "sin",
   "title": "After a TIPS, the gradient read is the PSG: portal vein minus IVC",
   "line": "The catheter reads the portal pressure through the 8 mm stent, then the IVC pressure. For a variceal bleed the reference is {fact:psg.target|pill}.",
   "notes": "Press Next to take the measurement. The HVPG is not used after a TIPS. AASLD 2024 does not require a nonselective beta-blocker after a TIPS once the " +
    "portosystemic gradient is below the variceal reference (stated for gastric varices). For ascites no gradient target is set: Baveno VIII judges the " +
    "response, with the smallest diameter that works. Earlier Baveno consensus, which Baveno VIII keeps, adds that the immediate reading can be changed by " +
    "anesthesia, vasoactive drugs or hemodynamic instability, so a measurement in a stable, nonsedated patient better reflects the long-term value. AASLD " +
    "2024 adds that after a preemptive TIPS no further measures to prevent rebleeding are needed. Sources: Baveno VIII 6.5, 6.6; AASLD 2024.",
   "ask": [
    "After a TIPS placed for variceal bleeding, which gradient is read, and what is the reference?",
    "The PSG, the portal vein pressure minus the IVC pressure: {fact:psg.target}. It is not the HVPG, and not the pressure drop across the stent."
   ]
  },
  {
   "id": "diameter",
   "lens": "flow",
   "params": {
    "tips": {
     "d": 12
    }
   },
   "days": 30,
   "whatIf": {
    "label": "Stent diameter",
    "param": "tips.d",
    "min": 6,
    "max": 12,
    "step": 1,
    "unit": "mm"
   },
   "cam": "liver",
   "sites": [
    "split"
   ],
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "curve",
    "param": "tips.d",
    "from": 6,
    "to": 12,
    "step": 1,
    "lines": [
     "ppg",
     "liver"
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "kicker": "Placing the stent",
   "site": "sin",
   "title": "Dilate the stent only as far as the ascites requires",
   "line": "At 12 mm the PSG is {ppg} and liver blood flow is {liver} of normal, with diminishing returns per millimeter. Baveno VIII advises stepwise dilation only if ascites persists.",
   "notes": "Post-TIPS hepatic encephalopathy is more common with larger stents, older age and prior encephalopathy, and liver failure and heart failure are the " +
    "feared complications when hepatic or cardiac reserve is poor. Baveno VIII aims for the smallest diameter that gives an adequate response and advises " +
    "stepwise dilation only if ascites persists. AASLD 2021 prefers a small-diameter covered stent, under 10 mm, because stents of {fact:tips.stent.range} " +
    "gave less encephalopathy without losing control of the ascites. Persistent hepatic encephalopathy can be treated by TIPS reduction. In this patient " +
    "the stent carries far more blood than the sinusoids. Sources: Baveno VIII 6.5, 6.6; AASLD 2021.",
   "ask": [
    "Why are TIPS stents often left at {fact:tips.stent.range}?",
    "To lower the gradient enough while preserving hepatic portal perfusion and limiting the risk of hepatic encephalopathy and heart failure."
   ]
  },
  {
   "id": "cost",
   "preset": "cirr-decomp",
   "cam": "fit",
   "tool": {
    "kind": "menu"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Placing the stent",
   "site": "sin",
   "title": "Each shunt trades gradient for blood that bypasses the liver",
   "line": "From {ppg}, a drug lowers the PPG slightly, and liver blood flow with it. Each shunt lowers it further and sends portal blood around the liver; the artery holds the flow.",
   "notes": "Each dot is the same patient after one treatment, worked out from the current state; the ring marks his current position. The drugs move him a little, " +
    "down and slightly to the left. After a TIPS, a mesocaval shunt or a portocaval shunt he lands well below the {fact:ppg.under-12-mmhg} line and " +
    "far to the right: most portal flow bypasses the liver, though the hepatic artery keeps liver blood flow close to where it started. A larger stent lies " +
    "further down and to the right than a smaller one. The horizontal axis is the shunted share of the blood. These numbers describe one illustrative " +
    "patient, not trial results. Surgical shunts are compared in the {talk:meso-rex} talk.",
   "ask": [
    "Which treatment on the chart lowers the gradient the most, and what is its downside?",
    "The portocaval shunt: it lowers the gradient the most, and all portal flow bypasses the liver."
   ]
  },
  {
   "id": "tube",
   "lens": "velocity",
   "preset": "cirr-decomp",
   "params": {
    "cirrhosis": 0.92,
    "tips": {
     "on": true,
     "d": 10
    },
    "splanchnicTone": 0.7,
    "habrStrength": 1.5,
    "apShunt": 0.5
   },
   "days": 30,
   "cam": {
    "on": [
     "RHV_IVC",
     "TIPS"
    ]
   },
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "stent",
    "vessel": "TIPS",
    "show": [
     "lumen",
     "loss"
    ],
    "to": "ppg"
   },
   "data": "tiles",
   "tiles": [
    "tipsFlow",
    "tipsDp"
   ],
   "key": [
    "tipsDp"
   ],
   "kicker": "The stent as a tube",
   "site": "sin",
   "title": "The stent resists flow with friction along it and losses at its ends",
   "line": "In this patient {tipsFlow} crosses the device with {tipsDp} across it. That drop is not the PSG. The drawing shows where it is lost and the peak " +
    "velocity Doppler would read.",
   "notes": "The stent is a tube: part of the pressure across it is lost to friction along the stent and the tract, part to local losses where the blood enters and " +
    "leaves it and where it jets through a narrowing. A smaller lumen raises the friction strongly; the flow that results also depends on those local " +
    "losses and on how the circulation responds. The stent is drawn to scale in centimeters, with the narrowest lumen in millimeters and the peak velocity " +
    "at each of the three Doppler points. The pressure drop across the device is split into its parts, and the part that falls outside the stent is shown " +
    "beside the PSG. The two readings have different endpoints: the PSG is the portal vein pressure minus the IVC pressure, and the drop across the device " +
    "is the pressure difference between its two ends. The heart, hepatic vein and IVC respond to the stent, so none of these pressures is held fixed. These " +
    "numbers describe one illustrative patient, not measurements.",
   "ask": [
    "What does the flow through a stent depend on?",
    "Friction along its length, the local losses at its ends and at any narrowing, and the way the portal and systemic pressures respond."
   ]
  },
  {
   "id": "waist",
   "question": "The narrowest point stays the same. Does the length of the narrowed segment matter?",
   "lens": "velocity",
   "params": {
    "tips": {
     "on": true,
     "d": 10
    },
    "stenosis": {
     "TIPS": 0
    },
    "stentGeom": {
     "TIPS": {
      "len": 8,
      "red": 0.4,
      "waist": 1,
      "trans": 0
     }
    }
   },
   "cam": {
    "on": [
     "RHV_IVC",
     "TIPS"
    ]
   },
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "stent",
    "vessel": "TIPS",
    "show": [
     "lumen",
     "loss"
    ],
    "to": "ppg"
   },
   "data": "tiles",
   "tiles": [
    "tipsFlow",
    "tipsDp"
   ],
   "key": [
    "tipsDp"
   ],
   "compare": [
    {
     "label": "Short, 1 cm",
     "short": "1 cm",
     "own": true,
     "params": {
      "tips": {
       "on": true,
       "d": 10
      },
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "len": 8,
        "red": 0.4,
        "waist": 1,
        "trans": 0
       }
      }
     }
    },
    {
     "label": "Long, 4 cm",
     "short": "4 cm",
     "params": {
      "tips": {
       "on": true,
       "d": 10
      },
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "len": 8,
        "red": 0.4,
        "waist": 4,
        "trans": 0
       }
      }
     },
     "line": "10 mm stent, 6 mm waist 4 cm long, abrupt ends. The same lumen over a longer segment adds friction: {tipsFlow} crosses with {tipsDp} across the device."
    },
    {
     "label": "Short, tapered",
     "short": "Taper",
     "params": {
      "tips": {
       "on": true,
       "d": 10
      },
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "len": 8,
        "red": 0.4,
        "waist": 1,
        "trans": 1
       }
      }
     },
     "title": "Same minimum diameter, tapered ends",
     "line": "10 mm stent, 6 mm waist 1 cm long, tapered ends. Gradual ends cut the modeled expansion loss and add friction along the cones: {tipsFlow}, {tipsDp} across the device."
    }
   ],
   "kicker": "The stent as a tube",
   "site": "sin",
   "title": "Same minimum diameter, different waist length",
   "line": "10 mm stent, 6 mm waist 1 cm long, abrupt ends. A short waist is a focal restriction: {tipsFlow} crosses the device with {tipsDp} across it.",
   "notes": "The minimum diameter sets the jet, and the length of the narrowed segment adds friction along it; where the stent narrows or widens, an abrupt step " +
    "loses more at the step and a taper trades that for friction along the cones, so which wins depends on the whole geometry. The resulting flow depends " +
    "on the rest of the portal circulation: the portal pressure rises and pushes harder, so in the patient the flow falls by less than it would in the tube " +
    "alone. The coefficients behind this result are provisional, so it illustrates a mechanism and is not a prediction; no clinical data give a pressure " +
    "change for a given length. Each geometry is a complete 8 cm stent, narrowed in the middle, and the drawn stent does not stretch.",
   "ask": [
    "At the same narrowest diameter, what does a longer narrowed segment do?",
    "It adds friction along the narrowing, so the drop across the device rises and the portal pressure with it; the circulation decides how much flow is lost."
   ]
  },
  {
   "id": "he",
   "lens": "flow",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5,
    "tips": {
     "on": true,
     "d": 10
    }
   },
   "days": 60,
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "data": "tiles",
   "tiles": [
    "shunt",
    "ppg"
   ],
   "key": [
    "shunt"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Encephalopathy after TIPS",
    "short": "After TIPS",
    "ticks": false,
    "lead": "Together first; then, if it comes back.",
    "rule": "Baveno VIII 6.17",
    "rows": [
     "Find and treat the **precipitant**",
     "**Lactulose** now, and **rifaximin** after a recurrence",
     {
      "text": "Recurrent or persistent HE despite both: **embolize** a large spontaneous shunt, or **reduce or occlude** the stent",
      "lit": true
     }
    ]
   },
   "vignette": "A 59-year-old man had a 10 mm TIPS for refractory ascites two months ago. He is awake at night, sleepy by day and slow to answer.",
   "caseQ": "Do you narrow the stent?",
   "kicker": "After the stent",
   "site": "sin",
   "title": "Treat the precipitant, give lactulose; reduce the stent last",
   "line": "Look for infection, GI bleeding, constipation, sedatives, hyponatremia and hypokalemia and treat them while giving lactulose. Add rifaximin after a recurrence. If HE recurs or persists despite this, a large spontaneous shunt can be embolized or the stent reduced or occluded.",
   "notes": "Overt hepatic encephalopathy is a recognized complication of TIPS: more portal blood reaches the systemic circulation without first-pass hepatic " +
    "clearance. Baveno VIII makes embolization of a shunt and narrowing or closing of the TIPS a weak recommendation, recommends embolizing large " +
    "spontaneous shunts in any recurrent or persistent encephalopathy together with a transplant discussion, and says that refractory encephalopathy after " +
    "a TIPS may raise a patient's transplant priority. TIPS reduction comes last because it reverses part of the portal decompression. The model has no " +
    "ammonia or brain; the fraction of the blood that bypasses the liver stands in for the risk. Sources: Baveno VIII 5.34, 6.12, 6.17.",
   "ask": [
    "When is the TIPS reduced for hepatic encephalopathy?",
    "Only when it persists or recurs despite removing the precipitant and giving lactulose and rifaximin."
   ]
  },
  {
   "id": "reduce",
   "lens": "flow",
   "params": {
    "tips": {
     "on": true,
     "d": 10
    },
    "stenosis": {
     "TIPS": 0
    },
    "stentGeom": {
     "TIPS": {
      "len": 8,
      "red": 0.4,
      "waist": 1,
      "trans": 0
     }
    }
   },
   "days": 30,
   "cam": {
    "on": [
     "RHV_IVC",
     "TIPS"
    ]
   },
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "stent",
    "vessel": "TIPS",
    "show": [
     "lumen",
     "loss"
    ],
    "to": "ppg"
   },
   "data": "tiles",
   "tiles": [
    "liver",
    "ppg"
   ],
   "key": [
    "liver"
   ],
   "compare": [
    {
     "label": "10 mm, open",
     "short": "Open",
     "params": {
      "tips": {
       "on": true,
       "d": 10
      },
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "len": 8,
        "red": 0,
        "waist": 1,
        "trans": 0
       }
      }
     },
     "title": "Before the reduction the stent is open at 10 mm",
     "line": "The open 10 mm stent lets {shunt} of the blood bypass the liver, and liver blood flow is {liver} of normal, with a PSG of {ppg}."
    },
    {
     "label": "Reduced to 6 mm",
     "short": "6 mm",
     "own": true,
     "params": {
      "tips": {
       "on": true,
       "d": 10
      },
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "len": 8,
        "red": 0.4,
        "waist": 1,
        "trans": 0
       }
      }
     }
    }
   ],
   "kicker": "After the stent",
   "site": "sin",
   "title": "When HE persists, a smaller stent returns blood to the liver",
   "line": "A 6 mm waist sends more portal blood through the liver; total liver blood flow stays near {liver}, and the PSG rises to {ppg}. Baveno VIII makes reduction a weak recommendation.",
   "notes": "The reduction places a smaller stent coaxially inside the original, and occlusion is the alternative, for encephalopathy that persists despite " +
    "lactulose and rifaximin (Baveno VIII 6.17). The waist in this illustration is focal, as in the preceding experiment on waist length, and is not a " +
    "uniform 6 mm stent: the two are different shapes with different resistance, and a coaxial device is a longer narrowing than this short one. Either " +
    "way, part of the portal hypertension that the TIPS was placed to treat returns, so the ascites or the variceal bleeding can recur. The buttons compare " +
    "the same patient with the stent open and with the waist. No guideline sets an end point for the reduction: none gives a gradient or a flow that a " +
    "reduction should reach.",
   "ask": [
    "What is the downside of reducing the stent?",
    "The portal pressure rises, so the ascites or variceal bleeding the TIPS treated can recur."
   ]
  },
  {
   "id": "dips",
   "lens": "flow",
   "preset": "budd-chiari",
   "params": {
    "dips": {
     "on": true
    }
   },
   "days": 60,
   "cam": "dips",
   "terms": [
    "pv",
    "ivc"
   ],
   "mark": {
    "edges": [
     "DIPS"
    ],
    "label": "DIPS",
    "kind": "treat"
   },
   "compare": [
    {
     "label": "TIPS",
     "preset": "budd-chiari",
     "params": {
      "dips": {
       "on": false
      }
     },
     "days": 60,
     "title": "A TIPS cannot decompress the liver when no hepatic vein can be recanalized",
     "line": "A TIPS starts in a hepatic vein, and none can be used, so the portal pressure stays at {pv}."
    },
    {
     "label": "DIPS",
     "own": true
    }
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "pv"
   ],
   "vignette": "A 31-year-old woman with Budd–Chiari syndrome has worsening symptoms despite anticoagulation. Imaging shows no hepatic vein that can be recanalized.",
   "kicker": "Other shunts",
   "site": "post",
   "title": "No usable hepatic vein: a DIPS from the IVC instead",
   "line": "A TIPS needs a hepatic vein, and none can be used. A DIPS runs from the IVC through the liver to the portal vein, lowering the pressure to {pv}.",
   "notes": "When medical management alone is insufficient and recanalization is not an option or has failed, Baveno VIII recommends TIPS as the next step in " +
    "Budd–Chiari syndrome. When all three hepatic veins are occluded, the DIPS tract crosses the caudate lobe; DIPS stands for direct intrahepatic " +
    "portosystemic shunt. AASLD 2020: a TIPS or DIPS with PTFE-covered stents is the treatment of choice when medical therapy or angioplasty fail or are " +
    "not feasible, and in more than 40% of patients a direct puncture from the IVC to the right portal vein is needed. EASL 2025: placement belongs in " +
    "experienced referral centers, and dysfunction is managed by angioplasty or additional stenting with close follow-up. None of the five guidelines gives " +
    "a DIPS recommendation outside hepatic vein outflow obstruction. The buttons compare the TIPS and the DIPS in the same patient. Sources: Baveno " +
    "VIII 8.34.",
   "ask": [
    "Why can a standard TIPS not be placed when all three hepatic veins are occluded?",
    "It needs a hepatic vein to start from; the stent goes from the IVC instead (a DIPS)."
   ],
   "procedure": "dips",
   "lineAhead": "A TIPS needs a hepatic vein, and none can be used. A DIPS will run from the IVC through the liver to the portal vein, lowering the pressure."
  },
  {
   "id": "gastric",
   "lens": "flow",
   "preset": "gastric-varix",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 60,
   "cam": "fundus",
   "terms": [
    "gv"
   ],
   "data": "tiles",
   "tiles": [
    "ppg",
    "gv"
   ],
   "key": [
    "gv"
   ],
   "compare": [
    {
     "label": "TIPS",
     "own": true
    },
    {
     "label": "BRTO",
     "params": {
      "tips": {
       "on": false
      },
      "occluded": {
       "C5": true
      }
     },
     "title": "BRTO shrinks the fundal varix but raises the PPG",
     "line": "Occluding the shunt shrinks the fundal varix to {gv}, but the PPG rises to {ppg}, so ascites and esophageal varices can worsen."
    }
   ],
   "kicker": "Other shunts",
   "site": "sin",
   "title": "Bleeding gastric varix: TIPS or BRTO depends on liver and shunt",
   "line": "Cyanoacrylate stops the bleed. A TIPS lowers the PSG to {ppg} and the varix to {gv}; balloon-occluded retrograde transvenous obliteration (BRTO) shrinks the varix but raises the PPG. The shunt, liver function, encephalopathy and ascites decide.",
   "notes": "A TIPS, with or without embolization of the varix, as soon as possible after a bleed from a GOV2 or IGV1 varix is the preferred definitive treatment " +
    "in Baveno VIII; transvenous obliteration is kept for patients in whom a TIPS is not suitable. AASLD 2024: a TIPS may be preferred with preserved liver " +
    "function (MELD-sodium under 20) and large esophageal varices, significant ascites or portal vein thrombosis, without encephalopathy; BRTO may be " +
    "preferred with encephalopathy, a MELD-sodium above 20 or a Freiburg index of post-TIPS survival above 0.92. Occluding the gastrorenal shunt raises the " +
    "portal pressure, so ascites and esophageal varices can worsen and surveillance endoscopy follows. The {talk:gastric-varices} talk plays both " +
    "procedures. The buttons compare the two in the same patient. Sources: Baveno VIII 5.41; AASLD 2024.",
   "ask": [
    "A patient with encephalopathy bleeds from an IGV1 that drains through a gastrorenal shunt. Which treatment may fit, and why?",
    "BRTO: it keeps portal blood in the liver, and a TIPS adds to the encephalopathy risk."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "ppg",
    "liver",
    "shunt",
    "he"
   ],
   "asc": false,
   "vs": "first",
   "numbers": [
    "ppg"
   ],
   "rowHead": "State",
   "of": [
    {
     "preset": "cirr-decomp",
     "kicker": "Reference",
     "title": "Decompensated cirrhosis, no stent",
     "ref": true
    },
    {
     "id": "path",
     "title": "TIPS, 8 mm"
    },
    {
     "id": "diameter",
     "title": "TIPS, 12 mm"
    },
    {
     "id": "reduce",
     "title": "TIPS 10 mm, 6 mm waist"
    }
   ],
   "kicker": "Summary",
   "title": "A stent lowers the PSG but sends portal blood around the liver",
   "line": "Every shunt lowers the gradient by diverting portal flow from the liver. A wider stent diverts more; a reduced one gives flow back and the PSG rises.",
   "notes": "The table compares four patients with decompensated cirrhosis, each described in the preceding sections. An 8 mm stent takes the PSG below " +
    "{fact:ppg.under-12-mmhg} and a 12 mm stent only a little lower, while a short 6 mm waist in a 10 mm stent leaves it about as open as an 8 mm one. The " +
    "last column is the model's index of encephalopathy risk, not a clinical score. The DIPS patient has Budd–Chiari syndrome and a table of her own in " +
    "that talk.",
   "ask": [
    "What is the trade-off of every portosystemic shunt?",
    "A lower gradient in exchange for less hepatic portal perfusion and more hepatic encephalopathy."
   ]
  }
 ],
 "topic": "more",
 "short": "TIPS: indication to follow-up",
 "head": "TIPS course"
};
export const TIPS_COMPLETE: CopiedDeck = expandFactsIn(TIPS_COMPLETE_DATA);
