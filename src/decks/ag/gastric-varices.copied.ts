// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const GASTRIC_VARICES_DATA: CopiedDeck = {
 "id": "gastric-varices",
 "level": "advanced",
 "title": "Gastric varices",
 "minutes": 9,
 "summary": "The Sarin classes, carvedilol before a first bleed, cyanoacrylate, TIPS and balloon-occluded retrograde transvenous obliteration (BRTO) after one, and "
   + "the varix that follows splenic vein thrombosis.",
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
   "A nonselective beta-blocker (NSBB), preferably carvedilol. Cyanoacrylate glue, BRTO or a TIPS is not used to prevent a first bleed; cyanoacrylate is "
     + "reserved for high-risk varices when an NSBB cannot be taken."
  ],
  [
   "After BRTO the fundal varix shrinks, but the PPG rises and esophageal varices grow. What explains the rise in the PPG?",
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
   "vignette": "A 58-year-old woman with primary biliary cholangitis (PBC) cirrhosis and mild ascites has a 9 mm fundal varix and no esophageal varices on screening "
     + "EGD. She has never bled, and she starts carvedilol.",
   "kicker": "Where they lie",
   "site": "sin",
   "title": "Which class is her gastric varix?",
   "line": "Gastric varices are classified by location and by continuity with esophageal varices. This one, isolated in the fundus (IGV1), measures {gv}; there are no esophageal varices.",
   "notes": "Source: Baveno VIII 3.21, 5.38; AASLD 40 to 42. AASLD calls a cardiofundal varix high risk at ≥10 mm, with red wale marks, or in Child–Pugh B or C. "
     + "Her varix is just under that size, but her ascites makes her Child–Pugh B (9, as the bleed algorithm later in this talk says), so she is high risk. "
     + "That does not change the plan, because she can take a nonselective beta-blocker (NSBB). The model's endoscope stays in the esophagus, so the fundal "
     + "varix shows only as its tile. Baveno VIII recommends the Sarin classification for every gastric varix, to report them the same way, judge the bleeding "
     + "risk and choose the treatment. GOV1 extend along the lesser curvature from the esophagus and are managed like esophageal varices. GOV2 and IGV1 are "
     + "the cardiofundal varices: they bleed less often than esophageal varices, but when they bleed, treatment failure, rebleeding and death are more common. "
     + "Gastric varices are more common in prehepatic portal hypertension, above all with splenic vein thrombosis, so finding one calls for contrast-enhanced "
     + "CT or MRI. Before a first bleed, patients with gastric varices have CSPH and benefit from an NSBB, particularly carvedilol; Baveno VIII wrote this "
     + "statement for compensated cirrhosis, and AASLD's advice covers her ascites too. Local therapy (endoscopic cyanoacrylate, EUS-guided therapy or "
     + "transvenous obliteration) may be considered for high-risk GOV2 or IGV1 varices only when an NSBB cannot be taken, in centers with expertise; there is "
     + "little evidence for adding it to an NSBB. AASLD recommends neither TIPS nor balloon-occluded retrograde transvenous obliteration (BRTO) to prevent a "
     + "first bleed. In the model a varix grows with the gradient at once and shrinks only over weeks after the gradient falls; in patients both take longer.",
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
   "title": "Where does a fundal varix drain?",
   "line": "Most fundal varices drain through a gastrorenal shunt into the [left renal vein](lrv). The shunt diverts portal flow from the cirrhotic liver, whose blood flow is {liver} of normal.",
   "notes": "Source: AASLD 2024. The short and posterior gastric veins feed these varices, and the spontaneous shunt often runs by way of the left inferior phrenic "
     + "vein. AASLD notes that gastric varices form and bleed at a lower portal pressure than esophageal varices, and that this system competes with the "
     + "portal vein for blood. The wide varix has a high wall stress even at a modest gradient. On contrast-enhanced CT or MRI, follow the collateral vessels "
     + "from the fundal varix to see where it drains and whether a gastrorenal shunt is present; that anatomy helps determine which interventions are "
     + "feasible. Diverting portal flow through the shunt raises the risk of hepatic encephalopathy (HE). The shunt is the route BRTO uses, later in this "
     + "talk.",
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
   "title": "She presents with a fundal bleed",
   "line": "As for any variceal bleed: octreotide or terlipressin, ceftriaxone, restrictive transfusion and, after resuscitation, endoscopy "
     + "{fact:endoscopy.within-12-hours} (sooner if unstable). Carvedilol blunts the heart rate ({hr}) as blood pressure falls to {map}. Hold the NSBB during "
     + "the bleed and in hypotension.",
   "notes": "Source: Baveno VIII 5.30, 5.39; AASLD 43, 44. She was already taking carvedilol when she bled; a normal heart rate can mask a large bleed. Baveno VIII "
     + "calls a bleed from GOV2 or IGV1 a high-risk event that needs a team: one phase stops the bleeding, the other gives lasting control, and the two start "
     + "in parallel or as close together as possible. Baveno VIII makes a strong recommendation for contrast-enhanced CT or MRI in every variceal bleed, to "
     + "map the shunts and look for thrombosis, which guides the choice of treatment. If the first measures fail, a gastric balloon (Linton–Nachlas or the "
     + "gastric balloon of a Minnesota tube) bridges to definitive treatment. The strip over the pressures is a schematic rhythm timed to the model's "
     + "heartbeat, not a modeled ECG.",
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
   "title": "How is a fundal bleed treated?",
   "line": "An IGV1 bleed is high risk. Coils with cyanoacrylate, or cyanoacrylate alone, control it; a TIPS as soon as possible, with or without embolization, is preferred (5.41).",
   "notes": "This is the gastric half of the acute variceal bleeding algorithm of Baveno VIII (Fig. 3), applied to this patient. A GOV2 bleed is high risk too, and "
     + "either needs a team. Treatment has two phases that start in parallel, or as close together as possible: the acute phase stops the bleeding, and the "
     + "definitive phase gives lasting control. EUS-guided coils are a weak recommendation, for experienced centers. The TIPS that the algorithm calls for is "
     + "the definitive phase; it needs Child–Pugh C <14 (so A and B too), age {fact:tips.preemptive.trial-age}, a creatinine {fact:creatinine.lt-3-mgdl} and "
     + "no heart failure (the footnote of Fig. 3). It is not called preemptive: that word and its Child–Pugh and HVPG criteria belong to esophageal and "
     + "GOV1 bleeds. When a TIPS is contraindicated, transvenous obliteration, endoscopic (including EUS-guided) or surgical methods follow after a team "
     + "discussion that weighs the anatomy and the bleeding site. The Child–Pugh score and fitness for TIPS are facts of the case: she is fit. Sources: Baveno "
     + "VIII 5.31, 5.39, 5.40, 5.41.",
   "ask": [
    "A patient bleeds from an IGV1 varix and is Child–Pugh C 14. Does the algorithm send him to a TIPS?",
    "No. A TIPS needs Child–Pugh C <14, age {fact:tips.preemptive.trial-age}, creatinine {fact:creatinine.lt-3-mgdl} and no heart failure (Baveno VIII "
      + "Fig. 3). Transvenous obliteration, endoscopic or surgical options follow after a team discussion."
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
   "title": "What prevents the next bleed?",
   "line": "EUS-guided coils with cyanoacrylate, or cyanoacrylate alone, control the bleeding. A TIPS as soon as possible prevents rebleeding: the portosystemic "
     + "gradient (PSG) falls to {ppg} and the fundal varix to {gv}.",
   "notes": "Source: Baveno VIII 5.40, 5.41. Baveno VIII judges conventional cyanoacrylate injection and EUS-guided therapy about equally effective at achieving "
     + "hemostasis; EUS-guided coils with cyanoacrylate may obliterate more varices and reduce late rebleeding in experienced centers. According to AASLD, "
     + "embolizing the varix at the same time lowers rebleeding and encephalopathy. The fundal varix has shrunk only a little because it is measured just "
     + "after the TIPS: in the model a varix follows a falling gradient over weeks, not at once. For gastric varices, AASLD 2024 does not require a "
     + "beta-blocker once the PSG is {fact:psg.target}. The TIPS diverts portal blood from the liver, which is why HE follows some shunts.",
   "ask": [
    "After a TIPS that brings the PSG {fact:psg.target}, is a beta-blocker still needed?",
    "No, for gastric varices: a beta-blocker is not required once a TIPS brings the PSG {fact:psg.target}."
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
   "title": "What if a TIPS is contraindicated?",
   "line": "When a TIPS is contraindicated and the varix drains through a gastrorenal shunt, balloon-occluded retrograde transvenous obliteration (BRTO) closes it "
     + "from the left renal vein: the varix is obliterated ({gv}), but the PPG rises to {ppg}. In some patients esophageal varices grow as the PPG rises; hers "
     + "stay {varix} at this gradient, and repeat endoscopy follows.",
   "notes": "Source: Baveno VIII 5.41; AASLD 45. In BRTO a balloon occludes the shunt, and sclerosant fills the fundal varix, so the shunt and the varices behind "
     + "it thrombose. Baveno VIII keeps transvenous obliteration for patients in whom a TIPS is contraindicated, after a team discussion; AASLD lists it with "
     + "cyanoacrylate and TIPS as a first-line option, prefers retrograde obliteration when a TIPS is contraindicated, and favors it with HE, a MELD-Na >20 or "
     + "a FIPS >0.92. A TIPS is favored instead with ascites, large esophageal varices or portal vein thrombosis, so for her, with ascites, BRTO is the second "
     + "choice. The variants occlude the shunt differently: in classic BRTO the balloon stays inflated for hours while the sclerosant sets; plug-assisted "
     + "retrograde transvenous obliteration (PARTO) leaves a vascular plug and coil-assisted retrograde transvenous obliteration (CARTO) leaves coils in the "
     + "shunt, so no indwelling balloon is needed. Occluding the shunt can also worsen ascites. In case series esophageal varices worsen in about a third, "
     + "over months to years; at her gradient the model's esophageal varix does not grow. The buttons compare the shunt open and closed.",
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
   "lineAhead": "When a TIPS is contraindicated and the varix drains through a gastrorenal shunt, balloon-occluded retrograde transvenous obliteration (BRTO) will "
     + "close it from the left renal vein: the varix will shrink, but the PPG will rise. In some patients esophageal varices grow as the PPG rises; repeat "
     + "endoscopy follows."
  },
  {
   "id": "variants",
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
   "title": "How else can the shunt be closed?",
   "line": "BRTO is not the only way. Plug-assisted retrograde transvenous obliteration (PARTO, shown) uses a vascular plug and gelatin sponge, coil-assisted "
     + "retrograde transvenous obliteration (CARTO) uses coils and sclerosant, and balloon-occluded antegrade transvenous obliteration (BATO) works from the "
     + "portal side. Each obliterates the varix ({gv}), and the PPG rises to {ppg} as after BRTO.",
   "notes": "Source: AASLD 2024 names PARTO, CARTO and BATO as variants of BRTO. The figure plays PARTO; the model closes the same gastrorenal shunt for all three, "
     + "so the fundal varix and the PPG follow BRTO identically, and it does not draw a remnant varix. PARTO (Cho et al., J Belg Soc Radiol 2025, a "
     + "single-center retrospective series; Yamamoto et al., Cardiovasc Intervent Radiol 2020): a vascular plug (an Amplatzer-type plug) is opened in the "
     + "shunt near the renal vein and the varix is filled behind it with gelatin sponge and contrast, with no sclerosant and no balloon held up for hours, so "
     + "the case can be shorter. The drawbacks in that series: a larger sheath, a shunt too wide for the largest plug cannot be treated this way, complete "
     + "obliteration on follow-up CT was less often reached than after BRTO, and post-embolization syndrome was more common; bleeding control and technical "
     + "success were similar. The series was retrospective and the operator chose the technique, so it cannot say which is better. CARTO (Yamamoto 2020, "
     + "CARTO-II, a retrospective single-center series, which describes the original CARTO of Lee et al. 2014): coils are packed into the shunt and stay "
     + "there, and sclerosant is injected into the varix. In the original order the coils go in first, in place of the balloon; in CARTO-II a balloon catheter "
     + "is still used and the coils are placed after the sclerosant to keep it from escaping, so the balloon comes out sooner than in classic BRTO. Coils cost "
     + "more than a balloon, and there was no head-to-head comparison with BRTO or PARTO. BATO (AASLD 2024, which refers to Abraldes et al. for the "
     + "techniques): the catheter is passed transhepatically into the right portal vein, along the portal and splenic veins and into the feeding short gastric "
     + "vein; a balloon occludes the feeding vein and sclerosant fills the varices. It is used when the gastrorenal shunt cannot be catheterized retrograde, "
     + "because it is too large, too tortuous or has no usable outflow. As with BRTO, whichever closes it, ascites can worsen and esophageal varices can grow, "
     + "so a surveillance endoscopy follows.",
   "ask": [
    "Why might an interventional radiologist choose PARTO over BRTO, and when is BATO the choice?",
    "PARTO needs no balloon held up for hours, so the case can be shorter; the drawbacks are a larger sheath, a shunt too wide for the plug, and in one "
      + "series less complete obliteration. BATO is for a shunt that cannot be catheterized retrograde: the catheter reaches the feeding vein through the "
      + "portal vein."
   ],
   "lineAhead": "BRTO is not the only way. Plug-assisted retrograde transvenous obliteration (PARTO) will use a vascular plug and gelatin sponge, coil-assisted "
     + "retrograde transvenous obliteration (CARTO) coils and sclerosant, and balloon-occluded antegrade transvenous obliteration (BATO) will work from the "
     + "portal side. Each will obliterate the varix, and the PPG will rise as after BRTO."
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
   "vignette": "A 36-year-old man with a pancreatic pseudocyst after gallstone pancreatitis bleeds from a fundal varix. His liver stiffness (LSM) is {lsm}, and CT "
     + "shows splenic vein thrombosis and splenomegaly.",
   "kicker": "Splenic vein thrombosis",
   "site": "pre",
   "title": "Fundal varices, a normal liver: what is the cause?",
   "line": "With the [splenic vein](sv) thrombosed, outflow from the spleen is diverted through the short gastric veins into fundal varices of {gv}; the portal vein pressure remains {pv}.",
   "notes": "Source: AASLD 40, 47. Pancreatitis, a pseudocyst or a pancreatic tumor can cause splenic vein thrombosis. Only the splenic side of the portal system "
     + "is hypertensive, so the condition is called left-sided or sinistral portal hypertension: fundal varices with a normal liver and often no esophageal "
     + "varices. AASLD advises looking for splenic vein thrombosis whenever gastric varices are found. Doppler of the splenic vein at the thrombus shows no "
     + "flow, and spleen stiffness is high because splenic venous outflow is obstructed. The pancreatic cause is treated as well.",
   "ask": [
    "Fundal varices with an LSM of {lsm}. What is the likely cause?",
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
   "title": "How is the bleeding varix treated?",
   "line": "Transgastric EUS guides coils and cyanoacrylate into the bleeding fundal varix, which is obliterated, now {gv}. The splenic vein remains thrombosed, "
     + "so the splenic venous pressure stays high.",
   "notes": "Next plays the EUS-guided coils and cyanoacrylate step by step. Source: Baveno VIII 5.40; AASLD 2024. For a bleed from GOV2 or IGV1, Baveno VIII "
     + "judges conventional cyanoacrylate injection and EUS-guided therapy about equally effective at achieving hemostasis; in experienced centers EUS-guided "
     + "coils with cyanoacrylate may obliterate more varices and reduce late rebleeding (a weak recommendation). The echoendoscope locates the varix "
     + "transgastrically with color Doppler; a 19-gauge needle enters it, the coils are deployed through the needle and coil within the varix, and the "
     + "cyanoacrylate injected over them forms a cast. Doppler then shows no flow in the varix. In the model the gastrorenal shunt stays open, and the portal "
     + "vein pressure does not change. Cyanoacrylate treats the varix, not its cause, so the spleen is treated next.",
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
   "title": "What treats the cause?",
   "line": "Cyanoacrylate obliterated the varix, not its cause. Removing or partially embolizing the spleen decompresses the splenic bed, so fundal varices do not "
     + "recur and the platelet count, {plt} now, rises.",
   "notes": "Leave the spleen, embolize part of it, or remove it: the presenter chooses. The varix obliterated on the previous slide stays occluded. Source: "
     + "AASLD 47. AASLD advises that bleeding gastric varices from isolated splenic vein thrombosis be considered for splenectomy, a splenic vein stent or "
     + "splenic artery embolization. The hypertension is confined to the splenic venous outflow, so a TIPS, which decompresses the portal vein, does not "
     + "relieve it. Partial splenic embolization infarcts half to two thirds of the splenic parenchyma through a catheter in the splenic artery; pain and "
     + "fever for a few days are common afterward, and splenic abscess and portal vein thrombosis are rarer. Splenectomy carries real risk, and splenic and "
     + "portal vein thrombosis is common after it because of stasis in the splenic vein stump, so imaging for thrombosis follows in the weeks after it.",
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
   "title": "What does closing the shunt do to the esophageal varices?",
   "line": "With the gastrorenal shunt (GRS) open, the fundal varix grows with the HVPG, here to {gv}. Once the GRS is occluded, it stays small and the esophageal varix grows instead.",
   "notes": "Each point is the same liver, with a gastrorenal shunt, at a different degree of cirrhosis, each settled for 120 days, with the varix diameters read "
     + "against the HVPG. The solid pink line is the shunt open, with part of portal flow leaving through it. BRTO occludes the shunt (the dashed lines): the "
     + "fundal varix falls under {fact:varix.none}, too small to count as a varix, at every HVPG, the flow stays in the portal system, and in the model the "
     + "esophageal varix runs from none (under {fact:varix.none}) to 9.2 mm. The ring is the patient of the first slide, shunt open; the other two rings show "
     + "what closing the shunt would do at the same HVPG. A surveillance endoscopy follows BRTO, because AASLD 2024 notes that BRTO can bring more ascites and "
     + "bleeding from esophageal varices. Real patients vary far more than this single liver does. Sources: Baveno VIII 5.41; AASLD 2024.",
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
     "note": "Definitive: lowers rebleeding, keeps portal flow"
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
   "line": "In cirrhosis, glue stops a fundal bleed and a TIPS prevents the next. If a TIPS is contraindicated, the team chooses by the shunt's anatomy and the " +
     "bleeding site: BRTO, endoscopic or surgical methods. In isolated splenic vein thrombosis, coils and glue stop the bleeding; splenectomy treats the cause.",
   "notes": "The class of the varix and the anatomy of its shunt decide the treatment. GOV1 follow the esophageal rules. Cardiofundal varices are treated with an "
     + "NSBB before a bleed; after one, a TIPS is preferred. A TIPS lowers every pressure and diverts portal flow from the liver, so the HE risk rises; BRTO "
     + "preserves that flow and lowers the risk, but the PPG and the esophageal varix rise. A normal liver with fundal varices points to splenic vein "
     + "thrombosis. Sources: Baveno VIII 5.41.",
   "ask": [
    "Which treatment raises the portal pressure, and which lowers it?",
    "BRTO raises it; a TIPS lowers it."
   ],
   "note": "Aim of the treatment"
  }
 ]
};
export const GASTRIC_VARICES: CopiedDeck = expandFactsIn(GASTRIC_VARICES_DATA);
