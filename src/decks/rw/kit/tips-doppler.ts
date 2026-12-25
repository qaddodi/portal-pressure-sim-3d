// The deck "tips-doppler" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { STENT_CARD } from '../../shared-slides.ts';
import { stentWaist } from './stent-waist.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TIPS_DOPPLER_DATA: CopiedDeck = {
 "id": "tips-doppler",
 "level": "advanced",
 "title": "Doppler ultrasound of TIPS",
 "minutes": 14,
 "objectives": [
  "Describe Doppler of a patent TIPS: stent velocities and flow in each portal branch",
  "Recognize the Doppler signs of TIPS dysfunction wherever the stent narrows",
  "Tell aliasing from reversed flow, and correct it with the baseline or velocity scale"
 ],
 "summary": "TIPS Doppler: the pre-TIPS baseline, a patent stent, aliasing, and a stenosed stent with its velocity jet, with the vessels colored by velocity and direction.",
 "checks": [
  [
   "Which velocities suggest TIPS stenosis?",
   "A velocity <90 or {fact:velocity.gt-190-cms} at the proximal, mid or distal stent, a change of {fact:velocity.gt-50-cms} from the baseline study, or a main portal vein velocity {fact:velocity.lt-30-cms}."
  ],
  [
   "The baseline study measured 140 cm/s mid stent. Six months later: 85 cm/s proximally, 230 cm/s distally, and 22 cm/s in the main portal vein. What happened?",
   "Stenosis at the hepatic vein end: the jet is there, and velocity in the rest of the stent and in the portal vein has fallen upstream of it. A single mid-stent sample could have missed it."
  ],
  [
   "A follow-up study shows hepatopetal flow in the left portal vein. Why is that a concern?",
   "With a patent TIPS, flow should be directed toward the stent. Hepatopetal flow suggests TIPS stenosis."
  ],
  [
   "What confirms a suspected stenosis?",
   "TIPS venography with a portosystemic gradient (PSG), followed by angioplasty or a new stent if it is stenosed."
  ]
 ],
 "slides": [
  {
   "id": "before",
   "preset": "cirr-decomp",
   "params": {
    "cirrhosis": 0.92
   },
   "cam": "portal",
   "lens": "velocity",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "pair": true
   },
   "vignette": "A 53-year-old woman with HCV cirrhosis, SVR 4 years ago, has recurrent esophageal variceal bleeding despite band ligation and a beta-blocker. She has a fasting Doppler study before planned TIPS.",
   "kicker": "Before TIPS",
   "title": "The study before TIPS",
   "line": "Sinusoidal resistance slows the main portal vein to {fact:velocity.lt-16-cms|pill}, so the portal veins are indigo or blue on the velocity map. Under the trace, the model draws the hepatic vein triphasic. Every follow-up study is compared with this one.",
   "notes": "The pre-TIPS study documents portal vein patency and records flow direction and velocity. In decompensated cirrhosis main portal vein flow may also be " +
    "bidirectional or hepatofugal. On the velocity map each vessel is judged against its own normal range: indigo is slower, teal normal and coral " +
    "faster, and after TIPS these velocities should rise. The strip under the trace is the right hepatic vein, whose waveform follows right atrial " +
    "pressure: a small reversal (a), the forward wave of systole (S), a short pause (v) and the forward wave of diastole (D) make it triphasic. The model " +
    "gives every patient this shape before TIPS. In real cirrhosis it is often flattened already: in 60 patients it was normal in half and dampened or flat " +
    "in the rest, more often with a worse Child–Pugh class (Bolondi and colleagues, Radiology 1991; see {talk:doppler}). The comparison that counts is with " +
    "the patient's own baseline study.",
   "ask": [
    "Why study the portal vein with Doppler before TIPS?",
    "To confirm patency and to record flow direction and velocity for comparison."
   ]
  },
  {
   "id": "jet",
   "params": {
    "tips": {
     "on": true,
     "d": 10
    },
    "splanchnicTone": 0.7,
    "habrStrength": 1.5,
    "apShunt": 0.5
   },
   "days": 30,
   "cam": [
    520,
    300,
    630,
    450
   ],
   "beats": [
    {
     "cam": {
      "on": [
       "RHV_IVC",
       "TIPS"
      ]
     }
    },
    {
     "cam": "liver"
    }
   ],
   "lens": "velocity",
   "tool": {
    "kind": "doppler",
    "vessel": "TIPS",
    "gate": "mid",
    "points": true
   },
   "compare": [
    {
     "label": "Proximal",
     "gate": "proximal"
    },
    {
     "label": "Mid",
     "gate": "mid",
     "own": true
    },
    {
     "label": "Distal",
     "gate": "distal"
    }
   ],
   "data": "tiles",
   "tiles": [
    "ppg"
   ],
   "kicker": "A patent TIPS",
   "title": "The stent is sampled at three points",
   "line": "The stent lowers the gradient from {ppg@before} to a portosystemic gradient (PSG) of {ppg}. Sample it at three points: {fact:stent.lt-90-cms|pill} or {fact:velocity.gt-190-cms|pill} at any one suggests stenosis.",
   "caveat": "In the model the patent stent reads about 10% lower at its portal end than mid stent; in patients the three often differ by a few tens of cm/s.",
   "notes": "A covered stent, here {tipsLumen} in diameter, traverses the liver from the right portal vein to the right hepatic vein. This low-resistance pathway " +
    "diverts most portal flow directly to the systemic circulation. A baseline Doppler study is done in the first weeks after placement, and every " +
    "follow-up study is compared with it. Velocity rises as blood enters the stent, which is narrower than the portal vein, and flow is directed toward the " +
    "heart along its whole length. The three points are the portal end (proximal), mid stent (mid) and the hepatic vein end (distal). Because a stenosis " +
    "can sit at any of them, the three velocities are read separately, each against the baseline study. In shunts confirmed patent at venography, mean peak " +
    "velocities were about 140 cm/s proximally, {fact:velocity.range-150-to-185-cms} mid stent and {fact:stent.range-140-to-170-cms} distally, often " +
    "highest mid stent in 8 mm stents (Mitchell et al., 2025). A change of {fact:velocity.gt-50-cms} from the baseline study also suggests stenosis, and " +
    "with covered stents, which develop stenosis far less often than the bare stents these cut-offs came from, that change carries more weight. Tap " +
    "Proximal, Mid or Distal to move the Doppler gate; that third of the stent is lit. The figure steps along the stent with Next: the portal end, the " +
    "hepatic vein end, then the whole stent.",
   "ask": [
    "Where along the stent is the velocity measured?",
    "At the portal end (proximal), in the middle (mid) and at the hepatic vein end (distal)."
   ]
  },
  {
   "id": "alias",
   "cam": "liver",
   "tool": {
    "kind": "doppler",
    "vessel": "TIPS",
    "scale": 120
   },
   "compare": [
    {
     "label": "As scanned",
     "own": true
    },
    {
     "label": "Baseline down",
     "tool": {
      "baseline": 0.88
     }
    }
   ],
   "kicker": "A patent TIPS",
   "title": "Why do the peaks wrap below the baseline?",
   "line": "The velocity scale reaches 120 cm/s each way and stent velocity is higher, so the peaks wrap below the baseline. That is aliasing, not reversed flow.",
   "notes": "Pulsed-wave Doppler samples echoes intermittently, so it can measure a frequency shift only up to half the pulse repetition frequency (PRF), the Nyquist limit, which the scanner displays as the velocity scale. Aliasing also obscures the true peak. Tap Baseline down: shifting the baseline gives the direction of flow more of the scale without changing the Nyquist limit, so the whole spectrum fits above it. Raising the velocity scale (a higher PRF) raises the limit itself, and a lower-frequency transducer helps too. Measure the peak velocity only once the whole spectrum is displayed without aliasing.",
   "ask": [
    "Name two ways to correct aliasing on a spectral Doppler tracing.",
    "Shift the baseline away from the direction of flow, or raise the velocity scale (PRF)."
   ],
   "lens": "velocity"
  },
  {
   "id": "mpv",
   "cam": "portal",
   "lens": "velocity",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "delta": "before",
    "pair": true
   },
   "kicker": "A patent TIPS",
   "title": "What does the stent do to portal vein velocity?",
   "line": "With the stent patent, main portal vein velocity rises above baseline, usually {fact:velocity.gt-30-cms|pill}. A later fall to {fact:velocity.lt-30-cms|pill} is one sign of TIPS stenosis. Under the trace, the hepatic vein is monophasic: it no longer reverses.",
   "notes": "The pre-TIPS study is the earlier reading, and the rise comes from the greater flow the stent draws through the portal vein. Flow remains hepatopetal: " +
    "toward the liver and into the stent. The strip under the trace is the right hepatic vein: the stent delivers portal blood into it, so the triphasic " +
    "pattern flattens, to biphasic or monophasic.",
   "ask": [
    "What happens to main portal vein velocity after TIPS?",
    "It rises, because the stent increases flow through it."
   ]
  },
  {
   "id": "left",
   "cam": "liver",
   "lens": "direction",
   "labels": [
    "LPV"
   ],
   "terms": [
    "lpv"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PVH_L"
   },
   "kicker": "A patent TIPS",
   "title": "Which way does the left portal vein flow?",
   "line": "With a patent TIPS the intrahepatic branches drain toward the stent, so the [left portal vein](lpv) is hepatofugal. In this patient only the right " +
    "portal segment before the stent is hepatopetal.",
   "notes": "The stent is the lowest-resistance outflow from the liver, so blood in the left portal vein, much of it hepatic arterial blood that has entered the " +
    "sinusoids, flows back to the bifurcation and into the stent. Before TIPS this branch was hepatopetal. With a patent TIPS, hepatofugal flow in the left " +
    "portal vein is a normal finding, not a sign of advanced disease. The hepatofugal segment, drawn in orange, is short because " +
    "the stent starts close to the bifurcation. Beyond the stent the right portal branches drain back toward it, hepatofugal like the left. Sources: " +
    "Lechowicz 2015, Polish Ultrasound Society standards.",
   "ask": [
    "With a patent TIPS, what is the direction of left portal vein flow?",
    "Away from the liver, toward the stent (hepatofugal)."
   ]
  },
  {
   ...STENT_CARD,
   "id": "tube",
   "lens": "velocity",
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
   ...STENT_CARD,
   "id": "waist",
   "question": "The narrowest point stays the same. Does the length of the narrowed segment matter?",
   "lens": "velocity",
   "params": stentWaist(0.4, 1, 0),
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
     "params": stentWaist(0.4, 1, 0)
    },
    {
     "label": "Long, 4 cm",
     "short": "4 cm",
     "params": stentWaist(0.4, 4, 0),
     "line": "10 mm stent, 6 mm waist 4 cm long, abrupt ends. The same lumen over a longer segment adds friction: {tipsFlow} crosses with {tipsDp} across the device."
    },
    {
     "label": "Short, tapered",
     "short": "Taper",
     "params": stentWaist(0.4, 1, 1),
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
   "id": "narrow",
   "sameAs": "left",
   "params": {
    "stenosis": {
     "TIPS": 0.65
    }
   },
   "days": 180,
   "cam": "liver",
   "lens": "velocity",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Stenosis",
    "seg": "site"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "TIPS",
    "gate": "site",
    "points": true
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "asc",
    "tipsVel"
   ],
   "key": [
    "ppg"
   ],
   "delta": "jet",
   "compare": [
    {
     "label": "Proximal",
     "note": "Proximal stenosis",
     "patient": true,
     "params": {
      "stenosis": {
       "TIPS": 0.65
      },
      "stenosisSite": {
       "TIPS": "proximal"
      },
      "stentGeom": {
       "TIPS": {
        "red": 0
       }
      }
     }
    },
    {
     "label": "Mid",
     "note": "Mid-stent stenosis",
     "patient": true,
     "params": {
      "stenosis": {
       "TIPS": 0
      },
      "stentGeom": {
       "TIPS": {
        "red": 0.65
       }
      }
     }
    },
    {
     "label": "Distal",
     "note": "Distal stenosis",
     "own": true,
     "params": {
      "stenosis": {
       "TIPS": 0.65
      },
      "stenosisSite": {
       "TIPS": "distal"
      },
      "stentGeom": {
       "TIPS": {
        "red": 0
       }
      }
     }
    }
   ],
   "kicker": "TIPS stenosis",
   "title": "Ascites returns at six months",
   "line": "At 6 months, {asc} of ascites has formed. The jet at the stenosis reads {tipsVel}, past the {190 cm/s} cut-off. The rest of the stent is {fact:stent.lt-90-cms|pill}, and the PSG has risen to {ppg}.",
   "notes": "Stenosis usually develops at the hepatic vein end of the stent, or in the hepatic vein beyond it, often from intimal hyperplasia at the junction of the stent and the hepatic vein, or from a stent that does not extend to the IVC. Within the stent, pseudointimal hyperplasia or a kink can narrow it, and at the portal end the stent can be too short or angled against the vein wall. Doppler localizes the stenosis by its jet: the highest of the three velocities, with low velocity on either side. That is why all three points are sampled: a gate away from the stenosis measures only the low velocity. The indication for the TIPS recurs: ascites, or varices that can bleed. The tile compares with the patent stent. Tap Proximal, Mid or Distal to move the stenosis along the stent; the gate follows it. The model draws a stenosis as one short segment, about 1 cm long, at the portal or hepatic vein end; a longer narrowing mid stent is the Waist on the stent card. In patients it can be longer or lie in the hepatic vein beyond the stent.",
   "ask": [
    "TIPS velocities are {fact:stent.lt-90-cms} proximally and mid stent, and {tipsVel} at the hepatic vein end. Where is the stenosis?",
    "At the hepatic vein end (distal), where the jet is."
   ]
  },
  {
   "id": "warn",
   "cam": "liver",
   "lens": "direction",
   "labels": [
    "LPV"
   ],
   "terms": [
    "lpv"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PVH_L"
   },
   "whatIf": {
    "label": "Stent stenosis",
    "param": "stenosis.TIPS",
    "min": 0,
    "max": 0.8,
    "step": 0.05,
    "ends": [
     "Patent",
     "Stenosed"
    ]
   },
   "kicker": "TIPS stenosis",
   "title": "Hepatopetal flow: is it normal?",
   "line": "Hepatopetal flow looks normal, but with a TIPS the [left portal vein](lpv) should flow toward the stent. In this branch, hepatopetal flow suggests " +
    "stenosis.",
   "notes": "A stenosed stent no longer draws flow from the intrahepatic branches. The sign is easily missed when the branch is viewed in isolation. Reversal of branch flow is a late and insensitive sign, so it is interpreted with the stent and portal vein velocities and the change from the baseline study. Drag Stent stenosis toward Patent and watch the branch turn back toward the stent.",
   "ask": [
    "Why is a hepatopetal left portal vein abnormal after TIPS?",
    "A patent stent draws branch flow toward it; hepatopetal flow means it no longer does, which suggests stenosis."
   ]
  },
  {
   "id": "backup",
   "cam": "portal",
   "lens": "velocity",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "delta": "mpv"
   },
   "data": "tiles",
   "tiles": [
    "pvVel"
   ],
   "kicker": "TIPS stenosis",
   "title": "Rebleeding after TIPS",
   "line": "Upstream of the stenosed stent, main portal vein velocity falls again, to {pvVel}: it was {pvVel@mpv} with the patent stent and {pvVel@before} before the TIPS, and the varices refill.",
   "notes": "The earlier reading is the main portal vein velocity with the patent stent. With the stent stenosed, portal flow is again directed through the " +
    "liver and the collaterals.",
   "ask": [
    "A patient with a TIPS has rebleeding, and main portal vein velocity has fallen since the baseline study. What do you suspect?",
    "TIPS stenosis."
   ]
  },
  {
   "id": "fix",
   "cam": "liver",
   "lens": "velocity",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "TIPS",
    "gate": "site",
    "points": true
   },
   "data": "tiles",
   "tiles": [
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "compare": [
    {
     "label": "Stenosed",
     "own": true,
     "params": {
      "stenosis": {
       "TIPS": 0.65
      },
      "stenosisSite": {
       "TIPS": "distal"
      },
      "stentGeom": {
       "TIPS": {
        "red": 0
       }
      }
     }
    },
    {
     "label": "Dilated",
     "params": {
      "stenosis": {
       "TIPS": 0
      }
     },
     "line": "Doppler raises the suspicion. TIPS venography measures the gradient, and angioplasty or a new stent lowers the PSG from {ppg@narrow} to {ppg}."
    }
   ],
   "kicker": "TIPS stenosis",
   "title": "What confirms the stenosis?",
   "line": "Doppler raises the suspicion. TIPS venography measures the gradient, and angioplasty or a new stent lowers the PSG. With the stenosis it is {ppg}.",
   "notes": "At venography the gradient is measured across the stent. Angioplasty is by balloon, a new stent relines the old one, and the gradient is then measured again. Afterward stent velocity returns toward baseline, and both portal branches flow toward the stent again. Tap the buttons to compare the stenosed and the dilated stent.",
   "ask": [
    "What is the next step for hepatopetal left portal vein flow after TIPS?",
    "TIPS venography with a portosystemic gradient, and angioplasty or a new stent if the stent is stenosed."
   ]
  },
  {
   "id": "relation",
   "cam": "liver",
   "lens": "velocity",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "curve",
    "param": "stenosis.TIPS",
    "from": 0,
    "to": 0.8,
    "step": 0.05,
    "lines": [
     "ppg",
     "pvVel"
    ],
    "cuts": [
     12
    ],
    "patient": {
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
     }
    },
    "days": 30
   },
   "data": "tiles",
   "tiles": [
    "ppg"
   ],
   "kicker": "Summary",
   "title": "TIPS stenosis raises the PSG and slows portal flow",
   "line": "In this simulated shunt, the PSG exceeds {fact:ppg.under-12-mmhg} at about 50% stenosis, and main portal vein velocity drops " +
     "{fact:velocity.lt-30-cms|pill} at about 60%. At 65% stenosis the PSG is {ppg}.",
   "notes": "Each point is the same illustrative patient at a slightly greater degree of stenosis; the graph plots the PSG and the mean main portal vein velocity " +
    "against that degree. The PSG line is the post-TIPS target, and the portal vein velocity cut-off is one of the Doppler signs of stenosis. The ring " +
    "marks the 65% stenosis shown earlier. The velocities are mean velocities. Sources: AASLD 2024; McNaughton and Abu-Yousef 2011.",
   "ask": [
    "In a patient with a TIPS, ascites recurs and main portal vein velocity has fallen to 25 cm/s. What do you suspect?",
    "TIPS stenosis: the gradient rises as the stent narrows, and portal vein velocity falls with it."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "ppg",
    "pvVel",
    "wave"
   ],
   "asc": false,
   "vs": "first",
   "note": [
    "Stent",
    "Left portal vein"
   ],
   "rowHead": "Scan",
   "of": [
    {
     "id": "before",
     "kicker": "Reference",
     "title": "Before TIPS",
     "note": [
      "No stent",
      "Hepatopetal"
     ],
     "ref": true,
     "blank": [
      "wave"
     ]
    },
    {
     "id": "jet",
     "title": "Patent TIPS",
     "note": [
      "Peak {fact:velocity.range-90-to-190-cms} at each point",
      "Toward the stent"
     ]
    },
    {
     "id": "narrow",
     "title": "Stenosed TIPS",
     "note": [
      "{fact:velocity.gt-190-cms} at the stenosis, <90 elsewhere",
      "Hepatopetal again"
     ],
     "vs": "jet"
    }
   ],
   "kicker": "Summary",
   "title": "Doppler after TIPS",
   "line": "Findings that raise suspicion for stenosis: a stent velocity outside {fact:velocity.range-90-to-190-cms}, a main portal vein velocity " +
     "{fact:velocity.lt-30-cms}, or hepatopetal left portal vein flow. No one sign is reliable alone.",
   "notes": "Interpret every TIPS Doppler against the baseline study. The {fact:velocity.range-90-to-190-cms} band is the conventional published criterion (McNaughton and Abu-Yousef, RadioGraphics 2011); " +
    "it was set on bare stents and varies with the stent size. In a patent stent all three stent points read within the normal range, the main portal vein " +
    "velocity is higher than before, and the intrahepatic branches flow toward the stent. A change of {fact:velocity.gt-50-cms} in stent velocity also " +
    "suggests stenosis. In the table, the PV velocity column is the main portal vein velocity. The Doppler column draws the stent velocity over eight " +
    "seconds of breaths and beats, so its highest beat can pass the top of the {fact:velocity.range-90-to-190-cms} band: the band judges one peak reading " +
    "at one point, not the top of a trace. In the stenosed row the trace lies below the patent stent's because the velocity away from the jet is <90; the " +
    "jet itself is the reading at the stenosis. Doppler screens for dysfunction but does not settle it: in a prospective study of 218 paired examinations " +
    "in 87 patients each Doppler sign had a sensitivity under 58% and a negative predictive value under 73%, so dysfunction cannot be ruled out by Doppler " +
    "alone (Nicolas and colleagues, World J Hepatol 2017), and abnormal velocities on a covered stent's baseline study predicted later dysfunction poorly " +
    "(Habibollahi and colleagues, Ultrasound Q 2020). Sources: PMID 29026464; PMID 31136539.",
   "ask": [
    "Name three Doppler signs of TIPS stenosis.",
    "A stent velocity <90 or {fact:velocity.gt-190-cms} (or a change of {fact:velocity.gt-50-cms}), a main portal vein {fact:velocity.lt-30-cms}, and hepatopetal flow in the intrahepatic branches."
   ],
   "wave": "TIPS"
  }
 ],
 "topic": "more",
 "short": "Doppler after TIPS",
 "head": "TIPS Doppler"
};
export const TIPS_DOPPLER: CopiedDeck = expandFactsIn(TIPS_DOPPLER_DATA);
