// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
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
   "After six months of anticoagulation the PPG falls from {ppg@clot} to {ppg@anticoag} and the HVPG stays normal, {hvpg@clot} before and {hvpg@anticoag} after. What explains the fall in the PPG with no change in the HVPG?",
   "The portal vein recanalized, so the prehepatic resistance fell. The resistance was never sinusoidal, so the HVPG did not respond."
  ]
 ],
 "summary": "Prehepatic resistance from PVT: acute thrombosis on Doppler, the normal HVPG and high PPG, cavernous transformation months later, and partial PVT in cirrhosis from diagnosis to 6 months of anticoagulation.",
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
   "title": "Acute occlusive portal vein thrombosis (PVT) stops flow",
   "vignette": "A 39-year-old woman with homozygous factor V Leiden who takes an OCP has had 4 days of constant periumbilical pain. Her liver tests and platelet count are normal.",
   "caseQ": "Besides the thrombus, what must her CT look for?",
   "line": "Portal pressure rises steeply upstream of the thrombus; contrast CT confirms the thrombus and shows any extension into the superior mesenteric vein, which risks mesenteric ischemia.",
   "notes": "Source: Baveno VIII 9.2, 9.6 to 9.8. Acute portal vein thrombosis presents with abdominal pain, sometimes fever, or is found incidentally on imaging. Doppler ultrasound is the first-line test, and multiphase CT also assesses local factors (9.2). Look for a cause: a myeloproliferative neoplasm (test for JAK2), an inherited thrombophilia, local inflammation (pancreatitis, appendicitis, diverticulitis), abdominal surgery or cirrhosis (9.4, 9.5). With superior mesenteric extension, look for clinical and radiological signs of intestinal ischemia (9.7). Without cirrhosis, recent PVT rarely resolves spontaneously, and recanalization is more likely the earlier anticoagulation is started, so therapeutic anticoagulation is started at once (9.6) and continued for at least {fact:anticoagulation.atleast-6-months} (9.8).",
   "ask": [
    "What does Doppler show in acute occlusive PVT?",
    "No flow in the main portal vein; an acute thrombus can be nearly anechoic, so the absent color Doppler signal matters more than the grayscale image. Doppler is the first-line test and multiphase CT confirms it (Baveno VIII 9.2)."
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
   "title": "CT grades the occlusion by the remnant lumen",
   "line": "On CT, occlusion is graded by the remnant portal lumen. Here no lumen remains, a complete occlusion; a remnant lumen {>=50%} would be minimal occlusion.",
   "notes": "Doppler suggests the thrombus and multiphase CT confirms it (Baveno VIII 9.2). By the VALDIG criteria the remnant lumen (RL) is a percentage of the largest diameter of the vein, read on CT or MRI in the portal venous phase, in a plane strictly perpendicular to the main portal vein (9.3). Partial occlusion is an RL under {fact:share.under-50-pct} but not 0%, and complete occlusion an RL of 0%. The model does not draw the percentage; it is read on imaging. Drag Clot size on the previous slide to see the Doppler change as the lumen narrows.",
   "ask": [
    "CT shows a remnant portal lumen of 40%. How is the occlusion graded?",
    "Partial: the remnant lumen is {fact:share.lt-50-pct} but not 0%. Minimal is {fact:share.ge-50-pct}; complete is 0%."
   ]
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
   "title": "HVPG is normal in PVT",
   "eq": [
    "<mi>PPG</mi><mo>=</mo><msub><mi>P</mi><mtext>portal vein</mtext></msub><mo>−</mo><msub><mi>P</mi><mtext>IVC</mtext></msub>"
   ],
   "line": "The thrombus is prehepatic, so the wedged and free hepatic venous pressures (WHVP, FHVP) stay normal and the HVPG is {hvpg}; the PPG of {ppg} shows the resistance.",
   "notes": "The WHVP reflects sinusoidal pressure, downstream of the thrombus, however high the portal venous pressure. The PPG needs direct portal vein pressure measurement (transhepatic, at TIPS, or by EUS). In practice the diagnosis is made on imaging, and a hemodynamic study is rarely needed. A normal HVPG with varices indicates that the resistance is not sinusoidal.",
   "ask": [
    "Varices, splenomegaly and an HVPG of 3 mmHg. What does the HVPG tell you?",
    "The resistance is not sinusoidal: look upstream, in the portal vein (prehepatic) or the portal tracts (presinusoidal)."
   ]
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
    "ppg"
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
   "title": "Early anticoagulation can recanalize the portal vein",
   "line": "Start anticoagulation at once and continue it for {fact:interval.ge-6-months}; here the vein recanalizes and the PPG falls to {ppg}.",
   "notes": "Source: Baveno VIII 9.6, 9.8. In recent PVT without cirrhosis the thrombus rarely resolves spontaneously and recanalization follows early treatment, so anticoagulation is given at a therapeutic dose (9.6, strong), and the minimum duration is also a strong recommendation (9.8, strong). The thrombophilia workup should not delay it. Baveno VIII and AASLD 2024 give no recanalization rate, but EASL 2025 does: in a European prospective study of recent PVT without cirrhosis, anticoagulation recanalized the portal vein in 39%, the splenic vein in 80% and the superior mesenteric vein in 73%, and splenic vein obstruction and ascites predicted failure; in a retrospective study recanalization was 62% when treatment began within a week of symptoms and under {fact:share.under-20-pct} when later. In the model the thrombus clears completely over 6 months, the favorable case, not the average; untreated, it persists, and within {fact:interval.within-6-months} the varices enlarge, splenomegaly develops and the platelet count falls: the cavernous transformation of a later slide.",
   "ask": [
    "How long is anticoagulation continued for recent PVT without cirrhosis?",
    "{fact:interval.ge-6-months}, started as soon as possible (Baveno VIII 9.6, 9.8); long term when a permanent major risk factor remains (9.10)."
   ]
  },
  {
   "id": "anticoag-lumen",
   "lens": "velocity",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "lumen",
    "vessel": "PV_TRUNK"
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
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "At 6 months the portal vein lumen is fully recanalized",
   "line": "In the model, the main portal vein lumen is fully patent in cross-section, with no residual thrombus. In this patient, who has a normal liver, the portal flow velocity is {pvVel}.",
   "notes": "Source: Baveno VIII 9.6, 9.8. The same patient as the slide before. Full recanalization is the favorable case: EASL 2025 gives 39% recanalization of the portal vein with anticoagulation in recent PVT without cirrhosis, and without recanalization cavernous transformation develops (next slides).",
   "ask": [
    "What does the cross-section show after 6 months of early anticoagulation in the model?",
    "A fully patent lumen with no residual thrombus. That is the favorable case: in a minority of anticoagulated patients without cirrhosis does the portal vein reopen completely."
   ]
  },
  {
   "id": "path-pvtdur",
   "lens": "velocity",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "path",
    "of": "pvtdur",
    "short": "Duration",
    "patient": {
     "at": "6",
     "rec": true,
     "rev": true,
     "perm": true,
     "ext": false
    }
   },
   "kicker": "Acute thrombosis",
   "site": "pre",
   "title": "At 6 months, her risk factors set the duration",
   "line": "The work-up of a first PVT looks for her risk factors: a myeloproliferative neoplasm (test for JAK2), an inherited thrombophilia, local inflammation or surgery, and cirrhosis (9.4, 9.5). Anticoagulation was started at once and given for {fact:interval.ge-6-months}. With the vein recanalized, whether to continue it depends on her risk factors, not on imaging.",
   "notes": "For recent PVT without cirrhosis Baveno VIII advises a therapeutic dose (9.6) and a search for intestinal ischemia when the thrombus extends into the superior mesenteric vein (9.7). The minimum duration is a strong recommendation (9.8, strong). Stopping may be considered, as a weak recommendation, only when the vein is fully recanalized at 3 months, the reversible risk factor has resolved and there is no permanent one. She has homozygous factor V Leiden, a permanent factor, so early discontinuation is not an option. If the thrombus had extended into the superior mesenteric or splenic vein and the vein were still occluded at 6 months, full-dose treatment may continue for 6 more months, because late recanalization can still happen (9.9, weak). The long-term plan follows the type of factor (9.10), on the grid of the next slide. Recanalization and both risk factors are case facts; the model shows only the recanalized vein.",
   "ask": [
    "At 3 months the vein is fully recanalized and the OCP has been stopped, but she is homozygous for factor V Leiden. Can anticoagulation be stopped?",
    "No. Stopping is considered only with no permanent risk factor. She completes {fact:interval.ge-6-months}, then the long-term plan is set by her risk factors."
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
   "title": "A permanent major risk factor means long-term anticoagulation",
   "line": "Her OCP use was a reversible risk factor; homozygous factor V Leiden is a permanent major one. That column calls for long-term, therapeutic-dose anticoagulation.",
   "notes": "This is Fig. 5 of Baveno VIII, for PVT without cirrhosis. Two questions place the patient in one cell: was the thrombosis provoked by a reversible risk factor in the last 3 months, and is there a permanent risk factor, and if so, is it major? Thrombophilia and myeloproliferative neoplasm are the examples of major permanent factors the guideline gives (9.5); the supplement (Table S4) lists the factors, and puts only an isolated heterozygous factor V G1691A or factor II G20210A mutation among the permanent factors that are not major. In the figure the cells are blue for a low risk of recurrence, gray for an intermediate or undetermined risk and red for a high risk. She falls in the red cell whether or not the thrombosis was provoked, and the recommendation there is strong (9.10a, strong). Had she carried an isolated heterozygous mutation, she would fall in the not-major column, where long-term DOACs at a lower dose can be considered (9.10b, weak). After complete resolution of a reversible factor and with no permanent factor, stopping can be considered (9.10c, weak).",
   "ask": [
    "PVT with no reversible and no permanent risk factor found. What does Baveno VIII Fig. 5 offer?",
    "A lower-dose DOAC can be considered for the long term (weak recommendation). Stopping is considered only after a reversible factor has resolved. The same lower-dose option applies to a permanent factor that is not major, such as an isolated heterozygous factor V Leiden."
   ]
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
   "title": "Without recanalization, a cavernoma develops",
   "line": "In another patient, never anticoagulated, a cavernoma, a network of porto-portal collaterals, forms around the occluded vein and carries the flow the trunk cannot. Varices develop: look for them with endoscopy and treat them as in cirrhosis, with a nonselective beta-blocker or band ligation.",
   "notes": "Cavernous transformation develops within weeks to months. The cavernoma does not carry enough flow to decompress the portal system, so splenomegaly and thrombocytopenia follow along with the varices. Long-term anticoagulation is advised when a thrombophilia persists. Large pericholedochal collaterals can compress the bile duct (portal cholangiopathy). In children, PVT often follows umbilical vein catheterization or sepsis in infancy.",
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
   "title": "The liver parenchyma is normal",
   "line": "Liver stiffness (LSM) is {lsm} and the HVPG normal, yet spleen stiffness is {ssm}: varices with normal liver stiffness indicate prehepatic or presinusoidal resistance.",
   "notes": "Source: Baveno VIII 1.6, 9.11. The parenchyma is spared, so albumin and INR are usually normal too, and hepatic decompensation is rare. An LSM {fact:lsm.lt-10-kpa} with signs of portal hypertension should raise suspicion of vascular liver disease (1.6): PVT, schistosomiasis or porto-sinusoidal vascular disorder (PSVD). Doppler or CT distinguishes PVT from the others. Spleen stiffness remains elevated because it tracks portal venous pressure. In PVT without cirrhosis, EGD is performed at diagnosis and can be spared only when spleen stiffness is {fact:ssm.spare} (9.11); here it is well above that, so EGD is indicated.",
   "ask": [
    "Varices, platelets 70K and an LSM of 5 kPa. Which two causes do you consider first?",
    "PVT and presinusoidal disease such as schistosomiasis. In PVT, a spleen stiffness {fact:stiffness.ge-40-kpa} means EGD cannot be spared (Baveno VIII 9.11)."
   ]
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
   "title": "Cirrhosis predisposes to PVT",
   "vignette": "A 61-year-old man with HCV cirrhosis, SVR 3 years ago, presents for his 6-month HCC surveillance ultrasound. His platelet count is 88K.",
   "line": "He has CSPH, with a portal pressure of {pv}. Slow portal vein flow, especially {fact:flow.lt-15-cms}, raises the risk of PVT, and an elevated INR does not protect.",
   "causesHead": "Risk factors for PVT",
   "causes": [
    "Low portal vein velocity",
    "More advanced liver disease",
    "Abdominal surgery, especially splenectomy"
   ],
   "notes": "PVT becomes more common as cirrhosis advances, and of the local risk factors, slow flow is the strongest. The INR reflects only the fall in procoagulant factors; synthesis of protein C and antithrombin falls too, so hemostasis is rebalanced. Abdominal surgery, especially splenectomy, adds to the risk. Many thrombi are partial and found incidentally on surveillance imaging. In the model he responds to a beta-blocker less than most patients do, which the Carvedilol slide shows.",
   "ask": [
    "Does an elevated INR protect a patient with cirrhosis from PVT?",
    "No: the natural anticoagulants (protein C, antithrombin) fall too, so hemostasis is rebalanced."
   ]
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
   "title": "HVPG stays near its baseline while the PPG rises",
   "line": "Thrombus fills over half the lumen. The WHVP reflects the sinusoids downstream, so the HVPG stays near {hvpg} and the PPG rises to {ppg}.",
   "notes": "On ultrasound a partial thrombus is echogenic material in the lumen, with color flow around it and a higher velocity through the narrowed segment (the portal vein velocity tile reads it); an occlusive thrombus shows no flow. Contrast CT or MRI follows: first to exclude tumor thrombus from HCC, which enhances in the arterial phase and expands the vein, then to map extension into the splenic and superior mesenteric veins, which guides treatment. PVT adds a second, prehepatic site of resistance to the sinusoidal one, and only direct portal pressure measurement detects it, so the HVPG underestimates portal pressure, and a TIPS gradient is measured from the portal vein itself. Tap Pressure drop: a second, smaller drop appears at the thrombus, beside the larger sinusoidal one. The varices enlarge as the pressure upstream of the thrombus rises.",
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
   "title": "Carvedilol, then anticoagulation without delay",
   "line": "He responds to carvedilol less than most patients, but it still lowers portal pressure from {pv@gradients} to {pv} and prevents first variceal bleeding, so anticoagulation can be started without waiting for a course of band ligation. Choose the anticoagulant by liver function: low-molecular-weight heparin or a vitamin K antagonist, or a DOAC in Child–Pugh A and with caution in B, not in C.",
   "notes": "Source: Baveno VIII 3.15 and 3.18 for the NSBB, 8.10 for not delaying anticoagulation for band ligation. In vascular liver disease, recanalization follows early anticoagulation (9.6). In cirrhosis with clinically significant portal hypertension (CSPH), Baveno VIII recommends an NSBB, preferably carvedilol, regardless of varices, and a patient on one needs no screening EGD. EVL, for a patient who cannot take an NSBB, takes several sessions and leaves post-banding ulcers that can bleed on anticoagulation.",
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
     "**Repeat imaging** within {fact:imaging.within-6-weeks}, then every {fact:imaging.every-3-months}",
     "If the thrombus **progresses**, start anticoagulation",
     "**TIPS** for main portal vein thrombosis that does not improve",
     "**TIPS first** if anticoagulation is contraindicated"
    ],
    "verdict": "After TIPS: no routine anticoagulation (9.28)."
   },
   "kicker": "Before anticoagulation",
   "site": "pre",
   "title": "Recent clot over half the lumen: anticoagulate; less: monitor",
   "line": "This thrombus fills more than half the trunk, so anticoagulate at once. A smaller one may be left untreated: repeat imaging within {fact:imaging.within-6-weeks}, then every {fact:imaging.every-3-months}, and anticoagulate if it progresses. Main portal vein thrombosis that does not improve may need TIPS.",
   "notes": "Baveno VIII 9.22: that surveillance of an untreated PVT in cirrhosis applies especially to patients listed for transplant, and anticoagulation on progression is a weak recommendation. 9.26: TIPS can be considered there in patients with complications of portal hypertension and in transplant candidates. 9.27: with a contraindication to anticoagulation, TIPS may be considered first for those complications (weak). 9.28: after TIPS, routine anticoagulation is not recommended. If an anticoagulant is chosen, 9.25 names no preferred DOAC, and 9.23 says to weigh age, frailty, renal function, decompensation and platelets <50K case by case. If variceal bleeding occurs with PVT, manage it as in patients without PVT; TIPS with portal vein recanalization is for selected patients with ascites, documented progression or transplant candidacy (5.45).",
   "ask": [
    "A patient with cirrhosis has a recent portal trunk thrombus filling more than half the lumen. What is done, and what if it fills less?",
    "Anticoagulate: Baveno VIII advises it for a recent complete or {fact:share.gt-50-pct} trunk thrombus. A smaller thrombus is monitored: imaging within {fact:imaging.within-6-weeks}, then every {fact:imaging.every-3-months}, and anticoagulation if it progresses (9.22)."
   ]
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
    "ppg"
   ],
   "key": [
    "pv"
   ],
   "delta": "gradients",
   "kicker": "Anticoagulation",
   "site": "sin",
   "title": "Anticoagulation recanalizes the portal vein over months",
   "line": "In cirrhosis, anticoagulation can recanalize the portal vein within {fact:anticoagulation.within-6-months}; here the portal pressure falls to {pv}.",
   "notes": "Source: Baveno VIII 9.18 to 9.21. Baveno VIII advises anticoagulation for transplant candidates with any PVT (9.18), and considers it for recent partial ({fact:share.lt-50-pct} remnant lumen) or complete thrombosis of the main portal vein and for symptomatic PVT (9.19). Transplant candidates continue it until transplant; other patients receive at least six months, and long-term use is considered whether or not the vein recanalizes (9.20). If it is stopped, imaging at 1 month and then every {fact:imaging.every-3-months} looks for recurrence or progression (9.21). Baveno VIII and AASLD 2024 give no recanalization rate for cirrhosis; EASL 2025 does. In a meta-analysis of 353 patients, anticoagulation gave recanalization in 71% against 42% without it, and complete recanalization in 53% against 33%, with less progression (9% against 33%); an individual-patient meta-analysis of 500 patients with mostly non-occlusive PVT gave 58% against 33%, and anticoagulation lowered all-cause mortality (subdistribution HR 0.6), independent of recanalization, which is a reason to treat. AASLD 2020 adds that PVT in cirrhosis recanalizes spontaneously in up to 40%.",
   "ask": [
    "The portal vein has recanalized after 6 months of anticoagulation in cirrhosis. Must anticoagulation be stopped?",
    "No. Baveno VIII 9.20: continue for {fact:interval.ge-6-months}, and consider long-term use whether or not the vein recanalizes; transplant candidates continue until transplant."
   ]
  },
  {
   "id": "pvt-anticoag-lumen",
   "lens": "velocity",
   "cam": "portal",
   "terms": [
    "pv"
   ],
   "tool": {
    "kind": "lumen",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "ppg",
    "pvVel"
   ],
   "key": [
    "pv"
   ],
   "delta": "gradients",
   "kicker": "Anticoagulation",
   "site": "sin",
   "title": "The portal vein lumen is patent again",
   "line": "After 6 months of anticoagulation, the main portal vein lumen is free of thrombus in cross-section. In this patient, who has cirrhosis, the recanalized vein flows slower, at {pvVel}, because the cirrhotic liver resists portal inflow.",
   "notes": "Source: Baveno VIII 9.18 to 9.21. The same patient as the slide before. The model's recanalization is faster than in most patients with cirrhosis: EASL 2025 gives recanalization in 71% with anticoagulation against 42% without, and complete recanalization in 53% against 33%.",
   "ask": [
    "The lumen is patent again at 6 months. Is anticoagulation stopped?",
    "Not on that basis alone. Continue for {fact:interval.ge-6-months}, and consider long-term use whether or not the vein recanalizes (Baveno VIII 9.20)."
   ]
  },
  {
   "id": "course",
   "cam": "fit",
   "tool": {
    "kind": "trace",
    "range": "talk",
    "since": "base",
    "title": "The course on one chart",
    "bands": [
     "carvedilol",
     "anticoag"
    ],
    "gap": "clot"
   },
   "kicker": "Anticoagulation",
   "site": "sin",
   "title": "Portal pressure tracked the thrombus; the HVPG did not",
   "line": "The gap between the portal pressure and WHVP lines is the pressure drop across the thrombus; imaging, not the HVPG, shows whether the vein has recanalized.",
   "notes": "The chart plots portal pressure, WHVP, FHVP and the HVPG at each step. The imaging is Doppler or CT, and after anticoagulation is stopped, Baveno VIII 9.21 sets it at 1 month and then every {fact:anticoagulation.every-3-months}.",
   "ask": [
    "How is recanalization checked?",
    "By repeat imaging, Doppler or CT, not by the HVPG, which does not follow the thrombus."
   ]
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
   "title": "PVT raises the PPG, not the HVPG",
   "line": "The PPG barely moves until thrombus fills half the lumen, then climbs steeply, to {ppg} at complete occlusion. The HVPG stays normal throughout, and is {hvpg} at occlusion.",
   "notes": "Each point is a normal liver with thrombus filling more of the portal vein lumen, the PPG and the HVPG on the same scale. A smaller thrombus barely changes the gradient; a larger one accounts for most of the pressure drop, and complete occlusion raises the PPG about sevenfold. The WHVP reflects sinusoidal pressure, downstream of the thrombus. Baveno VIII considers anticoagulation for recent partial ({fact:share.lt-50-pct} remnant lumen) or complete thrombosis of the main portal vein (9.19). The model has no collaterals yet at this point, as in recent PVT. (Baveno VIII 9.19; AASLD 2024 Table 1 puts portal vein thrombosis at the prehepatic level.)",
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
   "line": "The resistance is prehepatic, so the HVPG barely changes; the PPG rises because the portal vein itself carries the resistance.",
   "notes": "Without cirrhosis, LSM and hepatic synthetic function are normal. In cirrhosis PVT adds to the sinusoidal resistance without changing the WHVP. Look for PVT on every surveillance ultrasound, treat the thrombus with early anticoagulation, and manage the varices as in cirrhosis.",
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
