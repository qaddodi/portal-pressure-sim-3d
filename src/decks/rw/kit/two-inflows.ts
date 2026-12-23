// The deck "two-inflows" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TWO_INFLOWS_DATA: CopiedDeck = {
 "id": "two-inflows",
 "level": "foundation",
 "title": "Dual blood supply of the liver",
 "minutes": 8,
 "objectives": [
  "Give the portal venous and hepatic arterial shares of blood flow and oxygen delivery",
  "Explain the hepatic arterial buffer response",
  "Predict hepatic artery flow after portal vein thrombosis and after TIPS"
 ],
 "checks": [
  [
   "What share of hepatic blood flow comes from the portal vein?",
   "About three quarters. The hepatic artery supplies about a quarter."
  ],
  [
   "What does the hepatic artery do when portal flow falls?",
   "It dilates and its flow rises: the hepatic arterial buffer response."
  ],
  [
   "Why do the bile ducts depend on the hepatic artery?",
   "It is their only blood supply, and nothing buffers a fall in arterial flow."
  ],
  [
   "After a TIPS, the hepatic artery velocity is about a third higher than before. Is the stent failing?",
   "No. Portal perfusion of the liver falls, and the artery dilates to compensate: the hepatic arterial buffer response."
  ]
 ],
 "summary": "The portal vein and the hepatic artery share hepatic blood flow. The artery buffers a fall in portal flow after portal vein thrombosis or a TIPS, and "
   + "less so in cirrhosis; nothing buffers a fall in arterial flow.",
 "slides": [
  {
   "id": "dual",
   "lens": "origin",
   "preset": "healthy",
   "cam": "liver",
   "tool": {
    "kind": "flows",
    "of": "inflow"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "liver"
   ],
   "key": [
    "pvFlow"
   ],
   "kicker": "Two inflows",
   "title": "Two vessels perfuse the liver",
   "line": "About three quarters of hepatic blood flow arrives by the [portal vein](pv), {pvFlow} here, and a quarter by the [hepatic artery](ha).",
   "notes": "Portal blood has already traversed the intestinal and splenic capillary beds, so it is partly deoxygenated but rich in absorbed nutrients and gut hormones. Arterial blood is fully saturated, so although the artery carries only a quarter of the flow, each vessel supplies about half of hepatic oxygen delivery. On Doppler, the hepatic artery has a low-resistance waveform with continuous diastolic flow. The resistive index, RI = (peak systolic − end-diastolic velocity) / peak systolic, measures that low resistance; the usual hepatic artery value is 0.55 to 0.80.",
   "ask": [
    "What share of hepatic oxygen delivery comes from the portal vein?",
    "About half, although it carries about three quarters of the flow."
   ]
  },
  {
   "id": "meet",
   "lens": "origin",
   "cam": "lobule:triad",
   "compare": [
    {
     "label": "Origin",
     "lens": "origin",
     "own": true
    },
    {
     "label": "Oxygen",
     "lens": "oxygen"
    }
   ],
   "terms": {
    "portal venule": "lobule:triad",
    "hepatic arteriole": "lobule:arteriole",
    "sinusoids": "lobule:sinusoid"
   },
   "kicker": "Two inflows",
   "title": "Where do portal and arterial blood meet?",
   "line": "A portal venule and a hepatic arteriole drain into the same sinusoids, entering in zone 1.",
   "notes": "Portal blood is only slightly less saturated than arterial blood and still supplies half of the oxygen. The portal tract contains a portal venule, a hepatic arteriole and a bile ductule. Arteriolar blood enters the sinusoids near the tract, in zone 1, and mixes with portal blood; part of it first supplies the peribiliary capillary plexus. The bile ducts have no portal supply, so they depend on the artery alone.",
   "ask": [
    "Where do portal and arterial blood meet?",
    "In the sinusoids, which both enter at the portal tracts."
   ]
  },
  {
   "id": "clot",
   "compare": [
    {
     "label": "Pressure",
     "lens": "pressure",
     "own": true
    },
    {
     "label": "Oxygen",
     "lens": "oxygen"
    }
   ],
   "preset": "pvt-acute",
   "cam": "portal",
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "doppler",
    "vessel": "A_HEP",
    "title": "Hepatic artery",
    "delta": "dual"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "liver"
   ],
   "key": [
    "liver"
   ],
   "delta": "dual",
   "kicker": "The arterial buffer",
   "site": "pre",
   "title": "Acute portal vein thrombosis (PVT)",
   "vignette": "A 47-year-old man with a newly diagnosed JAK2-positive myeloproliferative neoplasm has had 3 days of constant abdominal pain. His liver tests are normal.",
   "caseQ": "What will his hepatic artery do?",
   "line": "With the portal vein occluded, hepatic [artery](ha) flow about doubles and collaterals carry a little portal blood, so liver blood flow falls only to {liver} of normal. The dilated artery offers less resistance, so its resistive index falls below the usual 0.55 to 0.80.",
   "notes": "When portal flow falls, the hepatic artery dilates and the sinusoids receive more arterial, better oxygenated blood. This is the hepatic arterial buffer response. Adenosine is released at a constant rate around the hepatic arterioles and is normally washed out by portal flow; when portal flow falls, adenosine accumulates and dilates the arterioles. The buffer compensates for part, not all, of the lost flow, which is why acute portal vein thrombosis rarely causes hepatic infarction. The saturation of blood entering the sinusoids rises from about 88% to 95%, because most of it is now arterial. On Doppler the resistive index, (peak systolic − end-diastolic velocity) / peak systolic, falls because diastolic flow rises.",
   "ask": [
    "Why does acute portal vein thrombosis rarely cause hepatic infarction?",
    "The hepatic artery dilates (the buffer response) and keeps the liver perfused."
   ]
  },
  {
   "id": "path-pvtgrid",
   "preset": "pvt-acute",
   "cam": "portal",
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "path",
    "of": "pvtgrid",
    "short": "Long-term grid",
    "patient": {
     "r": "no",
     "c": "maj"
    }
   },
   "kicker": "The arterial buffer",
   "site": "pre",
   "title": "How long should he be anticoagulated?",
   "line": "The arterial buffer maintains hepatic perfusion but does not treat the thrombus. His myeloproliferative neoplasm is a permanent major risk factor, so the grid calls for long-term, therapeutic-dose anticoagulation.",
   "notes": "For portal vein thrombosis (PVT) without cirrhosis, Baveno VIII recommends therapeutic anticoagulation, started early and given for "
     + "{fact:anticoagulation.atleast-6-months}. Whether to continue depends on the risk factors. Two questions place the patient: was the thrombosis "
     + "provoked by a reversible factor in the last 3 months, and is there a permanent factor, and is it major? A myeloproliferative neoplasm and "
     + "thrombophilia are the examples of major permanent factors the guideline gives. This man has no reversible factor, so he falls in the group for whom "
     + "long-term therapeutic anticoagulation is recommended (strong). Without a permanent major factor, long-term lower-dose DOACs can be considered (weak); "
     + "stopping can be considered after a reversible factor resolves and with no permanent one (weak). Sources: Baveno VIII 9.5, 9.6, 9.8, 9.10 (Fig. 5), "
     + "9.10a, 9.10b, 9.10c.",
   "ask": [
    "A man with a JAK2-positive myeloproliferative neoplasm has PVT. Is 6 months of anticoagulation enough?",
    "No. A permanent major risk factor is a reason for long-term anticoagulation at a therapeutic dose (Baveno VIII 9.10a)."
   ]
  },
  {
   "id": "switch",
   "pill": false,
   "cam": "portal",
   "tool": {
    "kind": "flows",
    "of": "inflow"
   },
   "data": "tiles",
   "tiles": [
    "liver"
   ],
   "key": [
    "liver"
   ],
   "delta": "dual",
   "compare": [
    {
     "label": "Buffer on",
     "own": true,
     "params": {
      "habrStrength": 1
     }
    },
    {
     "label": "Buffer off",
     "params": {
      "habrStrength": 0
     },
     "title": "Without the buffer, hepatic blood flow falls much further",
     "line": "Hepatic arterial flow adjusts to portal flow, never the reverse. With the buffer switched off, impossible in a patient, liver blood flow falls to {liver} of normal."
    }
   ],
   "kicker": "The arterial buffer",
   "site": "pre",
   "title": "Switch the buffer off",
   "line": "Hepatic arterial flow adjusts to portal flow, never the reverse. With the buffer on, liver blood flow is {liver} of normal.",
   "notes": "Portal flow is not regulated by the liver; it is set by the splanchnic (mesenteric and splenic) arterioles. With the buffer off, the hepatic artery cannot dilate as portal flow falls, so its inflow to the sinusoids does not rise to replace the lost portal flow.",
   "ask": [
    "Why does the same thrombus reduce liver blood flow far more with the buffer off?",
    "The hepatic artery can no longer dilate, so nothing replaces the portal share, about three quarters of the flow."
   ]
  },
  {
   "id": "artery",
   "preset": "healthy",
   "params": {
    "thrombus": {
     "A_HEP": 1
    }
   },
   "cam": "liver",
   "mark": [
    {
     "edges": [
      "A_HEP"
     ],
     "label": "Clot"
    },
    {
     "organ": "liver",
     "label": "Liver blood flow {liver}",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "doppler",
    "vessel": "A_HEP",
    "title": "Hepatic artery",
    "delta": "dual"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "liver"
   ],
   "key": [
    "liver"
   ],
   "delta": "dual",
   "kicker": "The arterial buffer",
   "title": "Ten days after liver transplant",
   "vignette": "A 52-year-old man had a deceased-donor liver transplant 10 days ago. His AST and ALT have risen sharply overnight.",
   "caseQ": "Which structures have lost their only blood supply?",
   "line": "With [hepatic artery](ha) thrombosis, portal flow barely changes. Liver blood flow falls to {liver} of normal, and the bile ducts lose their only blood supply.",
   "notes": "Portal flow is preserved, yet the bile ducts are at risk, because in a liver graft they depend on the hepatic artery alone. Preserved portal flow can therefore give false reassurance when the artery is occluded. The hepatocytes may survive on portal blood, but often do not. The bile ducts become ischemic first, and bile leaks, strictures and abscesses follow; early thrombosis often needs revascularization or retransplantation. Doppler shows no arterial signal, so the resistive index cannot be read. In a graft that still has arterial flow, a high index early after transplant or a low one (under 0.5) with a slow systolic upstroke (tardus parvus) calls for evaluation of the artery.",
   "ask": [
    "Hepatic artery thrombosis develops after liver transplant. Which structure is most at risk?",
    "The bile ducts, which have no portal supply."
   ]
  },
  {
   "id": "cirr",
   "lens": "origin",
   "preset": "cirr-decomp",
   "cam": "liver",
   "tool": {
    "kind": "doppler",
    "vessel": "A_HEP",
    "title": "Hepatic artery",
    "delta": "dual"
   },
   "data": "tiles",
   "tiles": [
    "liver",
    "shunt"
   ],
   "key": [
    "shunt"
   ],
   "delta": "dual",
   "kicker": "Cirrhosis and TIPS",
   "site": "sin",
   "title": "The hepatic artery in cirrhosis",
   "vignette": "A 60-year-old man with alcohol-associated cirrhosis has ascites controlled on spironolactone and furosemide, large esophageal varices and platelets of {plt}. He couldn’t tolerate a beta-blocker.",
   "line": "Portosystemic collaterals divert {shunt} of the blood from the liver. The hepatic [artery](ha) dilates and supplies a larger share, but liver blood flow is only {liver} of normal.",
   "notes": "The diverted fraction and the arterial share both grow as cirrhosis advances, and the artery's peak systolic velocity rises. First-pass hepatic "
     + "clearance of gut-derived toxins and drugs falls. The fall in total liver blood flow adds to the loss of hepatic function. The Doppler gives the artery's "
     + "resistive index beside its velocity; the usual hepatic artery range is 0.55 to 0.80, and in real cirrhosis it is often high, but studies disagree on whether "
     + "it follows the severity of the disease.",
   "ask": [
    "Why does hepatic artery velocity rise in advanced cirrhosis?",
    "Portal perfusion of the liver falls, and the hepatic arterial buffer response dilates the artery."
   ]
  },
  {
   "id": "tips",
   "question": "After TIPS, will the hepatic artery or the portal vein supply most hepatic blood flow?",
   "lens": "origin",
   "params": {
    "tips": {
     "on": true
    }
   },
   "cam": "liver",
   "scales": {
    "lobule": {}
   },
   "sites": [
    "split"
   ],
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "TIPS",
    "kind": "treat"
   },
   "tool": {
    "kind": "flows",
    "of": "inflow"
   },
   "data": "tiles",
   "tiles": [
    "liver",
    "shunt"
   ],
   "key": [
    "liver"
   ],
   "delta": "cirr",
   "kicker": "Cirrhosis and TIPS",
   "site": "sin",
   "title": "The liver after a TIPS",
   "line": "After TIPS, intrahepatic portal flow turns hepatofugal, toward the stent, and the hepatic [artery](ha) dilates. Liver blood flow holds at {liver} of normal, most of it now arterial.",
   "notes": "Hepatic artery velocity rises as the buffer responds. In a patient with little hepatic reserve, the loss of portal perfusion can lead to liver failure; a rising bilirubin and hepatic encephalopathy are the warning signs, and this risk is why TIPS is avoided in very advanced liver failure.",
   "ask": [
    "Which direction is flow in the intrahepatic portal branches after TIPS?",
    "Usually hepatofugal, toward the stent, because the stent is the path of least resistance."
   ]
  },
  {
   "id": "relation",
   "preset": "pvt-acute",
   "cam": "portal",
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "label": "Clot"
   },
   "tool": {
    "kind": "curve",
    "x": "clot",
    "xFrom": 0,
    "xTo": 100,
    "patient": {
     "preset": "pvt-acute"
    },
    "param": "thrombus.PV_TRUNK",
    "from": 0,
    "to": 1,
    "step": 0.1,
    "lines": [
     "liver"
    ],
    "against": {
     "label": "No buffer",
     "params": {
      "habrStrength": 0
     },
     "own": "With the buffer"
    },
    "ends": true
   },
   "data": "tiles",
   "tiles": [
    "liver"
   ],
   "kicker": "Summary",
   "site": "pre",
   "title": "Without the buffer, hepatic blood flow falls below half of normal",
   "line": "With the portal vein occluded, the buffer maintains {liver} of normal liver blood flow. Without it, liver blood flow would fall below half of normal.",
   "notes": "Each point is a calculated normal liver with thrombus filling more of the portal vein lumen; the points illustrate the physiology and are not patient measurements. Both lines barely change until the thrombus fills about half the lumen. With the buffer switched off in the model, a fully closed vein leaves this patient 45% of normal liver flow instead of 83%: a fall of 55 points instead of 17, about three times as large. The lines end at the values of the patient with acute portal vein thrombosis described above, whose collaterals carry a little portal blood; a healthy liver with the vein closed would keep 76% with the buffer and 40% without it in the model. For comparison, the artery made up 44 ± 4% of a change in portal flow over a wide range of flows in the laboratory (Lautt and colleagues, Gastroenterology 1990); 44% of a loss of three quarters of the flow would leave about 58% of normal, so the buffer shown at full occlusion is stronger than that measured figure, and its percentages are illustrative. Because of the buffer, acute portal vein thrombosis rarely causes hepatic infarction, while hepatic artery thrombosis, which nothing buffers, does more harm. Hepatic artery flow and velocity rise when portal flow falls (Iranpour 2016). None of the current guidelines gives these numbers. Sources: Baveno VIII, AASLD 2024, EASL 2025.",
   "ask": [
    "Why is most hepatic blood flow preserved in acute portal vein thrombosis?",
    "The hepatic artery dilates as the portal flow falls: the arterial buffer response."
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
    "pvFlow",
    "liver",
    "shunt",
    "wave"
   ],
   "wave": "A_HEP",
   "asc": false,
   "vs": "first",
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "clot",
     "kicker": "Portal vein",
     "title": "Portal vein thrombosis"
    },
    {
     "id": "artery",
     "kicker": "Artery",
     "title": "Hepatic artery thrombosis"
    },
    {
     "id": "cirr",
     "kicker": "Cirrhosis",
     "title": "Decompensated"
    },
    {
     "id": "tips",
     "kicker": "Cirrhosis",
     "title": "After TIPS"
    }
   ],
   "kicker": "Summary",
   "title": "The artery buffers the portal vein, never the reverse",
   "line": "The [artery](ha) buffers a fall in portal flow, and less so in cirrhosis; nothing buffers a fall in arterial flow.",
   "notes": "Portal flow falls with portal vein thrombosis, with portosystemic collaterals and after TIPS. Each time the arterial compensation is partial, and the larger it is, the higher the artery's Doppler velocity. When hepatic arterial flow fails, the bile ducts are injured first.",
   "ask": [
    "After TIPS, hepatic artery velocity has doubled. Is that a complication?",
    "No: it is the expected buffer response to reduced portal inflow."
   ]
  }
 ],
 "topic": "more",
 "short": "Dual hepatic blood supply",
 "head": "Dual supply"
};
export const TWO_INFLOWS: CopiedDeck = expandFactsIn(TWO_INFLOWS_DATA);
