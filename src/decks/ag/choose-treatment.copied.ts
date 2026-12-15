// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const CHOOSE_TREATMENT_DATA: CopiedDeck = {
 "id": "choose-treatment",
 "level": "advanced",
 "title": "Choose the treatment",
 "minutes": 12,
 "summary": "Five cases, one section each: a variceal bleed, refractory ascites, PVT in cirrhosis, recent PVT without cirrhosis and Budd–Chiari syndrome, each with "
   + "the choice the guidelines make and why.",
 "objectives": [
  "Decide whether a patient meets the criteria for a preemptive TIPS after a variceal bleed",
  "Choose the treatment for recurrent or refractory ascites",
  "Decide which portal vein thrombosis needs treatment, and plan the steps in Budd–Chiari syndrome"
 ],
 "checks": [
  [
   "Child–Pugh B 8, variceal bleeding controlled by banding, no active bleeding at endoscopy. Preemptive TIPS?",
   "No. Child–Pugh B qualifies only with active bleeding at endoscopy (or an HVPG {fact:tips.preemptive.hvpg}). She receives carvedilol and repeat banding."
  ],
  [
   "A surveillance ultrasound in Child–Pugh A cirrhosis finds new thrombus occluding {fact:share.gt-50-pct} of the main portal vein. Anticoagulate?",
   "Yes, once tumor invasion is excluded (Baveno VIII 9.19). Variceal prophylaxis proceeds alongside and must not delay it."
  ],
  [
   "How long is anticoagulation continued after recent PVT without cirrhosis?",
   "{fact:interval.ge-6-months}, and longer when a permanent prothrombotic risk factor is found."
  ],
  [
   "In Budd–Chiari syndrome, what follows anticoagulation when the ascites does not respond?",
   "Angioplasty of a short-segment stenosis if present, then TIPS (often a DIPS directly to the IVC), then liver transplant."
  ]
 ],
 "sections": [
  [
   "Bleeding",
   [
    "Bleeding"
   ]
  ],
  [
   "Ascites",
   [
    "Ascites"
   ]
  ],
  [
   "Thrombosis",
   [
    "Thrombosis"
   ]
  ],
  [
   "Outflow",
   [
    "Outflow"
   ]
  ]
 ],
 "topic": "more",
 "short": "Choose the treatment",
 "head": "Choose treatment",
 "slides": [
  {
   "id": "a1",
   "preset": "cirr-decomp",
   "action": {
    "kind": "band"
   },
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "vignette": "A 61-year-old woman with alcohol-associated cirrhosis (Child–Pugh B 8) and mild ascites bled yesterday; EVL controlled it.",
   "caseQ": "Does she meet the criteria for a preemptive TIPS?",
   "tool": {
    "kind": "criteria",
    "title": "Preemptive TIPS",
    "lead": "Any one of these is enough.",
    "rule": "Baveno VIII 5.31",
    "rows": [
     {
      "text": "Child–Pugh C",
      "cut": "C 10–13",
      "note": "not C"
     },
     {
      "text": "Child–Pugh B, active bleeding at endoscopy",
      "cut": "B 8–9",
      "note": "B 8, not bleeding",
      "met": false,
      "lit": true
     },
     {
      "text": "HVPG, where measured",
      "cut": "{fact:tips.preemptive.hvpg}",
      "note": "not given"
     }
    ]
   },
   "tiles": [
    "ppg",
    "hr"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Bleeding",
   "site": "sin",
   "title": "Controlled variceal bleed in Child–Pugh B cirrhosis",
   "line": "Child–Pugh B 8 without active bleeding at endoscopy does not meet the criteria. She starts carvedilol, which lowers the PPG to {ppg}, with banding {fact:bleed.evl.interval} until eradication.",
   "notes": "A preemptive TIPS, placed within {fact:tips.window.max} and ideally within 24, lowers rebleeding and death only in the highest-risk patients. The severity of liver "
     + "disease and whether bleeding was active at endoscopy identify the patients at high risk of treatment failure despite initial hemostasis; the third "
     + "criterion is a high hepatic venous pressure gradient (HVPG), the wedged minus the free hepatic venous pressure. All other patients receive secondary "
     + "prophylaxis, in which carvedilol is the preferred nonselective beta-blocker. TIPS follows if she rebleeds despite both. The {talk:next-bleed} talk "
     + "follows this plan step by step. Both options lower the directly measured portal pressure gradient (PPG), TIPS much more, at the cost of hepatic portal "
     + "perfusion. Sources: Baveno VIII 4.8, 5.31.",
   "ask": [
    "Name the three criteria for a preemptive TIPS.",
    "Child–Pugh C 10 to 13; Child–Pugh B >7 with active bleeding at endoscopy; an HVPG {fact:tips.preemptive.hvpg}."
   ]
  },
  {
   "id": "a2",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5
   },
   "relax": 200,
   "days": 28,
   "ramp": {
    "tips.on": [
     0,
     1
    ]
   },
   "lapse": {
    "seconds": 7,
    "from": "Before TIPS",
    "to": "Four weeks later"
   },
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "liver"
    ],
    "keepTiles": true,
    "title": "Ascites and liver blood flow over four weeks"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "liver"
   ],
   "key": [
    "asc"
   ],
   "vignette": "A 57-year-old man with MASH cirrhosis needs a 5 L paracentesis every two weeks despite full-dose diuretics. His bilirubin is 1.8 mg/dL and he has no hepatic encephalopathy.",
   "caseQ": "What treatment controls his recurrent ascites?",
   "kicker": "Ascites",
   "site": "sin",
   "title": "Ascites that returns despite full-dose diuretics",
   "line": "He has no hepatic encephalopathy and a bilirubin of 1.8 mg/dL, so he is a TIPS candidate and has a covered TIPS. Over four weeks the ascites falls to {asc}; liver blood flow is {liver} of normal.",
   "caveat": "The fall in ascites shown is the TIPS alone, with his diuretics off; in practice his diuretics continue at first.",
   "notes": "Refractory ascites recurs {fact:recurs.within-4-weeks} despite maximum diuretic doses and dietary sodium restriction, or diuretics cannot be tolerated. Large-volume "
     + "paracentesis (LVP) with albumin, {fact:albumin.lvp.dose} per liter of ascites removed, treats it but must be repeated, because the fluid comes from the sinusoids and "
     + "only a lower sinusoidal pressure stops it at its source. Baveno VIII: patients with recurrent or refractory ascites should be considered for a TIPS, "
     + "discussed together with liver transplant. The stent may be dilated to the smallest diameter that controls the ascites, to lower the risk of hepatic "
     + "encephalopathy and heart failure. Prior hepatic encephalopathy, an elevated bilirubin, heart failure or pulmonary hypertension weigh against TIPS. "
     + "Sources: Baveno VIII 6.3 to 6.5.",
   "ask": [
    "What lowers the risk of encephalopathy after a TIPS for ascites?",
    "The smallest stent diameter that controls the ascites (6.5), and rifaximin, which Baveno VIII says to consider before every elective TIPS (6.16, strong). Prior hepatic encephalopathy is reviewed first, but it does not by itself rule out TIPS (6.14, 6.15)."
   ]
  },
  {
   "id": "a2-fluid",
   "cam": "liver",
   "tool": {
    "kind": "fluid",
    "window": true
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "liver"
   ],
   "key": [
    "asc"
   ],
   "kicker": "Ascites",
   "site": "sin",
   "title": "Lymph formation against lymphatic drainage",
   "line": "With sinusoidal pressure lower, hepatic lymph formation falls below lymphatic drainage capacity. Almost no lymph leaks into the peritoneal cavity, so ascites stops accumulating.",
   "notes": "The same man, four weeks after the TIPS. Hepatic lymph formation is accounted for by lymphatic drainage plus the net leak into the peritoneal cavity. "
     + "Repeat LVP is no longer needed.",
   "ask": [
    "Why does ascites stop reaccumulating after a TIPS?",
    "It lowers sinusoidal pressure, so hepatic lymph formation falls below lymphatic drainage capacity."
   ]
  },
  {
   "id": "a3",
   "preset": "csph",
   "params": {
    "drugs": {
     "carvedilol": true
    },
    "thrombus": {
     "PV_TRUNK": 0.6
    },
    "anticoag": true
   },
   "days": 180,
   "lapse": {
    "seconds": 8,
    "from": "Anticoagulation started",
    "to": "6 months later"
   },
   "cam": "portal",
   "labels": [
    "CONF",
    "SMV"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "ppg",
     "pvFlow"
    ],
    "keepTiles": true,
    "title": "PPG and portal flow over six months"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "pvFlow"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 62-year-old man with MASH cirrhosis (CSPH, Child–Pugh A 6) on carvedilol has new bland thrombus occluding {fact:share.gt-50-pct} of the main portal vein on routine ultrasound. No abdominal pain.",
   "caseQ": "Does this thrombus need treatment?",
   "kicker": "Thrombosis",
   "site": "pre",
   "title": "New portal vein thrombosis (PVT) in cirrhosis",
   "line": "Anticoagulate recent thrombosis occluding {fact:share.gt-50-pct} of the main portal vein for {fact:interval.ge-6-months}. He is anticoagulated, and the vein recanalizes: portal flow now {pvFlow}, PPG {ppg}.",
   "notes": "Portal vein thrombosis (PVT) is far more common in cirrhosis than without it; Baveno VIII advises looking for it at each 6-month surveillance "
     + "ultrasound for hepatocellular carcinoma (HCC). Contrast-enhanced imaging first excludes tumor invasion, which enhances in the arterial phase and "
     + "expands the vein. Anticoagulation should also be considered for symptomatic PVT and for non-tumoral PVT with HCC, and it is recommended in any "
     + "potential transplant candidate with PVT. Started early, anticoagulation achieves recanalization far more often than no treatment. Low-molecular-weight "
     + "heparin, a vitamin K antagonist or a direct oral anticoagulant (DOAC) may be used; a DOAC is safe in Child–Pugh A, used with caution in B and not in "
     + "C. Banding can be done without stopping heparin or a vitamin K antagonist. Anticoagulation is continued until transplant in a candidate, and long-term "
     + "use is considered whether or not the vein recanalizes. In this patient the thrombus raised the PPG well above an HVPG that barely changed, because it "
     + "lies upstream of the sinusoids. On anticoagulation the vein recanalizes, and in patients the recanalization is complete in only about half. Sources: "
     + "Baveno VIII 8.11, 9.16 to 9.20, 9.23, 9.24.",
   "ask": [
    "Which PVT in cirrhosis is anticoagulated?",
    "Any PVT in a transplant candidate; otherwise recent PVT that is complete or occludes {fact:share.gt-50-pct} of the main portal vein, symptomatic PVT, or non-tumoral PVT with HCC."
   ]
  },
  {
   "id": "a3-lumen",
   "cam": "portal",
   "labels": [
    "CONF",
    "SMV"
   ],
   "tool": {
    "kind": "lumen",
    "was": "a3"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "pvFlow",
    "clot"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Thrombosis",
   "site": "pre",
   "title": "Six months later, the portal vein in cross-section",
   "line": "The thrombus that occluded {fact:share.gt-50-pct} of the lumen has partly recanalized: {clot} of the lumen is still occluded. " +
    "Anticoagulation continues after recanalization while the prothrombotic cause persists, with follow-up imaging to decide the rest.",
   "notes": "The same man, six months after anticoagulation started.",
   "ask": [
    "After six months of anticoagulation the vein has recanalized. Should anticoagulation be stopped?",
    "Not on that basis alone. Continue for {fact:interval.ge-6-months}, and consider long-term use whether or not the vein recanalizes (Baveno VIII 9.20)."
   ]
  },
  {
   "id": "a4",
   "preset": "pvt-acute",
   "params": {
    "anticoag": true
   },
   "days": 180,
   "lapse": {
    "seconds": 8,
    "from": "Anticoagulation started",
    "to": "6 months later"
   },
   "cam": "portal",
   "labels": [
    "CONF",
    "SMV"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "ppg",
     "pvFlow"
    ],
    "keepTiles": true,
    "title": "PPG and portal flow over six months"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "pvFlow"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 39-year-old woman with homozygous factor V Leiden who takes an oral contraceptive pill (OCP) has had 4 days of constant periumbilical pain. CT shows "
     + "acute portal vein thrombosis. She has no liver disease.",
   "caseQ": "How should she be treated?",
   "kicker": "Thrombosis",
   "site": "pre",
   "title": "Acute portal vein thrombosis without liver disease",
   "line": "Start therapeutic-dose anticoagulation at diagnosis; the earlier, the more likely the vein recanalizes. A transient risk factor means {fact:interval.ge-6-months}, but her homozygous factor V Leiden is permanent, so it continues long term. Portal flow is now {pvFlow}, the PPG {ppg}.",
   "notes": "Recent PVT without cirrhosis threatens the bowel, through extension into the mesenteric veins, and hepatic portal perfusion. The OCP is stopped. "
     + "Baveno VIII advises a workup for permanent and reversible risk factors, because several often coexist. Recent PVT rarely resolves spontaneously, so "
     + "anticoagulation starts at diagnosis and continues for {fact:interval.ge-6-months}. When the thrombus extends to the superior mesenteric vein (SMV), the bowel is "
     + "assessed for ischemia; endovascular treatment is considered, in experienced centers, only if ischemia persists or worsens after {fact:interval.range-24-to-48-hours} of "
     + "anticoagulation. Neither thrombolysis nor TIPS is first-line. The long-term dose stays therapeutic; the Baveno VIII algorithm for her follows. On "
     + "anticoagulation the thrombus recanalizes steadily in this example, and at six months part of the lumen is still occluded; in patients the vein "
     + "recanalizes in only some. Sources: Baveno VIII 9.5 to 9.10, 9.14, Fig. 5.",
   "ask": [
    "How long is anticoagulation given after recent PVT?",
    "{fact:interval.ge-6-months} (Baveno VIII 9.8), and long term when a permanent major risk factor is found (9.10)."
   ]
  },
  {
   "id": "a4-lumen",
   "cam": "portal",
   "labels": [
    "CONF",
    "SMV"
   ],
   "tool": {
    "kind": "lumen"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "pvFlow",
    "clot"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Thrombosis",
   "site": "pre",
   "title": "Six months later, the lumen in cross-section",
   "line": "The acute thrombus has partly recanalized: {clot} of the lumen is still occluded. " +
    "With anticoagulation, complete recanalization is reached in about half of patients.",
   "notes": "The same woman, six months after anticoagulation started. In a meta-analysis, anticoagulation gave complete recanalization in 53% against 33% without "
     + "it (Loffredo, Gastroenterology 2017). Sources: PMID 28479379.",
   "ask": [
    "Why is recanalization more frequent when anticoagulation is started early?",
    "Recent PVT rarely resolves spontaneously, and recanalization is more frequent the earlier anticoagulation is started (Baveno VIII 9.6)."
   ]
  },
  {
   "id": "a4-grid",
   "cam": "portal",
   "labels": [
    "CONF",
    "SMV"
   ],
   "tool": {
    "kind": "path",
    "of": "pvtgrid",
    "short": "Long-term grid",
    "patient": {
     "r": "yes",
     "c": "maj"
    }
   },
   "kicker": "Thrombosis",
   "site": "pre",
   "title": "Her risk factors on the Baveno VIII grid",
   "line": "OCP use was a reversible risk factor, but homozygous factor V Leiden is a permanent major one. In that column the answer is long-term therapeutic-dose anticoagulation.",
   "notes": "For PVT without cirrhosis, two questions place the patient in one cell: was the thrombosis provoked, by a reversible risk factor in the last 3 months, "
     + "and is there a permanent risk factor, and if so is it major? Permanent major factors include a homozygous or combined thrombophilia and a "
     + "myeloproliferative neoplasm, for which long-term anticoagulation is a strong recommendation. Isolated heterozygous factor V Leiden is a permanent "
     + "factor that is not major; with the trigger removed, a lower-dose DOAC can be considered, a weak recommendation. She falls in the cell that calls for "
     + "long-term anticoagulation. Sources: Baveno VIII Fig. 5, 9.5, 9.10a, 9.10b, supplement Table S4.",
   "ask": [
    "The same woman had isolated heterozygous factor V Leiden instead. What does Baveno VIII Fig. 5 offer?",
    "A permanent factor that is not major, with the OCP stopped: a lower-dose DOAC can be considered for the long term (weak recommendation)."
   ]
  },
  {
   "id": "a5",
   "preset": "budd-chiari",
   "params": {
    "dips": {
     "on": true
    }
   },
   "days": 60,
   "lapse": {
    "seconds": 8,
    "from": "DIPS placed",
    "to": "2 months later"
   },
   "cam": "dips",
   "labels": [
    "RHV",
    "IVCS",
    "RA"
   ],
   "mark": {
    "edges": [
     "DIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "ppg",
     "asc"
    ],
    "keepTiles": true,
    "title": "PSG and ascites over two months"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "vignette": "A 35-year-old woman with polycythemia vera and Budd–Chiari syndrome for 2 months has tense ascites despite anticoagulation and diuretics; venography showed no short-segment stenosis.",
   "caseQ": "What treatment comes next?",
   "kicker": "Outflow",
   "site": "post",
   "title": "Budd–Chiari syndrome with ascites despite medical treatment",
   "line": "With the hepatic veins thrombosed, the shunt runs from the portal vein directly to the IVC. Two months later, the portosystemic gradient (PSG) is {ppg} and the ascites {asc}.",
   "notes": "Treatment of Budd–Chiari syndrome is stepwise: anticoagulation for everyone, started as soon as possible and continued long term, including after a "
     + "transplant; angioplasty or stenting of a suitable stenosis, which is actively sought; a TIPS when medical treatment is not enough and recanalization "
     + "is not possible or has failed; and liver transplant. A standard TIPS has no hepatic vein to start from, so the stent runs through the caudate lobe "
     + "into the inferior vena cava (IVC): a direct intrahepatic portosystemic shunt, DIPS. The model leaves the anticoagulant off here, so the change is due "
     + "to the shunt alone. Sources: Baveno VIII 8.31 to 8.34.",
   "ask": [
    "Why is a DIPS often needed in Budd–Chiari syndrome?",
    "The hepatic veins are thrombosed, so a standard TIPS has no vein to drain into; the DIPS drains directly into the IVC."
   ]
  },
  {
   "id": "menu",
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
   "kicker": "Summary",
   "site": "sin",
   "title": "Each treatment against the portal blood it sends around the liver",
   "line": "From {ppg}, the drugs lower the PPG a little and liver blood flow with it, carvedilol at least as much as propranolol. " +
    "A TIPS or shunt lowers the PPG further and diverts the most portal blood.",
   "notes": "Each dot shows this patient's calculated state after one treatment, and the ring shows his current state. Carvedilol lowers the gradient at least as "
     + "much as propranolol, because it also lowers intrahepatic resistance. In the one randomized comparison (Hobolth 2012) the difference was not "
     + "statistically significant, while a pooled analysis of five trials (Sinagra 2014) favors carvedilol. Beta-blockers work by cutting splanchnic inflow, "
     + "so the liver receives less portal blood too. The shunts are therefore reserved for patients whom drugs and banding cannot control. The horizontal axis "
     + "shows the share of portal blood diverted around the liver.",
   "ask": [
    "Why is carvedilol the first choice among the drugs here?",
    "Among the drugs it lowers the PPG at least as much as propranolol, as it also lowers intrahepatic resistance."
   ]
  },
  {
   "id": "relation",
   "cam": "fit",
   "visual": "plane",
   "plane": "hvpg-ppg",
   "of": [
    {
     "id": "a1",
     "from": {
      "preset": "cirr-decomp"
     },
     "name": "Carvedilol and bands",
     "short": "Carvedilol"
    },
    {
     "id": "a2",
     "from": {
      "preset": "cirr-decomp",
      "params": {
       "diuretics": false,
       "albumin": 2.5
      },
      "relax": 200
     },
     "name": "TIPS"
    },
    {
     "id": "a3",
     "from": {
      "preset": "csph",
      "params": {
       "drugs": {
        "carvedilol": true
       },
       "thrombus": {
        "PV_TRUNK": 0.6
       }
      }
     },
     "name": "Anticoagulation, cirrhosis",
     "short": "Anticoag., cirrhosis"
    },
    {
     "id": "a4",
     "from": {
      "preset": "pvt-acute"
     },
     "name": "Anticoagulation",
     "short": "Anticoag."
    },
    {
     "id": "a5",
     "from": {
      "preset": "budd-chiari"
     },
     "name": "DIPS"
    }
   ],
   "question": "Which treatments lower the PPG but not the HVPG?",
   "kicker": "Summary",
   "title": "What each treatment does to the two gradients",
   "line": "Each ring is one of the five cases before treatment and each dot the same case after. Carvedilol lowers both gradients, and anticoagulation the PPG "
     + "alone. After a TIPS or a DIPS the HVPG is not read, and in Budd–Chiari syndrome it cannot be, so those have no dot.",
   "notes": "The HVPG runs across and the PPG up, against the cut-offs used throughout (HVPG 5 and 10, PPG {fact:gradient.gt-5-mmhg}). The HVPG 10 line marks clinically significant "
     + "portal hypertension (CSPH: an HVPG of {fact:hvpg.ormore-10-mmhg} or more), and an HVPG to its right is CSPH, whatever the PPG. The two patients with cirrhosis start from "
     + "their own rings, the man with tense ascites slightly higher. Carvedilol lowers inflow and, modestly, intrahepatic resistance, so the fall is small; the TIPS creates a channel that bypasses "
     + "the sinusoids, so its fall is much larger. The two patients with PVT and the patient with Budd–Chiari syndrome start with a high PPG for their HVPG; "
     + "in cirrhosis the thrombus adds to a sinusoidal HVPG, so the HVPG alone would miss the pressure it adds. In Budd–Chiari syndrome the hepatic veins "
     + "cannot be wedged, so she has no point on this plane. After a TIPS the gradient read is the portosystemic gradient (PSG) across the stent, not the "
     + "HVPG, so the TIPS patient has his ring and no dot. Sources: Baveno VIII 6.3, 9.19; AASLD 2024 Table 1.",
   "ask": [
    "A patient with PVT starts anticoagulation. Which gradient shows whether it worked?",
    "The PPG. The HVPG is normal before and after, because the thrombus lies upstream of the sinusoids."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "ppg",
    "asc",
    "liver"
   ],
   "asc": false,
   "note": "Choice",
   "rowHead": "Case",
   "focusRow": "a4",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "note": "None",
     "ref": true
    },
    {
     "id": "a1",
     "at": {
      "preset": "cirr-decomp"
     },
     "kicker": "Bleeding",
     "title": "Variceal bleed, Child–Pugh B 8",
     "note": "Carvedilol and banding"
    },
    {
     "id": "a2",
     "at": {
      "preset": "cirr-decomp",
      "params": {
       "diuretics": false,
       "albumin": 2.5
      },
      "relax": 200
     },
     "kicker": "Ascites",
     "title": "Refractory ascites",
     "note": "TIPS"
    },
    {
     "id": "a3",
     "at": {
      "preset": "csph",
      "params": {
       "drugs": {
        "carvedilol": true
       },
       "thrombus": {
        "PV_TRUNK": 0.6
       }
      }
     },
     "kicker": "Thrombosis",
     "title": "PVT, cirrhosis",
     "note": "Anticoagulation"
    },
    {
     "id": "a4",
     "at": {
      "preset": "pvt-acute"
     },
     "kicker": "Thrombosis",
     "title": "PVT, no cirrhosis",
     "note": "Anticoagulation"
    },
    {
     "id": "a5",
     "at": {
      "preset": "budd-chiari"
     },
     "kicker": "Outflow",
     "title": "Budd–Chiari syndrome",
     "note": "DIPS"
    }
   ],
   "kicker": "Summary",
   "title": "Match the treatment to where the pressure builds",
   "line": "The choice follows the case: the preemptive TIPS criteria after a bleed, the source of the ascites, where the thrombus raises the pressure, and where a shunt can drain.",
   "notes": "In the table, each row shows the case after the treatment named in its last column. A TIPS cannot drain into a thrombosed hepatic vein; a DIPS reaches "
     + "the IVC instead. Prehepatic thrombosis is treated by recanalizing the vein, with or without cirrhosis.",
   "ask": [
    "Two patients have recent PVT, one with cirrhosis. What is the same, and what differs?",
    "Both are anticoagulated early. In cirrhosis tumor thrombus is excluded first, and variceal prophylaxis proceeds alongside."
   ]
  }
 ]
};
export const CHOOSE_TREATMENT: CopiedDeck = expandFactsIn(CHOOSE_TREATMENT_DATA);
