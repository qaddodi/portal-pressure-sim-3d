// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "sites" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const SITES_DATA: CopiedDeck = {
 "id": "sites",
 "level": "core",
 "title": "Sites and causes of portal hypertension",
 "minutes": 15,
 "summary": "Six levels of resistance, each with its pressure profile from the splanchnic veins to the right atrium and its HVPG. Ends with a comparison table.",
 "sections": [
  [
   "Portal hypertension",
   [
    "Portal hypertension",
    "Reference"
   ]
  ],
  [
   "Before the liver",
   [
    "Prehepatic"
   ]
  ],
  [
   "In the liver",
   [
    "Intrahepatic · presinusoidal",
    "Intrahepatic · sinusoidal",
    "Intrahepatic · postsinusoidal"
   ]
  ],
  [
   "After the liver",
   [
    "Posthepatic",
    "Cardiac"
   ]
  ],
  [
   "Telling them apart",
   [
    "How to tell them apart"
   ]
  ]
 ],
 "objectives": [
  "Place a cause of portal hypertension at one of six levels",
  "Predict the HVPG for resistance at each level",
  "Read a pressure profile to locate the largest pressure drop"
 ],
 "checks": [
  [
   "Portal vein thrombosis raises the portal pressure. What happens to the HVPG?",
   "It stays normal. The WHVP reflects normal sinusoids, downstream of the thrombus."
  ],
  [
   "Cirrhosis raises the portal pressure. Does the HVPG rise too?",
   "Yes. The resistance is in the sinusoids, and the wedged pressure reflects sinusoidal pressure."
  ],
  [
   "Right heart failure and cirrhosis both raise the portal pressure. Which measurements distinguish them?",
   "In right heart failure the right atrial pressure is high and the HVPG is normal. In cirrhosis the right atrial pressure is normal and the HVPG is high."
  ]
 ],
 "slides": [
  {
   "id": "overview",
   "preset": "healthy",
   "lens": "system",
   "cam": "fit",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "rail": "all",
   "glow": [
    [
     "V_INT",
     "V_SPL",
     "V_IMV"
    ],
    [
     "PVH_R",
     "PVH_L"
    ],
    [
     "SIN_RR",
     "SIN_LL"
    ],
    [
     "RHV_IVC",
     "MHV_IVC",
     "LHV_IVC"
    ],
    "IVCS_RA"
   ],
   "glowSeq": 550,
   "steps": true,
   "kicker": "Portal hypertension",
   "title": "Portal hypertension is named for the site of resistance",
   "line": "Blood flows from the splanchnic veins {#1} through the portal vein {#2} and sinusoids {#3} to the hepatic veins {#4} and right atrium {#5}. Resistance anywhere raises upstream pressure.",
   "notes": "The figure is colored by vein system: portal veins in one color, systemic veins in another, collaterals and shunts in a third. The numbers light in turn along the route, through both lobes; the splanchnic veins are the SMV, splenic vein and IMV, and there are three hepatic veins. Portal hypertension is named for the level of resistance. Two levels lie before the sinusoids (prehepatic and presinusoidal), one is the sinusoids themselves, and three come after them (postsinusoidal, posthepatic and cardiac). The level determines which pressures rise, what the HVPG shows, whether varices form and whether ascites develops. Portal hypertension is a portal pressure gradient {fact:gradient.gt-5-mmhg}; {fact:gradient.ge-10-mmhg} is clinically significant.",
   "ask": [
    "Name one cause of portal hypertension at each level.",
    "Portal vein thrombosis; schistosomiasis; cirrhosis; sinusoidal obstruction syndrome; Budd–Chiari syndrome; right heart failure."
   ]
  },
  {
   "id": "healthy",
   "lens": "drop",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "whvp",
    "fhvp",
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Reference",
   "title": "In a healthy liver each pressure drop is small",
   "eq": [
    "<mi>HVPG</mi><mo>=</mo><mi class=\"eq-wedge\">WHVP</mi><mo>−</mo><mi class=\"eq-hv\">FHVP</mi>"
   ],
   "line": "The HVPG is wedged [sinusoidal pressure](sin) minus free [hepatic vein](fhvp) pressure: normally {fact:pressure.range-1-to-5-mmhg}, {hvpg} here. Pressure falls little from the [portal vein](pv) to the [right atrium](ra).",
   "notes": "The wedged hepatic venous pressure (WHVP) is recorded with a balloon catheter occluding a hepatic vein: with flow stopped, the static column of blood transmits the sinusoidal pressure; the free pressure (FHVP) is recorded with the balloon deflated. An HVPG {fact:hvpg.gt-5-mmhg} is portal hypertension; from 10 mmHg, clinically significant portal hypertension, varices and decompensation become possible, and the risk rises with the gradient; from about {fact:gradient.fromabout-12-mmhg} the risk of variceal bleeding rises. The portal pressure gradient (PPG) is the portal vein pressure minus the IVC pressure, measured directly. The profile in the data card runs from the splanchnic veins to the right atrium: the HVPG bracket under the station names runs from the sinusoids, which the WHVP reflects, to the hepatic vein.",
   "ask": [
    "What does the wedged pressure measure?",
    "The sinusoidal pressure: with the vein occluded, the static column of blood transmits the upstream pressure."
   ]
  },
  {
   "id": "pvt",
   "lens": "drop",
   "preset": "pvt-chronic",
   "cam": "portal",
   "labels": [
    "CONF",
    "SV"
   ],
   "terms": {
    "portal pressure": "pv",
    "wedged pressure": "whvp"
   },
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "kicker": "Prehepatic",
   "site": "pre",
   "title": "Portal vein thrombosis (PVT): the PPG is high, the HVPG normal",
   "vignette": "A 38-year-old man with a JAK2-positive myeloproliferative neoplasm has splenomegaly and esophageal varices on EGD. His liver tests are normal, and there is no ascites.",
   "line": "Portal pressure is high, yet the wedged pressure and HVPG are normal: the catheter is wedged downstream of the thrombus.",
   "notes": "Chronic thrombosis leads to cavernous transformation of the portal vein: a network of small collaterals around the occluded trunk that still carries portal blood to the liver. The liver parenchyma is normal, so synthetic function is preserved and ascites is uncommon, while varices and splenomegaly are common. Doppler ultrasound or CT shows the thrombus or the cavernoma. On the profile the pressure drop is between the splanchnic veins and the portal venules, upstream of the sinusoids that the WHVP reflects. The usual causes are cirrhosis, a myeloproliferative neoplasm or another thrombophilia, pancreatitis or abdominal sepsis, and liver or pancreatic cancer.",
   "ask": [
    "Why is the HVPG normal when the portal pressure is about 20 mmHg?",
    "The WHVP reflects the sinusoids, which are downstream of the thrombus and at normal pressure."
   ]
  },
  {
   "id": "presin",
   "lens": "drop",
   "terms": {
    "portal venules": "lobule:triad",
    "sinusoids": "lobule:sinusoid"
   },
   "preset": "schisto",
   "cam": "lobule:triad",
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "pv",
    "hvpg",
    "ppg"
   ],
   "callout": {
    "at": "triad",
    "label": "Resistance",
    "reads": [
     "triad",
     "sin",
     "cv"
    ]
   },
   "scales": {
    "anatomy": {
     "cam": "liver",
     "labels": [
      "CONF",
      "SIN_R"
     ],
     "glow": [
      "PV_TRUNK"
     ]
    }
   },
   "kicker": "Intrahepatic · presinusoidal",
   "site": "presin",
   "title": "Schistosomiasis: presinusoidal, normal wedged pressure",
   "vignette": "A 26-year-old man who grew up in the Nile Delta presents with hematemesis. EGD shows large esophageal varices. His spleen is enlarged, his liver tests are normal, and there is no ascites.",
   "line": "Schistosome eggs lodge in the portal venules and cause fibrosis upstream of the sinusoids, so the HVPG stays near normal.",
   "notes": "Schistosoma mansoni and japonicum eggs reach the presinusoidal portal venules, where granulomas form and periportal (Symmers) fibrosis follows. The sinusoids and hepatocytes are spared: liver function is preserved, ascites is rare and liver stiffness is near normal. The portal vein is patent on imaging, which distinguishes it from portal vein thrombosis. The HVPG can be mildly elevated and underestimates the portal pressure. On the profile the pressure drop is between the portal venules and the sinusoids, still upstream of the sinusoids that the WHVP reflects. The same pattern occurs in porto-sinusoidal vascular disorder, early primary biliary cholangitis, sarcoidosis and congenital hepatic fibrosis.",
   "ask": [
    "A patient bleeds from varices. Doppler shows a patent portal vein; the HVPG is 3 mmHg and the FHVP and right atrial pressure are normal. Where does the resistance lie?",
    "Presinusoidal, in the portal tracts (schistosomiasis or porto-sinusoidal vascular disorder): the WHVP reflects normal sinusoids, and the normal FHVP and right atrial pressure rule out an outflow or cardiac cause."
   ]
  },
  {
   "id": "sin",
   "lens": "drop",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "preset": "cirr-decomp",
   "cam": "lobule:sinusoid",
   "callout": {
    "at": "sin",
    "label": "Resistance",
    "reads": [
     "triad",
     "sin",
     "cv"
    ]
   },
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "whvp",
    "hvpg"
   ],
   "scales": {
    "anatomy": {
     "cam": "liver",
     "labels": [
      "CONF",
      "SIN_R",
      "RHV"
     ],
     "glow": [
      "SIN_RR",
      "SIN_LL"
     ]
    }
   },
   "kicker": "Intrahepatic · sinusoidal",
   "site": "sin",
   "title": "Cirrhosis: sinusoidal resistance raises the wedged pressure",
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis has ascites controlled on diuretics and could not take a beta-blocker. His albumin is 2.3 g/dL, his platelets are 53 ×10³/µL, and EGD shows large esophageal varices.",
   "line": "Fibrosis, regenerative nodules and stellate cell contraction narrow the sinusoids. The wedged pressure reflects sinusoidal pressure, so the HVPG rises with portal pressure.",
   "notes": "A capillarized endothelium adds to the resistance, and the stellate cell contraction is the dynamic part that drugs can relax. Splanchnic vasodilation then raises portal inflow and sustains the pressure. The HVPG estimates the portal pressure gradient: {fact:gradient.ge-10-mmhg} is clinically significant portal hypertension (CSPH), and the risk of variceal bleeding rises from about {fact:pressure.fromabout-12-mmhg}. In MASLD cirrhosis the WHVP can underestimate the portal pressure, so an HVPG below that threshold does not exclude CSPH. On the profile the pressure drop now lies between the sinusoids and the hepatic vein, inside the HVPG bracket. The usual causes are alcohol-associated liver disease, MASLD, hepatitis B and C, and autoimmune, cholestatic and metabolic liver disease.",
   "ask": [
    "Why does the wedged pressure track the portal pressure in cirrhosis?",
    "The resistance is in the sinusoids, which the WHVP reflects, so the wedged pressure rises with the portal pressure."
   ]
  },
  {
   "id": "postsin",
   "lens": "drop",
   "terms": {
    "central veins": "lobule:central",
    "sinusoids": "lobule:sinusoid"
   },
   "preset": "sos",
   "cam": "lobule:central",
   "callout": {
    "at": "cv",
    "label": "Resistance",
    "reads": [
     "triad",
     "sin",
     "cv"
    ]
   },
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "whvp",
    "hvpg"
   ],
   "scales": {
    "anatomy": {
     "cam": "liver",
     "labels": [
      "SIN_R",
      "RHV"
     ],
     "glow": [
      "RHV_IVC",
      "MHV_IVC",
      "LHV_IVC"
     ]
    }
   },
   "kicker": "Intrahepatic · postsinusoidal",
   "site": "postsin",
   "title": "In sinusoidal obstruction syndrome (SOS), the HVPG rises",
   "vignette": "A 45-year-old woman, 21 days after myeloablative conditioning for allogeneic HSCT, has tender hepatomegaly, a 4% weight gain and new ascites. Her bilirubin is 2.1 mg/dL.",
   "line": "Injured endothelium blocks the outflow of the sinusoids into the central veins. That lies between the wedged and free positions, so the HVPG rises.",
   "notes": "Formerly called veno-occlusive disease. The injury is toxic, and the sinusoidal endothelial cells slough. The usual presentation, within weeks of conditioning, adds jaundice to these findings. An HVPG {fact:csph.hvpg}, measured at transjugular biopsy, strongly supports the diagnosis. The model shows an early stage, with an HVPG of about {hvpg}, just above that threshold. Causes: HSCT conditioning, oxaliplatin and pyrrolizidine alkaloids (bush teas).",
   "ask": [
    "Why does the HVPG rise in sinusoidal obstruction syndrome but not in schistosomiasis?",
    "In sinusoidal obstruction syndrome the block is where the sinusoids drain into the central veins, between the wedged and free positions; in schistosomiasis it is upstream, in the portal tracts."
   ]
  },
  {
   "id": "post",
   "lens": "drop",
   "preset": "budd-chiari",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "RA"
   ],
   "marks": [
    {
     "edges": [
      "RHV_IVC",
      "MHV_IVC",
      "LHV_IVC"
     ],
     "label": "Clot in hepatic veins",
     "free": true
    },
    {
     "organ": "caudate",
     "label": "Caudate lobe",
     "kind": "note"
    }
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
    "fhvp",
    "ra",
    "hvpg"
   ],
   "kicker": "Posthepatic",
   "site": "post",
   "title": "Budd–Chiari syndrome: a high PPG, and no HVPG to measure",
   "vignette": "A 29-year-old woman with OCP use has had RUQ pain for 2 months and now has tense ascites. Paracentesis shows a SAAG of 1.6 g/dL and a total protein of 4.0 g/dL.",
   "line": "No catheter enters the thrombosed hepatic veins, so the HVPG cannot be measured; the [right atrium](ra) is {ra}. The [caudate lobe](caudate) drains to the IVC and hypertrophies.",
   "notes": "Hepatic venous outflow obstruction, anywhere from the small hepatic veins to the IVC at the right atrium. The liver is congested and enlarged. Ascites is common and protein-rich (total protein {fact:protein.ge-2p5-gdl}), with a SAAG {fact:saag.ge-1p1-gdl}. In practice catheterization often fails; the model labels the HVPG \"Not measurable\" and shows the other pressures. Doppler ultrasound, CT or MR venography make the diagnosis. On the profile the pressure drop is downstream of the hepatic vein, between it and the IVC, outside the HVPG bracket. On the pressure drop view, the thrombosed veins stand out. Causes: a myeloproliferative neoplasm (JAK2), thrombophilia, pregnancy or OCP use, an IVC web, and tumor invasion of the veins.",
   "ask": [
    "Why can the HVPG not be measured although the portal pressure is about 26 mmHg?",
    "The catheter cannot enter the thrombosed hepatic veins, so there is no wedged or free pressure to subtract. The PPG, portal vein minus IVC pressure, still measures the portal hypertension."
   ]
  },
  {
   "id": "cardiac",
   "lens": "drop",
   "terms": [
    "hv",
    "sin"
   ],
   "preset": "rhf",
   "cam": "heart",
   "labels": [
    "RHV",
    "IVCS",
    "RA"
   ],
   "glow": [
    "ivc",
    "hv"
   ],
   "glowSeq": 550,
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "hvpg"
   ],
   "key": [
    "fhvp",
    "hvpg",
    "ppg"
   ],
   "compare": [
    {
     "label": "Normal heart",
     "short": "Normal",
     "preset": "healthy",
     "title": "With a normal heart, every pressure is low and both gradients are normal",
     "line": "The [right atrial pressure](ra) is normal, so the pressure is low from the hepatic veins to the portal vein: the HVPG is {hvpg} and the PPG {ppg}."
    },
    {
     "label": "Failing heart",
     "short": "Failing",
     "own": true
    }
   ],
   "kicker": "Cardiac",
   "site": "cardiac",
   "title": "Right heart failure raises every pressure, not the gradients",
   "vignette": "A 67-year-old man with severe TR from pulmonary hypertension has an elevated JVP, leg edema and ascites. Paracentesis shows a SAAG of 1.3 g/dL and a total protein of 4.5 g/dL, and EGD shows no varices.",
   "line": "In right heart failure (Rt HF), [right atrial pressure](ra) is transmitted back through the hepatic veins to the sinusoids, so every pressure rises together, but neither gradient does.",
   "notes": "Congestive hepatopathy. Hepatojugular reflux is positive and Doppler shows pulsatile portal venous flow. The ascites is protein-rich, with a SAAG {fact:saag.ge-1p1-gdl}. Varices are rare because they require a portal pressure gradient. Constrictive pericarditis gives the same pattern with a normal-sized heart. No vessel stands out on the figure because the resistance is cardiac. Causes: tricuspid regurgitation, pulmonary hypertension, left heart failure and constrictive pericarditis. Tap Normal heart and the whole profile returns to the dashed healthy line.",
   "ask": [
    "Why are varices rare in right heart failure despite a portal pressure of about 20 mmHg?",
    "Varices require a portal pressure gradient; the systemic venous pressure is elevated as well, so the PPG is normal."
   ]
  },
  {
   "id": "steps",
   "preset": "cirr-decomp",
   "cam": "fit",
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
     "short": "PVT",
     "preset": "pvt-chronic",
     "line": "The pressure falls where the resistance lies: in portal vein thrombosis, across the clot, so the PPG is high and the HVPG normal.",
     "same": true
    },
    {
     "label": "Schistosomiasis",
     "short": "Schisto",
     "preset": "schisto",
     "line": "The pressure falls where the resistance lies: in schistosomiasis, in the portal venules, so the PPG is high and the HVPG near normal.",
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
     "line": "The pressure falls where the resistance lies: in sinusoidal obstruction syndrome, just after the sinusoids, so the PPG and the HVPG both rise.",
     "same": true
    },
    {
     "label": "Budd–Chiari syndrome",
     "short": "Budd–Chiari",
     "preset": "budd-chiari",
     "line": "The pressure falls where the resistance lies: in Budd–Chiari syndrome, in the hepatic veins, so the PPG is high and the HVPG cannot be measured.",
     "same": true
    },
    {
     "label": "Right heart failure",
     "short": "Rt HF",
     "preset": "rhf",
     "line": "The pressure falls where the resistance lies: in right heart failure there is no focal drop, and the raised IVC pressure is subtracted, so the PPG is normal.",
     "same": true
    }
   ],
   "kicker": "How to tell them apart",
   "title": "The pressure drop lies at the site of resistance",
   "line": "The pressure falls where the resistance lies: in cirrhosis, in the sinusoids, so the PPG and the HVPG both rise.",
   "notes": "Tap a patient to see the pressure from gut to heart. The line falls steeply across the thrombus in portal vein thrombosis, in the portal venules in schistosomiasis, in the sinusoids in cirrhosis, just after them in sinusoidal obstruction, and in the hepatic veins in Budd–Chiari. AASLD 2024 Table 1 sorts portal hypertension by where the resistance lies.",
   "ask": [
    "Where does the pressure fall in cirrhosis, and which patient will the PPG miss?",
    "It falls in the sinusoids. In right heart failure the elevated pressure downstream of the liver is subtracted, so the PPG is normal."
   ]
  },
  {
   "id": "ladders",
   "cam": "fit",
   "visual": "ladders",
   "of": [
    {
     "id": "pvt",
     "name": "Portal vein thrombosis"
    },
    {
     "id": "presin",
     "name": "Schistosomiasis"
    },
    {
     "id": "sin",
     "name": "Cirrhosis"
    },
    {
     "id": "postsin",
     "name": "Sinusoidal obstruction syndrome"
    },
    {
     "id": "post",
     "name": "Budd–Chiari syndrome"
    },
    {
     "id": "cardiac",
     "name": "Right heart failure"
    }
   ],
   "question": "Which of the six raised the HVPG?",
   "kicker": "How to tell them apart",
   "title": "The biggest pressure drop shows where the resistance is",
   "line": "Read each ladder from gut to heart: the biggest drop marks the resistance. Only a drop between the wedged and free positions raises the HVPG.",
   "notes": "Read each ladder from left to right. Prehepatic and presinusoidal: the pressure drop is upstream of the sinusoids that the WHVP reflects, so the HVPG is normal and only a direct portal pressure (or the PPG) shows it. Sinusoidal and postsinusoidal: the drop lies inside the HVPG bracket, which is what the HVPG measures. Posthepatic: the drop is downstream of the hepatic vein. Cardiac: there is no focal drop; every pressure is high.",
   "ask": [
    "Which two levels raise the HVPG?",
    "Sinusoidal and postsinusoidal: only there does the resistance lie between the wedged and free positions."
   ]
  },
  {
   "id": "relation",
   "cam": "fit",
   "visual": "plane",
   "plane": "hvpg-ppg",
   "of": [
    {
     "id": "healthy",
     "name": "Healthy"
    },
    {
     "id": "pvt",
     "name": "Portal vein thrombosis",
     "short": "PVT"
    },
    {
     "id": "presin",
     "name": "Schistosomiasis",
     "short": "Schisto"
    },
    {
     "id": "sin",
     "name": "Cirrhosis"
    },
    {
     "id": "postsin",
     "name": "Sinusoidal obstruction syndrome",
     "short": "SOS"
    },
    {
     "id": "post",
     "name": "Budd–Chiari syndrome",
     "short": "Budd–Chiari"
    },
    {
     "id": "cardiac",
     "name": "Right heart failure",
     "short": "Rt HF"
    }
   ],
   "kicker": "Summary",
   "title": "Each site occupies its own region of the HVPG–PPG plane",
   "line": "Portal vein thrombosis and schistosomiasis raise the PPG and leave the HVPG normal. In Budd–Chiari the HVPG cannot be measured, so it has no point on this plane. Cirrhosis and sinusoidal obstruction syndrome raise both. Right heart failure raises neither.",
   "notes": "Each point is one patient from this talk, plotted with the HVPG on the x-axis and the PPG on the y-axis, with the app's cut-offs (HVPG 5 and 10 mmHg, PPG 6 and 12 mmHg). The HVPG 10 line marks clinically significant portal hypertension (CSPH: an HVPG of {fact:hvpg.ormore-10-mmhg} or more, Baveno VIII and AASLD 2024), and an HVPG to its right is CSPH, whatever the PPG. The PPG 12 line marks the bleeding risk and the post-TIPS reference for variceal bleeding ({fact:ppg.lt-12-mmhg}, AASLD 2024); it is not a CSPH cut-off. Prehepatic and presinusoidal resistance lies upstream of the wedged position; sinusoidal and postsinusoidal resistance lies inside the HVPG bracket. In right heart failure every pressure is high. (AASLD 2024 Table 1; an earlier Baveno statement that Baveno VIII leaves standing; EASL 2025: the HVPG misses the portal hypertension of portal vein thrombosis and PSVD.)",
   "ask": [
    "A patient has varices, an HVPG of 3 mmHg and a PPG of 15 mmHg. Which sites fit?",
    "Prehepatic or presinusoidal (portal vein thrombosis, schistosomiasis)."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "whvp",
    "fhvp",
    "ra",
    "hvpg",
    "ppg"
   ],
   "asc": true,
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "pvt",
     "title": "Portal vein thrombosis"
    },
    {
     "id": "presin",
     "title": "Schistosomiasis"
    },
    {
     "id": "sin",
     "title": "Cirrhosis"
    },
    {
     "id": "postsin",
     "title": "Sinusoidal obstruction syndrome",
     "name": "Sinusoidal obstruction syndrome"
    },
    {
     "id": "post",
     "title": "Budd–Chiari syndrome"
    },
    {
     "id": "cardiac",
     "title": "Right heart failure"
    }
   ],
   "kicker": "Summary",
   "title": "The HVPG rises only with sinusoidal or later resistance",
   "line": "Portal pressure is high at every site. For the other levels, measure the PPG, the FHVP and the right atrial pressure.",
   "notes": "The HVPG is elevated only when the resistance lies between the wedged and free positions (sinusoidal, postsinusoidal). A SAAG {fact:saag.ge-1p1-gdl} confirms portal hypertension as the cause of ascites; the ascitic total protein then separates cirrhosis (low, {fact:protein.lt-2p5-gdl}) from hepatic venous outflow obstruction and cardiac ascites (high). Prehepatic and presinusoidal disease rarely cause ascites, because the sinusoids, where ascites forms, are at normal pressure. The model gives sinusoidal obstruction syndrome a protein-rich ascites; reports in patients vary. The {talk:where-resistance} talk gives six unnamed patients to place on these same sites, as practice after this one.",
   "ask": [
    "A patient has ascites with a SAAG of 1.6 g/dL and a total protein of 4 g/dL before any diuretic. Which levels fit best?",
    "Posthepatic or cardiac (Budd–Chiari, right heart failure), or sinusoidal obstruction syndrome."
   ]
  }
 ],
 "topic": "causes",
 "short": "Sites and causes",
 "head": "Sites and causes"
};
export const SITES: CopiedDeck = expandFactsIn(SITES_DATA);
