// Copied from src/ui/decks/hvpg.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// Words and checks are the 2D app's, character for character; the 3D fields are in hvpg.ts.

export const HVPG_COPIED = {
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
      "An HVPG >5 mmHg is portal hypertension, ≥10 mmHg is CSPH, and from about 12 mmHg the risk of variceal bleeding rises steeply."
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
      "notes": "Under local anesthetic and ultrasound guidance the right internal jugular vein is punctured, and a balloon catheter is passed under fluoroscopy through the right atrium into the IVC and on into a hepatic vein, usually the right. The transducer is zeroed at the mid-axillary line and each measurement is taken in triplicate; deep sedation is avoided because it alters the measurements. A transjugular liver biopsy can be obtained in the same session.",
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
      "notes": "The free hepatic venous pressure (FHVP) is recorded with the tip free in the hepatic vein, 2 to 4 cm from its ostium in the IVC. It should be within about 2 mmHg of the IVC pressure; a larger difference suggests malposition of the tip or an occluded hepatic vein. Subtracting the FHVP rather than the right atrial pressure cancels the intra-abdominal pressure that tense ascites adds to both readings.",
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
      "notes": "With the balloon inflated, flow in the hepatic vein stops and the static column of blood transmits the pressure of the upstream sinusoids. A small contrast injection confirms the wedge: the contrast stays in place, with no washout through collaterals. The wedged hepatic venous pressure (WHVP) is recorded once stable, after at least 1 minute, on the last 20 to 30 seconds of the tracing. In cirrhosis the sinusoids no longer communicate freely with each other, so the WHVP closely matches the portal pressure.",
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
      "line": "In this case the HVPG is {hvpg}, which is {>=10 mmHg}: clinically significant portal hypertension.",
      "notes": "The hepatic venous pressure gradient is the pressure drop across the sinusoids. In this case the HVPG is above 10 mmHg, so the portal hypertension is clinically significant. An HVPG of 1 to 5 mmHg is normal, and an HVPG >5 to <10 mmHg is subclinical portal hypertension. From 10 mmHg varices and decompensation become possible, and the risk rises with the gradient; Baveno VIII advises a nonselective beta-blocker (NSBB), preferably carvedilol, at this stage to prevent decompensation. From about 12 mmHg the risk of variceal bleeding rises steeply, although varix size, red wale signs and liver function determine the bleeding risk: 12 mmHg is not a cut-off, and varices can bleed below it. Before nonhepatic abdominal surgery, an HVPG ≥16 mmHg is associated with higher short-term postoperative mortality (Baveno VIII Table 3). In acute variceal bleeding, an HVPG >20 mmHg is one of the criteria for preemptive TIPS (Baveno VIII 5.31). In MASLD cirrhosis the HVPG can underestimate the directly measured portal pressure, because part of the resistance is presinusoidal, so an HVPG just <10 mmHg does not exclude CSPH. On an NSBB, a fall of ≥10% from baseline, or to ≤12 mmHg, is clinically relevant (Baveno VIII Table 3, stated for primary prophylaxis). Noninvasively, by VCTE an LSM ≥25 kPa rules in CSPH only in viral or alcohol-related cACLD and in MASLD-related cACLD with a BMI <30; for other etiologies or a BMI ≥30 follow the stiffness pathway (Baveno VIII 1.14 to 1.16); an LSM ≤15 kPa with platelets ≥150,000/µL rules it out. Sources: AASLD 2024 3 and 4; Baveno VIII Table 3.",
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
