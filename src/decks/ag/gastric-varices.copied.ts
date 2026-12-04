// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const GASTRIC_VARICES_DATA: CopiedDeck = {
 "id": "gastric-varices",
 "level": "advanced",
 "title": "Gastric varices",
 "minutes": 9,
 "summary": "The Sarin classes, carvedilol before a first bleed, cyanoacrylate, TIPS and balloon-occluded retrograde transvenous obliteration (BRTO) after one, and the varix that follows splenic vein thrombosis.",
 "objectives": [
  "Name the four Sarin classes of gastric varices",
  "Treat fundal varices that have not bled with carvedilol, not glue, shunt obliteration or a TIPS",
  "Recognize left-sided portal hypertension, and why a TIPS is preferred after a fundal bleed"
 ],
 "checks": [
  [
   "Which gastric varices are managed like esophageal varices?",
   "GOV1, which extend along the lesser curvature from the esophagus."
  ],
  [
   "What is the first treatment for fundal varices that have never bled?",
   "A nonselective beta-blocker (NSBB), preferably carvedilol. Cyanoacrylate glue, BRTO or a TIPS is not used to prevent a first bleed; cyanoacrylate is reserved for high-risk varices when an NSBB cannot be taken."
  ],
  [
   "After BRTO the fundal varix shrinks, but the PPG rises and esophageal varices grow. Which lever moved?",
   "The gastrorenal shunt, an outflow for portal blood, was occluded. That flow stays in the portal system, so the portal pressure rises and the esophageal collaterals enlarge."
  ],
  [
   "Fundal varices, a normal liver and splenomegaly: what do you look for, and what treats it?",
   "Splenic vein thrombosis on contrast-enhanced CT. Splenectomy, a splenic vein stent or splenic artery embolization treats it."
  ]
 ],
 "topic": "more",
 "short": "Gastric varices",
 "head": "Gastric varices",
 "slides": [
  {
   "id": "classes",
   "preset": "gastric-varix",
   "cam": "fundus",
   "terms": [
    "gv"
   ],
   "data": "tiles",
   "tool": {
    "kind": "criteria",
    "title": "Sarin classes",
    "ticks": false,
    "lead": "Classified by location.",
    "rule": "Baveno VIII 5.38",
    "rows": [
     "**GOV1**, along the lesser curvature",
     "**GOV2**, toward the fundus",
     {
      "text": "IGV1, isolated in the fundus",
      "note": "Her varix",
      "lit": true
     },
     "**IGV2**, elsewhere in the stomach"
    ]
   },
   "tiles": [
    "gv",
    "varix"
   ],
   "key": [
    "gv"
   ],
   "vignette": "A 58-year-old woman with primary biliary cholangitis (PBC) cirrhosis and mild ascites has a 9 mm fundal varix and no esophageal varices on screening EGD. She has never bled, and she starts carvedilol.",
   "kicker": "Where they lie",
   "site": "sin",
   "title": "The Sarin classification sorts gastric varices into four types",
   "line": "Gastric varices are classified by location and by continuity with esophageal varices. This one, isolated in the fundus (IGV1), measures {gv}; there are no esophageal varices.",
   "notes": "Source: Baveno VIII 5.38; AASLD 40 to 42. AASLD calls a cardiofundal varix high risk at ≥10 mm, with red wale marks, or in Child–Pugh B or C. Her varix is just under that size, but her ascites makes her Child–Pugh B (9, as the bleed algorithm later in this talk says), so she is high risk. That does not change the plan, because she can take an NSBB. The model's endoscope stays in the esophagus, so the fundal varix shows only as its tile. Baveno VIII recommends the Sarin classification for every gastric varix, to report them the same way, judge the bleeding risk and choose the treatment. GOV1 extend along the lesser curvature from the esophagus and are managed like esophageal varices. GOV2 and IGV1 are the cardiofundal varices: they bleed less often than esophageal varices, but when they bleed, treatment failure, rebleeding and death are more common. Gastric varices are more common in prehepatic portal hypertension, above all with splenic vein thrombosis, so finding one calls for contrast-enhanced CT or MRI. Before a first bleed (Baveno VIII 3.21, written for compensated cirrhosis; AASLD 40 to 42, which covers her ascites too): patients with gastric varices have CSPH and benefit from an NSBB, particularly carvedilol. Local therapy (endoscopic cyanoacrylate, EUS-guided therapy or transvenous obliteration) may be considered for high-risk GOV2 or IGV1 varices only when an NSBB cannot be taken, in centers with expertise; there is little evidence for adding it to an NSBB. AASLD recommends neither TIPS nor balloon-occluded retrograde transvenous obliteration (BRTO) to prevent a first bleed. In the model a varix grows with the gradient at once and shrinks only over weeks after the gradient falls; in patients both take longer.",
   "ask": [
    "Which gastric varices behave like esophageal varices?",
    "GOV1, along the lesser curvature."
   ]
  },
  {
   "id": "shunt",
   "lens": "flow",
   "cam": "fundus",
   "terms": [
    "gv",
    "lrv"
   ],
   "mark": {
    "edges": [
     "C5"
    ],
    "label": "Gastrorenal shunt",
    "kind": "note"
   },
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "gv",
    "liver"
   ],
   "key": [
    "gv"
   ],
   "kicker": "Where they lie",
   "site": "sin",
   "title": "Fundal varices drain through a gastrorenal shunt",
   "line": "Most fundal varices drain through a gastrorenal shunt into the [left renal vein](lrv). The shunt diverts portal flow from the cirrhotic liver, whose sinusoidal flow is {liver} of normal.",
   "notes": "Source: AASLD 2024. The short and posterior gastric veins feed these varices, and the spontaneous shunt often runs by way of the left inferior phrenic vein. AASLD notes that gastric varices form and bleed at a lower portal pressure than esophageal varices, and that this system competes with the portal vein for blood. The wide varix has a high wall stress even at a modest gradient. Diverting that flow raises the risk of hepatic encephalopathy (HE). The shunt is the route BRTO uses, later in this talk.",
   "ask": [
    "Into which vein does a gastrorenal shunt drain?",
    "The left renal vein."
   ]
  },
  {
   "id": "bleed",
   "params": {
    "respiration": false,
    "drugs": {
     "carvedilol": true
    }
   },
   "action": {
    "kind": "rupture",
    "site": "GV",
    "tear": 0.4
   },
   "cam": "fundus",
   "mark": {
    "edges": [
     "C2"
    ],
    "label": "Bleeding fundal varix"
   },
   "tool": {
    "kind": "trace",
    "range": "beats",
    "deltaLabel": "before the bleed",
    "bp": true
   },
   "data": "tiles",
   "tiles": [
    "hr",
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": true,
   "kicker": "After a bleed",
   "site": "sin",
   "title": "A fundal varix bleeds",
   "line": "As for any variceal bleed: octreotide or terlipressin, ceftriaxone, restrictive transfusion and, after resuscitation, endoscopy within {fact:endoscopy.within-12-hours} (sooner if unstable). Carvedilol blunts the heart rate ({hr}) as blood pressure falls to {map}. Hold the NSBB during the bleed and in hypotension.",
   "notes": "Source: Baveno VIII 5.30, 5.39; AASLD 43, 44. She was already taking carvedilol when she bled; a normal heart rate can mask a large bleed. Baveno VIII calls a bleed from GOV2 or IGV1 a high-risk event that needs a team: one phase stops the bleeding, the other gives lasting control, and the two start in parallel or as close together as possible. Every variceal bleed warrants contrast-enhanced CT or MRI (Baveno VIII 5.30, a strong recommendation; AASLD 44) to map the shunts and look for thrombosis, which guides the choice of treatment. If the first measures fail, a gastric balloon (Linton–Nachlas or the gastric balloon of a Minnesota tube) bridges to definitive treatment. The strip over the pressures is a schematic rhythm timed to the model's heartbeat, not a modeled ECG.",
   "ask": [
    "Why image the abdomen with contrast after a fundal variceal bleed?",
    "To map the shunts and look for portal or splenic vein thrombosis; the anatomy decides between a TIPS and shunt obliteration."
   ]
  },
  {
   "id": "gastric",
   "cam": "fundus",
   "mark": {
    "edges": [
     "C2"
    ],
    "label": "Bleeding fundal varix"
   },
   "tool": {
    "kind": "path",
    "of": "gastric",
    "short": "Gastric bleed path",
    "patient": {
     "cp": 9,
     "fit": true
    }
   },
   "kicker": "After a bleed",
   "site": "sin",
   "title": "A fundal bleed is treated in two parallel phases",
   "line": "An IGV1 bleed is high risk. Coils with cyanoacrylate, or cyanoacrylate alone, control it; a TIPS as soon as possible, with or without embolization, is preferred (5.41).",
   "notes": "This is the gastric half of the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), lit for the patient on the slide. A GOV2 bleed is high risk too, and either needs a team (5.39). Treatment has two phases that start in parallel, or as close together as possible: the acute phase stops the bleeding, and the definitive phase gives lasting control. EUS-guided coils are for experienced centers (5.40, a weak recommendation). TIPS, with or without embolization of the varix, as soon as possible is the preferred definitive treatment (5.41); a TIPS needs Child–Pugh C <14 (so A and B too), a creatinine {fact:creatinine.lt-3-mgdl} and no heart failure; age alone is no bar, though the trials enrolled patients {fact:tips.preemptive.trial-age}. It is not called preemptive: that word and its Child–Pugh and HVPG criteria (5.31) belong to esophageal and GOV1 bleeds. When a TIPS is contraindicated, transvenous obliteration, endoscopic (including EUS-guided) or surgical methods follow after a team discussion that weighs the anatomy and the bleeding site; a Child–Pugh score of 14 or 15, or heart failure, sends a patient there. The Child–Pugh score and fitness for TIPS are facts of the case, so the chart takes them from the slide: she is fit. The next slide carries out the TIPS. (Baveno VIII 5.39 to 5.41.)",
   "ask": [
    "A patient bleeds from an IGV1 varix and is Child–Pugh C 14. Does the chart send him to a TIPS?",
    "No. A TIPS needs Child–Pugh C <14, creatinine {fact:creatinine.lt-3-mgdl} and no heart failure (trials enrolled patients {fact:tips.preemptive.trial-age}; age alone does not exclude a TIPS). Transvenous obliteration, endoscopic or surgical options follow after a team discussion."
   ]
  },
  {
   "id": "tips",
   "preset": "gastric-varix",
   "params": {
    "tips": {
     "on": true
    }
   },
   "procedure": "tips",
   "cam": "fit",
   "terms": [
    "gv"
   ],
   "tool": {
    "kind": "evgraph",
    "title": "PSG and fundal varix after the stent"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "gv",
    "liver"
   ],
   "graph": [
    "ppg",
    "gv"
   ],
   "key": [
    "ppg"
   ],
   "delta": "classes",
   "kicker": "After a bleed",
   "site": "sin",
   "title": "Cyanoacrylate stops the bleed, a TIPS prevents the next",
   "line": "EUS-guided coils with cyanoacrylate, or cyanoacrylate alone, control the bleeding. A TIPS as soon as possible prevents rebleeding: the portosystemic gradient (PSG) falls to {ppg} and the fundal varix to {gv}.",
   "notes": "Source: Baveno VIII 5.40, 5.41. Baveno VIII: conventional cyanoacrylate injection and EUS-guided therapy achieve hemostasis about equally well; EUS-guided coils with cyanoacrylate may obliterate more varices and reduce late rebleeding in experienced centers. Embolizing the varix at the same time lowers rebleeding and encephalopathy (AASLD). The fundal varix has shrunk only a little because this slide reads it just after the TIPS: in the model a varix follows a falling gradient over weeks, not at once. Once the PSG is {fact:psg.target} the beta-blocker is not needed. The cost is portal perfusion of the liver, which is why HE follows some shunts.",
   "ask": [
    "After a TIPS that brings the PSG {fact:psg.target}, is a beta-blocker still needed?",
    "No. A beta-blocker is not required once a TIPS brings the PSG {fact:psg.target}."
   ],
   "lineAhead": "EUS-guided coils with cyanoacrylate, or cyanoacrylate alone, control the bleeding. A TIPS as soon as possible will prevent rebleeding: the PSG and the fundal varix will fall."
  },
  {
   "id": "brto",
   "lens": "flow",
   "preset": "gastric-varix",
   "params": {
    "occluded": {
     "C5": true
    }
   },
   "cam": "fundus",
   "terms": [
    "gv",
    "lrv"
   ],
   "tool": {
    "kind": "evgraph",
    "title": "PPG and fundal varix after shunt occlusion"
   },
   "procedure": "brto",
   "data": "tiles",
   "tiles": [
    "gv",
    "varix",
    "ppg"
   ],
   "graph": [
    "ppg",
    "gv"
   ],
   "key": [
    "gv"
   ],
   "delta": "classes",
   "kicker": "After a bleed",
   "site": "sin",
   "title": "BRTO occludes the shunt from the left renal vein",
   "line": "When a TIPS is contraindicated and the varix drains through a gastrorenal shunt, balloon-occluded retrograde transvenous obliteration (BRTO) closes it from the left renal vein: the varix is obliterated ({gv}), but the PPG rises to {ppg}. In some patients esophageal varices grow as the PPG rises; hers stay {varix} at this gradient, and repeat endoscopy follows.",
   "notes": "Source: Baveno VIII 5.41; AASLD 45. A balloon occludes the shunt, and sclerosant fills the fundal varix, so the shunt and the varices behind it thrombose. Baveno VIII keeps transvenous obliteration for patients in whom a TIPS is contraindicated, after a team discussion; AASLD 45 lists it with cyanoacrylate and TIPS as a first-line option, prefers retrograde obliteration when a TIPS is contraindicated, and favors it with HE, a MELD-Na >20 or a FIPS >0.92. A TIPS is favored instead with ascites, large esophageal varices or portal vein thrombosis, so for her, with ascites, BRTO is the second choice. The variants occlude the shunt differently: in classic BRTO the balloon stays inflated for hours while the sclerosant sets; plug-assisted retrograde transvenous obliteration (PARTO) leaves a vascular plug and coil-assisted retrograde transvenous obliteration (CARTO) leaves coils in the shunt, so no indwelling balloon is needed. Occluding the shunt can also worsen ascites. In case series esophageal varices worsen in about a third, over months to years; at her gradient the model's esophageal varix does not grow. The buttons compare the shunt open and closed.",
   "ask": [
    "A patient with HE bleeds from an IGV1 that drains through a gastrorenal shunt. Which treatment fits, and what do you watch for afterward?",
    "BRTO; then worsening ascites and enlarging esophageal varices."
   ],
   "mark": {
    "edges": [
     "C5"
    ],
    "label": "Gastrorenal shunt",
    "kind": "note"
   },
   "lineAhead": "When a TIPS is contraindicated and the varix drains through a gastrorenal shunt, balloon-occluded retrograde transvenous obliteration (BRTO) will close it from the left renal vein: the varix will shrink, but the PPG will rise. In some patients esophageal varices grow as the PPG rises; repeat endoscopy follows."
  },
  {
   "id": "parto",
   "lens": "flow",
   "preset": "gastric-varix",
   "params": {
    "occluded": {
     "C5": true
    },
    "occludedBy": {
     "C5": "parto"
    }
   },
   "cam": "fundus",
   "terms": [
    "gv",
    "lrv"
   ],
   "tool": {
    "kind": "evgraph",
    "title": "PPG and fundal varix after shunt occlusion"
   },
   "procedure": "parto",
   "data": "tiles",
   "tiles": [
    "gv",
    "varix",
    "ppg"
   ],
   "graph": [
    "ppg",
    "gv"
   ],
   "key": [
    "gv"
   ],
   "delta": "classes",
   "kicker": "After a bleed",
   "site": "sin",
   "title": "PARTO plugs the shunt and fills the varix with gelatin sponge",
   "line": "Plug-assisted retrograde transvenous obliteration (PARTO) closes the gastrorenal shunt from the left renal vein with a vascular plug instead of a balloon, and fills the varix with gelatin sponge. The varix is obliterated ({gv}), and the PPG rises to {ppg} as after BRTO.",
   "notes": "Source: AASLD 2024 names PARTO and CARTO as variants of BRTO; the technique and the comparison with BRTO are from Cho et al., J Belg Soc Radiol 2025, a single-centre retrospective series, and Yamamoto et al., Cardiovasc Intervent Radiol 2020. A vascular plug (an Amplatzer-type plug) is opened in the shunt near the renal vein and the varix is filled behind it with gelatin sponge and contrast: no sclerosant, and no balloon held up for hours, so the case can be shorter. The trade in that series: a larger sheath, a shunt too wide for the largest plug cannot be treated this way, complete obliteration on follow-up CT was less often reached than after BRTO, and post-embolization syndrome was commoner; bleeding control and technical success were similar. The series was retrospective and the operator chose the technique, so it cannot say which is better. The model closes the same shunt, the gastrorenal shunt, as BRTO and the fundal varix and the PPG follow it identically; it does not draw a remnant varix. As with BRTO, ascites can worsen and esophageal varices can grow, so a surveillance endoscopy follows.",
   "ask": [
    "Why might an interventional radiologist choose PARTO over BRTO, and what is the catch?",
    "No balloon to hold up for hours, so the case can be shorter. The catch is a larger sheath, a shunt too wide for the plug, and in one series less complete obliteration and more post-embolization syndrome."
   ],
   "lineAhead": "Plug-assisted retrograde transvenous obliteration (PARTO) will close the gastrorenal shunt from the left renal vein with a vascular plug instead of a balloon, and fill the varix with gelatin sponge. The varix will shrink and the PPG will rise, as after BRTO."
  },
  {
   "id": "carto",
   "lens": "flow",
   "preset": "gastric-varix",
   "params": {
    "occluded": {
     "C5": true
    },
    "occludedBy": {
     "C5": "carto"
    }
   },
   "cam": "fundus",
   "terms": [
    "gv",
    "lrv"
   ],
   "tool": {
    "kind": "evgraph",
    "title": "PPG and fundal varix after shunt occlusion"
   },
   "procedure": "carto",
   "data": "tiles",
   "tiles": [
    "gv",
    "varix",
    "ppg"
   ],
   "graph": [
    "ppg",
    "gv"
   ],
   "key": [
    "gv"
   ],
   "delta": "classes",
   "kicker": "After a bleed",
   "site": "sin",
   "title": "CARTO coils the shunt, then fills the varix with sclerosant",
   "line": "Coil-assisted retrograde transvenous obliteration (CARTO) closes the gastrorenal shunt with coils in place of a balloon, and sclerosant fills the varix behind them. The varix is obliterated ({gv}), and the PPG rises to {ppg} as after BRTO.",
   "notes": "Source: AASLD 2024 names CARTO and PARTO as variants of BRTO; the technique is from Yamamoto et al., Cardiovasc Intervent Radiol 2020 (CARTO-II, a retrospective single-centre series), which describes the original CARTO of Lee et al. 2014. Coils are packed into the shunt near the renal vein and stay there; sclerosant is injected into the varix. In the original technique the coils go in first, in place of the balloon, and the sclerosant is injected behind them; in CARTO-II a balloon catheter is still used, and the coils are placed after the sclerosant to keep it from escaping, so the balloon comes out sooner than in classic BRTO, where it can stay up for hours. The figure shows the original order. Coils cost more than a balloon, and the series had no head-to-head comparison with BRTO or PARTO. The model closes the same shunt as BRTO, so the fundal varix and the PPG follow it identically. As with BRTO, ascites can worsen and esophageal varices can grow, so a surveillance endoscopy follows.",
   "ask": [
    "What does CARTO use in place of the balloon, and where does the sclerosant go?",
    "Coils packed into the shunt close it; the sclerosant is injected into the varix behind them. In the original order the coils go in first."
   ],
   "lineAhead": "Coil-assisted retrograde transvenous obliteration (CARTO) will close the gastrorenal shunt with coils in place of a balloon, and sclerosant will fill the varix behind them. The varix will shrink and the PPG will rise, as after BRTO."
  },
  {
   "id": "bato",
   "lens": "flow",
   "preset": "gastric-varix",
   "params": {
    "occluded": {
     "C5": true
    }
   },
   "cam": "fundus",
   "terms": [
    "gv"
   ],
   "tool": {
    "kind": "evgraph",
    "title": "PPG and fundal varix after obliteration"
   },
   "procedure": "bato",
   "data": "tiles",
   "tiles": [
    "gv",
    "varix",
    "ppg"
   ],
   "graph": [
    "ppg",
    "gv"
   ],
   "key": [
    "gv"
   ],
   "delta": "classes",
   "kicker": "After a bleed",
   "site": "sin",
   "title": "BATO obliterates the varices antegrade, from the portal side",
   "line": "Balloon-occluded antegrade transvenous obliteration (BATO) works from the portal side, and the fundal varix is obliterated afterward ({gv}), as after BRTO. The PPG rises to {ppg} and esophageal varices can grow as it does.",
   "notes": "Source: AASLD 2024. AASLD names balloon-occluded antegrade transvenous obliteration (BATO) among the variants of BRTO, with CARTO and PARTO, and refers to Abraldes et al. for the techniques. Here the catheter is passed transhepatically into the right portal vein, along the portal and splenic veins and into the feeding short gastric vein; a balloon occludes the feeding vein and sclerosant fills the varices. It is used when the gastrorenal shunt cannot be catheterized retrograde, because it is too large, too tortuous or has no usable outflow. The model shows a patient whose shunt is present but treated as inaccessible retrograde. As with BRTO, the shunt is obliterated too and portal flow stays in the portal system. Ascites can worsen too, and a surveillance endoscopy follows.",
   "ask": [
    "Why choose BATO over BRTO, and what does it do to the portal pressure?",
    "BATO is for a shunt that cannot be catheterized retrograde; the catheter reaches the feeding vein transhepatically through the portal vein. Like BRTO it occludes an outflow for portal blood, so the PPG rises."
   ],
   "lineAhead": "Balloon-occluded antegrade transvenous obliteration (BATO) works from the portal side, and the fundal varix will shrink, as after BRTO. The PPG will rise and esophageal varices can grow as it does."
  },
  {
   "id": "svt",
   "lens": "origin",
   "preset": "svt",
   "cam": "splenic",
   "terms": [
    "sv",
    "gv",
    "spleen"
   ],
   "mark": {
    "edges": [
     "SV_CONF"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "SV_CONF"
   },
   "data": "tiles",
   "tiles": [
    "gv",
    "pv",
    "ssm"
   ],
   "key": [
    "gv"
   ],
   "vignette": "A 36-year-old man with a pancreatic pseudocyst after gallstone pancreatitis bleeds from a fundal varix. His liver stiffness (LSM) is 5 kPa, and CT shows splenic vein thrombosis and splenomegaly.",
   "kicker": "Splenic vein thrombosis",
   "site": "pre",
   "title": "Splenic vein thrombosis causes left-sided portal hypertension",
   "line": "With the [splenic vein](sv) thrombosed, outflow from the spleen is diverted through the short gastric veins into fundal varices of {gv}; the portal vein pressure remains {pv}.",
   "notes": "Source: AASLD 40, 47. Pancreatitis, a pseudocyst or a pancreatic tumor can cause splenic vein thrombosis. Only the splenic side of the portal system is hypertensive, so this is called left-sided or sinistral portal hypertension: fundal varices with a normal liver and often no esophageal varices. AASLD advises looking for splenic vein thrombosis whenever gastric varices are found. Doppler of the splenic vein at the thrombus shows no flow, and spleen stiffness is high because splenic venous outflow is obstructed. The pancreatic cause is treated as well.",
   "ask": [
    "Fundal varices with an LSM of 5 kPa. What is the likely cause?",
    "Splenic vein thrombosis (left-sided portal hypertension)."
   ]
  },
  {
   "id": "eusglue",
   "params": {
    "occluded": {
     "C2": true
    }
   },
   "cam": "splenic",
   "terms": [
    "gv"
   ],
   "procedure": "eusglue",
   "tool": {
    "kind": "doppler",
    "vessel": "C2",
    "probe": "scope"
   },
   "data": "tiles",
   "tiles": [
    "gv"
   ],
   "key": [
    "gv"
   ],
   "delta": "svt",
   "kicker": "Splenic vein thrombosis",
   "site": "pre",
   "title": "EUS-guided coils and cyanoacrylate obliterate the varix",
   "line": "Transgastric EUS guides coils and cyanoacrylate into the bleeding fundal varix, which is obliterated, now {gv}. The splenic vein remains thrombosed, so the splenic venous pressure stays high.",
   "notes": "Next plays the EUS-guided coils and cyanoacrylate step by step. Source: Baveno VIII 5.40; AASLD 2024. Baveno VIII: for a bleed from GOV2 or IGV1, conventional cyanoacrylate injection and EUS-guided therapy achieve hemostasis about equally well; in experienced centers EUS-guided coils with cyanoacrylate may obliterate more varices and reduce late rebleeding (a weak recommendation). The echoendoscope locates the varix transgastrically with color Doppler; a 19-gauge needle enters it, the coils are deployed through the needle and coil within the varix, and the cyanoacrylate injected over them forms a cast. Doppler then shows no flow in the varix. In the model the gastrorenal shunt stays open, and the portal vein pressure does not change. Cyanoacrylate treats the varix, not its cause, so the spleen is treated next.",
   "ask": [
    "Why are coils placed before the cyanoacrylate?",
    "The coils hold the cyanoacrylate in the varix, so less is needed and less escapes into the shunt (glue embolism)."
   ],
   "lineAhead": "Transgastric EUS will guide coils and cyanoacrylate into the bleeding fundal varix to obliterate it. The splenic vein remains thrombosed, so the splenic venous pressure stays high."
  },
  {
   "id": "splenectomy",
   "params": {
    "splenicRx": 0
   },
   "cam": "splenic",
   "terms": [
    "spleen",
    "gv"
   ],
   "compare": [
    {
     "label": "Spleen in place",
     "short": "None",
     "own": true,
     "params": {
      "splenicRx": 0
     }
    },
    {
     "label": "Partial embolization",
     "short": "Embolized",
     "params": {
      "splenicRx": 1
     }
    },
    {
     "label": "Splenectomy",
     "short": "Removed",
     "params": {
      "splenicRx": 2
     }
    }
   ],
   "data": "tiles",
   "tiles": [
    "spleen",
    "plt"
   ],
   "key": [
    "plt"
   ],
   "delta": "eusglue",
   "kicker": "Splenic vein thrombosis",
   "site": "pre",
   "title": "Splenectomy or splenic embolization treats the cause",
   "line": "Cyanoacrylate obliterated the varix, not its cause. Removing or partially embolizing the spleen decompresses the splenic bed, so fundal varices do not recur and the platelet count, {plt} now, rises.",
   "notes": "Leave the spleen, embolize part of it, or remove it: the presenter chooses. The varix obliterated on the previous slide stays occluded. Source: AASLD 47. AASLD: bleeding gastric varices from isolated splenic vein thrombosis should be considered for splenectomy, a splenic vein stent or splenic artery embolization. The hypertension is confined to the splenic venous outflow, so a TIPS, which decompresses the portal vein, does not relieve it. Partial splenic embolization infarcts half to two thirds of the splenic parenchyma through a catheter in the splenic artery; pain and fever for a few days are common afterward, and splenic abscess and portal vein thrombosis are rarer. Splenectomy carries real risk, and splenic and portal vein thrombosis is common after it because of stasis in the splenic vein stump, so imaging for thrombosis follows in the weeks after it.",
   "ask": [
    "Why does a TIPS not help a fundal variceal bleed caused by splenic vein thrombosis?",
    "The portal vein pressure is normal; the hypertension is on the splenic side of the thrombus, which a TIPS does not decompress."
   ]
  },
  {
   "id": "relation",
   "preset": "gastric-varix",
   "cam": "fundus",
   "terms": [
    "gv"
   ],
   "mark": {
    "edges": [
     "C5"
    ],
    "label": "Gastrorenal shunt",
    "kind": "note"
   },
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "param": "cirrhosis",
    "from": 0.5,
    "to": 1,
    "step": 0.0625,
    "days": 120,
    "lines": [
     "gv"
    ],
    "reading": "Varix",
    "cuts": "ticks",
    "styles": [
     "GRS open",
     "GRS closed"
    ],
    "against": [
     {
      "label": "Fundal",
      "params": {
       "occluded": {
        "C5": true
       }
      },
      "own": "Fundal",
      "dash": true
     },
     {
      "label": "Esophageal",
      "of": "varix",
      "params": {
       "occluded": {
        "C5": true
       }
      },
      "dash": true
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "gv"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Occluding the gastrorenal shunt can worsen esophageal varices",
   "line": "With the gastrorenal shunt (GRS) open, the fundal varix grows with the HVPG, here to {gv}. Once the GRS is occluded, it stays small and the esophageal varix grows instead.",
   "notes": "Each point is a patient with cirrhosis and a gastrorenal shunt, settled for 120 days, the varix diameters read against the HVPG. The solid pink line is the shunt open, with part of portal flow leaving through it. BRTO occludes the shunt (the dashed lines): the fundal varix falls to about 2.4 mm at every HVPG, the flow stays in the portal system, and in the model the esophageal varix runs from 2.0 to 8.5 mm. The ring is the patient of the first slide, shunt open; the other two rings show what closing the shunt would do at the same HVPG. A surveillance endoscopy follows BRTO. (AASLD 2024: BRTO can bring more ascites and bleeding from esophageal varices; Baveno VIII 5.41.) One model patient per point; real patients vary far more.",
   "ask": [
    "Why does the PPG rise and the esophageal varix grow after BRTO?",
    "The shunt was an outflow for portal blood. Once it is occluded, that flow stays in the portal system, so the portal pressure rises and the esophageal collaterals enlarge."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "gv",
    "varix",
    "ppg",
    "liver",
    "he",
    "plt"
   ],
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "classes",
     "kicker": "Cirrhosis",
     "title": "Fundal varices",
     "note": "Cirrhosis, bleeding: acute hemostasis"
    },
    {
     "id": "tips",
     "kicker": "Cirrhosis",
     "title": "TIPS",
     "vs": "classes",
     "note": "Definitive: prevents rebleeding"
    },
    {
     "id": "brto",
     "kicker": "Cirrhosis",
     "title": "BRTO",
     "vs": "classes",
     "note": "Definitive: prevents rebleeding, keeps portal flow"
    },
    {
     "id": "svt",
     "kicker": "Splenic vein",
     "title": "Splenic vein thrombosis",
     "site": "pre",
     "note": "No cirrhosis: the baseline of this scenario"
    },
    {
     "id": "eusglue",
     "kicker": "Splenic vein",
     "title": "EUS coils and cyanoacrylate",
     "site": "pre",
     "vs": "svt",
     "note": "Acute hemostasis"
    },
    {
     "preset": "svt",
     "params": {
      "occluded": {
       "C2": true
      },
      "splenicRx": 2
     },
     "kicker": "Splenic vein",
     "title": "Splenectomy",
     "site": "pre",
     "vs": "svt",
     "note": "Definitive: removes the cause"
    }
   ],
   "kicker": "Summary",
   "title": "Gastric varices: each treatment against its own starting point",
   "line": "In cirrhosis, cyanoacrylate stops a fundal bleed and a TIPS prevents the next, or BRTO when a TIPS is contraindicated. With isolated splenic vein thrombosis, coils with glue stop it and splenectomy removes the cause.",
   "notes": "The class of the varix and the anatomy of its shunt decide the treatment. GOV1 follow the esophageal rules. Cardiofundal varices are treated with an NSBB before a bleed; after one, BRTO is used when a TIPS is not suitable. The TIPS and BRTO rows show the trade-off: the TIPS lowers every pressure and diverts portal flow from the liver, so the HE risk rises; BRTO preserves that flow and lowers the risk, but the PPG and the esophageal varix rise. A normal liver with fundal varices points to splenic vein thrombosis.",
   "ask": [
    "Which treatment raises the portal pressure, and which lowers it?",
    "BRTO raises it; a TIPS lowers it."
   ],
   "note": "Aim of the treatment"
  }
 ]
};
export const GASTRIC_VARICES: CopiedDeck = expandFactsIn(GASTRIC_VARICES_DATA);
