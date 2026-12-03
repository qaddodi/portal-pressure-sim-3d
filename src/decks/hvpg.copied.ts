// Copied from src/ui/decks/hvpg.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// Words and checks are the 2D app's, character for character; the 3D fields are in hvpg.ts.

import { expandFactsIn } from '../clinical/expand.ts';

const HVPG_COPIED_DATA = {
  "id": "hvpg",
  "title": "Measuring HVPG and PPG",
  "level": "core",
  "minutes": 15,
  "summary": "How the HVPG is measured and interpreted, where it misleads, and when to measure the PPG instead.",
  "objectives": [
    "Describe how the free and wedged hepatic venous pressures are recorded",
    "Calculate the HVPG and state its 5 and 10 mmHg cut-offs",
    "Recognize when the HVPG misleads, and use the PPG then"
  ],
  "sections": [
    [
      "Recording the pressures",
      [
        "Measuring portal pressure"
      ]
    ],
    [
      "When the HVPG misses",
      [
        "presin",
        "ppg",
        "eus",
        "eus-ladder"
      ]
    ],
    [
      "Heart and hepatic veins",
      [
        "heart",
        "bc"
      ]
    ],
    [
      "Putting them together",
      [
        "plane",
        "summary"
      ]
    ]
  ],
  "checks": [
    [
      "How is the HVPG calculated?",
      "Wedged hepatic venous pressure minus free hepatic venous pressure (WHVP − FHVP)."
    ],
    [
      "At which HVPG levels does the risk rise?",
      "An HVPG {fact:hvpg.gt-5-mmhg} is portal hypertension, {fact:hvpg.ge-10-mmhg} is CSPH, and from about {fact:hvpg.fromabout-12-mmhg} the risk of variceal bleeding rises steeply."
    ]
  ],
  "slides": [
    {
      "id": "route",
      "kicker": "Measuring portal pressure",
      "title": "Access through the right internal jugular vein",
      "line": "A balloon catheter is advanced from the right internal jugular vein through the superior vena cava, the right atrium and the IVC into a hepatic vein.",
      "vignette": "A 57-year-old man with alcohol-associated cirrhosis has platelets of 90,000/µL and a liver stiffness measurement (LSM) of 24 kPa. He has never had ascites or variceal bleeding, and he is referred for HVPG measurement.",
      "terms": {
        "right atrium": "ra",
        "IVC": "ivc",
        "hepatic vein": "hv"
      },
      "notes": "The vein is punctured under local anesthetic and ultrasound guidance, and the catheter is passed under fluoroscopy, usually into the right hepatic vein. The transducer is zeroed at the mid-axillary line and each measurement is taken in triplicate; deep sedation is avoided because it alters the measurements. A transjugular liver biopsy can be obtained in the same session.",
      "ask": [
        "Why the right internal jugular vein?",
        "It gives a straight path through the right atrium and the IVC into the hepatic veins."
      ],
      "cath": "route"
    },
    {
      "id": "free",
      "kicker": "Measuring portal pressure",
      "title": "The FHVP is recorded with the tip free in the hepatic vein",
      "line": "The free hepatic vein pressure (FHVP), 2 to 4 cm from the IVC, is within about 2 mmHg of the IVC pressure. Subtracting it cancels the intra-abdominal pressure of ascites.",
      "terms": {
        "hepatic vein pressure": "fhvp",
        "IVC": "ivc"
      },
      "notes": "A wider gap suggests malposition of the tip or an occluded hepatic vein. The FHVP is the reference rather than the right atrial pressure because tense ascites adds its pressure to both hepatic readings.",
      "ask": [
        "Why subtract the FHVP rather than the right atrial pressure?",
        "The FHVP carries the same intra-abdominal and extrahepatic venous pressure as the wedged pressure, so subtracting it cancels them."
      ],
      "cath": "free"
    },
    {
      "id": "wedge",
      "kicker": "Measuring portal pressure",
      "title": "The wedged pressure reflects sinusoidal pressure",
      "line": "Balloon inflation stops flow, so the static column of blood equilibrates with the pressure of the upstream sinusoids. Record it once the tracing is stable, after ≥1 minute.",
      "terms": {
        "sinusoids": "whvp"
      },
      "notes": "A small contrast injection confirms the wedge: the contrast stays in place, with no washout through collaterals. In cirrhosis the sinusoids no longer communicate freely with each other, so the wedged hepatic venous pressure (WHVP) closely matches the portal pressure.",
      "ask": [
        "How do you confirm adequate wedging?",
        "Inject a small amount of contrast: it stays in the vein with no washout, and the tracing loses its pulsatility."
      ],
      "cath": "wedge"
    },
    {
      "id": "hvpg",
      "kicker": "Measuring portal pressure",
      "title": "HVPG measures the pressure drop across the sinusoids",
      "line": "In this case the HVPG is {hvpg} ({fact:csph.hvpg|pill}): clinically significant portal hypertension.",
      "notes": "The hepatic venous pressure gradient is the pressure drop across the sinusoids. An HVPG of {fact:hvpg.range-1-to-5-mmhg} is normal, and an HVPG >5 to {fact:hvpg.lt-10-mmhg} is subclinical portal hypertension. From 10 mmHg varices and decompensation become possible, and the risk rises with the gradient; Baveno VIII advises a nonselective beta-blocker (NSBB), preferably carvedilol, at this stage to prevent decompensation. From about 12 mmHg the risk of variceal bleeding rises steeply, although varix size, red wale marks and liver function determine the bleeding risk: 12 mmHg is not a cut-off, and varices can bleed below it. Before nonhepatic abdominal surgery, an HVPG {fact:hvpg.ge-16-mmhg} is associated with higher short-term postoperative mortality (Baveno VII 1.19, an earlier Baveno statement that Baveno VIII leaves standing; 3.13). In acute variceal bleeding, an HVPG {fact:tips.preemptive.hvpg} is one of the criteria for preemptive TIPS (Baveno VIII 5.31). In MASLD cirrhosis the HVPG can underestimate the directly measured portal pressure, because part of the resistance is presinusoidal, so an HVPG just under the threshold does not exclude CSPH. On an NSBB, a fall of {fact:fall.ge-10-pct} from baseline, or to {fact:pressure.le-12-mmhg}, is clinically relevant (Baveno VIII Table 3, stated for primary prophylaxis). Noninvasively, by VCTE an LSM {fact:lsm.ge-25-kpa} rules in CSPH only in viral or alcohol-related cACLD and in MASLD-related cACLD with a BMI <30; for other etiologies or a BMI ≥30 follow the stiffness pathway (Baveno VIII 1.14 to 1.16); an LSM {fact:lsm.le-15-kpa} with platelets {fact:lsm.ruleout.platelets} rules it out. Sources: AASLD 2024 3 and 4; Baveno VIII 1.14 to 1.16, 2.5.",
      "ask": [
        "On carvedilol, the HVPG falls from 18 to 13 mmHg. Is that a response?",
        "Yes. It fell by 28%, more than the 10% from baseline that Baveno VIII calls a clinically relevant response on an NSBB."
      ],
      "cath": "result",
      "eq": [
        {
          "tag": "mi",
          "text": "HVPG"
        },
        {
          "tag": "mo",
          "text": "="
        },
        {
          "tag": "mi",
          "text": "WHVP",
          "tone": "wedge"
        },
        {
          "tag": "mo",
          "text": "−"
        },
        {
          "tag": "mi",
          "text": "FHVP",
          "tone": "free"
        }
      ]
    }
  ]
} as const;
export const HVPG_COPIED = expandFactsIn(HVPG_COPIED_DATA);
