// The deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "prehepatic",
 "level": "advanced",
 "title": "Portal vein thrombosis",
 "minutes": 10,
 "sections": [
  [
   "PVT without cirrhosis",
   [
    "Acute thrombosis",
    "Months later"
   ]
  ],
  [
   "PVT in cirrhosis",
   [
    "PVT in cirrhosis",
    "Before anticoagulation"
   ]
  ],
  [
   "Anticoagulation in cirrhosis",
   [
    "Anticoagulation"
   ]
  ]
 ],
 "objectives": [
  "Read acute PVT on Doppler; explain the normal HVPG and high PPG",
  "Describe cavernous transformation: varices, normal liver stiffness",
  "Do not delay anticoagulation in cirrhosis for variceal prophylaxis"
 ],
 "checks": [
  [
   "Why is the HVPG normal in PVT?",
   "The thrombus is prehepatic. The WHVP reflects the normal sinusoidal pressure downstream of it."
  ],
  [
   "Which measurement shows the resistance?",
   "The PPG: portal vein pressure minus IVC pressure."
  ],
  [
   "What comes before anticoagulation in cirrhosis?",
   "Prophylaxis of variceal bleeding, with carvedilol if tolerated; it must not delay anticoagulation."
  ],
  [
   "After six months of anticoagulation the PPG falls from {ppg@clot} to {ppg@anticoag} and the HVPG stays normal, {hvpg@clot} before and {hvpg@anticoag} after. What explains this?",
   "The portal vein recanalized, so the prehepatic resistance fell. The resistance was never sinusoidal, so the HVPG did not respond."
  ]
 ],
 "summary": "Prehepatic resistance from PVT: acute thrombosis on Doppler, a normal HVPG and high PPG, cavernous transformation, then PVT in cirrhosis: bland or "
   + "tumor, and six months of anticoagulation.",
 "topic": "more",
 "short": "Portal vein thrombosis",
 "head": "PVT",
 "slides": [
  {
   "id": "clot",
   "preset": "pvt-acute",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "terms": {
    "portal pressure": "pv",
    "superior mesenteric vein": "smv"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "mode": "color"
   },
   "data": "tiles",
   "tiles": [
    "pv"
   ],
   "key": [
    "pv"
   ],
   "whatIf": {
    "label": "Clot size",
    "param": "thrombus.PV_TRUNK",
    "min": 0,
    "max": 1,
    "step": 0.05,
    "ends": [
     "None",
     "Occlusive"
    ]
   },
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "A woman with four days of abdominal pain",
   "vignette": "A 39-year-old woman with homozygous factor V Leiden who takes an OCP has had 4 days of constant periumbilical pain. Her liver tests and platelet count are normal.",
   "caseQ": "Besides the thrombus, what must her CT look for?",
   "line": "Portal pressure rises steeply upstream of the thrombus; contrast CT defines the thrombus and shows any extension into the superior mesenteric vein, which risks mesenteric ischemia.",
   "notes": "Source: Baveno VIII 9.2, 9.4 to 9.8. Acute portal vein thrombosis presents with abdominal pain, sometimes fever, or is found incidentally on imaging. "
     + "Doppler ultrasound is the first-line test, and multiphase CT also assesses local factors. The consultant needs to know how far the thrombus extends: "
     + "which vessels are involved, how much of the lumen is occluded, and whether earlier imaging helps date the clot. Mesenteric extension is especially "
     + "relevant in a patient with new abdominal pain. Look for a cause: a myeloproliferative neoplasm (test for JAK2), an inherited thrombophilia, local "
     + "inflammation (pancreatitis, appendicitis, diverticulitis), abdominal surgery or cirrhosis. With superior mesenteric extension, look for clinical and "
     + "radiological signs of intestinal ischemia. Without cirrhosis, recent PVT rarely resolves spontaneously, and recanalization is more likely the earlier "
     + "anticoagulation is started, so therapeutic anticoagulation is started at diagnosis and continued for {fact:anticoagulation.atleast-6-months}.",
   "ask": [
    "What does Doppler show in acute occlusive portal vein thrombosis (PVT)?",
    "No flow in the main portal vein; an acute thrombus can be nearly anechoic, so the absent color Doppler signal matters more than the grayscale image. "
      + "Doppler is the first-line test and multiphase CT confirms it (Baveno VIII 9.2)."
   ]
  },
  {
   "id": "path-pvtocc",
   "preset": "pvt-acute",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "glow": [
    "PV_TRUNK"
   ],
   "tool": {
    "kind": "path",
    "of": "pvtocc",
    "short": "Occlusion grade",
    "patient": {
     "rl": 0
    }
   },
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "How is the occlusion graded on CT?",
   "line": "On CT, occlusion is graded by the remnant portal lumen. In this patient no lumen remains, a complete occlusion; a remnant lumen {>=50%} would be minimal occlusion.",
   "notes": "Doppler suggests the thrombus, and multiphase CT defines it. By the VALDIG criteria the remnant lumen (RL) is a percentage of the largest diameter of "
     + "the vein, read on CT or MRI in the portal venous phase, in a plane strictly perpendicular to the main portal vein. Partial occlusion is an RL under "
     + "{fact:share.under-50-pct} but not 0%, and complete occlusion an RL of 0%. The model does not draw the percentage; it is read on imaging. Drag Clot "
     + "size on the previous slide to see the Doppler change as the lumen narrows. Sources: Baveno VIII 9.2, 9.3.",
   "ask": [
    "CT shows a remnant portal lumen of 40%. How is the occlusion graded?",
    "Partial: the remnant lumen is {fact:share.lt-50-pct} but not 0%. Minimal is {fact:share.ge-50-pct}; complete is 0%."
   ],
   "question": "How does CT grade an occlusion by the remnant portal lumen?"
  },
  {
   "id": "cath",
   "cath": "result",
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "What does the HVPG say?",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "The thrombus is prehepatic, so the wedged and free hepatic venous pressures (WHVP, FHVP) stay normal and the HVPG is {hvpg}; the PPG of {ppg} shows the resistance.",
   "notes": "The WHVP reflects sinusoidal pressure, which lies downstream of the thrombus, so it stays normal however high the portal venous pressure rises "
     + "upstream. The PPG needs direct portal vein pressure measurement (transhepatic, at TIPS, or by EUS). In practice the diagnosis is made on imaging, and "
     + "a hemodynamic study is rarely needed. A normal HVPG with varices indicates that the resistance is not sinusoidal.",
   "ask": [
    "Varices, splenomegaly and a normal HVPG. What does the HVPG tell you?",
    "The resistance is not sinusoidal: look upstream, in the portal vein (prehepatic) or the portal tracts (presinusoidal)."
   ],
   "question": "Varices, splenomegaly and a normal HVPG. What does the HVPG tell you?"
  },
  {
   "id": "anticoag",
   "lens": "velocity",
   "preset": "pvt-acute",
   "params": {
    "anticoag": true
   },
   "days": 180,
   "lapse": {
    "seconds": 8
   },
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "ppg"
    ],
    "keepTiles": true,
    "title": "Portal pressure and PPG over six months"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "ppg",
    "pvVel"
   ],
   "key": [
    "ppg"
   ],
   "delta": "clot",
   "compare": [
    {
     "label": "Anticoagulation",
     "own": true
    },
    {
     "label": "No anticoagulation",
     "short": "None",
     "preset": "pvt-acute",
     "params": {},
     "days": 180,
     "title": "Without anticoagulation the portal vein stays occluded",
     "line": "Without anticoagulation the thrombus persists for 6 months and the PPG is still {ppg}; the collaterals enlarge and the varix reaches {varix}."
    }
   ],
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "Early anticoagulation, six months on",
   "line": "Anticoagulation is started at diagnosis and continued for {fact:interval.ge-6-months}. In this patient the vein recanalizes and the PPG falls to {ppg}. With a "
     + "normal liver the portal flow velocity is {pvVel}.",
   "notes": "Source: Baveno VIII 9.6, 9.8. In recent PVT without cirrhosis the thrombus rarely resolves spontaneously and recanalization follows early treatment, "
     + "so anticoagulation is given at a therapeutic dose (a strong recommendation), and the minimum duration is also a strong recommendation. The "
     + "thrombophilia workup should not delay it. Baveno VIII and AASLD 2024 give no recanalization rate, but EASL 2025 does: in a European prospective study "
     + "of recent PVT without cirrhosis, anticoagulation recanalized the portal vein in 39%, the splenic vein in 80% and the superior mesenteric vein in 73%, "
     + "and splenic vein obstruction and ascites predicted failure; in a retrospective study recanalization was 62% when treatment began within a week of "
     + "symptoms and under {fact:share.under-20-pct} when later. In this patient the thrombus clears completely over 6 months, the favorable case rather than "
     + "the average, and the cross-section at 6 months shows a fully patent lumen with no residual thrombus. In the untreated simulation the vein stays blocked "
     + "and the varices enlarge {fact:interval.within-6-months}. Splenomegaly and thrombocytopenia can also result from portal hypertension. "
     + "Cavernous transformation means a network of venous channels forms in or around the thrombosed portal vein (De Gaetano, PMID 7572494).",
   "ask": [
    "How long is anticoagulation continued for recent PVT without cirrhosis?",
    "{fact:interval.ge-6-months}, started as soon as possible (Baveno VIII 9.6, 9.8); long term when a permanent major risk factor remains (9.10)."
   ]
  },
  {
   "id": "path-pvtgrid",
   "lens": "velocity",
   "cam": "portal",
   "labels": [
    "CONF"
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
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "Can she stop at six months?",
   "line": "Her OCP use was a reversible risk factor; homozygous factor V Leiden is a permanent major one, which calls for long-term, therapeutic-dose anticoagulation.",
   "notes": "Baveno VIII Fig. 5 applies to PVT without cirrhosis. Two questions place the patient in one cell: was the thrombosis provoked by a reversible risk "
     + "factor in the last 3 months, and is there a permanent risk factor, and if so, is it major? Thrombophilia and myeloproliferative neoplasm are the "
     + "examples of major permanent factors the guideline gives; the supplement (Table S4) lists the factors, and puts only an isolated heterozygous factor V "
     + "G1691A or factor II G20210A mutation among the permanent factors that are not major. In that figure, blue cells mark a low risk of recurrence, gray an "
     + "intermediate or undetermined risk and red a high risk. She falls in the red cell whether or not the thrombosis was provoked, and the recommendation "
     + "there is strong. Had she carried an isolated heterozygous mutation, she would fall in the not-major column, where long-term DOACs at a lower dose can "
     + "be considered (a weak recommendation). After complete resolution of a reversible factor and with no permanent factor, stopping can be considered (a "
     + "weak recommendation). The minimum duration is a strong recommendation; an open vein alone does not end it, and a permanent factor rules out an early "
     + "stop. If the thrombus extended into the superior mesenteric or splenic vein and the vein is still occluded at 6 months, full-dose treatment may "
     + "continue for 6 more months, because late recanalization can still happen (a weak recommendation). Sources: Baveno VIII Fig. 5, Table "
     + "S4, 9.5, 9.8, 9.9, 9.10a, 9.10b, 9.10c.",
   "ask": [
    "PVT with no reversible and no permanent risk factor found. What does Baveno VIII Fig. 5 offer?",
    "A lower-dose DOAC can be considered for the long term (weak recommendation). Stopping is considered only after a reversible factor has resolved. The "
      + "same lower-dose option applies to a permanent factor that is not major, such as an isolated heterozygous factor V Leiden."
   ],
   "question": "At 6 months the vein is fully recanalized and the OCP has been stopped, but she is homozygous for factor V Leiden. Can anticoagulation be stopped?"
  },
  {
   "id": "cavernoma",
   "lens": "velocity",
   "preset": "pvt-chronic",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Occluded portal vein"
   },
   "tool": {
    "kind": "lumen",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "delta": "clot",
   "kicker": "Another patient",
   "site": "pre",
   "title": "What if the vein never reopens?",
   "line": "In another patient, never anticoagulated, a cavernoma, a network of porto-portal collaterals, forms around the occluded vein and carries the flow the "
     + "trunk cannot. Varices develop: look for them with endoscopy and treat them as in cirrhosis, with a nonselective beta-blocker or band ligation.",
   "notes": "Cavernous transformation develops within weeks to months. The cavernoma does not carry enough flow to decompress the portal system, so splenomegaly "
     + "and thrombocytopenia follow along with the varices. Long-term anticoagulation is advised when a thrombophilia persists. Large pericholedochal "
     + "collaterals can compress the bile duct (portal cholangiopathy). In children, PVT often follows umbilical vein catheterization or sepsis in infancy.",
   "ask": [
    "A child presents with variceal bleeding and normal liver tests. What is the likely cause?",
    "Chronic PVT with cavernous transformation: varices with a normal liver indicate prehepatic resistance."
   ]
  },
  {
   "id": "liver",
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "ssm"
   ],
   "key": [
    "lsm",
    "ssm"
   ],
   "delta": false,
   "kicker": "Months later",
   "site": "pre",
   "title": "Varices, and a normal liver",
   "line": "Liver stiffness (LSM) is {lsm} and the HVPG normal, yet spleen stiffness is {ssm}: varices with normal liver stiffness indicate prehepatic or presinusoidal resistance.",
   "notes": "Source: Baveno VIII 1.6, 9.11. The parenchyma is spared, so albumin and INR are usually normal too, and hepatic decompensation is rare. An LSM "
     + "{fact:lsm.lt-10-kpa} with signs of portal hypertension should raise suspicion of vascular liver disease: PVT, schistosomiasis or porto-sinusoidal "
     + "vascular disorder (PSVD). Doppler or CT distinguishes PVT from the others. Spleen stiffness remains elevated because it tracks portal venous pressure. "
     + "In PVT without cirrhosis, upper endoscopy (EGD) is performed at diagnosis and can be spared only when spleen stiffness is {fact:ssm.spare}; in this "
     + "patient it is well above that, so EGD is indicated.",
   "ask": [
    "Varices, platelets {plt} and an LSM of {lsm}. Which two causes do you consider first?",
    "PVT and presinusoidal disease such as schistosomiasis. In PVT, a spleen stiffness {fact:stiffness.ge-40-kpa} means EGD cannot be spared (Baveno VIII 9.11)."
   ],
   "question": "Varices, platelets {plt} and an LSM of {lsm}. Which two causes do you consider first?"
  },
  {
   "id": "base",
   "tick": "Before PVT",
   "preset": "csph",
   "params": {
    "nsbbGain": 0.7
   },
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pv"
   ],
   "key": [
    "pv"
   ],
   "kicker": "PVT in cirrhosis",
   "site": "sin",
   "title": "A man with cirrhosis at his surveillance ultrasound",
   "vignette": "A 61-year-old man with HCV cirrhosis, SVR 3 years ago, presents for his 6-month HCC surveillance ultrasound. His platelet count is {plt}.",
   "line": "He has CSPH, with a portal pressure of {pv} and a portal vein velocity of {pvVel}. Slower flow raises the risk of PVT, especially "
     + "{fact:flow.lt-15-cms}, and an elevated INR does not protect.",
   "causesHead": "Risk factors for PVT",
   "causes": [
    "Low portal vein velocity",
    "More advanced liver disease",
    "Abdominal surgery, especially splenectomy"
   ],
   "notes": "PVT becomes more common as cirrhosis advances, and of the local risk factors, slow flow was the strongest in one matched case-control "
     + "study (Stine 2018, 50 pairs): a portal vein velocity {fact:flow.lt-15-cms} carried a hazard ratio of 6.0 for later PVT, while the patients who stayed "
     + "free of it had faster flow. The INR reflects only the fall in procoagulant factors; synthesis of protein C and antithrombin falls too, so hemostasis "
     + "is rebalanced. Abdominal surgery, especially splenectomy, adds to the risk. Many thrombi are partial and found incidentally on surveillance imaging. "
     + "In the model he responds to a beta-blocker less than most patients do, which the Carvedilol slide shows.",
   "ask": [
    "Does an elevated INR protect a patient with cirrhosis from PVT?",
    "No: the natural anticoagulants (protein C, antithrombin) fall too, so hemostasis is rebalanced."
   ],
   "caseQ": "Does an elevated INR protect a patient with cirrhosis from PVT?"
  },
  {
   "id": "tumor",
   "params": {
    "thrombus": {
     "PV_TRUNK": 0.6
    }
   },
   "cam": "portal",
   "data": "tiles",
   "tiles": [
    "pv"
   ],
   "key": [
    "pv"
   ],
   "delta": "base",
   "kicker": "PVT in cirrhosis",
   "site": "pre",
   "title": "A new clot on the surveillance ultrasound",
   "question": "His ultrasound shows a new portal vein thrombus. What tells a bland clot from tumor thrombus?",
   "line": "The ultrasound shows a clot, not its nature. Contrast CT or MRI decides: a tumor thrombus enhances and expands the vein; a bland clot does not.",
   "ask": [
    "His ultrasound shows a new portal vein thrombus. What tells a bland clot from tumor thrombus?",
    "Contrast CT or MRI: enhancing soft tissue in the vein and expansion of the vessel suggest tumor thrombus."
   ],
   "notes": "On the 6-month surveillance ultrasound the main portal vein is always looked at, because many thrombi are found there by chance. The picture is "
     + "echogenic material in a distended vein with no flow, and the grayscale image alone does not separate the two. On contrast CT or MRI, unequivocal "
     + "enhancing soft tissue within the vein, restricted diffusion of the thrombus and expansion of the vessel are the most characteristic signs of "
     + "tumor (Cannella 2020, Diagn Interv Radiol 26:531, a review of the imaging). A tumor thrombus is macrovascular invasion by HCC, and the decision is "
     + "then about treating the cancer, not about anticoagulation; the slides that follow are for a bland clot. The model simulates a bland clot only."
  },
  {
   "id": "gradients",
   "question": "Will partial PVT raise the HVPG, the PPG or both?",
   "tick": "Partial PVT",
   "params": {
    "thrombus": {
     "PV_TRUNK": 0.6
    }
   },
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "IVCS"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "clot": true
   },
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "pvVel"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "delta": "base",
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "short": "Drop",
     "lens": "drop"
    }
   ],
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "kicker": "PVT in cirrhosis",
   "site": "pre",
   "title": "Partial PVT in cirrhosis",
   "line": "Thrombus fills over half the lumen. The WHVP reflects the sinusoids downstream, so the HVPG stays near {hvpg} and the PPG rises to {ppg}.",
   "notes": "On ultrasound a partial thrombus is echogenic material in the lumen, with color flow around it and a higher velocity through the narrowed segment (the "
     + "portal vein velocity tile reads it); an occlusive thrombus shows no flow. Contrast CT or MRI follows: first to exclude tumor thrombus from HCC, which "
     + "enhances in the arterial phase and expands the vein, then to map extension into the splenic and superior mesenteric veins, which guides treatment. PVT "
     + "adds a second, prehepatic site of resistance to the sinusoidal one, and only direct portal pressure measurement detects it, so the HVPG underestimates "
     + "portal pressure, and a TIPS gradient is measured from the portal vein itself. Tap Pressure drop: a second, smaller drop appears at the thrombus, "
     + "beside the larger sinusoidal one. The varices enlarge as the pressure upstream of the thrombus rises.",
   "ask": [
    "A patient with cirrhosis has partial PVT and an unchanged HVPG. Does that exclude the thrombus?",
    "No: the thrombus is prehepatic, so the HVPG cannot detect it. The PPG, from direct portal pressure measurement, does."
   ]
  },
  {
   "id": "carv",
   "tick": "Carvedilol",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "ripple": true,
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "hr"
   ],
   "key": [
    "pv"
   ],
   "delta": true,
   "kicker": "Before anticoagulation",
   "site": "sin",
   "title": "Which variceal prophylaxis before anticoagulation?",
   "line": "He responds to carvedilol less than most patients, but it still lowers portal pressure from {pv@gradients} to {pv} and prevents first variceal "
     + "bleeding, so anticoagulation can be started without waiting for a course of band ligation. Choose the anticoagulant by liver function: "
     + "low-molecular-weight heparin or a vitamin K antagonist, or a DOAC in Child–Pugh A and with caution in B, not in C.",
   "notes": "Source: Baveno VIII 3.15 and 3.18 for the NSBB, 8.10 for not delaying anticoagulation for band ligation, 9.6 for early anticoagulation. In vascular "
     + "liver disease, recanalization follows early anticoagulation. In cirrhosis with clinically significant portal hypertension (CSPH), Baveno VIII "
     + "recommends a nonselective beta-blocker (NSBB), preferably carvedilol, regardless of varices, and a patient on one needs no screening EGD. Endoscopic "
     + "variceal ligation (EVL), for a patient who cannot take an NSBB, takes several sessions and leaves post-banding ulcers that can bleed on "
     + "anticoagulation.",
   "ask": [
    "Which variceal prophylaxis suits a patient about to start anticoagulation?",
    "Carvedilol, if tolerated: it treats the portal hypertension, and post-banding ulcers can bleed on anticoagulation."
   ]
  },
  {
   "id": "untreated",
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "ppg"
   ],
   "key": [
    "pv"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Untreated PVT",
    "short": "Untreated PVT",
    "ticks": false,
    "lead": "If his thrombus filled under half the lumen and he took no anticoagulant.",
    "rule": "Baveno VIII 9.22, 9.26, 9.27",
    "rows": [
     "**Repeat imaging** {fact:imaging.within-6-weeks}, then {fact:imaging.every-3-months}",
     "If the thrombus **progresses**, start anticoagulation",
     "**TIPS** for main portal vein thrombosis that does not improve",
     "**TIPS first** if anticoagulation is contraindicated"
    ],
    "verdict": "After TIPS: no routine anticoagulation (9.28)."
   },
   "kicker": "Before anticoagulation",
   "site": "pre",
   "title": "Which clots are anticoagulated?",
   "line": "This thrombus fills more than half the trunk, and Baveno VIII advises considering anticoagulation. A smaller one may be left "
     + "untreated: repeat imaging {fact:imaging.within-6-weeks}, then {fact:imaging.every-3-months}, and anticoagulate if it progresses. Main portal vein thrombosis that does not "
     + "improve may need TIPS.",
   "notes": "Baveno VIII advises surveillance of an untreated PVT in cirrhosis, especially in patients listed for transplant, with anticoagulation if it "
     + "progresses (a weak recommendation). TIPS can be considered for main portal vein thrombosis that does not improve, in patients with complications of "
     + "portal hypertension and in transplant candidates. With a contraindication to anticoagulation, TIPS may be considered first for those complications (a "
     + "weak recommendation). After TIPS, routine anticoagulation is not recommended. If an anticoagulant is chosen, Baveno VIII names no preferred DOAC and "
     + "advises weighing age, frailty, renal function, decompensation and platelets <50K case by case. If variceal bleeding occurs with PVT, it is managed as "
     + "in patients without PVT; TIPS with portal vein recanalization is for selected patients with ascites, documented progression or transplant candidacy. "
     + "Sources: Baveno VIII 5.45, 9.22, 9.23, 9.25, 9.26, 9.27, 9.28.",
   "ask": [
    "A patient with cirrhosis has a recent portal trunk thrombus filling more than half the lumen. What is done, and what if it fills less?",
    "Baveno VIII advises considering anticoagulation for a recent trunk thrombus that is complete or fills {fact:share.gt-50-pct} of the lumen. A smaller thrombus is monitored: imaging "
      + "{fact:imaging.within-6-weeks}, then {fact:imaging.every-3-months}, and anticoagulation if it progresses (9.22)."
   ],
   "question": "A patient with cirrhosis has a recent portal trunk thrombus filling more than half the lumen. What is done, and what if it fills less?"
  },
  {
   "id": "pvt-anticoag",
   "lens": "velocity",
   "tick": "Anticoagulation",
   "params": {
    "anticoag": true
   },
   "days": 180,
   "lapse": {
    "seconds": 8
   },
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "ppg"
    ],
    "keepTiles": true,
    "title": "Portal pressure and PPG over six months"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "pvVel",
    "ppg"
   ],
   "key": [
    "pv"
   ],
   "delta": "gradients",
   "kicker": "Anticoagulation",
   "site": "sin",
   "title": "Six months of anticoagulation in cirrhosis",
   "line": "Anticoagulation can recanalize the portal vein {fact:anticoagulation.within-6-months}; in this patient the portal pressure falls to {pv}. The vein "
     + "flows slower, at {pvVel}, because the cirrhotic liver resists inflow.",
   "notes": "Source: Baveno VIII 9.18 to 9.21. Baveno VIII advises anticoagulation for transplant candidates with any PVT, and considers it for recent "
     + "partial ({fact:share.lt-50-pct} remnant lumen) or complete thrombosis of the main portal vein and for symptomatic PVT. Transplant candidates continue "
     + "it until transplant; other patients receive at least six months, and long-term use is considered whether or not the vein recanalizes. If it is "
     + "stopped, imaging at 1 month and then {fact:imaging.every-3-months} looks for recurrence or progression. In this patient the lumen is fully patent in "
     + "cross-section at 6 months, faster than in most patients. Baveno VIII and the AASLD 2024 portal hypertension guidance give no recanalization rate for "
     + "cirrhosis; EASL 2025 and the AASLD 2020 vascular guidance do. In a meta-analysis of 353 patients, anticoagulation gave recanalization "
     + "in 71% against 42% without it, and complete recanalization in 53% against 33%, with less progression (9% against 33%). An individual-patient "
     + "meta-analysis of 500 patients with mostly non-occlusive PVT gave 58% against 33%, and anticoagulation lowered all-cause mortality (subdistribution "
     + "HR 0.6), independent of recanalization, which is a reason to treat. The AASLD 2020 vascular guidance adds that PVT in cirrhosis recanalizes "
     + "spontaneously in up to 40% (Northup, Hepatology 2021). Sources: PMID 33219529.",
   "ask": [
    "The portal vein has recanalized after 6 months of anticoagulation in cirrhosis. Must anticoagulation be stopped?",
    "No. Baveno VIII 9.20: continue for {fact:interval.ge-6-months}, and consider long-term use whether or not the vein recanalizes; transplant candidates continue until transplant."
   ],
   "question": "After 6 months of anticoagulation in cirrhosis the portal vein has recanalized. Is anticoagulation stopped?"
  },
  {
   "id": "course",
   "cam": "fit",
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "base",
    "title": "Pressures across the course",
    "bands": [
     "carvedilol",
     "anticoag"
    ],
    "gap": "clot"
   },
   "kicker": "Anticoagulation",
   "site": "sin",
   "title": "The course on one chart",
   "line": "The gap between the portal pressure and WHVP lines is the pressure drop across the thrombus; imaging, not the HVPG, shows whether the vein has recanalized.",
   "notes": "The chart plots portal pressure, WHVP, FHVP and the HVPG at each step. The imaging is Doppler or CT; after anticoagulation is stopped, Baveno VIII "
     + "schedules it at 1 month and then {fact:anticoagulation.every-3-months}. Sources: Baveno VIII 9.21.",
   "ask": [
    "How is recanalization checked?",
    "By repeat imaging, Doppler or CT, not by the HVPG, which does not follow the thrombus."
   ],
   "question": "How is recanalization checked?"
  },
  {
   "id": "relation",
   "preset": "pvt-acute",
   "cam": "portal",
   "labels": [
    "CONF",
    "RHV",
    "SIN_R"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "clot": true
   },
   "tool": {
    "kind": "curve",
    "x": "clot",
    "xFrom": 0,
    "xTo": 100,
    "xCuts": [
     50
    ],
    "param": "thrombus.PV_TRUNK",
    "from": 0,
    "to": 1,
    "step": 0.05,
    "lines": [
     "ppg",
     "hvpg"
    ],
    "oneScale": true,
    "ends": true
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "pre",
   "title": "Clot size against the PPG and the HVPG",
   "line": "The PPG barely moves until thrombus fills half the lumen, then climbs steeply, to {ppg} at complete occlusion. The HVPG stays normal throughout, and is {hvpg} at occlusion.",
   "notes": "Each point is the same normal liver with a thrombus filling more of the portal vein lumen, with the PPG and the HVPG on the same scale. A smaller "
     + "thrombus barely changes the gradient; a larger one accounts for most of the pressure drop, and complete occlusion raises the PPG about sevenfold. The "
     + "WHVP reflects sinusoidal pressure, downstream of the thrombus. Baveno VIII considers anticoagulation for recent partial ({fact:share.lt-50-pct} "
     + "remnant lumen) or complete thrombosis of the main portal vein. The model has no collaterals yet at this point, as in recent PVT. Portal vein "
     + "thrombosis is a prehepatic cause of portal hypertension. Sources: Baveno VIII 9.19; AASLD 2024 Table 1.",
   "ask": [
    "A patient with PVT has an HVPG of 3 mmHg. Does that rule out portal hypertension?",
    "No. The thrombus is prehepatic, so the WHVP does not reflect the portal pressure upstream of it."
   ],
   "params": {
    "thrombus": {
     "PV_TRUNK": 1
    }
   }
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "hvpg",
    "ppg",
    "plt",
    "wave"
   ],
   "wave": "PV_TRUNK",
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true,
     "note": [
      "Normal portal flow"
     ]
    },
    {
     "id": "clot",
     "kicker": "No cirrhosis",
     "title": "Acute thrombosis",
     "note": [
      "Portal vein occluded"
     ]
    },
    {
     "id": "cavernoma",
     "kicker": "No cirrhosis",
     "title": "Cavernoma",
     "note": [
      "Collaterals around the occlusion"
     ]
    },
    {
     "id": "base",
     "kicker": "Cirrhosis",
     "title": "Before PVT",
     "note": [
      "CSPH, slow portal flow"
     ]
    },
    {
     "id": "gradients",
     "kicker": "Cirrhosis",
     "title": "Partial PVT",
     "note": [
      "Thrombus over half the lumen"
     ]
    },
    {
     "id": "pvt-anticoag",
     "kicker": "Carvedilol + anticoagulation",
     "title": "At 6 months",
     "note": [
      "Portal vein recanalized"
     ]
    }
   ],
   "kicker": "Summary",
   "title": "Across six patients, PVT raises the PPG and not the HVPG",
   "line": "The resistance is prehepatic, so the HVPG barely changes; the PPG rises because the resistance is in the portal vein itself.",
   "notes": "Without cirrhosis, LSM and hepatic synthetic function are normal. In cirrhosis PVT adds to the sinusoidal resistance without changing the WHVP. Look "
     + "for PVT on every surveillance ultrasound, treat the thrombus with early anticoagulation, and manage the varices as in cirrhosis.",
   "ask": [
    "PVT with a normal liver: which measurement stays normal?",
    "The HVPG, because the sinusoids are downstream of the thrombus. In cirrhosis PVT adds to the PPG, not the HVPG."
   ],
   "note": [
    "Finding"
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
