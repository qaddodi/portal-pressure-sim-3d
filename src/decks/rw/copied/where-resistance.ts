// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "where-resistance" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const WHERE_RESISTANCE_DATA: CopiedDeck = {
 "id": "where-resistance",
 "level": "advanced",
 "title": "Where is the resistance?",
 "minutes": 12,
 "summary": "Six unnamed patients. For each, use the history and the pressure profile from the gut to the right atrium to locate the resistance, then see where along the way the pressure is lost.",
 "sections": [
  [
   "Cases 1 to 3",
   [
    "Case 1",
    "Case 2",
    "Case 3"
   ]
  ],
  [
   "Cases 4 to 6",
   [
    "Case 4",
    "Case 5",
    "Case 6"
   ]
  ],
  [
   "Telling them apart",
   [
    "Telling them apart"
   ]
  ]
 ],
 "objectives": [
  "Locate the resistance from a short case and its pressure profile",
  "Distinguish prehepatic from presinusoidal resistance when the HVPG is normal",
  "Distinguish an IVC web from cardiac disease when both gradients are normal"
 ],
 "checks": [
  [
   "The portal pressure is high, the HVPG is normal and Doppler shows a patent portal vein. Where is the resistance?",
   "Presinusoidal, in the portal venules, as in schistosomiasis. Portal vein thrombosis would show no flow in the trunk."
  ],
  [
   "The portal pressure is high but the HVPG and the PPG are both normal. Which measurement distinguishes an IVC web from cardiac disease?",
   "The right atrial pressure: normal above a web, elevated in cardiac disease."
  ],
  [
   "Ascites has a SAAG of 1.5 g/dL and a total protein of 4.2 g/dL. Which sites of resistance fit?",
   "Posthepatic or cardiac, as in Budd–Chiari syndrome or right heart failure: downstream resistance raises the pressure in the sinusoids, which are still fenestrated and leak protein-rich fluid."
  ],
  [
   "The HVPG is raised and the ascites has a SAAG of 1.5 g/dL with a total protein of 4.2 g/dL. Does the protein decide between cirrhosis and sinusoidal obstruction syndrome?",
   "No. In cirrhosis the loss of fenestrae (capillarization) keeps protein in the plasma, so the ascitic total protein is usually {fact:protein.lt-2p5-gdl}; in sinusoidal obstruction syndrome it varies, and most of the 116 patients with pyrrolizidine alkaloid–induced disease in one series had a low one. The history and the timing after the exposure decide. Sources: Liu, BMC Gastroenterol 2020, PMID 32019495."
  ]
 ],
 "slides": [
  {
   "id": "a1",
   "preset": "csph",
   "cam": "lobule:sinusoid",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "whvp",
    "hvpg"
   ],
   "rail": true,
   "vignette": "A 57-year-old man treated for hepatitis C ten years ago has small esophageal varices on EGD. His platelets are {plt}, his liver stiffness is {lsm}, and there is no ascites.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 1",
   "site": "sin",
   "title": "Case 1: small varices and high liver stiffness",
   "line": "Cirrhosis after hepatitis C. The pressure drop is in the sinusoids, inside the HVPG bracket, so the HVPG, {hvpg}, accounts for almost the whole PPG.",
   "notes": "The pressure drop lies across the sinusoids, and the veins upstream and downstream of them contribute essentially none of it. The hepatic venous pressure gradient (HVPG, the wedged minus the free hepatic venous pressure) therefore captures nearly all of the portal pressure gradient (PPG, the portal vein minus the IVC pressure). The thrombocytopenia, the high liver stiffness and the varices all reflect resistance at that one level.",
   "ask": [
    "Why does the wedged pressure track the portal pressure in cirrhosis?",
    "The resistance is in the sinusoids, and the wedged hepatic venous pressure (WHVP) reflects the pressure in the sinusoids."
   ]
  },
  {
   "id": "a2",
   "preset": "pvt-chronic",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "hvpg",
    "ppg"
   ],
   "rail": true,
   "vignette": "A 24-year-old woman who had an umbilical vein catheter as a neonate presents with hematemesis. " +
     "EGD shows esophageal varices, with splenomegaly, platelets {plt} and normal liver tests.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 2",
   "site": "pre",
   "title": "Case 2: varices after neonatal umbilical vein catheterization",
   "line": "Portal vein thrombosis (PVT) with a cavernoma. The pressure drop is at the thrombus, upstream of the wedged position, so the HVPG stays at {hvpg}.",
   "notes": "Neonatal umbilical vein catheterization is a classic cause of portal vein thrombosis in childhood. The cavernoma, a network of collaterals around the occluded portal vein, carries some portal flow to the liver but does not decompress the portal system. The liver parenchyma is normal, so ascites is less common.",
   "ask": [
    "Why does portal vein thrombosis leave the HVPG normal?",
    "The WHVP reflects the sinusoids, which are normal; the pressure drop is upstream of them, at the thrombus."
   ]
  },
  {
   "id": "a3",
   "preset": "constrictive",
   "cam": "heart",
   "labels": [
    "IVCS",
    "RA"
   ],
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "ra",
    "hvpg",
    "ppg"
   ],
   "rail": true,
   "vignette": "A 61-year-old man who had mediastinal radiation for Hodgkin lymphoma 20 years ago has leg edema and ascites. His JVP rises on inspiration. Ascitic fluid: SAAG {saag}, total protein {tp}.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 3",
   "site": "cardiac",
   "title": "Case 3: ascites, and a JVP that rises on inspiration",
   "line": "Constrictive pericarditis. The noncompliant pericardium raises the [right atrial pressure](ra), and every venous pressure upstream rises with it.",
   "notes": "No vessel between the splanchnic bed and the heart carries a focal pressure drop, because the resistance lies in the pericardium and the raised right atrial pressure is transmitted back through all of them. Diastolic filling is restricted, and the liver is congested. The ascites is protein-rich. Varices are rare, because the portal and systemic venous pressures are both high.",
   "ask": [
    "Why are varices rare in this patient?",
    "Varices form when portal pressure exceeds systemic venous pressure, and here both are raised together."
   ]
  },
  {
   "id": "a4",
   "preset": "sos",
   "cam": "lobule:central",
   "terms": {
    "central veins": "lobule:central"
   },
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "whvp",
    "hvpg"
   ],
   "rail": true,
   "vignette": "A 44-year-old woman has drunk comfrey tea daily for months. Over 3 weeks she has developed tender hepatomegaly, weight gain and ascites, with a SAAG of {saag} and a total protein of {tp}.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 4",
   "site": "postsin",
   "title": "Case 4: tender hepatomegaly and ascites after comfrey tea",
   "line": "Sinusoidal obstruction syndrome (SOS). Pyrrolizidine alkaloids in comfrey injure the sinusoids and small central veins, upstream of the catheter tip, so the HVPG rises.",
   "notes": "The same alkaloids are in some herbal and bush teas, and myeloablative conditioning injures the sinusoidal endothelium in the same way. The ascitic protein varies: in this patient it is high, but most of 116 patients with pyrrolizidine alkaloid–induced disease in one series had a low one, so it does not separate this case from cirrhosis. The injured sinusoids and small central veins lie upstream of the catheter tip, so the HVPG rises as it does in cirrhosis. Sources: Liu, BMC Gastroenterol 2020, PMID 32019495.",
   "ask": [
    "What distinguishes this case from case 1?",
    "A short history after a toxin exposure, with tender hepatomegaly and rapid ascites; the pressure drop lies slightly further downstream, just beyond the sinusoids."
   ]
  },
  {
   "id": "a5",
   "preset": "schisto",
   "cam": "lobule:triad",
   "terms": {
    "portal venules": "lobule:triad"
   },
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "hvpg",
    "ppg"
   ],
   "rail": true,
   "vignette": "A 33-year-old man who fished in Lake Victoria as a boy presents with hematemesis. EGD shows large esophageal varices, with splenomegaly, platelets {plt} and LSM {lsm}.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 5",
   "site": "presin",
   "title": "Case 5: large varices and normal liver stiffness",
   "line": "Schistosomiasis. Eggs lodge in the portal venules, upstream of the sinusoids, so the HVPG stays at {hvpg} with a patent portal vein.",
   "notes": "Schistosoma mansoni is endemic around Lake Victoria. The eggs cause periportal fibrosis. Hepatocytes are spared, so liver tests, liver stiffness and albumin stay near normal. Cases 2 and 5 both have a low HVPG and a raised PPG, so the catheter readings look alike; the discriminating finding is portal vein patency. The pressure drop lies at the thrombus in case 2 and in the portal venules in case 5.",
   "ask": [
    "Cases 2 and 5 both have a low HVPG and a raised PPG. What distinguishes them?",
    "The portal vein: occluded in case 2, patent in case 5. The pressure drop lies at the thrombus in case 2 and in the portal venules in case 5."
   ]
  },
  {
   "id": "a6",
   "preset": "ivc-web",
   "cam": "hepatic",
   "labels": [
    "IVCS",
    "RA"
   ],
   "mark": {
    "edges": [
     "IVCS_RA"
    ],
    "label": "Web"
   },
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Pressure drop",
     "lens": "drop"
    }
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "ivc",
    "ra",
    "ppg"
   ],
   "rail": true,
   "vignette": "A 36-year-old man from Nepal has had leg edema for a year and now has ascites. Dilated collateral veins run up his flanks. The ascites has a SAAG of {saag} and a total protein of {tp}.",
   "caseQ": "Where is the resistance?",
   "kicker": "Case 6",
   "site": "post",
   "title": "Case 6: ascites and dilated flank veins",
   "line": "An IVC web. The pressure drop lies between the IVC and the [right atrium](ra), outside the span of the PPG.",
   "notes": "A membranous web of the suprahepatic IVC is a common cause of hepatic venous outflow obstruction in South Asia. The hepatic veins drain into a high-pressure IVC, so the sinusoids are congested and the ascites is protein-rich. A normal PPG with a high portal pressure suggests that the resistance lies at or downstream of the IVC, so the IVC pressure should be compared with the right atrial pressure.",
   "ask": [
    "Why does the PPG miss the web?",
    "The PPG subtracts the IVC pressure, which is measured below the web and is elevated as well."
   ]
  },
  {
   "id": "ladders",
   "cam": "fit",
   "visual": "ladders",
   "of": [
    {
     "id": "a2",
     "kicker": "Case 2",
     "title": "Portal vein thrombosis"
    },
    {
     "id": "a5",
     "kicker": "Case 5",
     "title": "Schistosomiasis"
    },
    {
     "id": "a1",
     "kicker": "Case 1",
     "title": "Cirrhosis"
    },
    {
     "id": "a4",
     "kicker": "Case 4",
     "title": "Sinusoidal obstruction syndrome",
     "name": "Sinusoidal obstruction syndrome"
    },
    {
     "id": "a6",
     "kicker": "Case 6",
     "title": "IVC web"
    },
    {
     "id": "a3",
     "kicker": "Case 3",
     "title": "Constrictive pericarditis"
    }
   ],
   "question": "Which cases will neither gradient detect?",
   "kicker": "Telling them apart",
   "title": "Six ladders, six levels of resistance",
   "line": "From the portal vein to the right atrium, the largest pressure drop moves one level at a time.",
   "notes": "The cases are ordered by the level of the largest pressure drop. In case 2 the drop is at the thrombus, before the liver, and in case 5 it is in the portal venules. Both lie upstream of the wedged position, so the HVPG misses them and the PPG detects them; portal vein Doppler then distinguishes them, as described next. In cases 1 and 4 the drop lies inside the HVPG bracket, so the HVPG measures it. In case 6 the drop lies between the IVC and the right atrium, which neither gradient includes, and in case 3 there is no focal drop.",
   "ask": [
    "Which two cases did neither gradient detect?",
    "Case 6, the IVC web, and case 3, constrictive pericarditis."
   ]
  },
  {
   "id": "doppler",
   "preset": "schisto",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pvVel",
    "ppg"
   ],
   "key": [
    "pvVel"
   ],
   "compare": [
    {
     "label": "Case 5",
     "own": true
    },
    {
     "label": "Case 2",
     "preset": "pvt-chronic",
     "same": true
    }
   ],
   "kicker": "Telling them apart",
   "title": "Doppler of the portal vein tells cases 2 and 5 apart",
   "line": "Cases 2 and 5 both have a low HVPG and a raised PPG. The portal vein has flow in case 5 (schistosomiasis) and none in case 2 (portal vein thrombosis).",
   "notes": "Doppler ultrasound is the first-line test for portal vein thrombosis: it shows solid material in the vein, or a network of porto-portal collaterals that suggests a cavernoma. In case 2 a cavernoma carries portal flow around the thrombosed trunk. In case 5 the resistance lies in the portal venules. Portal vein thrombosis is classified as prehepatic and schistosomiasis as presinusoidal. Baveno VIII gives no Doppler cut-offs for this. Sources: Baveno VIII 9.2; AASLD 2024 Table 1.",
   "ask": [
    "Cases 2 and 5 both have a low HVPG and a raised PPG. What does portal vein Doppler show in each?",
    "Case 2: no flow in the trunk, thrombosis with a cavernoma. Case 5: a patent vein with flow, so the resistance lies in the portal venules."
   ]
  },
  {
   "id": "causes",
   "preset": "csph",
   "cam": "fit",
   "organNames": [
    "liver",
    "heart"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "ppg"
   ],
   "compare": [
    {
     "label": "Portal vein thrombosis",
     "preset": "pvt-chronic",
     "same": true,
     "short": "PVT"
    },
    {
     "label": "Schistosomiasis",
     "short": "Schisto",
     "preset": "schisto",
     "same": true
    },
    {
     "label": "Cirrhosis",
     "own": true
    },
    {
     "label": "Sinusoidal obstruction syndrome",
     "short": "SOS",
     "preset": "sos",
     "same": true
    },
    {
     "label": "IVC web",
     "preset": "ivc-web",
     "same": true
    },
    {
     "label": "Pericarditis",
     "short": "Heart",
     "preset": "constrictive",
     "same": true
    }
   ],
   "kicker": "Telling them apart",
   "title": "The pressure falls in a different place in each case",
   "line": "The pressure falls where the resistance lies. In the IVC web and constrictive pericarditis the raised IVC pressure is subtracted, so the PPG misses them.",
   "notes": "From the gut to the heart, the pressure falls steeply in the sinusoids in cirrhosis, just after them in sinusoidal obstruction, in the portal venules in schistosomiasis, and across the thrombus in portal vein thrombosis. Portal hypertension is classified by where the resistance lies. Sources: AASLD 2024 Table 1.",
   "ask": [
    "Where does the pressure fall in cirrhosis, and which cases will the PPG miss?",
    "It falls in the sinusoids. The PPG misses the IVC web and constrictive pericarditis: the elevated pressure downstream of the liver is subtracted from the portal pressure."
   ]
  },
  {
   "id": "relation",
   "cam": "fit",
   "visual": "plane",
   "question": "In which cases will the HVPG be raised?",
   "plane": {
    "x": {
     "key": "pv",
     "min": 0,
     "max": 30,
     "ticks": [
      0,
      10,
      20,
      30
     ],
     "name": "Portal vein pressure, mmHg",
     "short": "Portal, mmHg"
    },
    "y": {
     "key": "hvpg",
     "min": 0,
     "max": 20,
     "ticks": [
      0,
      5,
      10,
      20
     ],
     "name": "HVPG, mmHg"
    },
    "zones": [
     {
      "when": [
       [
        "hvpg",
        "<=",
        5
       ]
      ],
      "t": "HVPG normal",
      "tone": "ok"
     },
     {
      "t": "HVPG raised",
      "tone": "hvpg"
     }
    ],
    "cuts": {
     "y": [
      5
     ]
    },
    "key": "never"
   },
   "of": [
    {
     "preset": "healthy",
     "name": "Healthy"
    },
    {
     "id": "a2",
     "name": "Portal vein thrombosis",
     "short": "PVT"
    },
    {
     "id": "a5",
     "name": "Schistosomiasis",
     "short": "Schisto"
    },
    {
     "id": "a1",
     "name": "Cirrhosis"
    },
    {
     "id": "a4",
     "name": "Sinusoidal obstruction syndrome",
     "short": "SOS"
    },
    {
     "id": "a6",
     "name": "IVC web"
    },
    {
     "id": "a3",
     "name": "Constrictive pericarditis",
     "short": "Pericarditis"
    }
   ],
   "kicker": "Summary",
   "title": "Portal pressure against HVPG in all six cases",
   "line": "Every case plots to the right of the healthy liver. Only cirrhosis and sinusoidal obstruction syndrome reach an HVPG {fact:gradient.gt-5-mmhg}: their resistance lies inside the HVPG bracket.",
   "notes": "Each point is one of the six cases, placed by its portal vein pressure and its HVPG. All six have a raised portal vein pressure, but the HVPG measures only the pressure drop between the WHVP and the free hepatic venous pressure (FHVP). Portal vein thrombosis and schistosomiasis lie upstream of the wedged position, and the IVC web and constrictive pericarditis downstream of the hepatic veins, so their HVPG stays normal. A normal HVPG with varices or a high portal pressure calls for the PPG, the IVC pressure and the right atrial pressure. That portal vein thrombosis or schistosomiasis leaves the HVPG normal follows from the site of the resistance, and these values are generated for illustration rather than taken from patients. Sources: AASLD 2024 Table 1 and p. 1181; a Baveno consensus statement carried over into Baveno VIII.",
   "ask": [
    "A patient has varices and an HVPG of 3 mmHg. Does that rule out portal hypertension?",
    "No. The resistance may be prehepatic or presinusoidal, in the IVC or cardiac: measure the PPG and the right atrial pressure."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "whvp",
    "fhvp",
    "ivc",
    "ra",
    "hvpg",
    "ppg"
   ],
   "asc": true,
   "focusRow": "a6",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "a2",
     "kicker": "Case 2",
     "title": "Portal vein thrombosis"
    },
    {
     "id": "a5",
     "kicker": "Case 5",
     "title": "Schistosomiasis"
    },
    {
     "id": "a1",
     "kicker": "Case 1",
     "title": "Cirrhosis"
    },
    {
     "id": "a4",
     "kicker": "Case 4",
     "title": "Sinusoidal obstruction syndrome",
     "name": "Sinusoidal obstruction syndrome"
    },
    {
     "id": "a6",
     "kicker": "Case 6",
     "title": "IVC web"
    },
    {
     "id": "a3",
     "kicker": "Case 3",
     "title": "Constrictive pericarditis"
    }
   ],
   "kicker": "Summary",
   "title": "The largest pressure drop on the ladder identifies the level",
   "line": "The HVPG detects only sinusoidal and postsinusoidal resistance. A high portal pressure with a normal PPG points to the IVC or the heart.",
   "notes": "The PPG also spans the portal vein and the portal venules but ends at the IVC. When the HVPG and the PPG are both normal and the portal pressure is high, the IVC pressure should be compared with the right atrial pressure. The ascitic fluid adds one more clue: protein-rich ascites suggests sinusoidal congestion caused by downstream resistance. Ascites is absent in some of the cases. The {talk:sites} talk teaches the same six sites one at a time; these cases are its counterpart.",
   "ask": [
    "A patient has varices, a normal HVPG and a high PPG. What test comes next?",
    "Portal vein Doppler: thrombosis means prehepatic, a patent vein means presinusoidal."
   ]
  }
 ],
 "topic": "more",
 "short": "Where is the resistance?",
 "head": "Find the resistance"
};
export const WHERE_RESISTANCE: CopiedDeck = expandFactsIn(WHERE_RESISTANCE_DATA);
