// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const CARVEDILOL_DATA: CopiedDeck = {
 "id": "carvedilol",
 "level": "core",
 "title": "Carvedilol, from the first visit to stopping",
 "minutes": 12,
 "summary": "Carvedilol through every stage of cirrhosis: when to start it, when to reduce or hold it, and when the HVPG lets it stop.",
 "objectives": [
  "State when to start carvedilol, and why not before CSPH",
  "State who needs no screening endoscopy while taking carvedilol",
  "Reduce, stop and restart carvedilol for low blood pressure or HRS-AKI"
 ],
 "checks": [
  [
   "Cirrhosis, liver stiffness measurement (LSM) 12 kPa, platelets 160K. Does she start carvedilol?",
   "No. CSPH is ruled out, and Baveno VIII advises against a nonselective beta-blocker (NSBB) to prevent decompensation without CSPH. LSM is repeated in {fact:interval.in-12-months}."
  ],
  [
   "A man with CSPH takes carvedilol. Does he need a screening endoscopy?",
   "No. Endoscopy would not change his management (Baveno VIII 3.18). Only a patient who cannot take an NSBB needs endoscopy, unless LSM {fact:lsm.spare} with platelets {fact:lsm.ruleout.platelets}, or spleen stiffness (SSM) {fact:ssm.spare}."
  ],
  [
   "After a bleed her blood pressure is {map@low} and she takes carvedilol. What now, and when is it restarted?",
   "Reduce the dose or stop it. Restart and re-titrate once the blood pressure has recovered and any HRS-AKI has resolved (Baveno VIII 4.6, 4.7)."
  ],
  [
   "After recompensation the HVPG, measured off carvedilol, is 8 mmHg. May the drug be stopped, and what if the varices are still there?",
   "Yes: an HVPG {fact:hvpg.lt-10-mmhg} off carvedilol confirms that CSPH has resolved. Varices that remain do not argue against stopping (7.16 to 7.18)."
  ]
 ],
 "sections": [
  [
   "Compensated",
   [
    "First visit",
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
   "vignette": "A 54-year-old woman with MASH cirrhosis, a BMI of 27 and type 2 diabetes. She feels well. Her platelets are 155K.",
   "kicker": "First visit",
   "site": "sin",
   "title": "LSM 12 kPa, platelets 155K: does she need carvedilol?",
   "line": "Her liver stiffness (LSM) is {lsm} and her platelet count {plt}, ruling out CSPH. Carvedilol does not prevent decompensation without CSPH, so LSM is repeated in a year.",
   "notes": "Source: Baveno VIII 1.15, 3.16. The rule-out thresholds are an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}. She has cirrhosis, so the cause is treated: weight loss, glycemic control and ultrasound every {fact:interval.every-6-months} for HCC surveillance. The chart shows the first visit as Baveno VIII draws it, lit for her own LSM and platelet count.",
   "ask": [
    "A woman with compensated cirrhosis has an LSM of 12 kPa and platelets of 160K. Does she need carvedilol?",
    "No. CSPH is ruled out, and an NSBB does not prevent decompensation without CSPH. Repeat LSM in {fact:interval.in-12-months}."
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
   "line": "Her LSM is now {lsm} ({fact:lsm.rulein|pill}), with platelets of {plt}. CSPH is ruled in without HVPG measurement, and carvedilol is started. The next slide shows the algorithm.",
   "notes": "Source: Baveno VIII 1.16. That rule-in applies to non-obese MASLD, as here (BMI <30). With obesity the rule does not apply, and a model that includes BMI decides. Over two years the model's HVPG has risen above {fact:hvpg.above-12-mmhg}. LSM and platelet count are inexpensive and repeatable, which is why they are used to follow patients between HVPG measurements.",
   "ask": [
    "Her LSM was 12 kPa two years ago and is now 29 kPa. What changed?",
    "CSPH is now ruled in (LSM {fact:lsm.rulein} in non-obese MASLD), so carvedilol is started."
   ]
  },
  {
   "id": "rise-path",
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
   "delta": "first",
   "kicker": "First visit",
   "site": "sin",
   "title": "Where does this LSM lead on the first-visit path?",
   "line": "On the first-visit path, an LSM of {lsm} rules in CSPH and leads to carvedilol.",
   "notes": "Source: Baveno VIII 1.16. The same woman as on the previous slide, two years later. The first-visit path starts from her LSM and platelet count; in non-obese MASLD the rule-in at {fact:lsm.ge-25-kpa} needs no HVPG measurement.",
   "ask": [
    "Where does an LSM of 29 kPa lead on the first-visit path?",
    "CSPH is ruled in (LSM {fact:lsm.rulein} in non-obese MASLD), so carvedilol is started."
   ]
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
   "line": "Carvedilol lowers her HVPG from {hvpg@rise} to {hvpg}. Baveno VIII recommends it at CSPH to prevent decompensation and to improve survival. Before any bleed, {fact:nsbb.response} counts as a response.",
   "notes": "Source: Baveno VIII 3.15; AASLD 2024. Carvedilol is the preferred NSBB. AASLD 2024 gives {fact:drug.dose-6p25-to-12p5-mgday}, started low and increased if blood pressure allows. It reduces portal inflow and lowers intrahepatic resistance, so it lowers the HVPG more than propranolol. Here the HVPG is measured to show the fall; in practice carvedilol is started on the LSM result without HVPG measurement. Those cut-offs ({fact:nsbb.response.primary} or an HVPG {fact:nsbb.response.hvpg}) are the statement Baveno VIII keeps from earlier meetings for primary prophylaxis; after a bleed the cut is higher ({fact:nsbb.response.secondary}, Feu 1995). The three buttons set the strength of her HVPG response: with a non-responder the HVPG falls about 7%, with a usual responder about 19% and with a strong responder about 27% (model values on a decompensated patient).",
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
   "notes": "Source: Baveno VIII 3.18, 3.19, 1.19. A patient who cannot take an NSBB, from a contraindication or intolerance, has an endoscopy if CSPH cannot be ruled out, and large varices are banded (3.19). The cut-offs that spare the endoscopy are a liver stiffness {fact:lsm.spare} with a platelet count {fact:lsm.ruleout.platelets}, or a spleen stiffness {fact:ssm.spare} (1.19).",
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
   "notes": "Source: Baveno VIII 4.4; AASLD 2024. Carvedilol also lowers the risk of ascites-related complications, and it is preferred over the other nonselective beta-blockers. AASLD 2024 adds that these drugs are safe and probably beneficial in ascites, but a systolic blood pressure {fact:carvedilol.hold.sbp} may abolish the survival benefit, so blood pressure is checked at every visit. The renin and urine sodium tiles show what her kidney is doing about the ascites. Ascites is her first decompensation, and from here she should also be considered for liver transplantation (Baveno VIII 4.3).",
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
   "line": "After 1.3 L of blood loss her blood pressure is {map} and her heart rate rises. The rail marks Baveno VIII 4.6's two thresholds: systolic {fact:carvedilol.hold.sbp|pill}, MAP {fact:carvedilol.hold.map|pill}.",
   "notes": "Source: Baveno VIII 4.6. The rail shows her blood pressure as a bar from diastolic to systolic with a dot at the MAP. Either one is enough. Hemorrhage narrows the pulse pressure as stroke volume falls. HRS-AKI comes on the next slide. The kidney tiles show why a large bleed puts the kidney at risk: its perfusion pressure and blood flow fall with the blood pressure. Carvedilol is still on in the model here. Infection and overdiuresis can cause the same hypotension.",
   "ask": [
    "What blood pressure thresholds call for holding carvedilol?",
    "A systolic blood pressure {fact:carvedilol.hold.sbp} or a MAP {fact:carvedilol.hold.map} (Baveno VIII 4.6)."
   ]
  },
  {
   "id": "low",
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
     "held": false,
     "hrs": false
    }
   },
   "kicker": "Hypotension",
   "site": "sin",
   "title": "What happens to carvedilol while her pressure is low?",
   "line": "A large bleed lowers her blood pressure to {map}. Systolic {fact:carvedilol.hold.sbp|pill}, MAP {fact:carvedilol.hold.map|pill} or HRS-AKI means carvedilol is reduced or stopped.",
   "notes": "Source: Baveno VIII 4.6; AASLD 2024. The hypotension must be persistent. Any one of the three is enough. Hemorrhage is one cause; infection and overdiuresis are others. The chart reads her blood pressure from the model; the model does not simulate HRS-AKI, so it is a fact of the case: she has none. Carvedilol is still on in the model on this slide, which is the state that triggers the rule.",
   "ask": [
    "She bleeds and her blood pressure falls to 78/57 (64) mmHg while she takes carvedilol. What do you do with the drug?",
    "Reduce the dose or stop it. The systolic is {fact:carvedilol.hold.sbp} and the MAP is {fact:carvedilol.hold.map}."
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
   "notes": "Source: Baveno VIII 4.7, and 5.8: after a variceal bleed the beta-blocker starts once endoscopy has controlled the bleeding. A patient whose drug is held and who still has hypotension or HRS-AKI stays off it. The packed red cells win back part of the 1.3 L lost on the previous slide, and the tiles compare with the prebleed state. The transfusion is restrictive: Baveno VIII 5.4 aims for a hemoglobin of {fact:hb.transfuse.target}, never to replace the volume lost. The model's hemoglobin has not yet fallen at the moment of the bleed, so it cannot show the {fact:hemoglobin.cutoff-7-gdl} threshold that sets the transfusion; in the model the units also restore volume. The model keeps carvedilol on throughout, so these numbers show the pressure on the drug; the chart takes the held drug as the case's own facts.",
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
   "caveat": "Her systolic pressure is borderline. Only a persistent systolic {fact:carvedilol.hold.sbp} or MAP {fact:carvedilol.hold.map}, or HRS-AKI, holds carvedilol, so she stays on a low dose.",
   "notes": "Source: Baveno VIII 4.8, 4.10; AASLD 2024. This rebleeding prevention is a strong recommendation (4.8). Her ascites is a second decompensating event, so the chart also lights that TIPS and liver transplant may be considered (4.10, weak). EVL obliterates the varix and carvedilol lowers the portal pressure that refills it. A patient who cannot receive one of the two continues the other (4.9).",
   "ask": [
    "A woman on carvedilol bleeds from esophageal varices. Do you stop the carvedilol?",
    "No. Carvedilol with EVL is first-line after a bleed, whether or not she took carvedilol before (Baveno VIII 4.8)."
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
   "line": "After rebleeding despite carvedilol and EVL, she undergoes TIPS. Her portosystemic gradient (PSG) falls to {ppg} ({fact:psg.target|pill}): a beta-blocker is then no longer required.",
   "notes": "Source: Baveno VIII 4.13; AASLD 2024. The TIPS for rebleeding is Baveno VIII 4.13. The no-beta-blocker rule comes from AASLD 2024's discussion of secondary prophylaxis of gastric variceal bleeding; the model applies it to her esophageal bleed. Baveno VIII has no separate statement on carvedilol after a TIPS. Carvedilol is off in the model here. The PSG, read across the stent, is the portal pressure minus the IVC pressure. A TIPS also diverts portal flow from the liver, so she is monitored for hepatic encephalopathy.",
   "ask": [
    "After a TIPS her portosystemic gradient is 9 mmHg. Does she still need carvedilol for variceal bleeding?",
    "No: a beta-blocker is not required once the gradient is {fact:gradient.lt-12-mmhg}."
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
   "vignette": "A 49-year-old man with alcohol-associated cirrhosis, ascites and varices, on carvedilol. He stopped drinking two years ago. His ascites has resolved off diuretics, and his albumin is 3.9 g/dL.",
   "kicker": "Stopping",
   "site": "sin",
   "title": "Two years abstinent: has CSPH resolved?",
   "line": "He has been abstinent for two years, and his HVPG on carvedilol is {hvpg}. Baveno VIII asks for the HVPG off the drug, so this reading cannot confirm resolution.",
   "notes": "Source: Baveno VIII 7.4, 7.16. He meets the recompensation criteria, with his liver function back to Child–Pugh A. The threshold is an HVPG {fact:hvpg.lt-10-mmhg}, off any NSBB (7.16), because the drug itself lowers the HVPG. The model shows the HVPG on carvedilol here; the next slide stops the drug for a month.",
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
   "notes": "Source: Baveno VIII 7.16 to 7.19. Stopping requires confirmed resolution of CSPH in a recompensated patient (7.18, a weak recommendation), by the HVPG off carvedilol (7.16). Without HVPG measurement, an LSM {fact:lsm.lt-10-kpa}, or {fact:lsm.lt-15-kpa} with an SSM {fact:ssm.lt-25-kpa}, may rule out CSPH (7.19). Varices and collaterals can persist after CSPH resolves and do not confirm or exclude it (7.17). Where no test shows resolution, carvedilol is continued. HCC surveillance continues (7.14).",
   "ask": [
    "His HVPG, off carvedilol, is 8 mmHg, but large varices remain. May carvedilol be stopped?",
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
     "id": "low",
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
   "notes": "Carvedilol is not started before CSPH is demonstrated. It replaces screening endoscopy, is combined with EVL after a bleed, and is restarted after a hold. A TIPS that brings the portosystemic gradient (PSG) to {fact:psg.target} can replace it. The proof of resolution is an HVPG {fact:hvpg.lt-10-mmhg} off the drug (7.16) or, less surely, a low LSM (7.19).",
   "ask": [
    "Which three findings hold carvedilol in decompensated cirrhosis?",
    "A systolic pressure {fact:carvedilol.hold.sbp}, a MAP {fact:carvedilol.hold.map}, or HRS-AKI. Any one is enough."
   ]
  }
 ]
};
export const CARVEDILOL: CopiedDeck = expandFactsIn(CARVEDILOL_DATA);
