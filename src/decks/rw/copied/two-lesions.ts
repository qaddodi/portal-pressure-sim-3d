// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "two-lesions" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TWO_LESIONS_DATA: CopiedDeck = {
 "id": "two-lesions",
 "level": "advanced",
 "title": "When the HVPG misleads",
 "minutes": 10,
 "objectives": [
  "Predict how an occlusive portal vein clot changes the HVPG and the PPG in cirrhosis",
  "Predict how a raised right atrial pressure from right heart failure changes the FHVP, the WHVP and both gradients",
  "Read both gradients, and the pressures behind them, when a clot and right heart failure are added to cirrhosis"
 ],
 "checks": [
  [
   "In cirrhosis with CSPH, an occlusive portal vein clot appears and the HVPG falls from {hvpg@base} to {hvpg@clot}. Has the portal hypertension improved?",
   "No. The WHVP reflects the sinusoidal pressure, which falls because less portal blood reaches the sinusoids; the clot lies upstream of them, and the PPG rises."
  ],
  [
   "With the portal vein clot in place, the right atrial pressure of a man with cirrhosis rises from {ra@varices} to {ra@both}. What happens to the FHVP, and why does it matter?",
   "It rises with the right atrium, and the WHVP follows. Every absolute pressure is higher, but the HVPG, a difference, does not show the congestion."
  ],
  [
   "Another man with cirrhosis has an HVPG of 4 mmHg and a PPG of 13 mmHg. Which two lesions do you look for?",
   "A portal vein clot, which raises the PPG, and a raised right atrial pressure, which in this patient lowers both gradients."
  ],
  [
   "Which two pressures are added to the FHVP and WHVP?",
   "The IVC pressure at the hepatic vein outlet and the right atrial pressure."
  ]
 ],
 "summary": "One man with cirrhosis and CSPH develops a portal vein clot, then right heart failure with tricuspid regurgitation; each is then treated. Read the HVPG and the PPG at every step.",
 "slides": [
  {
   "id": "base",
   "preset": "csph",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "RA"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "vignette": "A 58-year-old man with MASLD cirrhosis has platelets of {plt} and a liver stiffness of {lsm}. He has no ascites and has never bled.",
   "kicker": "Cirrhosis alone",
   "site": "sin",
   "title": "One man with cirrhosis, two gradients",
   "line": "The HVPG is {hvpg} and the PPG is {ppg}. The portal vein pressure is {pv} and the right atrial pressure {ra}.",
   "notes": "This man is the reference patient, and every later reading is compared with his. All the resistance is in the sinusoids, so the wedged pressure "
     + "reflects the portal pressure and the two gradients move together. Two lesions can separate them, one upstream of the sinusoids and one downstream of "
     + "the hepatic veins. In the sequence that follows, a portal vein clot is added, then right heart failure with tricuspid regurgitation, and then each is "
     + "removed.",
   "ask": [
    "Where does the resistance lie in this man?",
    "In the sinusoids, which is why the HVPG tracks the PPG."
   ],
   "caseQ": "Where does the resistance lie in this man, and how will the HVPG and the PPG compare?"
  },
  {
   "id": "clot",
   "params": {
    "thrombus": {
     "PV_TRUNK": 1
    }
   },
   "days": 90,
   "lapse": {
    "seconds": 8
   },
   "cam": "portal",
   "labels": [
    "CONF"
   ],
   "mark": {
    "edges": [
     "PV_TRUNK"
    ],
    "clot": true
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "ppg",
     "hvpg"
    ],
    "keepTiles": true,
    "title": "The PPG and the HVPG over three months",
    "view": {
     "scales": {
      "ppg": [
       0,
       40,
       10
      ],
      "hvpg": [
       0,
       40,
       10
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "delta": "base",
   "kicker": "Add a clot",
   "site": "pre",
   "title": "Add a portal vein clot",
   "line": "The PPG rises sharply, then falls partway as collaterals open, ending at {ppg}, up from {ppg@base}. The HVPG falls to {hvpg}: less portal blood reaches the sinusoids.",
   "notes": "The clot adds a second site of resistance before the liver, and the WHVP does not reflect it. All readings are compared with his state before the "
     + "clot. The partial fall in the PPG takes weeks, and splanchnic vasoconstriction contributes to it. The portal vein pressure equals the PPG plus the IVC "
     + "pressure. Upstream of the clot the portal pressure climbs, while the WHVP falls. In cirrhosis the thrombus is often partial and found on surveillance "
     + "imaging, and Baveno VIII advises screening for it at the same visit as HCC surveillance. The HVPG cannot show the clot or the pressure upstream of it; "
     + "that pressure is shown only by a direct portal vein pressure measurement, and the clot itself by imaging. Clinical data point the same way: "
     + "among 356 patients with cirrhosis and recent variceal bleeding, the HVPG was lower with advanced (occlusive) PVT than with mild or no PVT, while grade "
     + "III varices were more common. A partial clot, as in most patients, leaves the HVPG nearly unchanged. A clot does not raise the HVPG, and the HVPG "
     + "underestimates the portal pressure whenever one is present. Sources: Baveno VIII 9.16; Rao, J Dig Dis 2023; EASL 2025.",
   "ask": [
    "Cirrhosis, a new occlusive portal vein thrombus, and a lower HVPG. What does the PPG do?",
    "It rises. The HVPG does not reflect a lesion upstream of the sinusoids."
   ],
   "question": "An occlusive clot forms in his portal vein. What do the PPG and the HVPG do?"
  },
  {
   "id": "varices",
   "cam": "varices",
   "data": "tiles",
   "tiles": [
    "varix",
    "plt",
    "pv"
   ],
   "key": [
    "varix"
   ],
   "delta": "base",
   "kicker": "Add a clot",
   "site": "pre",
   "title": "After the clot: the varices and the platelets",
   "line": "Upstream of the clot the portal pressure is {pv}. The HVPG has fallen from {hvpg@base} to {hvpg}, yet the varices reach {varix} and the platelets fall to {plt}.",
   "notes": "A lower HVPG does not mean a lower risk. The varices follow the pressure upstream of the clot, and the spleen and platelets follow the portal "
     + "pressure, not the wedge. Baveno VIII asks for upper endoscopy (EGD) at the diagnosis of PVT in cirrhosis, and a low HVPG is no reason to skip it. "
     + "Sources: Baveno VIII 9.11.",
   "ask": [
    "A new occlusive portal vein thrombus lowers the HVPG. May the screening endoscopy wait?",
    "No. The varices follow the pressure upstream of the clot. Sources: Baveno VIII 9.11."
   ],
   "question": "His HVPG fell after the clot. May the screening endoscopy wait?"
  },
  {
   "id": "both",
   "params": {
    "contractility": 0.25,
    "tr": 0.9,
    "diuretics": true
   },
   "action": {
    "kind": "retain",
    "mL": 1300
   },
   "days": 90,
   "lapse": {
    "seconds": 8
   },
   "lens": "heat",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "IVCS",
    "RA"
   ],
   "sites": [
    "ra"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "pv",
     "hvpg"
    ],
    "keepTiles": true,
    "title": "Portal pressure and the HVPG over two months",
    "view": {
     "scales": {
      "pv": [
       0,
       40,
       10
      ],
      "hvpg": [
       0,
       40,
       10
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg",
    "ra",
    "fhvp",
    "whvp"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "clot",
   "kicker": "Add congestion",
   "site": "cardiac",
   "title": "Add right heart failure with tricuspid regurgitation",
   "line": "Right heart failure raises the right atrial pressure to {ra}. The FHVP follows to {fhvp}, the WHVP to {whvp}, and the HVPG stays at {hvpg}.",
   "notes": "He now has right heart failure from severe tricuspid regurgitation, with the sodium and water retention of heart failure, and takes diuretics. The "
     + "right atrial pressure is transmitted to the FHVP one for one, and the WHVP, which reflects the sinusoidal pressure, rises with it, so the congestion "
     + "appears in the absolute pressures but not in the HVPG. In this example cardiac output falls and so does portal inflow, which lowers the PPG while the HVPG holds where it was. "
     + "Ascites and liver stiffness rise with the congestion. A raised jugular venous pressure and a mosaic pattern on imaging point to the heart, and an "
     + "echocardiogram shows the right ventricle and the tricuspid valve. Constrictive pericarditis raises the venous pressures in the same way but is rare; "
     + "when it is suspected, a hemodynamic study is advised. Sources: EASL 2025.",
   "ask": [
    "Which pressure rises first when the right atrial pressure rises?",
    "The FHVP, one for one. The WHVP follows, so the gradient does not show it."
   ],
   "question": "Right heart failure is added to the clot. Which pressure does the right atrium raise first, and what happens to the HVPG?"
  },
  {
   "id": "unclot",
   "params": {
    "thrombus": {
     "PV_TRUNK": 0
    }
   },
   "days": 90,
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
     "ppg",
     "pv"
    ],
    "keepTiles": true,
    "title": "The PPG and portal pressure over three months",
    "view": {
     "scales": {
      "ppg": [
       0,
       40,
       10
      ],
      "pv": [
       0,
       40,
       10
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "pv",
    "pvFlow",
    "ra"
   ],
   "key": [
    "ppg"
   ],
   "delta": "both",
   "kicker": "Take them out",
   "site": "pre",
   "title": "Open the vein and leave the heart as it is",
   "line": "With the vein open, portal flow returns to {pvFlow} and the PPG falls to {ppg}. The right atrial pressure is still high, {ra}, so the portal pressure falls only to {pv}.",
   "notes": "The congestion is unchanged: the FHVP and the WHVP remain high, and the ascites with them. Baveno VIII keeps anticoagulation for "
     + "{fact:interval.ge-6-months} and considers long-term use, whether or not the vein recanalizes; a separate statement sets who is anticoagulated. A "
     + "patent vein on imaging is not a reason to stop. Sources: Baveno VIII 9.19, 9.20.",
   "ask": [
    "The portal vein is open at 6 months. Is anticoagulation stopped on that basis?",
    "No. Anticoagulation continues for {fact:interval.ge-6-months}, and Baveno VIII considers long-term use whether or not the vein recanalizes. Sources: Baveno VIII 9.20."
   ],
   "question": "The vein is reopened and the right heart is unchanged. What do the PPG and the portal vein pressure do?"
  },
  {
   "id": "unsqueeze",
   "params": {
    "contractility": 1,
    "tr": 0,
    "diuretics": false
   },
   "action": {
    "kind": "retain",
    "mL": -1300
   },
   "days": 90,
   "lapse": {
    "seconds": 8
   },
   "lens": "heat",
   "cam": "hepatic",
   "labels": [
    "RHV",
    "IVCS",
    "RA"
   ],
   "sites": [
    "ra"
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "The HVPG and ascites over three months",
    "view": {
     "scales": {
      "hvpg": [
       0,
       40,
       10
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc",
    "ra"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "base",
   "kicker": "Take them out",
   "site": "cardiac",
   "title": "After the heart failure is treated",
   "line": "With the heart failure treated, the right atrium is {ra} and the HVPG {hvpg}, near the {hvpg@base} he started with. The cirrhosis was present throughout, and the two lesions masked it.",
   "notes": "The heart and the clot each lowered the HVPG, so for months it understated his portal hypertension. A gradient that fell when a lesion was added says "
     + "little about the underlying cirrhosis.",
   "ask": [
    "A man's HVPG rises after his heart failure is treated. Is the cirrhosis worse?",
    "No. The congestion had masked it, and with the heart failure treated the HVPG returns to the level set by the cirrhosis."
   ],
   "question": "A man's HVPG rises after his heart failure is treated. Is the cirrhosis worse?"
  },
  {
   "id": "together",
   "params": {
    "thrombus": {
     "PV_TRUNK": 1
    },
    "contractility": 0.25,
    "tr": 0.9,
    "diuretics": true
   },
   "action": {
    "kind": "retain",
    "mL": 1300
   },
   "days": 90,
   "lens": "heat",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "RA"
   ],
   "sites": [
    "pv",
    "ra"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg"
   ],
   "key": [
    "hvpg",
    "ppg"
   ],
   "compare": [
    {
     "label": "Both",
     "own": true
    },
    {
     "label": "Clot only",
     "short": "Clot",
     "slide": "clot"
    },
    {
     "label": "Heart failure only",
     "short": "Heart",
     "slide": "unclot"
    },
    {
     "label": "Cirrhosis only",
     "short": "Neither",
     "slide": "base"
    }
   ],
   "kicker": "Together",
   "site": "cardiac",
   "title": "Both lesions together: does either gradient show it?",
   "line": "The clot raises the PPG and congestion lowers it, so it is {ppg}, close to {ppg@base} before either. The HVPG is {hvpg}, with a portal vein pressure of {pv}.",
   "notes": "With both lesions present, he has the highest portal vein pressure and the most ascites of the four states. Neither gradient shows the problem. The "
     + "absolute pressures do: the portal vein, the FHVP and the right atrium. The two lesions act at opposite ends of the liver, so their effects add in the "
     + "pressures and partly cancel in the gradients.",
   "ask": [
    "With both lesions the PPG is close to that of the cirrhosis alone. Is the portal pressure the same?",
    "No. The portal vein pressure is far higher. The two lesions cancel in the PPG, which is a difference between two pressures rather than a level."
   ],
   "sameAs": "both",
   "question": "He has the clot and the failing right heart together. Does either gradient show the problem?"
  },
  {
   "id": "measure",
   "cam": "route",
   "labels": [
    "CONF",
    "RHV",
    "IVCS",
    "RA"
   ],
   "sites": [
    "pv",
    "ra"
   ],
   "data": "tiles",
   "tiles": [
    "fhvp",
    "ra"
   ],
   "key": [
    "ra"
   ],
   "kicker": "Together",
   "site": "cardiac",
   "title": "When the gradients do not fit his picture",
   "line": "Image the portal vein, measure the FHVP and the IVC and right atrial pressures beside the gradients, and look for a cause when the right atrium is high.",
   "causesHead": "What to get",
   "causes": [
    "Portal vein imaging, with HCC surveillance",
    "IVC pressure at the hepatic vein outlet",
    "Right atrial pressure",
    "Echocardiography for right heart failure and the tricuspid valve; a hemodynamic study if constriction is suspected"
   ],
   "notes": "Portal vein thrombosis in cirrhosis is screened for at the same time as HCC surveillance. The HVPG technique calls for the IVC pressure at the hepatic "
     + "vein outlet and the right atrial pressure to be recorded beside the FHVP and WHVP: an FHVP more than {fact:fhvp.morethan-2-mmhg} above the IVC calls "
     + "for venography to rule out obstruction between the two. A hemodynamic study is advised when constrictive pericarditis is suspected, which is rare; "
     + "right heart failure and tricuspid regurgitation are the more likely cardiac causes and show on an echocardiogram. The HVPG reflects none of the three. "
     + "Sources: Baveno VIII 9.16; AASLD 2024; EASL 2025.",
   "ask": [
    "Which two pressures are added to the FHVP and WHVP?",
    "The IVC pressure at the hepatic vein outlet and the right atrial pressure."
   ],
   "question": "The gradients do not fit his picture. Which two pressures do you add to the FHVP and the WHVP?"
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "hvpg",
    "ppg",
    "ra",
    "asc"
   ],
   "asc": false,
   "vs": "first",
   "calm": [
    "pv",
    "hvpg",
    "ppg",
    "ra",
    "asc"
   ],
   "rowHead": "Patient",
   "of": [
    {
     "id": "base",
     "kicker": "Reference",
     "title": "Cirrhosis",
     "ref": true
    },
    {
     "id": "clot",
     "kicker": "Clot",
     "title": "Cirrhosis and clot"
    },
    {
     "id": "unclot",
     "kicker": "Congestion",
     "title": "Cirrhosis and heart failure"
    },
    {
     "id": "together",
     "kicker": "Both",
     "title": "Clot and heart failure"
    }
   ],
   "kicker": "Summary",
   "title": "Two lesions move the gradients apart and hide cirrhosis",
   "line": "The clot raises the PPG and lowers the HVPG. " +
    "In this patient, right heart failure lowers both a little, the HVPG to {hvpg@unclot} and the PPG to {ppg@unclot}, because it raises the free hepatic "
      + "and IVC pressures along with the wedged pressure.",
   "notes": "The four states of the same man are each compared with the first, cirrhosis alone. The clot is upstream of the liver and the congestion is downstream, "
     + "and the portal vein pressure and the ascites increase with each. A gradient measures the difference across the liver; it does not show how high the "
     + "pressures are throughout the circuit.",
   "ask": [
    "Which reading rises with both lesions and with either: the HVPG, the PPG or the portal vein pressure?",
    "The portal vein pressure. Both gradients can fall or stay unchanged."
   ]
  }
 ],
 "topic": "more",
 "short": "When the HVPG misleads",
 "head": "HVPG misleads"
};
export const TWO_LESIONS: CopiedDeck = expandFactsIn(TWO_LESIONS_DATA);
