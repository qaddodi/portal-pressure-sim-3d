// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const DOPPLER_DATA: CopiedDeck = {
 "id": "doppler",
 "level": "advanced",
 "title": "Doppler of the portal system",
 "minutes": 14,
 "summary": "How to read a portal or hepatic vein waveform in order: direction, velocity, shape. Five cases to interpret before the answer.",
 "objectives": [
  "Interpret normal portal and hepatic vein Doppler: direction, velocity and waveform",
  "Tell hepatofugal flow, portal vein thrombosis, Budd–Chiari syndrome and right heart failure apart",
  "Recognize TIPS stenosis from the direction of left portal vein flow"
 ],
 "checks": [
  [
   "In what order do you read a Doppler waveform, and what does a main portal vein waveform below the baseline mean?",
   "Direction (above or below the baseline), then velocity, then shape (continuous, pulsatile or flat). Below the baseline is hepatofugal flow: portal "
     + "blood flows away from the liver, out through portosystemic collaterals, in advanced cirrhosis."
  ],
  [
   "Portal flow is pulsatile with each cardiac cycle and the HVPG is normal. Where is the problem?",
   "In the heart: elevated right atrial pressure is transmitted through the sinusoids to the portal vein."
  ],
  [
   "Six months after TIPS, left portal vein flow is hepatopetal. What do you suspect?",
   "TIPS stenosis. Sample the stent at its proximal, mid and distal points and confirm with TIPS venography and a portosystemic gradient."
  ],
  [
   "Within 2 years, portal vein velocity falls from 25 to 12 cm/s with no thrombus. What is the likely cause?",
   "Intrahepatic resistance rose, so less flow passes through the main portal vein and more is diverted through collaterals."
  ]
 ],
 "sections": [
  [
   "Doppler basics",
   [
    "Doppler"
   ]
  ],
  [
   "Reading a waveform",
   [
    "Cirrhosis",
    "The method"
   ]
  ],
  [
   "Portal inflow",
   [
    "Portal inflow"
   ]
  ],
  [
   "Outflow",
   [
    "Outflow"
   ]
  ],
  [
   "After TIPS",
   [
    "After TIPS"
   ]
  ]
 ],
 "topic": "measuring",
 "short": "Doppler of the portal system",
 "head": "Doppler",
 "slides": [
  {
   "id": "probe",
   "terms": [
    "pv"
   ],
   "preset": "healthy",
   "cam": "portal",
   "labels": [
    "SMV",
    "SV",
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "mode": "color"
   },
   "kicker": "Doppler",
   "title": "Doppler measures portal vein velocity",
   "eq": [
    "<mi>Q</mi><mo>=</mo><mi>𝑣̄</mi><mo>×</mo><mi>A</mi>",
    "Q flow · v̄ mean velocity · A cross-sectional area of the vein"
   ],
   "line": "The spectral display plots velocity over time. Portal flow runs toward the liver and, with the usual probe position, toward the transducer, so the "
     + "waveform lies above the baseline, at {fact:velocity.ge-16-cms|pill}.",
   "notes": "The transducer insonates the vein and measures the Doppler frequency shift of echoes from moving red cells. The display shows direction relative to "
     + "the transducer: flow toward it is plotted above the baseline (orange-red on the color map). Whether that means blood is moving toward the liver "
     + "depends on how the probe is oriented relative to the vessel, so check the velocity scale and whether the tracing is inverted before reading direction. "
     + "Normal portal flow is continuous (monophasic) with mild respiratory phasicity, usually {fact:flow.range-20-to-40-cms}. In health the portal flow is "
     + "about {pvFlow}. The angle of insonation should be <60°, or the velocity is inaccurate.",
   "ask": [
    "What are the normal direction and velocity of portal flow?",
    "Toward the liver (hepatopetal), at {fact:velocity.ge-16-cms}, usually {fact:flow.range-20-to-40-cms}."
   ]
  },
  {
   "id": "hepatic",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "RHV_IVC",
    "waves": true,
    "mode": "color"
   },
   "kicker": "Doppler",
   "title": "The hepatic vein waveform",
   "line": "Flow toward the heart lies below the baseline: S and D waves each cardiac cycle, with a small v wave between them. Atrial contraction briefly reverses flow (the a wave).",
   "notes": "The hepatic veins drain into the right atrium through a short segment of IVC, so their waveform reflects right atrial pressure. On color Doppler, "
     + "forward flow toward the heart is blue and the reversal is orange-red. The S wave comes in ventricular systole, the v wave turns toward the baseline as "
     + "the atrium fills, and the D wave carries blood forward again in diastole. Tricuspid regurgitation enlarges the v wave. A noncompliant cirrhotic liver "
     + "dampens the waveform to biphasic or monophasic. In 60 patients with cirrhosis the waveform was normal in half and flattened in the rest, more often "
     + "with a worse Child–Pugh class (Bolondi and colleagues, Radiology 1991). A tall a wave and S-wave reversal point to tricuspid regurgitation or an "
     + "elevated right atrial pressure.",
   "ask": [
    "What causes the brief reversal in the normal hepatic vein waveform?",
    "Atrial contraction (the a wave)."
   ]
  },
  {
   "id": "meal",
   "params": {
    "respiration": false
   },
   "days": 8,
   "ramp": {
    "meal": [
     0,
     1
    ]
   },
   "lapse": {
    "seconds": 6,
    "from": "Fasting",
    "to": "After a meal",
    "clock": "seconds"
   },
   "graph": false,
   "cam": "gut",
   "lapseGlow": [
    "bowel"
   ],
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow"
   ],
   "key": [
    "pvFlow"
   ],
   "delta": true,
   "kicker": "Doppler",
   "title": "Portal Doppler after a meal",
   "line": "Within 30 minutes of a meal, the splanchnic arterioles dilate and portal flow rises by {fact:flow.range-40-to-80-pct}. Scan fasting, or velocity is overestimated and slow flow missed.",
   "notes": "This rise in portal flow after a meal is called postprandial hyperemia. Portal velocity rises by up to 100%, and the rise is still present at 1 hour; "
     + "the response is blunted in cirrhosis. A normal liver accommodates the extra flow with little rise in pressure. A meal can mask the slow flow of early "
     + "cirrhosis. Liver stiffness also rises after a meal, which is why VCTE (FibroScan) is also done fasting.",
   "ask": [
    "Why is portal Doppler done fasting?",
    "A meal raises portal flow and velocity, which can mask the slow flow of portal hypertension."
   ]
  },
  {
   "id": "slow",
   "lens": "velocity",
   "preset": "cirr-decomp",
   "params": {
    "cirrhosis": 0.92
   },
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
    "pvVel"
   ],
   "key": [
    "pvVel"
   ],
   "kicker": "Cirrhosis",
   "site": "sin",
   "title": "What is an abnormal portal vein velocity?",
   "vignette": "A 62-year-old man with alcohol-associated cirrhosis has large esophageal varices, and his ascites is controlled on diuretics. He comes fasting for a Doppler ultrasound.",
   "caseQ": "What will his portal vein velocity be?",
   "line": "Sinusoidal resistance slows portal flow to {pvVel}. A main portal vein velocity {fact:velocity.lt-16-cms|pill}, with a widened vein and measured with the angle corrected, "
     + "supports portal hypertension; read it with the rest of the examination.",
   "notes": "As intrahepatic resistance rises, the portal vein also dilates (a main portal vein diameter >13 mm is a supportive but nonspecific sign). The "
     + "congestion index, cross-sectional area divided by mean velocity, is about 0.07 cm × s in health; >0.1 suggests portal hypertension. These signs are "
     + "specific but insensitive: a normal Doppler does not exclude clinically significant portal hypertension. Splenomegaly, portosystemic collaterals and "
     + "hepatofugal flow in a recanalized paraumbilical vein support the diagnosis. A patent paraumbilical vein, found in 26% of 181 patients with cirrhosis, "
     + "went with a higher HVPG and a higher grade of esophageal varices (Kondo and colleagues, J Clin Gastroenterol 2014). The velocity given is the "
     + "mean (time-averaged) velocity, at an insonation angle <60°. Published cut-offs are for the peak velocity, which runs above the mean, so a mean just "
     + "under the cut-off can belong to a peak above it. At the scanner, read the cut-off against the peak velocity.",
   "ask": [
    "What portal vein velocity is abnormal?",
    "A velocity {fact:velocity.lt-16-cms}, with a widened portal vein."
   ]
  },
  {
   "id": "normal",
   "terms": [
    "pv"
   ],
   "preset": "healthy",
   "cam": "portal",
   "labels": [
    "SMV",
    "SV",
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK"
   },
   "data": "tiles",
   "tiles": [
    "pvVel"
   ],
   "key": [
    "pvVel"
   ],
   "kicker": "The method",
   "title": "Read every waveform in the same order",
   "line": "Read direction first, then velocity, then shape. Normally the portal vein is hepatopetal, above the baseline, at {pvVel}, continuous with mild respiratory variation.",
   "notes": "By convention, flow above the baseline is toward the transducer. Whether that is toward the liver depends on the probe orientation and on whether the "
     + "display is inverted. Normal portal vein velocity is {fact:velocity.ge-16-cms}, usually {fact:flow.range-20-to-40-cms}. Each case that follows is read "
     + "the same way.",
   "ask": [
    "Describe the normal main portal vein waveform.",
    "Above the baseline (hepatopetal), {fact:velocity.ge-16-cms}, continuous with mild respiratory variation."
   ]
  },
  {
   "id": "a1",
   "lens": "direction",
   "preset": "cirr-hepatofugal",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "mode": "color"
   },
   "vignette": "A 63-year-old man with HCV cirrhosis has had two admissions for hepatic encephalopathy this year. He comes fasting for Doppler ultrasound before TIPS is considered.",
   "caseQ": "What direction will his portal flow be?",
   "kicker": "Portal inflow",
   "site": "sin",
   "title": "Doppler before a TIPS is considered",
   "line": "The spectrum is below the baseline: portal flow is hepatofugal, out through a splenorenal shunt. Reversal signals a large spontaneous shunt and a worse prognosis.",
   "notes": "Hepatofugal flow appears in advanced cirrhosis, when intrahepatic resistance exceeds that of the collaterals. The liver then depends on the hepatic "
     + "artery. Hepatofugal flow is associated with a higher risk of portal vein thrombosis and of hepatic encephalopathy, and it is a caution before TIPS. "
     + "Bidirectional (to-and-fro) flow precedes full reversal. On the color map the reversed portal and splenic veins are blue, the color of flow away from "
     + "the transducer. Read the direction in the portal trunk and also in the splenic and superior mesenteric veins. In 222 patients with "
     + "cirrhosis, 10.8% had bidirectional or reversed portal flow. These patients had lower albumin, worse Child–Pugh and MELD scores, a splenorenal shunt, "
     + "and lower survival in Child–Pugh B and C (Kondo and colleagues, World J Gastroenterol 2015).",
   "ask": [
    "What does hepatofugal portal flow tell you about the liver?",
    "Intrahepatic resistance exceeds that of the collaterals, so portal blood leaves through them: advanced cirrhosis."
   ]
  },
  {
   "id": "a2",
   "terms": [
    "pv"
   ],
   "preset": "pvt-acute",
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
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "mode": "color"
   },
   "cite": "Baveno VIII 9.2",
   "vignette": "A 41-year-old woman with a JAK2-positive myeloproliferative neoplasm has had 5 days of constant abdominal pain. Her liver tests are normal.",
   "caseQ": "What will the portal vein waveform show?",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Portal inflow",
   "site": "pre",
   "title": "Five days of abdominal pain",
   "line": "An occlusive thrombus leaves no Doppler signal in the portal vein, and the HVPG stays {hvpg} because the resistance is prehepatic.",
   "notes": "Baveno VIII makes Doppler ultrasound the first-line test for portal vein thrombosis: solid material in the lumen, or a network of porto-portal "
     + "collaterals suggesting cavernous transformation. On color Doppler the thrombosed segment shows no color fill. Absent flow counts only with correct "
     + "technique: angle <60°, gain and velocity scale low enough for slow flow, and the sample volume within the lumen. An acute thrombus may be nearly "
     + "anechoic, so absent flow matters more than the grayscale image. When portal flow falls, the hepatic artery dilates and its flow rises (the hepatic "
     + "arterial buffer response). Multiphase CT then defines the thrombus and shows its extension into the splenic and mesenteric veins. Sources: Baveno "
     + "VIII 9.2.",
   "ask": [
    "No spectral signal despite correct angle and gain settings. What does that suggest?",
    "No flow in the vein: occlusive thrombosis."
   ]
  },
  {
   "id": "a3",
   "terms": [
    "hv",
    "caudate"
   ],
   "preset": "budd-chiari",
   "cam": "liver",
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
     "label": "Hepatic vein thrombosis",
     "free": true
    },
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
    "pvVel"
   ],
   "key": [
    "pvVel"
   ],
   "vignette": "A 29-year-old woman who takes an OCP has had 6 weeks of right upper quadrant pain and increasing abdominal girth. She has tender hepatomegaly.",
   "caseQ": "What will her right hepatic vein waveform show?",
   "kicker": "Outflow",
   "site": "post",
   "title": "Six weeks of pain and a growing abdomen",
   "line": "The hepatic veins are thrombosed, so flow is absent or flat. Portal vein velocity falls to {pvVel}, from the healthy {pvVel@normal}, and ascites accumulates.",
   "notes": "A normal hepatic vein waveform is mostly below the baseline, toward the heart, in two waves each cardiac cycle with a brief reversal as the atrium "
     + "contracts. Doppler ultrasound is the usual first test for Budd–Chiari syndrome. The examination looks for absent, reversed or flat flow in the hepatic "
     + "veins, comma-shaped intrahepatic collaterals (spider-web veins) and caudate lobe hypertrophy. Baveno VIII makes the diagnosis by showing obstruction "
     + "of the venous lumen, or hepatic vein collaterals with no patent hepatic veins. Portal flow may even become hepatofugal. Budd–Chiari syndrome is the "
     + "mirror image of portal vein thrombosis, where the portal vein has no flow and the hepatic veins are normal. Sources: Baveno VIII 8.25.",
   "ask": [
    "How does Doppler tell Budd–Chiari syndrome from portal vein thrombosis?",
    "In Budd–Chiari the hepatic veins have no flow; in portal vein thrombosis the portal vein has none."
   ]
  },
  {
   "id": "a4",
   "terms": [
    "pv"
   ],
   "preset": "rhf",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "PV_TRUNK",
    "pair": true,
    "calipers": true
   },
   "vignette": "A 72-year-old woman with severe tricuspid regurgitation has ascites and lower-extremity edema. Her liver tests are mildly elevated.",
   "caseQ": "What will her portal vein waveform look like?",
   "data": "tiles",
   "tiles": [
    "ra",
    "hvpg"
   ],
   "kicker": "Outflow",
   "site": "cardiac",
   "title": "Ascites and edema, liver tests mildly raised",
   "line": "Portal vein flow is pulsatile, in phase with the hepatic vein. A pulsatility index, (Vmax − Vmin) / Vmax, of {>=0.30} is mildly abnormal; many centers "
     + "use ≥0.5, and Baveno VIII gives no cut-off. Right atrial pressure is {ra} and the HVPG stays {hvpg}.",
   "notes": "In right heart failure, tricuspid regurgitation and, rarely, constrictive pericarditis, elevated right atrial pressure is transmitted through the "
     + "sinusoids and portal flow becomes pulsatile; with severe regurgitation it may reverse in systole. The stricter cut-off many centers use, a pulsatility "
     + "index ≥0.50, is the same quantity as the PI that Doppler calipers print. The HVPG is normal because the wedged and free hepatic venous "
     + "pressures (WHVP, FHVP) rise together. A dilated IVC and hepatic veins point to a cardiac rather than a hepatic cause. The narrow trace below the "
     + "portal vein waveform is from the right hepatic vein.",
   "ask": [
    "Pulsatile portal flow with a normal HVPG: where is the resistance?",
    "Downstream of the liver, in the heart: elevated right atrial pressure is transmitted back through the sinusoids."
   ]
  },
  {
   "id": "a5",
   "lens": "direction",
   "preset": "cirr-decomp",
   "params": {
    "tips": {
     "on": true,
     "d": 9
    },
    "splanchnicTone": 0.7,
    "habrStrength": 1.5,
    "apShunt": 0.5,
    "stenosis": {
     "TIPS": 0.611111
    }
   },
   "days": 180,
   "cam": "liver",
   "labels": [
    "LPV"
   ],
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Stenosis",
    "seg": "site"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "PVH_L"
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "asc"
   ],
   "key": [
    "ppg"
   ],
   "vignette": "A 60-year-old man had a covered TIPS for refractory ascites 6 months ago. Over the last month his ascites has recurred.",
   "caseQ": "What direction will his left portal vein flow be?",
   "kicker": "After TIPS",
   "site": "sin",
   "title": "Ascites back six months after TIPS",
   "line": "Left portal vein flow is hepatopetal again: the stent no longer draws flow out of the branch. The TIPS has stenosed, and the portosystemic gradient (PSG) has risen to {ppg}.",
   "notes": "With a patent TIPS, flow in the intrahepatic portal branches is hepatofugal. Signs of TIPS stenosis besides the hepatopetal branch (the conventional criteria, "
     + "set on bare stents and varying with stent size): a stent "
     + "velocity <90 or {fact:velocity.gt-190-cms} at the proximal, mid or distal stent, a change of {fact:velocity.gt-50-cms} from the baseline study, and a "
     + "main portal vein velocity {fact:velocity.lt-30-cms}. Stenoses form mostly at the hepatic vein end, where a jet exceeds {fact:velocity.exceed-190-cms} "
     + "while velocity in the rest of the stent is low. TIPS venography with a portosystemic gradient is the definitive test for stenosis, and angioplasty or "
     + "a new stent treats it. The {talk:tips-doppler} talk covers the stent itself.",
   "ask": [
    "Name three Doppler signs of TIPS stenosis.",
    "A stent velocity <90 or {fact:velocity.gt-190-cms}, a main portal vein velocity {fact:velocity.lt-30-cms}, and an intrahepatic portal branch that is hepatopetal again."
   ]
  },
  {
   "id": "relation",
   "preset": "csph",
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "xCuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0.3,
    "to": 1,
    "step": 0.05,
    "days": 365,
    "lines": [
     "pvVel",
     "pvFlow"
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "pvVel"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "A normal portal velocity does not rule out CSPH",
   "line": "CSPH is present at an HVPG of {hvpg}, yet main portal vein velocity is still {pvVel}. In the model velocity falls {fact:velocity.lt-16-cms|pill} only at an HVPG of about 19 mmHg.",
   "notes": "Each point is the same liver at a different degree of cirrhosis, from mild to severe, settled for a year, with its velocity and portal flow plotted "
     + "against the HVPG. The velocity stays near 26 cm/s up to an HVPG of 10 mmHg. The portal flow first rises with the hyperdynamic circulation, then falls "
     + "as the collaterals carry more of the inflow. So the Doppler signs are specific but insensitive: a normal portal velocity does not exclude CSPH. The "
     + "velocity plotted is the mean along the vein; the published cut-offs use the peak velocity, {fact:velocity.lt-16-cms} together with a dilated "
     + "vein (Iranpour 2016; McNaughton and Abu-Yousef 2011), and the graph draws that same line on the mean. The ring marks the patient with CSPH. Real patients vary far more "
     + "than this single liver does. Sources: AASLD 2024 Fig. 2.",
   "ask": [
    "A patient has an HVPG of 12 mmHg and a portal vein velocity of 24 cm/s. Does the normal Doppler rule out CSPH?",
    "No. The velocity usually falls {fact:velocity.lt-16-cms} only at a much higher gradient, so a normal Doppler does not exclude CSPH."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pvVel",
    "hvpg",
    "wave"
   ],
   "asc": false,
   "wave": "PV_TRUNK",
   "note": "Doppler finding",
   "rowHead": "Case",
   "of": [
    {
     "id": "normal",
     "kicker": "Reference",
     "title": "Healthy",
     "note": "Continuous, hepatopetal",
     "ref": true
    },
    {
     "id": "a1",
     "title": "Hepatofugal portal flow",
     "note": "Below the baseline"
    },
    {
     "id": "a2",
     "title": "Portal vein thrombosis",
     "note": "No signal"
    },
    {
     "id": "a3",
     "title": "Budd–Chiari syndrome",
     "note": "Absent or flat hepatic vein flow"
    },
    {
     "id": "a4",
     "title": "Right heart failure",
     "note": "Pulsatile portal flow"
    },
    {
     "id": "a5",
     "title": "TIPS stenosis",
     "note": "Hepatopetal left portal vein"
    }
   ],
   "kicker": "Summary",
   "title": "Five waveforms localize five lesions",
   "line": "Direction, velocity and shape localize the problem: prehepatic, intrahepatic, posthepatic, cardiac or in the stent, often before any pressure is measured.",
   "notes": "An absent portal signal indicates occlusive thrombosis. Portal flow below the baseline is hepatofugal, as in advanced cirrhosis. Absent or flat "
     + "hepatic vein flow suggests Budd–Chiari syndrome. Pulsatile portal flow points to the heart. A hepatopetal intrahepatic portal branch after TIPS "
     + "suggests TIPS stenosis.",
   "ask": [
    "Pulsatile portal flow with each cardiac cycle and an HVPG of 3 mmHg. Which lesion fits?",
    "Right heart failure."
   ]
  }
 ]
};
export const DOPPLER: CopiedDeck = expandFactsIn(DOPPLER_DATA);
