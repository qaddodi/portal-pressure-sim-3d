// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const BUDD_CHIARI_DATA: CopiedDeck = {
 "id": "budd-chiari",
 "level": "advanced",
 "title": "Budd–Chiari syndrome, step by step",
 "minutes": 11,
 "summary": "Budd–Chiari syndrome from diagnosis and its causes through the four steps of management, the choice of anticoagulant, assessment of response, acute liver failure and HCC surveillance.",
 "objectives": [
  "Diagnose Budd–Chiari, say why biopsy is rarely needed, and list its causes",
  "Name the four steps of management in order, and choose the anticoagulant",
  "Assess response, and manage acute liver failure"
 ],
 "checks": [
  [
   "A young man has tender hepatomegaly and new ascites. When is BCS considered, and how is it diagnosed?",
   "In any acute, acute-on-chronic or chronic liver disease. Imaging shows hepatic venous outflow obstruction, or hepatic vein collaterals with no patent hepatic vein; biopsy is not needed (Baveno VIII 8.24 to 8.26)."
  ],
  [
   "Name the four steps of management for BCS, in order.",
   "Anticoagulation, recanalization with or without a stent, TIPS, and liver transplant (Baveno VIII 8.31)."
  ],
  [
   "After 2 weeks ascites reaccumulates more slowly, but bilirubin and INR are unchanged. Has he improved?",
   "Not yet. Response is assessed on ascites, bilirubin, creatinine and INR together, about {fact:interval.every-2-weeks} (Baveno VIII 8.35)."
  ],
  [
   "Why is a standard TIPS not possible when all three hepatic veins are occluded, and what is done instead?",
   "A TIPS starts in a hepatic vein, and none can be catheterized. A direct intrahepatic portosystemic shunt (DIPS) runs from the IVC through the caudate lobe to the portal vein."
  ]
 ],
 "sections": [
  [
   "What it is",
   [
    "What it is"
   ]
  ],
  [
   "Stepwise management",
   [
    "Stepwise management"
   ]
  ],
  [
   "Response and risks",
   [
    "Response and risks"
   ]
  ]
 ],
 "topic": "more",
 "short": "Budd–Chiari syndrome",
 "head": "Budd–Chiari",
 "slides": [
  {
   "id": "bcs",
   "preset": "budd-chiari",
   "cam": "hepatic",
   "terms": [
    "hv",
    "ivc"
   ],
   "mark": {
    "edges": [
     "RHV_IVC",
     "MHV_IVC",
     "LHV_IVC"
    ],
    "clot": true
   },
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "whatIf": {
    "label": "Right hepatic vein thrombus",
    "param": "thrombus.RHV_IVC",
    "min": 0,
    "max": 1,
    "step": 0.05,
    "ends": [
     "None",
     "Occlusive"
    ]
   },
   "vignette": "A 34-year-old man with polycythemia vera has had 3 weeks of right upper quadrant pain and increasing abdominal girth. He has tender hepatomegaly.",
   "kicker": "What it is",
   "site": "post",
   "title": "A man with polycythemia vera and a swollen abdomen",
   "line": "The [hepatic veins](hv) are occluded, so the liver is congested. Portal pressure rises to {pv}, and {asc} of ascites accumulates.",
   "notes": "Source: Baveno VIII 8.3, 8.21 to 8.23. Budd–Chiari syndrome (BCS) is hepatic venous outflow obstruction at any level from the small hepatic veins to the cavoatrial junction, and it is the preferred name for any obstruction of the hepatic venous outflow tract. It is secondary when caused by extrinsic compression or by a tumor or parasite within the lumen, and primary otherwise. Vascular liver diseases in adults without cirrhosis often have more than one cause, which may be occult, so the workup is thorough. In this patient all three hepatic veins are occluded.",
   "ask": [
    "Where can the obstruction lie in Budd–Chiari syndrome?",
    "At any level from the small hepatic veins to the cavoatrial junction, where the IVC enters the right atrium (Baveno VIII 8.21)."
   ],
   "caseQ": "What is the likely diagnosis, and where can the obstruction lie?"
  },
  {
   "id": "dx",
   "cam": "liver",
   "terms": [
    "hv",
    "caudate"
   ],
   "marks": [
    {
     "organ": "caudate",
     "label": "Caudate lobe",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "What it is",
   "site": "post",
   "title": "How is it diagnosed?",
   "line": "Consider BCS in any acute, acute-on-chronic or chronic liver disease. Imaging that shows the obstructed vein or collaterals makes the diagnosis without biopsy. An enlarged [caudate lobe](caudate) supports it.",
   "notes": "Source: Baveno VIII 8.24 to 8.27. The presentation is highly variable. Collaterals count as evidence only when no hepatic vein is patent. A biopsy is reserved for suspected small hepatic vein disease when imaging finds no large vein obstruction. On Doppler the hepatic vein flow is absent or reversed. The caudate lobe drains straight into the IVC through its own short veins, so it is spared and hypertrophies, but its enlargement is not itself diagnostic. This is a clinical imaging sign, not a Baveno VIII statement.",
   "ask": [
    "When is a liver biopsy needed in suspected Budd–Chiari syndrome?",
    "Only when imaging does not show a large hepatic vein obstruction and small hepatic vein disease is suspected (Baveno VIII 8.27)."
   ],
   "question": "How is Budd–Chiari syndrome diagnosed, and when is a liver biopsy needed?"
  },
  {
   "id": "cause",
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "kicker": "What it is",
   "site": "post",
   "title": "What made his veins clot?",
   "question": "He has polycythemia vera. Is the search for a cause finished?",
   "line": "Causes are often several, some occult. Test for thrombophilia, antiphospholipid antibodies, JAK2 V617F (then CALR, marrow) and paroxysmal nocturnal hemoglobinuria; ask about hormones.",
   "ask": [
    "A man with polycythemia vera has Budd–Chiari syndrome. Is the search for a cause finished?",
    "No. Adults without cirrhosis often have more than one cause, which may be occult, so the work-up is systematic and thorough (Baveno VIII 8.3)."
   ],
   "notes": "Source: Baveno VIII 8.3, 8.15. In adults without cirrhosis, vascular liver diseases are often associated with more than one etiological factor, which may be occult at presentation, so Baveno VIII makes a strong recommendation for a comprehensive work-up. The EASL 2016 guideline on vascular diseases of the liver details it: inherited and acquired thrombophilia (protein S, protein C, antithrombin, factor V Leiden, the prothrombin gene variant, and antiphospholipid antibodies, repeated later if positive); a myeloproliferative neoplasm (JAK2 V617F first, then CALR if it is negative, then bone marrow histology and a hematologist); paroxysmal nocturnal hemoglobinuria (PNH); autoimmune disorders. Oral contraceptives and pregnancy are risk factors, which is why Baveno VIII counsels women with vascular liver disease on non-estrogen contraception. Finding one cause does not end the search, and the cause changes the plan: with a myeloproliferative neoplasm anticoagulation is indefinite and the neoplasm is treated. This patient is already known to have polycythemia vera; the model does not simulate the cause."
  },
  {
   "id": "ladder",
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Stepwise management",
    "short": "Four steps",
    "ticks": false,
    "ordered": true,
    "lead": "In this order.",
    "rule": "Baveno VIII 8.31",
    "rows": [
     "**Anticoagulation**",
     "**Recanalization**, with or without a stent",
     "**TIPS**",
     "**Liver transplant**"
    ],
    "verdict": "In acute liver failure, transplant is considered at once and a salvage TIPS is placed if possible (8.37)."
   },
   "kicker": "Stepwise management",
   "site": "post",
   "title": "In what order is it treated?",
   "line": "Baveno VIII sets four steps in order: anticoagulation, recanalization, TIPS and liver transplant. Each is added only when the previous step is insufficient.",
   "notes": "Source: Baveno VIII 8.31, 8.33, 8.34, 8.37. The next question is whether hepatic venous outflow can be restored directly. A short focal stenosis may be amenable to percutaneous recanalization, by interventional radiology with or without a stent, and such stenoses are sought and treated. Diffuse occlusion raises a different question: can the liver be decompressed with a shunt? When medical management alone is insufficient and recanalization is not an option or has failed, TIPS is the next step. Baveno VIII makes a strong recommendation that a patient who presents with acute liver failure is considered for urgent liver transplant, with a salvage TIPS placed if possible, regardless of listing; transplant is then the last step, reached at once. The model does not simulate liver failure. The next slides take the steps one at a time in the same patient.",
   "ask": [
    "In what order are the treatments for Budd–Chiari syndrome added, and what is done in acute liver failure?",
    "Anticoagulation, recanalization with or without a stent, TIPS, then liver transplant (Baveno VIII 8.31). In acute liver failure, transplant and a salvage TIPS (8.37)."
   ],
   "question": "In what order are the treatments for Budd–Chiari syndrome added?"
  },
  {
   "id": "anticoag",
   "params": {
    "anticoag": true
   },
   "days": 60,
   "lapse": {
    "seconds": 7,
    "from": "Diagnosis",
    "to": "2 months later"
   },
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "asc"
    ],
    "keepTiles": true,
    "title": "Portal pressure and ascites over two months"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "pv"
   ],
   "delta": "bcs",
   "kicker": "Stepwise management",
   "site": "post",
   "title": "Anticoagulation first",
   "line": "Start anticoagulation as soon as the diagnosis is made. In the model it lowers portal pressure to {pv}, but {asc} of ascites remains.",
   "notes": "Source: Baveno VIII 8.32, 8.10. Therapeutic anticoagulation is continued long term, including after a liver transplant. It should not be postponed to wait for endoscopic prophylaxis of variceal bleeding. In this patient anticoagulation prevents thrombus extension but does not recanalize the three occluded veins, which is why the next step is angioplasty and stenting.",
   "ask": [
    "How long is anticoagulation continued in Budd–Chiari syndrome?",
    "Long term, and after a liver transplant too (Baveno VIII 8.32)."
   ],
   "question": "How long is anticoagulation continued in Budd–Chiari syndrome?"
  },
  {
   "id": "agent",
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Choice of anticoagulant",
    "short": "Anticoagulant",
    "ticks": false,
    "lead": "LMWH first, then an oral agent.",
    "rule": "Baveno VIII 8.5, 8.6, 8.16",
    "rows": [
     "**LMWH** to start, then an oral agent",
     "A **DOAC** may be used",
     "Not a DOAC in **double- or triple-positive antiphospholipid syndrome**",
     "**Pregnancy**: LMWH throughout. No DOAC in **Child–Pugh C** or a **GFR <30 mL/min**"
    ]
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "pv"
   ],
   "kicker": "Stepwise management",
   "site": "post",
   "title": "Which anticoagulant?",
   "line": "Start with low-molecular-weight heparin (LMWH), then an oral agent. "
    + "A DOAC may be used except in double- or triple-positive antiphospholipid syndrome, pregnancy, Child–Pugh C or GFR <30 mL/min.",
   "notes": "Source: Baveno VIII 8.4 to 8.7, 8.10, 8.11, 8.16. The type of vascular liver disease does not determine the anticoagulant. Unfractionated heparin is generally not recommended because of heparin-induced thrombocytopenia and is reserved for special situations, such as a GFR <30 mL/min or an upcoming invasive procedure. Both the LMWH start and the DOAC exceptions are weak recommendations. In pregnancy (a strong recommendation) a vitamin K antagonist or DOAC is stopped as soon as the pregnancy is detected and replaced with therapeutic LMWH for the pregnancy. The plan is reviewed regularly. Band ligation can be performed without interrupting heparin or a vitamin K antagonist.",
   "ask": [
    "A woman with Budd–Chiari syndrome on an oral anticoagulant learns she is pregnant. What does she take now?",
    "Therapeutic LMWH for the whole pregnancy. The oral agent stops as soon as the pregnancy is detected (Baveno VIII 8.16)."
   ],
   "question": "A woman with Budd–Chiari syndrome on an oral anticoagulant learns she is pregnant. What does she take now?"
  },
  {
   "id": "stent",
   "params": {
    "thrombus": {
     "RHV_IVC": 0
    }
   },
   "days": 60,
   "lapse": {
    "seconds": 7,
    "from": "Before the stent",
    "to": "2 months later"
   },
   "cam": "hepatic",
   "terms": [
    "hv"
   ],
   "mark": {
    "edges": [
     "RHV_IVC"
    ],
    "label": "Stent",
    "kind": "treat"
   },
   "stented": [
    "RHV_IVC"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "asc"
    ],
    "keepTiles": true,
    "title": "Portal pressure and ascites over two months"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "delta": "bcs",
   "kicker": "Stepwise management",
   "site": "post",
   "title": "Is there a short stenosis to open?",
   "line": "A short stenosis amenable to angioplasty is sought. A right hepatic vein stent lowers portal pressure to {pv} and ascites to {asc}.",
   "notes": "Source: Baveno VIII 8.33, 8.31. A short stenosis of a hepatic vein or the IVC is treated by angioplasty, usually with stenting, and anticoagulation is continued. One patent hepatic vein can drain the whole liver, as in this patient, although in most patients the recovery is slower. In cross-section, two months on, the right hepatic vein is open through the stent.",
   "ask": [
    "After the diagnosis, what do you look for before a TIPS?",
    "Short venous stenoses amenable to percutaneous recanalization, with or without stenting (Baveno VIII 8.33)."
   ],
   "question": "After the diagnosis, what do you look for before a TIPS?"
  },
  {
   "id": "shunt",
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
    "ivc",
    "caudateLobe"
   ],
   "mark": {
    "edges": [
     "DIPS"
    ],
    "label": "DIPS",
    "kind": "treat"
   },
   "lens": "flow",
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
   "delta": "bcs",
   "kicker": "Stepwise management",
   "site": "post",
   "title": "No hepatic vein can be opened: what now?",
   "line": "Baveno VIII's third step is a TIPS (8.34). With no usable hepatic vein, the shunt runs from the IVC through the [caudate lobe](caudateLobe), a DIPS, and the portal pressure falls to {pv}.",
   "notes": "Source: Baveno VIII 8.34. When medical management is not enough and recanalization is not an option or has failed, TIPS is the recommended next step. A standard TIPS runs from a hepatic vein to the portal vein; DIPS stands for direct intrahepatic portosystemic shunt, and Baveno VIII names TIPS and not this variant. The portal vein becomes the hepatic outflow tract and the ascites resolves. In the model a TIPS changes nothing here. Like any portosystemic shunt it diverts portal flow from the liver, so patients are monitored for hepatic encephalopathy.",
   "ask": [
    "Why can a standard TIPS not be placed when all three hepatic veins are occluded?",
    "It needs a hepatic vein to start from; the stent goes from the IVC instead (a DIPS)."
   ]
  },
  {
   "id": "response",
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Signs of improvement",
    "short": "Improvement",
    "ticks": false,
    "lead": "Assessed together, about {fact:interval.every-2-weeks}.",
    "rule": "Baveno VIII 8.35",
    "rows": [
     "**Ascites** reaccumulates more slowly",
     "**Bilirubin** falls",
     "**Creatinine** falls",
     "**INR** falls, if elevated"
    ],
    "verdict": "The model shows ascites; the laboratory values come from the patient."
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "asc"
   ],
   "delta": "shunt",
   "kicker": "Response and risks",
   "site": "post",
   "title": "How do you know he is improving?",
   "line": "Improvement means slower ascites reaccumulation and falling bilirubin, creatinine and INR. After the DIPS, ascites is {asc}; the model has no laboratory values.",
   "notes": "Source: Baveno VIII 8.35, 8.36. The INR counts when it is elevated, a rising factor V replaces it in patients on vitamin K antagonists, and the markers are evaluated periodically, for example {fact:interval.every-2-weeks} (a strong recommendation). The available prognostic scores should not decide an individual patient's management on their own and are for research.",
   "ask": [
    "Name the signs that show a patient with Budd–Chiari syndrome is improving.",
    "Slower ascites reaccumulation, and falling bilirubin, creatinine and INR (Baveno VIII 8.35)."
   ],
   "question": "What shows that a patient with Budd–Chiari syndrome is improving?"
  },
  {
   "id": "hcc",
   "cam": "liver",
   "terms": [
    "hv"
   ],
   "tool": {
    "kind": "criteria",
    "title": "HCC surveillance",
    "short": "HCC surveillance",
    "ticks": false,
    "lead": "In chronic Budd–Chiari syndrome.",
    "rule": "Baveno VIII 8.28, 8.29, 8.30",
    "rows": [
     "**Imaging and AFP** about {fact:afp.every-6-months}",
     "**AFP >15 ng/mL** raises suspicion of HCC",
     "**LI-RADS** does not apply: MRI with a hepatobiliary agent",
     "A suspected HCC needs **histology**"
    ]
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "asc"
   ],
   "key": [
    "pv"
   ],
   "delta": "shunt",
   "kicker": "Response and risks",
   "site": "post",
   "title": "Surveillance in chronic disease",
   "line": "Nodules are frequent in chronic BCS and mostly benign, but hepatocellular carcinoma (HCC) occurs. Surveillance is imaging and AFP about {fact:afp.every-6-months}.",
   "notes": "Source: Baveno VIII 8.28 to 8.30. The 6-month interval is proposed by analogy with cirrhosis, and an AFP over 15 ng/mL raises suspicion of HCC. The LI-RADS classification cannot be applied. MRI with hepatobiliary contrast agents helps to tell benign from malignant lesions, and a lesion suspected to be HCC needs histological confirmation.",
   "ask": [
    "Why is the LI-RADS classification not used in Budd–Chiari syndrome?",
    "It cannot be applied to these nodules. MRI with a hepatobiliary agent is used instead, and suspected HCC needs histology (Baveno VIII 8.30)."
   ],
   "question": "A patient has chronic Budd–Chiari syndrome. How do you screen for HCC, and does LI-RADS apply?"
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "ppg",
    "asc"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Step",
   "of": [
    {
     "id": "bcs",
     "kicker": "What it is",
     "title": "Three hepatic veins occluded",
     "ref": true
    },
    {
     "id": "anticoag",
     "kicker": "Step 1",
     "title": "Anticoagulation, 2 months"
    },
    {
     "id": "stent",
     "kicker": "Step 2",
     "title": "Stent in the right hepatic vein"
    },
    {
     "id": "shunt",
     "kicker": "Step 3",
     "title": "DIPS, no vein to recanalize"
    }
   ],
   "kicker": "Summary",
   "title": "What each step of management does",
   "line": "Anticoagulation comes first, and stenting treats a short stenosis. A TIPS or DIPS decompresses the liver when no vein can be recanalized, and transplant follows treatment failure.",
   "notes": "In this patient anticoagulation prevents thrombus extension and lowers the pressure slightly. A stent in one hepatic vein can decompress the whole liver. Acute liver failure is the other indication for liver transplant. Response is assessed on ascites, bilirubin, creatinine and INR, and chronic disease needs HCC surveillance {fact:surveillance.every-6-months}.",
   "ask": [
    "Which step decompresses the liver when no hepatic vein can be recanalized?",
    "A portosystemic shunt: TIPS if a hepatic vein can be catheterized, or a DIPS from the IVC if not."
   ]
  }
 ]
};
export const BUDD_CHIARI: CopiedDeck = expandFactsIn(BUDD_CHIARI_DATA);
