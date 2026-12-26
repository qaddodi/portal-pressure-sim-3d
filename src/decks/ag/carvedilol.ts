// The deck, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { CARV_SIN, FORWARD } from '../shared-slides.ts';
import { expandFactsIn } from '../../clinical/expand.ts';
import { HRS_AKI } from '../hrs-aki.ts';

const CARVEDILOL_DATA: CopiedDeck = {
 "id": "carvedilol",
 "level": "core",
 "title": "Carvedilol, from the first visit to stopping",
 "minutes": 12,
 "summary": "Carvedilol through every stage of cirrhosis: how it lowers portal pressure, when to start it, when to reduce or hold it, and when the HVPG lets it stop.",
 "objectives": [
  "Explain how carvedilol lowers portal inflow and intrahepatic resistance",
  "State when to start carvedilol, and why not before CSPH",
  "State who needs no screening endoscopy while taking carvedilol",
  "Reduce, stop and restart carvedilol for low blood pressure or HRS-AKI"
 ],
 "checks": [
  [
   "Cirrhosis, liver stiffness measurement (LSM) {lsm@first}, platelets {plt@first}. Does she start carvedilol?",
   "No. CSPH is ruled out, and Baveno VIII advises against a nonselective beta-blocker (NSBB) to prevent decompensation without CSPH. LSM is repeated {fact:interval.in-12-months}."
  ],
  [
   "A man with CSPH takes carvedilol. Does he need a screening endoscopy?",
   "No. Endoscopy would not change his management (Baveno VIII 3.18). Only a patient who cannot take an NSBB needs endoscopy, unless LSM {fact:lsm.spare} with platelets {fact:lsm.ruleout.platelets}, or spleen stiffness (SSM) {fact:ssm.spare}."
  ],
  [
   "After a bleed her blood pressure is {map@mapbleed} and she takes carvedilol. What now, and when is it restarted?",
   "Reduce the dose or stop it. Restart and re-titrate once the blood pressure has recovered and any HRS-AKI has resolved (Baveno VIII 4.6, 4.7)."
  ],
  [
   "After recompensation the HVPG, measured off carvedilol, is {hvpg@stop}. May the drug be stopped, and what if the varices are still there?",
   "Yes: an HVPG {fact:hvpg.lt-10-mmhg} off carvedilol confirms that CSPH has resolved. Varices that remain do not argue against stopping (7.16 to 7.18)."
  ]
 ],
 "sections": [
  [
   "Compensated",
   [
    "First visit",
    "How it works",
    "Starting"
   ]
  ],
  [
   "Ascites and hypotension",
   [
    "Ascites and varices",
    "Hypotension"
   ]
  ],
  [
   "A bleed and a TIPS",
   [
    "After a bleed",
    "After a TIPS"
   ]
  ],
  [
   "Stopping",
   [
    "Stopping"
   ]
  ]
 ],
 "topic": "more",
 "short": "Carvedilol, start to stopping",
 "head": "Carvedilol",
 "slides": [
  {
   "id": "first",
   "preset": "cirr-comp",
   "cam": "liver",
   "tool": {
    "kind": "path",
    "of": "first-visit",
    "short": "First-visit path",
    "patient": {
     "bmi": false,
     "ant": false
    }
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "vignette": "A 54-year-old woman with MASH cirrhosis, a BMI of 27 and type 2 diabetes. She feels well. Her platelets are {plt}.",
   "kicker": "First visit",
   "site": "sin",
   "title": "LSM 12.4 kPa, platelets 156K: does she need carvedilol?",
   "line": "Her liver stiffness (LSM) is {lsm} and her platelet count {plt}, ruling out CSPH. Carvedilol does not prevent decompensation without CSPH, so LSM is repeated in a year.",
   "notes": "The rule-out thresholds are an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}. Clinically significant portal hypertension (CSPH) is a hepatic venous pressure "
     + "gradient (HVPG), the wedged minus the free hepatic venous pressure, of {fact:csph.hvpg}. She has cirrhosis, so the cause is treated: weight loss, glycemic "
     + "control and ultrasound {fact:surveillance.every-6-months} for hepatocellular carcinoma (HCC) surveillance. The first-visit pathway of Baveno VIII, applied to her LSM and "
     + "platelet count, ends without carvedilol. Sources: Baveno VIII 1.15, 3.16.",
   "ask": [
    "A woman with compensated cirrhosis has an LSM of {lsm} and platelets of {plt}. Does she need carvedilol?",
    "No. CSPH is ruled out, and an NSBB does not prevent decompensation without CSPH. Repeat LSM {fact:interval.in-12-months}."
   ]
  },
  {
   "id": "rise",
   "days": 730,
   "ramp": {
    "cirrhosis": [
     0.4,
     0.68
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "First visit",
    "to": "Two years on"
   },
   "cam": "liver",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "lsm"
    ],
    "keepTiles": true,
    "title": "HVPG and LSM over two years"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "graph": [
    "hvpg",
    "lsm"
   ],
   "delta": "first",
   "kicker": "First visit",
   "site": "sin",
   "title": "Two years later: what has changed?",
   "line": "Her LSM is now {lsm} ({fact:lsm.rulein|pill}), with platelets of {plt}. On the first-visit path that rules in CSPH without an HVPG, and she starts carvedilol.",
   "notes": "That rule-in applies to non-obese MASLD, as here (BMI <30), so the first-visit algorithm, applied to her new LSM and platelet count, now ends at "
     + "carvedilol. With obesity the rule does not apply, and a validated model that includes BMI decides. Over two years her HVPG has risen above {fact:hvpg.above-12-mmhg}. "
     + "LSM and platelet count are inexpensive and repeatable, which is why they are used to follow patients between HVPG measurements. Sources: Baveno VIII 1.16.",
   "ask": [
    "Her LSM was {lsm@first} two years ago and is now {lsm}. What changed?",
    "CSPH is now ruled in (LSM {fact:lsm.rulein} in non-obese MASLD), so carvedilol is started."
   ]
  },
  {
   ...FORWARD,
   "id": "forward",
   "tool": {"kind": "curve", "x": "spl", "param": "splanchnicTone", "from": 0.6, "to": 1.6, "step": 0.1, "lines": ["pv"]},
   "kicker": "How it works",
   "notes": "The slider sets the splanchnic arteriolar tone. Portal pressure is portal inflow × the resistance it meets. Intrahepatic resistance rises first, in " +
     "the fibrotic liver; once the gradient reaches about {fact:hvpg.below-10-mmhg}, collaterals and splanchnic vasodilation follow, and the extra inflow " +
     "raises the pressure further. The chart draws her portal pressure against the splanchnic arterial inflow, and dragging the slider moves the ring " +
     "along the line. That arterial inflow is not portal vein flow; in advanced cirrhosis much of it bypasses the liver through collaterals, so the " +
     "portal vein can carry less while the inflow rises. Beta-blockers act on a circulation that is already vasodilated: Baveno VIII advises reducing or " +
     "stopping carvedilol and the other NSBBs when the systolic pressure stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or in " +
     "HRS-AKI, and restarting them once HRS-AKI has resolved or the pressure has recovered. "
       + HRS_AKI + " "
       + "Sources: AASLD 2024, Figure 2; Baveno VIII 4.6, 4.7.",
  },
  {
   ...CARV_SIN,
   "id": "carv-sin",
   "params": {"drugs": {"propranolol": false, "carvedilol": true}, "nsbbGain": 0.87},
   "delta": "rise",
   "hvpgResp": "rise",
   "kicker": "How it works",
   "notes": "In trials carvedilol lowers the HVPG by about 2 mmHg more than propranolol (Aguilar-Olivos 2014). In this patient the difference between the two widens as the sinusoidal "
     + "resistance grows, from under {fact:pressure.under-1-mmhg} in mild cirrhosis to about 2 mmHg in advanced disease. Baveno VIII prefers carvedilol in compensated cirrhosis "
     + "with clinically significant portal hypertension, to prevent decompensation, and it remains a choice with ascites and varices. Whenever systolic BP stays " +
     "{fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, "
     + "or HRS-AKI develops, reduce the dose or stop the drug, and restart it once these resolve. Sources: Baveno VIII 3.15, 4.6.",
  },
  {
   "id": "start",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "relax": 240,
   "cath": "result",
   "cam": "liver",
   "tool": {
    "kind": "hvpg",
    "catheter": true
   },
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "hvpgFall"
   ],
   "delta": "rise",
   "hvpgResp": "rise",
   "response": true,
   "kicker": "Starting",
   "site": "sin",
   "title": "When is carvedilol started?",
   "line": "Baveno VIII recommends carvedilol at CSPH to prevent decompensation and to improve survival. Before any bleed, {fact:nsbb.response} counts as a response.",
   "notes": "Carvedilol is the preferred nonselective beta-blocker (NSBB). AASLD 2024 gives {fact:carvedilol.dose-6p25-to-12p5-mgday}, started low and increased if blood pressure "
     + "allows. It reduces portal inflow and lowers intrahepatic resistance, so it lowers the HVPG more than propranolol. In this example the HVPG is measured "
     + "to show the fall; in practice carvedilol is started on the LSM result without HVPG measurement. These response cut-offs ({fact:nsbb.response.primary} or an HVPG {fact:nsbb.response.hvpg}) are "
     + "the statement Baveno VIII retains from earlier consensus meetings for primary prophylaxis; after a bleed the cut is higher ({fact:nsbb.response.secondary}, Feu 1995). The three "
     + "buttons set the strength of her HVPG response: with a non-responder the HVPG falls about 7%, with a usual responder about 19% and with a strong "
     + "responder about 27% (model values on a decompensated patient). Sources: Baveno VIII 3.15; AASLD 2024.",
   "ask": [
    "When does Baveno VIII recommend starting carvedilol in compensated cirrhosis?",
    "When CSPH is present, to prevent decompensation and improve survival."
   ]
  },
  {
   "id": "scope",
   "cam": "liver",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Screening endoscopy",
    "short": "Screening EGD",
    "lead": "It depends on NSBB use.",
    "rule": "Baveno VIII 3.18, 3.19, 1.19",
    "rows": [
     {
      "text": "**On carvedilol**: no screening endoscopy",
      "lit": true
     },
     "**Cannot take an NSBB**: endoscopy for varices",
     "**No NSBB, LSM {fact:lsm.spare}** with PLT {fact:lsm.ruleout.platelets}: no endoscopy",
     "**No NSBB, SSM {fact:ssm.spare}**: no endoscopy"
    ],
    "verdict": "She takes carvedilol: no endoscopy now."
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Starting",
   "site": "sin",
   "title": "Does she still need a screening endoscopy?",
   "line": "Endoscopy would not change her treatment, as she already takes an NSBB. Only a patient who cannot take one needs endoscopy, unless LSM with platelets, or spleen stiffness, spares it.",
   "notes": "A patient who cannot take an NSBB, from a contraindication or intolerance, has an endoscopy if CSPH cannot be ruled out, and large varices are banded. "
     + "The cut-offs that spare the endoscopy are a liver stiffness {fact:lsm.spare} with a platelet count {fact:lsm.ruleout.platelets}, or a spleen stiffness {fact:ssm.spare}. Sources: Baveno VIII 1.19, 3.18, 3.19.",
   "ask": [
    "A patient with CSPH cannot take an NSBB. His LSM is 18 kPa and his platelet count 170K. Does he need a screening endoscopy?",
    "No. LSM {fact:lsm.spare} with platelets {fact:lsm.ruleout.platelets} makes screening endoscopy unnecessary (Baveno VIII 1.19)."
   ]
  },
  {
   "id": "ascites",
   "days": 1460,
   "ramp": {
    "cirrhosis": [
     0.68,
     0.9
    ],
    "albumin": [
     4,
     2.6
    ]
   },
   "lapse": {
    "seconds": 10,
    "from": "Two years on",
    "to": "Six years on"
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "varix"
    ],
    "keepTiles": true,
    "title": "Ascites and varix over four years"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "varix",
    "renin",
    "una"
   ],
   "key": [
    "varix"
   ],
   "delta": "start",
   "kicker": "Ascites and varices",
   "site": "sin",
   "title": "Ascites and large varices on carvedilol: stop it?",
   "line": "Six years in, four on carvedilol, she has {asc} of ascites and varices of {varix}. The ascites came despite carvedilol; Baveno VIII still advises it, to prevent a first bleed, while her blood pressure holds. Persistent systolic pressure {fact:carvedilol.hold.sbp}, mean arterial pressure {fact:carvedilol.hold.map} or HRS-AKI calls for a lower dose or stopping it, and it is restarted once these recover.",
   "notes": "Carvedilol also lowers the risk of ascites-related complications, and it is preferred over the other nonselective beta-blockers. AASLD 2024 adds that "
     + "these drugs are safe and probably beneficial in ascites, but a systolic blood pressure {fact:carvedilol.hold.sbp} may attenuate the survival benefit, so blood pressure is "
     + "checked at every visit. Her renin and urine sodium show how the kidney is handling sodium as the ascites develops. Ascites is her first "
     + "decompensation, and from here she should also be considered for liver transplantation. Sources: Baveno VIII 4.3, 4.4; AASLD 2024.",
   "ask": [
    "Does ascites mean stopping carvedilol?",
    "No. With ascites and varices it is still recommended, and the dose is reduced only for hypotension or HRS-AKI."
   ]
  },
  {
   "id": "mapbleed",
   "action": {
    "kind": "hemorrhage",
    "mL": 1300
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map",
    "rpp",
    "renalPerf",
    "rbf"
   ],
   "key": [
    "map"
   ],
   "delta": "ascites",
   "tool": {
    "kind": "vitals",
    "show": [
     "map",
     "hr"
    ],
    "hold": true
   },
   "kicker": "Hypotension",
   "site": "sin",
   "title": "A large bleed, and carvedilol's limits",
   "line": "After 1.3 L of blood loss her blood pressure is {map} and her heart rate rises. Baveno VIII reduces or stops carvedilol at a systolic " +
     "{fact:carvedilol.hold.sbp|pill}, a MAP {fact:carvedilol.hold.map|pill} or HRS-AKI.",
   "notes": "The hypotension must be persistent, and any one of the three findings is enough to hold carvedilol. Hemorrhage narrows the pulse pressure as stroke " +
     "volume falls, so arterial pressure falls and the "
     + "kidney's perfusion pressure and blood flow fall with it, which is why a large bleed puts the kidney at risk. If acute kidney injury develops, assess "
     + "the blood loss and reassess after resuscitation before attributing the injury to HRS-AKI. She was taking carvedilol when she bled; it is held while the bleeding is active. Infection and "
     + "overdiuresis can cause the same hypotension. Sources: Baveno VIII 4.6.",
   "ask": [
    "At what blood pressure is carvedilol held?",
    "A systolic blood pressure {fact:carvedilol.hold.sbp} or a MAP {fact:carvedilol.hold.map} (Baveno VIII 4.6)."
   ]
  },
  {
   "id": "restart",
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map",
    "rpp"
   ],
   "key": [
    "map"
   ],
   "delta": "ascites",
   "tool": {
    "kind": "path",
    "of": "holdcarv",
    "short": "Carvedilol path",
    "patient": {
     "held": true,
     "hrs": false
    }
   },
   "kicker": "Hypotension",
   "site": "sin",
   "title": "Her pressure has recovered: restart carvedilol?",
   "line": "After two units her blood pressure has recovered to {map} and her abdominal perfusion pressure (APP) to {rpp}. She has no HRS-AKI, so carvedilol is restarted and re-titrated once banding has controlled the bleed.",
   "notes": "After a variceal bleed the beta-blocker starts once endoscopy has controlled the bleeding. A patient whose drug is held and who still has hypotension "
     + "or HRS-AKI stays off it. The packed red cells replace part of the 1.3 L lost earlier. The transfusion is restrictive: Baveno VIII aims for a "
     + "hemoglobin of {fact:hb.transfuse.target}, never to replace the volume lost. Hemoglobin does not fall at the moment of a hemorrhage, because plasma and red cells are "
     + "lost together, so an early value cannot yet guide the {fact:hemoglobin.below-7-gdl} transfusion threshold; the transfused units also restore volume. Sources: Baveno VIII 4.7, 5.4, 5.8.",
   "ask": [
    "She had HRS-AKI and carvedilol was stopped. The AKI has resolved and her blood pressure has recovered. What next?",
    "Restart carvedilol and re-titrate to the dose she tolerates (Baveno VIII 4.7)."
   ]
  },
  {
   "id": "evl",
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
   "labels": [
    "VAR"
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Banded varices",
    "kind": "treat"
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "delta": "restart",
   "tool": {
    "kind": "path",
    "of": "secprop",
    "short": "Next-bleed path",
    "patient": {
     "more": true,
     "can": "both"
    }
   },
   "kicker": "After a bleed",
   "site": "sin",
   "title": "She bleeds on carvedilol: is it stopped?",
   "line": "The bleeding source was esophageal varices. Baveno VIII makes carvedilol with endoscopic variceal ligation (EVL) first-line, even if she took carvedilol before. Three sessions shrink the varices to {varix}.",
   "caveat": "Her systolic pressure is borderline. With the bleeding over, only a persistent systolic {fact:carvedilol.hold.sbp} or MAP {fact:carvedilol.hold.map}, or HRS-AKI, holds carvedilol, so she takes a low dose.",
   "notes": "Baveno VIII makes this rebleeding prevention a strong recommendation. The variceal bleed is her second decompensating event, so TIPS and liver transplantation "
     + "may also be considered, a weak recommendation. EVL obliterates the varix and carvedilol lowers the portal pressure that refills it. A patient who "
     + "cannot receive one of the two continues the other. Sources: Baveno VIII 4.8, 4.9, 4.10; AASLD 2024.",
   "ask": [
    "A woman on carvedilol bleeds from esophageal varices. Do you stop the carvedilol?",
    "It is held while she is actively bleeding, then restarted. Carvedilol with EVL stays first-line after a bleed (Baveno VIII 4.8)."
   ]
  },
  {
   "id": "tips",
   "params": {
    "tips": {
     "on": true
    },
    "drugs": {
     "carvedilol": false
    }
   },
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
    "ppg",
    "hr"
   ],
   "key": [
    "ppg"
   ],
   "delta": "restart",
   "kicker": "After a TIPS",
   "site": "sin",
   "title": "After a TIPS: does she still need a beta-blocker?",
   "line": "After rebleeding despite carvedilol and EVL, she undergoes TIPS. Her portosystemic gradient (PSG) falls to {ppg} ({fact:psg.target|pill}). " +
    "Carvedilol can now stop unless she needs it for another reason.",
   "notes": "With a working TIPS and a gradient {fact:psg.target}, the beta-blocker can stop after an esophageal bleed too, unless it is needed for another reason. "
     + "AASLD 2016 says a functional TIPS needs no other treatment for portal hypertension, and the AASLD 2024 TIPS guidance adds a nonselective beta-blocker only if "
     + "the gradient does not reach that target. Baveno VIII has no separate statement on carvedilol after a TIPS. The PSG, read across the stent, is the portal "
     + "pressure minus the inferior vena cava (IVC) pressure. A TIPS also diverts portal flow from the liver, so she is monitored for hepatic encephalopathy. "
     + "Sources: Baveno VIII 4.13; AASLD 2016; AASLD 2024.",
   "ask": [
    "After a TIPS her portosystemic gradient is {ppg}. Does she still need carvedilol for variceal bleeding?",
    "No. Her gradient is {fact:psg.target}, so carvedilol can stop unless she needs it for another reason; in this example she is off it."
   ]
  },
  {
   "id": "cure",
   "preset": "cirr-decomp",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "days": 730,
   "ramp": {
    "cirrhosis": [
     0.85,
     0.45
    ],
    "albumin": [
     2.8,
     3.9
    ]
   },
   "lapse": {
    "seconds": 9,
    "from": "Still drinking",
    "to": "Two years abstinent"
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
    "title": "HVPG and ascites over two years"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc"
   ],
   "key": [
    "hvpg"
   ],
   "vignette": "A 49-year-old man with alcohol-associated cirrhosis, ascites and varices, on carvedilol. He stopped drinking two years ago. His ascites has resolved off diuretics, and his albumin is {salb}.",
   "kicker": "Stopping",
   "site": "sin",
   "title": "Two years abstinent: has CSPH resolved?",
   "line": "He has been abstinent for two years, and his HVPG on carvedilol is {hvpg}. Baveno VIII asks for the HVPG off the drug, so this reading cannot confirm resolution.",
   "notes": "He meets the recompensation criteria, with his liver function back to Child–Pugh A. The threshold is an HVPG {fact:hvpg.lt-10-mmhg}, measured off any NSBB, because "
     + "the drug itself lowers the HVPG. This HVPG was measured on carvedilol; the next slide gives the HVPG after the drug has been stopped for a month. Sources: Baveno VIII 7.4, 7.16.",
   "ask": [
    "Why must the HVPG be measured off carvedilol to confirm that CSPH has resolved?",
    "Carvedilol lowers the HVPG itself, so a reading on the drug could hide CSPH that is still there (Baveno VIII 7.16)."
   ]
  },
  {
   "id": "stop",
   "params": {
    "drugs": {
     "carvedilol": false
    }
   },
   "days": 30,
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "cure",
   "tool": {
    "kind": "path",
    "of": "stopcarv",
    "short": "Stopping carvedilol",
    "patient": {
     "hv": "low"
    }
   },
   "kicker": "Stopping",
   "site": "sin",
   "title": "A month off carvedilol: may it be stopped?",
   "line": "A month off carvedilol his HVPG is {hvpg}, not {fact:csph.hvpg|pill}. CSPH has resolved, so carvedilol may be stopped, even where varices remain.",
   "notes": "Stopping requires confirmed resolution of CSPH in a recompensated patient, shown by the HVPG measured off carvedilol; Baveno VIII makes this a weak "
     + "recommendation. Without HVPG measurement, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with a spleen stiffness measurement (SSM) {fact:ssm.lt-25-kpa}, may rule out CSPH. Varices and "
     + "collaterals can persist after CSPH resolves and do not confirm or exclude it. Where no test shows resolution, carvedilol is continued. HCC "
     + "surveillance continues. Sources: Baveno VIII 7.14, 7.16 to 7.19.",
   "ask": [
    "His HVPG, off carvedilol, is {hvpg}, but large varices remain. May carvedilol be stopped?",
    "Yes. The HVPG confirms that CSPH has resolved, and varices that remain do not argue against stopping (Baveno VIII 7.16 to 7.18)."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "map",
    "varix"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Stage",
   "of": [
    {
     "id": "first",
     "kicker": "First visit",
     "title": "No CSPH",
     "ref": true
    },
    {
     "id": "rise",
     "kicker": "First visit",
     "title": "CSPH ruled in"
    },
    {
     "id": "start",
     "kicker": "Starting",
     "title": "Carvedilol started"
    },
    {
     "id": "ascites",
     "kicker": "Decompensated",
     "title": "Ascites and varices"
    },
    {
     "id": "mapbleed",
     "kicker": "Hypotension",
     "title": "Bleed, MAP <65"
    },
    {
     "id": "restart",
     "kicker": "Hypotension",
     "title": "BP recovered"
    },
    {
     "id": "evl",
     "kicker": "After a bleed",
     "title": "Carvedilol with EVL"
    },
    {
     "id": "tips",
     "kicker": "After a TIPS",
     "title": "TIPS, no carvedilol"
    },
    {
     "id": "stop",
     "kicker": "Stopping",
     "title": "Another patient: off carvedilol, abstinent"
    }
   ],
   "kicker": "Summary",
   "title": "One drug, from CSPH to recompensation",
   "line": "Start carvedilol at CSPH and continue it through ascites and varices. Hold it for a persistent systolic {fact:carvedilol.hold.sbp}, " +
    "MAP {fact:carvedilol.hold.map} or HRS-AKI; after recompensation, stop it once CSPH has resolved.",
   "notes": "Carvedilol is not started before CSPH is demonstrated. It replaces screening endoscopy, is combined with EVL after a bleed, and is restarted after a "
     + "hold. For gastric varices, a TIPS that brings the portosystemic gradient (PSG) to {fact:psg.target} can replace it. The evidence that CSPH has resolved is an HVPG {fact:hvpg.lt-10-mmhg} off the "
     + "drug or, less reliably, a low LSM. Sources: Baveno VIII 7.16, 7.19.",
   "ask": [
    "Which three findings hold carvedilol in decompensated cirrhosis?",
    "A systolic pressure {fact:carvedilol.hold.sbp}, a MAP {fact:carvedilol.hold.map}, or HRS-AKI. Any one is enough."
   ]
  }
 ]
};
export const CARVEDILOL: CopiedDeck = expandFactsIn(CARVEDILOL_DATA);
