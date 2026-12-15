// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "outflow",
 "level": "advanced",
 "title": "Congestion: SOS, the heart and the IVC",
 "minutes": 14,
 "sections": [
  [
   "Sinusoidal obstruction syndrome",
   [
    "Sinusoidal obstruction syndrome"
   ]
  ],
  [
   "The heart",
   [
    "Normal heart",
    "Heart failure",
    "Constrictive pericarditis"
   ]
  ],
  [
   "The IVC",
   [
    "The IVC"
   ]
  ]
 ],
 "objectives": [
  "Name the causes of sinusoidal obstruction syndrome (SOS)",
  "Explain why the HVPG can be measured in SOS",
  "Tell heart failure, constrictive pericarditis and an IVC web apart by Doppler and RA pressure"
 ],
 "checks": [
  [
   "Why can the HVPG be measured in sinusoidal obstruction syndrome?",
   "The hepatic veins are patent, and the resistance lies upstream of the FHVP, so the WHVP rises."
  ],
  [
   "Which measurement distinguishes an IVC web from heart failure?",
   "Right atrial pressure: normal with a web, elevated in heart failure and constrictive pericarditis."
  ]
 ],
 "summary": "Sinusoidal obstruction syndrome, heart failure, constrictive pericarditis and an IVC web: hepatic venous outflow obstruction, and what hepatic venous catheterization and Doppler show in each.",
 "topic": "more",
 "short": "Postsinusoidal and posthepatic",
 "head": "Postsinusoidal",
 "slides": [
  {
   "id": "sos",
   "lens": "heat",
   "preset": "sos",
   "cam": "lobule:central",
   "callout": {
    "at": "cv",
    "label": "Resistance"
   },
   "terms": {
    "central veins": "lobule:central"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "hvpg"
   ],
   "key": [
    "asc"
   ],
   "kicker": "Sinusoidal obstruction syndrome (SOS)",
   "site": "postsin",
   "title": "What does conditioning chemotherapy do to sinusoids?",
   "vignette": "A 52-year-old man with AML, three weeks after busulfan and cyclophosphamide conditioning for HSCT, has RUQ pain, a 6% weight gain and new ascites. His bilirubin is 2.6 mg/dL.",
   "line": "Sloughed endothelial cells and debris raise resistance at the central veins, and within weeks hepatomegaly and ascites develop.",
   "causesHead": "Causes",
   "causes": [
    "HSCT conditioning",
    "Oxaliplatin",
    "Thiopurines",
    "Pyrrolizidine alkaloids"
   ],
   "notes": "Sinusoidal obstruction syndrome (SOS, also called veno-occlusive disease) begins with injury to the sinusoidal endothelium from conditioning with busulfan, cyclophosphamide or total body irradiation, from oxaliplatin, from thiopurines or from pyrrolizidine alkaloids in herbal teas. It usually presents {fact:interval.within-3-weeks} of HSCT, although late-onset forms occur. Painful hepatomegaly and ascites can arise from different mechanisms. After conditioning chemotherapy, consider injury to the sinusoidal endothelium; with severe tricuspid regurgitation, look for elevated right atrial pressure transmitted back to the hepatic veins.",
   "ask": [
    "Two weeks after HSCT a patient has gained 5 kg and has tender hepatomegaly. What is the likely diagnosis?",
    "SOS: weight gain, tender hepatomegaly and the timing after conditioning fit."
   ]
  },
  {
   "id": "soswedge",
   "lens": "heat",
   "cath": "result",
   "tool": {
    "kind": "profile"
   },
   "key": [
    "whvp",
    "hvpg"
   ],
   "kicker": "Sinusoidal obstruction syndrome",
   "site": "postsin",
   "title": "Can the HVPG be measured in SOS?",
   "line": "The hepatic veins are patent, so the catheter wedges and the HVPG is {hvpg}, above the {10 mmHg} cut-off. An elevated HVPG supports SOS but does not prove it alone.",
   "notes": "The resistance lies between the wedged and free hepatic venous pressures (WHVP, FHVP). The chart's line is the CSPH cut-off, and neither Baveno VIII nor AASLD 2024 gives a separate cut-off for SOS. Sources: Baveno VIII 2.5, 7.16. A transjugular liver biopsy can be obtained in the same procedure without puncturing the liver capsule, which matters with thrombocytopenia and ascites.",
   "ask": [
    "Why can the WHVP be measured here but not when the hepatic veins are thrombosed?",
    "Here the veins are patent, so the catheter can wedge, and the resistance lies between the WHVP and the FHVP."
   ]
  },
  {
   "id": "recover",
   "lens": "heat",
   "days": 30,
   "ramp": {
    "fibrosis.R.post": [
     34,
     1
    ],
    "fibrosis.L.post": [
     34,
     1
    ]
   },
   "lapse": {
    "seconds": 6
   },
   "cam": "lobule:central",
   "terms": {
    "central veins": "lobule:central"
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "HVPG and ascites over the month"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "hvpg"
   ],
   "key": [
    "asc"
   ],
   "delta": "sos",
   "kicker": "Sinusoidal obstruction syndrome",
   "site": "postsin",
   "title": "As SOS improves, what happens to the ascites and the HVPG?",
   "line": "As the endothelium heals, the central veins clear; over the following weeks the ascites shrinks to {asc} and the HVPG falls to {hvpg}.",
   "notes": "The course shown is one recovery, not a rule that SOS resolves without treatment. Mild SOS is managed with supportive care (fluid and sodium management, diuretics, analgesia) and close monitoring, because it can progress; early treatment can be considered as it worsens. Defibrotide is the treatment for severe and very severe SOS, which carries high mortality with renal or respiratory failure. For prevention: reduced-intensity conditioning where possible, and ursodeoxycholic acid prophylaxis in many centers.",
   "ask": [
    "Which drug treats severe sinusoidal obstruction syndrome?",
    "Defibrotide, which protects the injured sinusoidal endothelium."
   ]
  },
  {
   "id": "normal",
   "lens": "heat",
   "preset": "healthy",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC",
    "waves": true
   },
   "kicker": "Normal heart",
   "site": "cardiac",
   "title": "What does normal hepatic vein flow say about the right atrium?",
   "line": "Antegrade flow toward the heart forms two waves each cardiac cycle (S and D). Atrial contraction briefly reverses it (a), with a small v wave between S and D.",
   "notes": "The hepatic veins drain into the right atrium through a short segment of IVC, so their Doppler waveform reflects right atrial pressure. Flow away from the transducer, toward the heart, is displayed below the baseline in two waves: the S wave as the atrium relaxes and the tricuspid annulus descends in ventricular systole, then the D wave as the tricuspid valve opens. The v wave moves toward the baseline as the atrium fills against a closed tricuspid valve. The a wave lies above the baseline. The pattern is called triphasic.",
   "ask": [
    "Which wave of the hepatic vein waveform goes above the baseline, and why?",
    "The a wave: atrial contraction causes brief retrograde flow toward the liver."
   ]
  },
  {
   "id": "tr",
   "lens": "heat",
   "terms": [
    "hv"
   ],
   "preset": "rhf",
   "cam": "hepatic",
   "whatIf": {
    "label": "Tricuspid regurgitation",
    "param": "tr",
    "min": 0,
    "max": 1,
    "step": 0.05,
    "ends": [
     "None",
     "Severe"
    ]
   },
   "labels": [
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC",
    "waves": true
   },
   "data": "tiles",
   "tiles": [
    "ra"
   ],
   "key": [
    "ra"
   ],
   "kicker": "Heart failure",
   "site": "cardiac",
   "title": "What does tricuspid regurgitation do to the S wave?",
   "vignette": "A 72-year-old woman with long-standing atrial fibrillation has lower-extremity edema, ascites and an elevated JVP with large v waves. Her liver is pulsatile on palpation.",
   "line": "Severe tricuspid regurgitation drives systolic flow back into the hepatic veins; pressure in the [right atrium](ra) is {ra}, and the venous system is congested back to the splanchnic bed.",
   "notes": "In tricuspid regurgitation the right ventricle ejects into both the right atrium and the pulmonary artery, so the S wave diminishes, then reverses. An elevated right atrial pressure without regurgitation makes the waveform more pulsatile, with a tall a wave; a flat (monophasic) waveform points to a hepatic rather than a cardiac cause.",
   "ask": [
    "What happens to the S wave of the hepatic vein in severe tricuspid regurgitation?",
    "It reverses: systolic flow is retrograde, toward the liver."
   ]
  },
  {
   "id": "pulse",
   "lens": "heat",
   "terms": [
    "pv"
   ],
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "glow": [
    "heart",
    "ivc",
    "hv",
    "sin",
    "pv"
   ],
   "glowSeq": 550,
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "pair": true,
    "calipers": true
   },
   "data": "tiles",
   "tiles": [
    "pvVel",
    "ra"
   ],
   "key": [
    "ra"
   ],
   "kicker": "Heart failure",
   "site": "cardiac",
   "title": "What does a high right atrial pressure do to portal flow?",
   "line": "With normal sinusoids, right atrial pressure is transmitted back to the portal vein. Pulsatile portal flow usually points to the heart rather than the liver.",
   "notes": "Normal portal flow is continuous, with mild respiratory variation. With an elevated right atrial pressure, the portal waveform pulses with each cardiac cycle and may briefly reverse. In cirrhosis the noncompliant sinusoids dampen the pulsations. The pulsatility index falls as the heart failure is treated.",
   "ask": [
    "Pulsatile portal venous flow on Doppler. Where do you look next?",
    "The right heart: tricuspid regurgitation or an elevated right atrial pressure."
   ]
  },
  {
   "id": "constrict",
   "lens": "heat",
   "preset": "constrictive",
   "cam": "heart",
   "labels": [
    "RHV",
    "RA"
   ],
   "whatIf": {
    "label": "Respiratory depth",
    "param": "respDepth",
    "min": 0,
    "max": 3,
    "step": 0.25,
    "ends": [
     "Shallow",
     "Deep"
    ]
   },
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC",
    "waves": true
   },
   "data": "tiles",
   "tiles": [
    "ra"
   ],
   "key": [
    "ra"
   ],
   "kicker": "Constrictive pericarditis",
   "site": "cardiac",
   "title": "Which heart disease congests the liver with a normal-sized heart?",
   "vignette": "A 58-year-old man who had mediastinal radiation for Hodgkin lymphoma 20 years ago has abdominal distension and fatigue. His JVP is elevated and rises further on inspiration.",
   "line": "Diastolic filling is restricted, and the [right atrial pressure](ra) rises to {ra}. Ascites often precedes peripheral edema.",
   "notes": "Constrictive pericarditis is a rare cause of hepatic congestion; it follows tuberculosis, cardiac surgery, radiation therapy or viral pericarditis. It is often mistaken for cirrhosis when it presents with an elevated liver stiffness, which rises with the congestion. That inspiratory rise in the JVP is the Kussmaul sign, and there may be a pericardial knock. On Doppler, hepatic vein flow reversal increases in expiration; drag Respiratory depth to see the waveform vary with each breath. Echocardiography, CT or MRI of the pericardium, and right heart catheterization together establish the diagnosis; pericardiectomy is the treatment. Think of it when the history points to it (radiation, cardiac surgery, tuberculosis) and when right heart failure with tricuspid regurgitation does not explain the picture.",
   "ask": [
    "Ascites with a high SAAG and high total protein, a JVP that rises on inspiration and a normal ejection fraction. What is the likely cause, and what imaging supports it?",
    "Constrictive pericarditis: a thickened pericardium on CT or MRI."
   ]
  },
  {
   "id": "web",
   "lens": "heat",
   "terms": [
    "hv",
    "ivc",
    "ra"
   ],
   "preset": "ivc-web",
   "cam": "hepatic",
   "whatIf": {
    "label": "Web stenosis",
    "param": "stenosis.IVCS_RA",
    "min": 0,
    "max": 0.9,
    "step": 0.05,
    "ends": [
     "Open",
     "Tight"
    ]
   },
   "labels": [
    "RHV"
   ],
   "mark": {
    "edges": [
     "IVCS_RA"
    ],
    "label": "Web in the IVC"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "IVCS_RA"
   },
   "data": "tiles",
   "tiles": [
    "ra",
    "ivc"
   ],
   "key": [
    "ra"
   ],
   "kicker": "The IVC",
   "site": "post",
   "title": "What does an IVC web do when the right atrium is normal?",
   "vignette": "A 36-year-old man who grew up in Nepal has ascites, lower-extremity edema and dilated veins over his back and flanks. His JVP is normal.",
   "caseQ": "Where is the resistance?",
   "line": "A membranous web in the IVC above the hepatic veins adds outflow resistance: IVC pressure below it is {ivc}, but the right atrial pressure is not raised ({ra}).",
   "notes": "Membranous obstruction of the IVC is a form of Budd–Chiari syndrome, common in South and East Asia and southern Africa. The liver is congested as in heart failure, but the echocardiogram is normal. Doppler shows high-velocity or turbulent flow at the web and slow or reversed flow below it. The PPG measured against the IVC below the web appears normal, because the portal vein and the IVC below the web are both congested; portal pressure minus right atrial pressure shows the full gradient. Angioplasty, with or without stenting, is the treatment. The veins below the web are congested, while the upper-body veins are not.",
   "ask": [
    "Congested liver, ascites, normal JVP and a normal echocardiogram. Where does the resistance lie?",
    "Between the liver and the heart: the hepatic veins or the IVC."
   ]
  },
  {
   "id": "relation",
   "lens": "heat",
   "terms": [
    "hv",
    "ivc",
    "ra"
   ],
   "preset": "ivc-web",
   "cam": "hepatic",
   "labels": [
    "RHV"
   ],
   "mark": {
    "edges": [
     "IVCS_RA"
    ],
    "label": "Web in the IVC"
   },
   "tool": {
    "kind": "curve",
    "x": "lsm",
    "xCuts": [
     15,
     25
    ],
    "cuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0,
    "to": 1,
    "step": 0.1,
    "days": 365,
    "lines": [
     "hvpg"
    ],
    "ring": false,
    "dots": [
     {
      "preset": "csph",
      "name": "Cirrhosis"
     },
     {
      "preset": "rhf",
      "name": "Right heart failure"
     },
     {
      "preset": "constrictive",
      "name": "Constriction"
     },
     {
      "slide": "web",
      "name": "IVC web"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "post",
   "title": "Why does congestion raise stiffness but not the HVPG?",
   "line": "In cirrhosis the HVPG rises with liver stiffness. Congestion raises stiffness without raising the HVPG: with the IVC web, LSM is {lsm} and the HVPG {hvpg}.",
   "notes": "The line follows the same liver through degrees of cirrhosis from none to severe, each settled for a year, with liver stiffness (LSM) on the x axis and the HVPG against it. The CSPH point lies on the line: the HVPG passes {fact:hvpg.below-10-mmhg} at about 20 kPa, and an LSM {fact:lsm.rulein} rules in CSPH in viral or alcohol-related cACLD and in MASLD-related cACLD with a BMI <30; other cases follow the stiffness pathway. Heart failure, the IVC web and, rarely, constrictive pericarditis lie far below the line. Congestion raises the FHVP and WHVP together, which holds the HVPG {fact:hvpg.lt-2-mmhg}, and it can take LSM beyond 15 and even 25 kPa without fibrosis. In the model LSM rises about 2 kPa for each mmHg of FHVP above about {fact:fhvp.above-6-mmhg}, whatever the cause; that slope is the model's own estimate, not a published figure. In a congested liver, LSM overestimates portal hypertension: check the JVP and an echocardiogram before diagnosing cirrhosis. Baveno VIII gives no figure for how much congestion raises LSM. Congestive hepatopathy and Budd–Chiari syndrome are posthepatic causes of portal hypertension. Real patients vary far more than this single liver does. Sources: Baveno VIII 1.16; AASLD 2024 Table 1.",
   "ask": [
    "LSM is {lsm} and the HVPG {hvpg}. What do you check before diagnosing cirrhosis?",
    "The JVP and right atrial pressure, and an echocardiogram: congestion raises liver stiffness without raising the HVPG."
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
     "id": "sos",
     "kicker": "Central veins",
     "title": "Sinusoidal obstruction syndrome"
    },
    {
     "id": "recover",
     "kicker": "Central veins",
     "title": "Recovered"
    },
    {
     "id": "tr",
     "kicker": "Cardiac",
     "title": "Heart failure with TR"
    },
    {
     "id": "constrict",
     "kicker": "Cardiac",
     "title": "Constriction"
    },
    {
     "id": "web",
     "kicker": "Posthepatic",
     "title": "IVC web"
    }
   ],
   "kicker": "Summary",
   "title": "What the HVPG shows after the sinusoids",
   "line": "SOS raises the HVPG. Heart failure and, rarely, constrictive pericarditis raise the WHVP and FHVP together, so the HVPG stays normal.",
   "notes": "With thrombosed hepatic veins (Budd–Chiari syndrome) the WHVP and FHVP are both measured upstream of the same resistance, so the HVPG is not valid; the PPG and imaging make the diagnosis. In SOS the hepatic veins are patent and the resistance, at the central veins, lies between the WHVP and FHVP. Recanalizing one hepatic vein, or a shunt to the IVC, decompresses the liver. Each cardiac cause raises the pressure in the liver from downstream, so liver stiffness rises and the ascites has a high total protein. Right atrial pressure and the JVP distinguish a cardiac cause from resistance in the IVC or the hepatic veins. Doppler adds the waveform: S-wave reversal in tricuspid regurgitation, and pulsatile portal flow when right atrial pressure is elevated.",
   "ask": [
    "Which bedside sign distinguishes heart failure from an IVC web?",
    "The JVP: elevated in heart failure, normal with a web."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
