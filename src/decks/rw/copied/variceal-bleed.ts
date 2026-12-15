// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "variceal-bleed" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const VARICEAL_BLEED_DATA: CopiedDeck = {
 "id": "variceal-bleed",
 "level": "core",
 "title": "Resuscitating an acute variceal bleed",
 "minutes": 12,
 "objectives": [
  "Recognize early shock from heart rate and blood pressure, not hemoglobin",
  "Give a vasoactive drug, antibiotics and lactulose before endoscopy, and transfuse to {fact:hb.transfuse.target}",
  "Name who needs a preemptive TIPS, and how to manage bleeding that does not stop"
 ],
 "checks": [
  [
   "What shows shock early in acute variceal bleeding?",
   "The heart rate and blood pressure. The hemoglobin falls only later, with hemodilution, and a beta-blocker can blunt the heart rate."
  ],
  [
   "Minutes after octreotide is started, the portal pressure falls by about 1.5 mmHg, with no change in the liver. What lowered it?",
   "Splanchnic inflow: octreotide causes splanchnic vasoconstriction, so portal venous inflow falls. Intrahepatic resistance is unchanged."
  ],
  [
   "To what hemoglobin do you transfuse in acute variceal bleeding?",
   "{fact:hb.transfuse.target}, transfusing at {fact:hemoglobin.lt-7-gdl}. More volume raises the portal pressure and the risk of rebleeding."
  ],
  [
   "A man undergoes band ligation on Monday and has hematemesis again on Thursday. What is that, and what comes next?",
   "Treatment failure: he rebled {fact:interval.within-5-days}. Consider a salvage TIPS (Baveno VIII 5.16, 5.36); if the bleeding is not controlled, bridge him with a covered esophageal stent or balloon tamponade."
  ]
 ],
 "sections": [
  [
   "Before the bleed",
   [
    "Before"
   ]
  ],
  [
   "The bleed",
   [
    "The bleed"
   ]
  ],
  [
   "Drugs and volume",
   [
    "Before endoscopy",
    "Volume"
   ]
  ],
  [
   "Endoscopy",
   [
    "Endoscopy",
    "After endoscopy"
   ]
  ],
  [
   "If it does not stop",
   [
    "Failure",
    "The bridge",
    "Salvage TIPS"
   ]
  ]
 ],
 "summary": "One acute variceal bleed from rupture to TIPS, and what to do if it bleeds again.",
 "slides": [
  {
   "id": "before",
   "terms": [
    "varix"
   ],
   "preset": "cirr-decomp",
   "params": {
    "respiration": false
   },
   "cam": "varices",
   "labels": [
    "VAR",
    "AZY"
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Large varix",
    "kind": "note"
   },
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "varix"
   ],
   "key": [
    "varix"
   ],
   "kicker": "Before",
   "site": "sin",
   "title": "Large varices; he no longer takes carvedilol",
   "vignette": "A 54-year-old man with alcohol-associated cirrhosis has ascites controlled on diuretics and large esophageal varices. He is no longer taking "
     + "carvedilol. Bilirubin 3.2 mg/dL, INR 1.9, albumin 2.8 g/dL: Child–Pugh C 10.",
   "line": "Decompensated cirrhosis with a varix of {varix} and a portal pressure of {pv}. The variceal wall is thin and wall stress is high.",
   "notes": "This case has the features that predict a bleed: large varices, red wale marks at endoscopy, and Child–Pugh B or C. Primary prophylaxis would have "
     + "been a nonselective beta-blocker (NSBB), carvedilol, or endoscopic variceal ligation (EVL). He is no longer taking carvedilol, so a beta-blocker will "
     + "not blunt his heart-rate response to blood loss; that changes how the bleed presents, and the case does not establish why he bled. While resuscitation "
     + "is underway, what treatment should begin before endoscopy? The sections that follow give separate reasons for vasoactive therapy and for antibiotic "
     + "prophylaxis. The trace on the right runs live, beat by beat, for the rest of the talk. The strip over the pressures is a schematic rhythm timed to the "
     + "model's heartbeat, not a modeled ECG.",
   "ask": [
    "Name three features that predict a first variceal bleed.",
    "Large varices, red wale marks on the varix and advanced liver disease (Child–Pugh B or C)."
   ]
  },
  {
   "id": "tear",
   "action": {
    "kind": "rupture",
    "tear": 0.35
   },
   "cam": "bleed",
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Bleeding varix"
   },
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb"
   ],
   "key": [
    "map"
   ],
   "delta": "before",
   "kicker": "The bleed",
   "site": "sin",
   "title": "The varix ruptures",
   "line": "Blood fills the esophageal lumen. The heart rate usually rises first, unless a beta-blocker blunts it. Blood pressure has fallen only slightly so far.",
   "notes": "Hematemesis or melena in a patient with cirrhosis is variceal until proved otherwise. Tachycardia and arteriolar vasoconstriction compensate for the lost volume first, so hypotension is a late sign. Admission heart rate is neither sensitive nor specific for a large bleed, so a normal heart rate does not reassure. Tachycardia or hypotension points to a large bleed. Place two large-bore IVs, send a type and crossmatch, and call the endoscopist and the ICU team. Hold diuretics and any beta-blocker while the bleeding is active.",
   "ask": [
    "A man on carvedilol has hematemesis. His heart rate is 88/min and his blood pressure 100/60 mmHg. Is he stable?",
    "Not necessarily. Carvedilol blunts the rise in heart rate, and his baseline blood pressure may be low. Judge by the trend, the volume of hematemesis, the lactate and orthostatic changes."
   ]
  },
  {
   "id": "minutes",
   "question": "He is tachycardic. Has the hemoglobin fallen yet?",
   "action": [],
   "cam": "bleed",
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hr",
    "hb",
    "hbTo",
    "renalPerf"
   ],
   "key": [
    "hb",
    "hbTo"
   ],
   "delta": "before",
   "kicker": "The bleed",
   "site": "sin",
   "title": "Minutes after the rupture",
   "line": "Minutes later the heart rate is {hr} and the blood pressure has fallen to {map}. The hemoglobin has not moved; it falls to about {hbTo} over hours.",
   "notes": "Whole blood is lost, red cells and plasma together, so the first hemoglobin concentration may be close to normal even in shock and can underestimate "
     + "the blood lost. It falls over the next {fact:interval.range-24-to-72-hours} as interstitial fluid and infusions restore the plasma volume (hemodilution). Judge severity by "
     + "the vital signs, urine output and lactate. Intubate before endoscopy for altered consciousness, as with hepatic encephalopathy, or ongoing "
     + "hematemesis. The kidney is affected early: renal perfusion and blood flow fall with the pressure, long before the hemoglobin does. Sources: Baveno VIII 5.5.",
   "ask": [
    "A hemoglobin of 13.5 g/dL in a patient with hematemesis and a heart rate of 140/min. Is the bleed small?",
    "No: the hemoglobin lags. The tachycardia suggests a large bleed."
   ]
  },
  {
   "id": "oct",
   "params": {
    "drugs": {
     "octreotide": true
    }
   },
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "crystalloid"
    }
   ],
   "cam": "portal",
   "labels": [
    "SMV",
    "CONF"
   ],
   "ripple": true,
   "tool": {
    "kind": "criteria",
    "title": "Before endoscopy",
    "short": "Before EGD",
    "ticks": false,
    "lead": "Airway and resuscitation first; the drugs at once.",
    "rule": "Baveno VIII 5.3, 5.5, 5.7, 5.10, 5.22",
    "rows": [
     "**Airway** and **resuscitation** first: **intubate** before EGD if consciousness is altered or there is active hematemesis",
     "**Vasoactive drug** and a third-generation **cephalosporin**, at once and together",
     "**Transfuse** for shock; once stable, at {fact:hemoglobin.lt-7-gdl}, aiming for 7 to 8",
     "**Erythromycin** before EGD",
     "**Lactulose**, oral or by enema"
    ],
    "verdict": "Throughout: ICU or step-down unit; monitor sodium on terlipressin."
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb"
   ],
   "key": [
    "map"
   ],
   "delta": "before",
   "kicker": "Before endoscopy",
   "site": "sin",
   "title": "What goes in before the endoscopy?",
   "line": "Octreotide, ceftriaxone and the first unit of red cells go in before endoscopy. He is transfused for shock; his hemoglobin ({hb}) has not yet fallen. "
     + "The blood pressure is {map}.",
   "notes": "Give the drugs and the first unit together as soon as variceal bleeding is suspected, in an ICU or step-down unit; the hemoglobin has not yet "
     + "equilibrated and reads high, so the restrictive threshold of {fact:hemoglobin.thresholdof-7-gdl} applies once he is stable, not to the first reading. Baveno VIII advises "
     + "continuing the vasoactive drug for {fact:bleed.vasoactive.days} or until a TIPS. Octreotide, a somatostatin analogue: a {fact:octreotide.dose-50-ug} IV bolus, then 25 to 50 µg/h. "
     + "Terlipressin is an alternative: {fact:terlipressin.dose-2-mg} IV {fact:terlipressin.every-4-to-6-hours} for the first {fact:interval.range-24-to-48-hours}, then {fact:drug.dose-1-mg} {fact:interval.every-4-to-6-hours}. Monitor sodium on terlipressin, "
     + "because hyponatremia can develop. Somatostatin is the other choice; all three lower portal pressure by reducing splanchnic inflow. Give a "
     + "third-generation cephalosporin such as ceftriaxone {fact:ceftriaxone.dose-1-gday} IV, for {fact:ceftriaxone.upto-5-days} (AASLD 2024), stopping at discharge if that comes sooner: antibiotic "
     + "prophylaxis lowers infection, rebleeding and mortality. Baveno VIII allows a shorter course, or none, in Child–Pugh A. Lactulose, oral or by enema, is "
     + "recommended for every variceal bleed to prevent or treat overt hepatic encephalopathy, because it speeds clearance of blood from the bowel (a strong "
     + "recommendation). Erythromycin {fact:erythromycin.dose-250-mg} IV, {fact:erythromycin.before-endoscopy} before endoscopy, clears blood from the stomach in the absence of QT prolongation. Intubate "
     + "before endoscopy for altered consciousness or active hematemesis. Baveno VIII allows stopping the vasoactive drug as early as 24 hours after "
     + "successful band ligation once a beta-blocker is started. In this patient the portal pressure also falls with the blood loss; octreotide adds about 0.5 "
     + "mmHg of that fall, less than at rest (about 1.5 mmHg) because the bleed has already cut the flow. With the unit, 1 L of crystalloid is infused. This "
     + "order is a usual bedside sequence, not a ranking by the guideline. Sources: Baveno VIII 5.5, 5.7 to 5.11, 5.20 to 5.22; AASLD 2024 Table 5.",
   "ask": [
    "Which drugs are given before endoscopy, and what does each do?",
    "Octreotide lowers the portal pressure; ceftriaxone lowers infection, rebleeding and mortality; lactulose prevents hepatic encephalopathy; erythromycin clears the stomach for endoscopy."
   ]
  },
  {
   "id": "blood",
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": "bleed",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map",
     "hb"
    ],
    "rail": "hb"
   },
   "data": "tiles",
   "tiles": [
    "hbTo"
   ],
   "key": [
    "map",
    "hbTo"
   ],
   "delta": "before",
   "cite": "Baveno VIII 5.4, 5.23; Villanueva, NEJM 2013",
   "kicker": "Volume",
   "site": "sin",
   "title": "How much blood, and to what hemoglobin?",
   "line": "A second unit raises the blood pressure to {map}. The hemoglobin lags: {hb} now, near {hbTo} after hemodilution. Once stable, transfuse at {fact:hemoglobin.lt-7-gdl} "
     + "(Villanueva), aiming for 7 to 8 (Baveno VIII).",
   "notes": "The restrictive strategy (a target of {fact:hemoglobin.range-7-to-9-gdl} in the trial, about 7 in AASLD guidance) lowered rebleeding and death compared with a liberal one "
     + "(transfusing below {fact:hemoglobin.below-9-gdl}, to a target of 9 to 11). That was Villanueva's trial (NEJM 2013, 921 patients with upper gastrointestinal bleeding): "
     + "survival at 6 weeks was 95% with the restrictive strategy and 91% with the liberal one. The trial excluded massive bleeding. Overtransfusion returns "
     + "the portal pressure toward its prebleed level, which makes early rebleeding more likely; it also worsens ascites and can cause pulmonary edema. In "
     + "cirrhosis normal saline adds sodium, so a balanced crystalloid, given with care, is a common choice. Patients with heart disease or ongoing massive "
     + "bleeding may need more. Fresh frozen plasma is not routinely recommended, because it does not correct the coagulopathy and adds volume, and a platelet "
     + "count or fibrinogen level does not predict failure to control the bleed, so transfusing to correct them is not routine either. Sources: Baveno VIII 5.4, 5.23, 5.24.",
   "ask": [
    "What hemoglobin target is used in variceal bleeding, and why not higher?",
    "{fact:hb.transfuse.target}, transfusing at {fact:hemoglobin.lt-7-gdl}. Extra volume raises the portal pressure and the risk of early rebleeding."
   ]
  },
  {
   "id": "blood-paper",
   "sameAs": "blood",
   "cam": "bleed",
   "tool": {
    "kind": "study",
    "authors": "Villanueva",
    "year": 2013,
    "journal": "N Engl J Med",
    "who": "921 patients with severe upper gastrointestinal bleeding: 461 transfused below {fact:hemoglobin.below-7-gdl} (restrictive), 460 below {fact:hemoglobin.below-9-gdl} (liberal).",
    "counted": "Survival at 6 weeks, further bleeding, and the portal pressure gradient over the first 5 days in the patients with cirrhosis.",
    "found": "Alive at 6 weeks 95% restrictive against 91% liberal (hazard ratio 0.55); further bleeding 10% against 16%. The gradient rose only in the liberal arm.",
    "limit": "No survival benefit in Child–Pugh C (hazard ratio 1.04); the benefit was in Child–Pugh A and B and in ulcer bleeding.",
    "where": "Sant Pau, Barcelona, Spain.",
    "result": {
     "what": "Alive at 6 weeks",
     "numbers": [
      {
       "value": "95%",
       "label": "restrictive ({fact:hemoglobin.below-7-gdl})"
      },
      {
       "value": "91%",
       "label": "liberal ({fact:hemoglobin.below-9-gdl})"
      }
     ]
    },
    "pmid": "23281973"
   },
   "data": "tiles",
   "tiles": [
    "hbTo"
   ],
   "key": [
    "hbTo"
   ],
   "cite": "Baveno VIII 5.4",
   "kicker": "Volume",
   "site": "sin",
   "title": "Does a lower hemoglobin target save lives after a bleed?",
   "line": "A restrictive strategy lowered mortality at 6 weeks and the rebleeding, and the portal pressure rose only when more blood was given.",
   "notes": "Villanueva 2013 (N Engl J Med) is a randomized trial; randomization was stratified by cirrhosis. Baveno VIII transfuses restrictively, to a hemoglobin of {fact:hb.transfuse.target}. "
     + "In Child–Pugh C the trial found no difference, so for the sickest patients the lesson is the portal-pressure mechanism rather than a survival gain. The {talk:landmark-trials} "
     + "talk replays this trial. Sources: Baveno VIII 5.4; PMID 23281973."
  },
  {
   "id": "donts",
   "cam": "bleed",
   "data": "tiles",
   "tiles": [
    "map",
    "hb"
   ],
   "key": [
    "map"
   ],
   "delta": "before",
   "tool": {
    "kind": "criteria",
    "title": "Not recommended in variceal bleeding",
    "short": "Not in AVB",
    "ticks": false,
    "lead": "Each is avoided while the varix bleeds.",
    "rule": "Baveno VIII 5.25, 5.26, 5.28",
    "rows": [
     "No **factor VIIa** or **tranexamic acid**",
     "**Hold anticoagulants** until the bleeding is controlled",
     "No **clips**, **hemostatic powder** or **fibrin** as first-line therapy"
    ],
    "verdict": "First-line: band ligation (5.29)."
   },
   "kicker": "Volume",
   "site": "sin",
   "title": "Which hemostatic measures help in variceal bleeding?",
   "line": "Factor VIIa and tranexamic acid are not recommended, anticoagulants are held until the bleeding is controlled, and band ligation comes before clips or hemostatic powder.",
   "notes": "In acute variceal bleeding, Baveno VIII advises against recombinant factor VIIa and tranexamic acid (a strong recommendation, level 2). An "
     + "anticoagulant is restarted when the indication justifies it, with individualized timing. Hemoclips, over-the-scope clips, topical hemostatic agents "
     + "and fibrin are not recommended as the first endoscopic treatment; band ligation is, for esophageal varices and GOV1. Plasma and platelets are not "
     + "given routinely either. Sources: Baveno VIII 5.23 to 5.26, 5.28, 5.29.",
   "ask": [
    "A man taking a DOAC for portal vein thrombosis has variceal hematemesis. What happens to the anticoagulant?",
    "It is held until the bleeding is controlled. When to restart depends on the strength of the indication (Baveno VIII 5.26)."
   ]
  },
  {
   "id": "band",
   "question": "Will banding lower his portal pressure?",
   "terms": [
    "varix"
   ],
   "action": [
    {
     "kind": "band"
    },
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
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Banded varices",
    "kind": "treat"
   },
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "map"
   ],
   "key": [
    "pv"
   ],
   "delta": "blood",
   "cite": "Baveno VIII 5.18, 5.29",
   "kicker": "Endoscopy",
   "site": "sin",
   "title": "How soon does he need endoscopy?",
   "line": "Endoscopy {fact:endoscopy.within-12-hours} of presentation, after initial resuscitation, and as soon as feasible if instability persists. Band ligation obliterates the varix and the bleeding stops, but the portal pressure does not fall.",
   "notes": "Band ligation controls most variceal bleeds; over the following days it raises the HVPG slightly as the varix is obliterated. At endoscopy the varix "
     + "is bleeding, and the jet stops as the bands are placed. If bleeding cannot be controlled, a covered self-expanding esophageal stent (preferred over "
     + "balloon tamponade where available) is a bridge to a salvage TIPS, covered under treatment failure below. Once the bleed is controlled, oral nutrition "
     + "starts as soon as possible, and a proton pump inhibitor (PPI) started before endoscopy is stopped once the bleed is shown to come from portal "
     + "hypertension, unless there is a strong reason to continue it. Every patient has abdominal imaging, preferably contrast-enhanced CT or MRI, to exclude "
     + "portal or splanchnic vein thrombosis and hepatocellular carcinoma and to map the collaterals. Sources: Baveno VIII 5.12, 5.14, 5.18, 5.29, 5.30.",
   "ask": [
    "What bridges bleeding that band ligation cannot control?",
    "A covered esophageal stent (preferred) or balloon tamponade, as a bridge to a salvage TIPS."
   ],
   "procedure": "evl"
  },
  {
   "id": "path",
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "path",
    "of": "bleed",
    "short": "Bleed path",
    "patient": {
     "src": "ov",
     "cp": 10,
     "active": false,
     "ctrl": true,
     "fit": true,
     "hvpg": null
    }
   },
   "kicker": "After endoscopy",
   "site": "sin",
   "title": "After the banding: where does the algorithm go?",
   "line": "In this first patient, band ligation controlled the bleeding. Child–Pugh C 10 meets a preemptive TIPS criterion, so the algorithm leads to a TIPS within {fact:tips.window.max}.",
   "notes": "This is the Baveno VIII algorithm for acute variceal bleeding, applied to this patient. Every patient gets a vasoactive drug, antibiotics and "
     + "restrictive transfusion, and an endoscopy {fact:endoscopy.within-12-hours}. A bleed from an esophageal varix or a GOV1 is banded. If banding controls it, a preemptive "
     + "TIPS, ideally {fact:tips.within-24-hours}, is for a Child–Pugh C score of 10 to 13, a Child–Pugh B score of 8 or 9 with active bleeding at endoscopy, or an HVPG of {fact:hvpg.ormore-20-mmhg} "
     + "or more, in a patient aged {fact:tips.preemptive.trial-age} with a creatinine {fact:creatinine.lt-3-mgdl} and no heart failure; whether to extend it above age 75 is a research question. Everyone "
     + "else receives carvedilol plus EVL {fact:bleed.evl.interval} until eradication. If banding does not control the bleed, a dedicated covered stent, preferred "
     + "over a balloon, bridges to a salvage TIPS. A GOV2 or an IGV1 bleed is high risk and is treated in two phases at once: the acute one, an EUS-guided "
     + "coil with cyanoacrylate in experienced centers or else cyanoacrylate injection, and the definitive one, TIPS with or without embolization as soon as "
     + "possible for Child–Pugh C below 14, or other options after a team discussion. For this patient the case supplies the Child–Pugh score, the active "
     + "bleeding, the control of the bleed and the fitness for TIPS. Sources: Baveno VIII Fig. 3, 5.18, 5.31 to 5.33, 5.35 to 5.37, 5.39 to 5.41, RA5.10.",
   "ask": [
    "After band ligation controls the bleeding, what decides between a preemptive TIPS and carvedilol with EVL?",
    "The pTIPS criteria: Child–Pugh C 10–13, or B 8–9 with active bleeding at endoscopy, or an HVPG {fact:tips.preemptive.hvpg}, with age {fact:tips.preemptive.trial-age}, a creatinine {fact:creatinine.lt-3-mgdl} and no heart failure. Otherwise carvedilol plus EVL {fact:evl.every-2-dash-4-weeks} until eradication."
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Banded varices",
    "kind": "treat"
   }
  },
  {
   "id": "tips",
   "params": {
    "tips": {
     "on": true
    }
   },
   "procedure": "tips",
   "cam": "liver",
   "ripple": true,
   "data": "tiles",
   "tool": {
    "kind": "evgraph",
    "title": "PSG and varix after the stent"
   },
   "tiles": [
    "ppg",
    "varix"
   ],
   "key": [
    "ppg"
   ],
   "delta": true,
   "cite": "Baveno VIII 5.31, 5.33; García-Pagán, NEJM 2010",
   "kicker": "After endoscopy",
   "site": "sin",
   "title": "The preemptive TIPS",
   "line": "Child–Pugh C 10 qualifies him for a covered TIPS, which lowers the gradient, now the portosystemic gradient (PSG), to {ppg}. In eligible patients in " +
     "the trial, it reduced rebleeding and mortality.",
   "notes": "Child–Pugh points in this case: bilirubin 3.2 mg/dL (3), INR 1.9 (2), albumin 2.8 g/dL (2), ascites (2) and no encephalopathy (1), for a total of 10. "
     + "Baveno VIII times a preemptive TIPS ideally {fact:tips.within-24-hours} and no later than 72 hours. In the trial behind it (García-Pagán, NEJM 2010, 63 patients, "
     + "Child–Pugh B with active bleeding or C), one-year survival was 86% with a preemptive TIPS and 61% with drugs and EVL. An HVPG {fact:tips.preemptive.hvpg}, where "
     + "measured, also marks high risk. For everyone else, after the acute bleed: an NSBB with EVL {fact:bleed.evl.interval} until the varices are eradicated. "
     + "Salvage TIPS is for bleeding that drugs and banding do not control. A raised bilirubin, a high MELD, ACLF, overt encephalopathy or severe "
     + "alcohol-associated hepatitis are not absolute contraindications to a preemptive TIPS. A TIPS that misses the window is considered below. Sources: "
     + "Baveno VIII 5.31 to 5.33.",
   "ask": [
    "Which patients get a preemptive TIPS after a variceal bleed?",
    "Child–Pugh C 10 to 13, Child–Pugh B >7 with active bleeding at endoscopy, or an HVPG {fact:tips.preemptive.hvpg}, with age {fact:tips.preemptive.trial-age}, a creatinine {fact:creatinine.lt-3-mgdl} and no heart failure (Baveno VIII Fig. 3)."
   ],
   "lineAhead": "Child–Pugh C 10 qualifies him for a covered TIPS, which will lower the gradient. In eligible patients in the trial, it reduced rebleeding and mortality."
  },
  {
   "id": "late",
   "sameAs": "path",
   "cam": "liver",
   "question": "He was admitted on Friday, and the TIPS cannot be placed within the 72 hours. Is a TIPS still worth doing?",
   "tool": {
    "kind": "criteria",
    "title": "A late TIPS after band ligation",
    "short": "Late TIPS",
    "ticks": false,
    "rows": [
     "Child–Pugh **C 10 to 13**: TIPS within {fact:tips.late.cps-c}",
     "Child–Pugh **B above 7** with active bleeding: TIPS within {fact:tips.late.cps-b}"
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "key": [
    "hvpg"
   ],
   "cite": "Baveno VIII 5.32",
   "kicker": "After endoscopy",
   "site": "sin",
   "title": "The 72 hours have passed: is a TIPS still worth doing?",
   "line": "For a patient who met the preemptive criteria and missed the preemptive window of {fact:tips.window.max}, Baveno VIII says a TIPS within {fact:tips.late.cps-c} for Child–Pugh C 10 to 13, "
     + "or within {fact:tips.late.cps-b} for Child–Pugh B above 7 with active bleeding, may still provide benefit. It is a weak recommendation on limited evidence.",
   "notes": "This statement is new in Baveno VIII (level of evidence 4, weak recommendation, 88% agreement). It does not move the preferred window: Baveno VIII "
     + "still asks for the TIPS as early as possible, ideally {fact:tips.within-24-hours}. It covers the bedside case where the patient met the criteria and the stent "
     + "could not be placed in time, as when an admission falls on a weekend. The patient is the same man as in the algorithm above, after band ligation and "
     + "before any stent. These are outer limits: the earlier the better. The other statements still apply: a raised bilirubin, a high MELD score, ACLF, overt "
     + "encephalopathy or severe alcohol-associated hepatitis are not absolute contraindications. Sources: Baveno VIII 5.31 to 5.33.",
   "ask": [
    "He came in on Friday and interventional radiology can place the TIPS on Monday. Is that too late?",
    "Not necessarily. After the 72-hour window, a TIPS within {fact:tips.late.cps-c} may still help in Child–Pugh C 10 to 13, and within " +
      "{fact:tips.late.cps-b} in Child–Pugh B above 7 with active bleeding (Baveno VIII 5.32, a weak recommendation)."
   ]
  },
  {
   "id": "controlled",
   "preset": "cirr-decomp",
   "params": {
    "drugs": {
     "octreotide": true
    },
    "respiration": false
   },
   "action": [
    {
     "kind": "hemorrhage",
     "mL": 1200
    },
    {
     "kind": "band"
    }
   ],
   "days": 2,
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed"
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb",
    "hr"
   ],
   "key": [
    "map"
   ],
   "vignette": "In another patient, a 61-year-old woman with alcohol-associated cirrhosis, Child–Pugh B 8, band ligation two days ago controlled a variceal bleed. There was no active bleeding at endoscopy, so no preemptive TIPS.",
   "kicker": "Failure",
   "site": "sin",
   "title": "In a second patient, band ligation controls the bleed",
   "line": "Band ligation stopped the bleeding. Her heart rate is {hr}; after hemodilution, her hemoglobin is {hb}. Rebleeding {fact:rebleeding.within-5-days} counts as treatment failure.",
   "notes": "The first days after a variceal bleed carry the highest risk of rebleeding. Octreotide is continued for {fact:bleed.vasoactive.days} and ceftriaxone for {fact:ceftriaxone.upto-5-days} (AASLD 2024), "
     + "and an NSBB is started when octreotide is stopped. Iron replacement is considered before discharge for anemia from blood loss. EVL is repeated {fact:bleed.evl.interval} "
     + "until the varices are eradicated. The strip over the pressures is a schematic rhythm timed to the model's heartbeat, not a modeled ECG. Sources: "
     + "Baveno VIII 5.27; AASLD 2024.",
   "ask": [
    "Why is rebleeding on day 3 not counted as a new bleed?",
    "Baveno VIII defines treatment failure as uncontrolled bleeding or rebleeding {fact:rebleeding.within-5-days} of the index bleed."
   ]
  },
  {
   "id": "rebleed",
   "action": {
    "kind": "rupture",
    "tear": 0.6
   },
   "cam": "bleed",
   "labels": [
    "VAR"
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Bleeding varix"
   },
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the rebleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb",
    "hr"
   ],
   "key": [
    "map"
   ],
   "delta": "controlled",
   "kicker": "Failure",
   "site": "sin",
   "title": "Day 3: hematemesis again",
   "line": "On day 3 she has hematemesis again, on octreotide and with the bands in place. Within minutes the heart rate climbs to {hr} and the blood pressure falls to {map}.",
   "notes": "Rebleeding {fact:rebleeding.within-5-days} of the index bleed means the initial treatment has failed. She now has less physiologic reserve than at the first bleed. "
     + "Resuscitation restarts at once, and the endoscopist and the ICU team are called. Sources: Baveno VIII 5.16.",
   "ask": [
    "A patient undergoes band ligation on Monday and has hematemesis on Thursday. Is that treatment failure?",
    "Yes: rebleeding {fact:rebleeding.within-5-days} of the index bleed is treatment failure."
   ]
  },
  {
   "id": "failure",
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    },
    {
     "kind": "infuse",
     "fluid": "crystalloid"
    }
   ],
   "cam": "bleed",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the rebleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb",
    "hr"
   ],
   "key": [
    "map"
   ],
   "delta": "controlled",
   "kicker": "Failure",
   "site": "sin",
   "title": "What counts as treatment failure?",
   "line": "Failure means bleeding that drugs and endoscopy do not control, or rebleeding {fact:rebleeding.within-5-days}. Packed red cells and crystalloid are given: heart rate {hr}, blood pressure {map}.",
   "notes": "Failure, Child–Pugh class C and a high MELD score are the main risk factors for death {fact:interval.within-6-weeks}. Give enough volume to maintain organ perfusion "
     + "and transfuse to a hemoglobin of {fact:hb.transfuse.target}, because extra volume raises the portal pressure. Repeat banding is omitted from this illustration so "
     + "that the ongoing bleeding can be shown. Sources: Baveno VIII 5.16, 5.17.",
   "ask": [
    "Name two ways acute variceal bleeding counts as treatment failure.",
    "Bleeding that stays uncontrolled despite drugs and endoscopy, or rebleeding {fact:rebleeding.within-5-days}."
   ]
  },
  {
   "id": "path2",
   "cam": "bleed",
   "labels": [
    "VAR"
   ],
   "tool": {
    "kind": "path",
    "of": "bleed",
    "short": "Bleed path",
    "patient": {
     "src": "ov",
     "cp": 8,
     "active": false,
     "ctrl": false,
     "fit": true,
     "hvpg": null
    }
   },
   "kicker": "Failure",
   "site": "sin",
   "title": "Her rebleed: where does the algorithm turn?",
   "line": "She rebled on day 3 despite octreotide and band ligation, and the bleeding is not controlled. The algorithm leads to a covered esophageal stent as a bridge, then a TIPS.",
   "notes": "The same algorithm, applied to the second patient. Once banding and the drugs have failed to control an esophageal variceal bleed, the preemptive TIPS "
     + "criteria no longer apply. The stent is a dedicated covered self-expanding metal stent, preferred over balloon tamponade as a bridge to TIPS or liver "
     + "transplantation, and the TIPS is a salvage TIPS. In the United States these stents are not FDA approved, so balloon tamponade is the usual bridge, "
     + "according to AASLD 2024. Salvage TIPS should be considered in every patient with refractory bleeding, whatever the age, Child–Pugh class or MELD "
     + "score, case by case. The next slides show the bridge and the salvage TIPS. Sources: Baveno VIII 5.35 to 5.37; AASLD 2024 statement 34.",
   "ask": [
    "Where does the algorithm send bleeding that band ligation does not control?",
    "To a dedicated covered esophageal stent, preferred over balloon tamponade, as a bridge, and then to a TIPS: salvage for bleeding that is uncontrolled " +
     "or returns {fact:interval.within-5-days} (5.16, 5.35, 5.36); a rescue TIPS is for a later rebleed despite carvedilol and EVL (4.13)."
   ]
  },
  {
   "id": "bridge",
   "params": {
    "balloonGas": true
   },
   "action": [
    {
     "kind": "infuse",
     "fluid": "prbc"
    }
   ],
   "cam": [
    695,
    70,
    905,
    340
   ],
   "labels": [
    "VAR"
   ],
   "mark": {
    "edges": [
     "C1a",
     "C1b"
    ],
    "label": "Balloon tamponade (fallback)",
    "kind": "treat"
   },
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the rebleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "map",
    "hb"
   ],
   "key": [
    "map"
   ],
   "delta": "controlled",
   "kicker": "The bridge",
   "site": "sin",
   "title": "What bridges to a TIPS?",
   "line": "A covered esophageal stent is the preferred bridge to a TIPS (Baveno VIII 5.35); balloon tamponade is the fallback when the stent is unavailable or "
     + "unsuitable. In this patient the gastric balloon is inflated first, against the cardia, and the bleeding stops. Blood pressure recovers to {map}.",
   "notes": "The stent can bridge to a TIPS or to a transplant. AASLD 2024 notes that a stent can stay in place for up to a week and a balloon for 24 hours at "
     + "most, and that specialized esophageal stents were not FDA approved in the United States, so many US centers have only balloon tamponade. Intubate "
     + "before the tube or the stent is placed. The tube has a gastric and an esophageal balloon. The tube is put under traction so the gastric balloon "
     + "compresses the cardia; the esophageal balloon is inflated only if bleeding continues. Sources: Baveno VIII 5.35; AASLD 2024 statement 34.",
   "ask": [
    "Why is balloon tamponade or a stent a bridge and not a definitive treatment?",
    "It compresses the varix but leaves the portal pressure unchanged, so bleeding recurs after removal."
   ],
   "procedure": "tamponade",
   "lineAhead": "The gastric balloon will be inflated first, against the cardia, to stop the bleeding, and the blood pressure will recover. A covered stent is the preferred bridge."
  },
  {
   "id": "rescue",
   "params": {
    "balloonGas": false,
    "balloonEso": false,
    "tips": {
     "on": true
    }
   },
   "action": [
    {
     "kind": "stopBleed"
    }
   ],
   "cam": "liver",
   "tool": {
    "kind": "profile",
    "from": "bridge",
    "fromLabel": "Before TIPS"
   },
   "data": "tiles",
   "tiles": [
    "map",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "delta": true,
   "cite": "Baveno VIII 5.36, 5.37",
   "kicker": "Salvage TIPS",
   "site": "sin",
   "title": "What does a salvage TIPS change?",
   "line": "A covered TIPS lowers the PSG to {ppg}, {fact:psg.target|pill}, and the bleeding stops. Liver blood flow holds at {liver} of normal, now mostly hepatic arterial.",
   "notes": "Baveno VIII recommends a salvage TIPS when bleeding cannot be controlled despite drugs and endoscopy, and counts a rebleed {fact:interval.within-5-days} as the same "
     + "treatment failure, so the TIPS for the day-3 rebleed here is a salvage TIPS. A rescue TIPS is the later one, for a rebleed despite carvedilol and "
     + "banding; AASLD 2024 uses the word for an early rebleed as well, a usage these notes do not follow. The covered stent creates a channel from the portal "
     + "vein to a hepatic vein, so most portal flow bypasses the liver, and the balloon can be removed. Baveno VIII advises that a salvage TIPS be considered "
     + "in every patient with refractory variceal bleeding, whatever the age, Child–Pugh class or MELD score, decided case by case; transplant candidacy is "
     + "assessed at once. Hepatic encephalopathy is the main risk afterward, and many centers give lactulose or rifaximin from the start. Sources: Baveno VIII 4.13, 5.16, 5.36, 5.37; AASLD 2024 statement 35.",
   "ask": [
    "What does a salvage TIPS change that a stent or balloon tamponade does not?",
    "It lowers the portal pressure that feeds the varix, so hemostasis is durable."
   ]
  },
  {
   "id": "relation",
   "preset": "cirr-decomp",
   "cam": "portal",
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "curve",
    "x": "bv",
    "lines": [
     "pv",
     "map"
    ],
    "points": [
     {
      "action": {
       "kind": "hemorrhage",
       "mL": 1500
      }
     },
     {
      "action": {
       "kind": "hemorrhage",
       "mL": 1000
      }
     },
     {
      "action": {
       "kind": "hemorrhage",
       "mL": 500
      }
     },
     {
      "action": []
     },
     {
      "action": [
       {
        "kind": "infuse",
        "fluid": "prbc"
       }
      ]
     },
     {
      "action": [
       {
        "kind": "infuse",
        "fluid": "prbc"
       },
       {
        "kind": "infuse",
        "fluid": "prbc"
       }
      ]
     },
     {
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
       }
      ]
     }
    ]
   },
   "kicker": "Summary",
   "title": "What does more volume do to the portal pressure?",
   "line": "Blood loss lowers the portal pressure with the blood pressure. Three units beyond the prebleed volume raise the portal pressure 14% but the blood pressure only 6%.",
   "notes": "The ring is the patient before the bleed. To the left, blood is removed; to the right, units of packed red cells are given to an already euvolemic "
     + "circulation. The lower portal pressure is part of why bleeding slows, and every extra unit raises it again. Overtransfusion therefore adds little "
     + "blood pressure while it raises the portal pressure and the risk of rebleeding. That is the case for a restrictive target: transfuse at a hemoglobin of 7 "
     + "g/dL and aim for 7 to 8, as Baveno VIII advises; AASLD 2024 gives a target of about 7. Baveno VIII also notes that plasma given to correct coagulation "
     + "tests adds volume of its own and can raise the portal pressure. The hemoglobin is not on the axis because it lags: it falls only with hemodilution, "
     + "hours after the blood is lost. Sources: Baveno VIII 5.4, 5.23; AASLD 2024 statement 28.",
   "ask": [
    "His blood pressure is back to normal after two units, and his hemoglobin is 7.5 g/dL. Do you give a third unit?",
    "No. He is at target; more volume raises the portal pressure and the risk of rebleeding for a smaller gain in blood pressure."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hr",
    "map",
    "hb",
    "hbTo",
    "pv",
    "ppg"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Step",
   "of": [
    {
     "id": "before",
     "kicker": "Baseline",
     "title": "Before the bleed"
    },
    {
     "id": "tear",
     "kicker": "The bleed",
     "title": "Variceal rupture"
    },
    {
     "id": "minutes",
     "kicker": "The bleed",
     "title": "Shock, minutes later"
    },
    {
     "id": "oct",
     "kicker": "Drug and volume",
     "title": "Octreotide, first unit"
    },
    {
     "id": "blood",
     "kicker": "Volume",
     "title": "Second unit"
    },
    {
     "id": "band",
     "kicker": "Endoscopy",
     "title": "Band ligation"
    },
    {
     "id": "tips",
     "kicker": "Shunt",
     "title": "Preemptive TIPS"
    },
    {
     "id": "rebleed",
     "kicker": "Second patient, day 3",
     "title": "The rebleed"
    },
    {
     "id": "rescue",
     "kicker": "Second patient",
     "title": "Salvage TIPS"
    }
   ],
   "kicker": "Summary",
   "title": "Vital signs and portal pressure through the bleed",
   "line": "Heart rate and blood pressure track volume; hemoglobin lags. Portal pressure falls with the bleed and again with a TIPS. In the second patient the day-3 rebleed is treatment failure.",
   "notes": "The order of care: airway, volume with octreotide and an antibiotic, restrictive transfusion, endoscopy with band ligation {fact:endoscopy.within-12-hours}, and a "
     + "preemptive TIPS for the highest risk. Because the portal pressure rises as volume is restored, the aim is hemodynamic stability, not volume expansion. "
     + "After treatment failure, bridge with a covered stent or balloon tamponade and consider a salvage TIPS in every patient, whatever the age, Child–Pugh "
     + "class or MELD score, case by case. Assess transplant candidacy at once. Sources: Baveno VIII 5.37.",
   "ask": [
    "Put these in order: band ligation, octreotide, transfusion at {fact:hemoglobin.transfusionat-7-gdl}, ceftriaxone.",
    "Octreotide and ceftriaxone at once, transfusion as needed, band ligation {fact:endoscopy.within-12-hours}."
   ]
  }
 ],
 "topic": "complications",
 "short": "Acute variceal bleeding",
 "head": "Variceal bleed"
};
export const VARICEAL_BLEED: CopiedDeck = expandFactsIn(VARICEAL_BLEED_DATA);
