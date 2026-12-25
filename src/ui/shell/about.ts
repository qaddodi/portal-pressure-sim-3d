import { expandFactsIn } from '../../clinical/expand.ts';
export interface Node { t: string; p?: Record<string, string | boolean | number>; k?: (Node | string)[] }
export interface Page { title: string; sub: string | null; wide: boolean; body: Node }
const ABOUT_DATA: Page = {
 "title": "About the model",
 "sub": null,
 "wide": true,
 "body": {
  "t": "div",
  "k": [
   {
    "t": "p",
    "k": [
     "Created by ",
     {
      "t": "b",
      "k": [
       "Mohammad Almeqdadi, MD"
      ]
     },
     ". ",
     {
      "t": "a",
      "p": {
       "href": "https://qaddodi.github.io/#tools",
       "target": "_blank",
       "rel": "noopener"
      },
      "k": [
       "See all of the author’s teaching tools"
      ]
     },
     "."
    ]
   },
   {
    "t": "p",
    "k": [
     "The model, patients and presentations change as the app is updated. If a class is taught on them across a term, note the build date shown under the title and check it before each session."
    ]
   },
   {
    "t": "h3",
    "k": [
     "The model"
    ]
   },
   {
    "t": "p",
    "k": [
     "A lumped-parameter hemodynamic network of the splanchnic, portal, hepatic and systemic veins with the heart, arterial inflow and the hepatic arterial buffer; collateral recruitment and remodeling on a disease clock; Starling filtration and lymph for ascites; Laplace wall stress for varices; blood volume, bleeding and transfusion. One model solves the pressures and flows, and nothing is keyed to a slide or a screen."
    ]
   },
   {
    "t": "h3",
    "k": [
     "Limits"
    ]
   },
   {
    "t": "p",
    "k": [
     "This is a teaching model, not a predictor for a patient. ",
     "The network solves the pressures and flows, but several readings are fitted formulas of that solution (platelets, liver and spleen stiffness, ",
     "the encephalopathy index, stent Doppler speed, the scores), ",
     "and some rates, such as albumin, ascites refill and collateral remodeling, are model choices without a published source. ",
     "Bleeding and rupture hazards run on a compressed clock so a lesson fits in minutes, so they are not clinical rates. ",
     "The model does not stop at states no patient would survive, so a reading on screen can be one that cannot occur in life."
    ]
   },
   {
    "t": "h3",
    "k": [
     "Validation targets"
    ]
   },
   {
    "t": "p",
    "p": {
     "class": "sub"
    },
    "k": [
     "Each is an automated test that must pass before a release:"
    ]
   },
   {
    "t": "ol",
    "p": {
     "class": "refs"
    },
    "k": [
     {
      "t": "li",
      "k": [
       "Healthy adult: portal pressure, HVPG, portal flow and cardiac output within normal ranges"
      ]
     },
     {
      "t": "li",
      "k": [
       "Healthy: negligible collateral flow, no reversed portal vessels"
      ]
     },
     {
      "t": "li",
      "k": [
       "Cirrhosis: HVPG rises monotonically; collateral recruitment begins near HVPG 10 mmHg"
      ]
     },
     {
      "t": "li",
      "k": [
       "Presinusoidal disease: high portal pressure with a normal HVPG and no ascites"
      ]
     },
     {
      "t": "li",
      "k": [
       "Right heart failure: high RAP and WHVP, normal HVPG, pulsatile portal vein, protein-rich ascites"
      ]
     },
     {
      "t": "li",
      "k": [
       "Splenic vein thrombosis: normal portal pressure, high splenic vein pressure, flow through the short gastric veins"
      ]
     },
     {
      "t": "li",
      "k": [
       "Splenorenal shunt in decompensated cirrhosis: the splenic vein reverses"
      ]
     },
     {
      "t": "li",
      "k": [
       "Cirrhosis with arterioportal shunting: hepatofugal portal flow"
      ]
     },
     {
      "t": "li",
      "k": [
       "TIPS 10 mm at HVPG ≈20 mmHg: PPG {fact:psg.target}, shunt fraction and hepatic perfusion change as expected"
      ]
     },
     {
      "t": "li",
      "k": [
       "With spontaneous bleeding enabled, a varix can rupture in the model if wall stress exceeds the tear point, even at an HVPG {fact:hvpg.lt-12-mmhg}."
      ]
     },
     {
      "t": "li",
      "k": [
       "Hemorrhage lowers portal pressure; over-transfusion raises it above the pre-bleed level"
      ]
     },
     {
      "t": "li",
      "k": [
       "BRTO of a gastrorenal shunt raises portal pressure"
      ]
     },
     {
      "t": "li",
      "k": [
       "Nonselective β-blockers lower HVPG; carvedilol more than propranolol"
      ]
     },
     {
      "t": "li",
      "k": [
       "Budd–Chiari: caudate outflow ≥3× normal and ascites forms"
      ]
     },
     {
      "t": "li",
      "k": [
       "Large-volume paracentesis lowers intra-abdominal and variceal transmural pressure"
      ]
     },
     {
      "t": "li",
      "k": [
       "Blood volume is conserved without bleeding or infusion"
      ]
     },
     {
      "t": "li",
      "k": [
       "Determinism: the same actions give an identical state"
      ]
     },
     {
      "t": "li",
      "k": [
       "Stability at every slider extreme"
      ]
     }
    ]
   },
   {
    "t": "h3",
    "k": [
     "Status colors"
    ]
   },
   {
    "t": "p",
    "p": {
     "class": "sub"
    },
    "k": [
     "Every readout’s bar and status word follow a cut-off: a guideline’s where one exists (HVPG, liver stiffness, ascites grade) and the model’s own reference line where none does (the PPG lines at 6 and 12 mmHg, the portal vein pressure, the varix wall stress). The ticks on a bar mark the cut-offs below. A change (▲ / ▼) is drawn in neutral ink and appears only when a value keeps moving for several seconds, never for the heartbeat or breathing. Amber is borderline; red means a threshold has been crossed."
    ]
   },
   {
    "t": "div",
    "p": {
     "class": "table-wrap"
    },
    "k": [
     {
      "t": "table",
      "p": {
       "class": "cut-table"
      },
      "k": [
       {
        "t": "thead",
        "k": [
         {
          "t": "tr",
          "k": [
           {
            "t": "th",
            "k": [
             "Readout"
            ]
           },
           {
            "t": "th",
            "k": [
             {
              "t": "span",
              "p": {
               "class": "cut-h",
               "data-sev": "ok"
              },
              "k": [
               "Normal"
              ]
             }
            ]
           },
           {
            "t": "th",
            "k": [
             {
              "t": "span",
              "p": {
               "class": "cut-h",
               "data-sev": "caution"
              },
              "k": [
               "Borderline"
              ]
             }
            ]
           },
           {
            "t": "th",
            "k": [
             {
              "t": "span",
              "p": {
               "class": "cut-h",
               "data-sev": "danger"
              },
              "k": [
               "Past a threshold"
              ]
             }
            ]
           },
           {
            "t": "th",
            "k": [
             {
              "t": "span",
              "p": {
               "class": "cut-h",
               "data-sev": "critical"
              },
              "k": [
               "High risk"
              ]
             }
            ]
           }
          ]
         }
        ]
       },
       {
        "t": "tbody",
        "k": [
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "HVPG (WHVP − FHVP)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:ppg.le-5-mmhg}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "5.1 to 9.9 (subclinical)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "≥10 (CSPH in cirrhosis)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "PPG: portosystemic gradient (PV − IVC)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:pressure.lt-6-mmhg}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "6 to 11.9"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "≥12"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Portal vein pressure"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:pressure.le-10-mmhg}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "10.1 to 14.9"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "≥15"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Portal flow"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "≥0.9 L/min and {fact:velocity.ge-16-cms}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "<0.9 L/min or {fact:velocity.lt-16-cms}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "{fact:velocity.lt-5-cms} (stasis)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": ""
            },
            "k": [
             "Reversed (hepatofugal)"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Sinusoidal flow"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:share.gt-75-pct} of normal"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "{fact:share.range-56-to-75-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "{fact:share.le-55-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Shunted blood"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:csphmissed.lt-10-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "{fact:share.range-10-to-29-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "{fact:share.range-30-to-59-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": ""
            },
            "k": [
             "{fact:share.ge-60-pct}"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Varix wall stress (model)"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "{fact:share.lt-40-pct} of tear stress"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "{fact:share.range-40-to-69-pct}, or diameter {fact:varix.large}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "{fact:share.range-70-to-89-pct}"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": ""
            },
            "k": [
             "{fact:share.ge-90-pct}"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Ascites"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "None"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "Small"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             "Moderate or large"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         },
         {
          "t": "tr",
          "k": [
           {
            "t": "td",
            "k": [
             "Spleen length"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Normal",
             "data-sev": "ok",
             "class": ""
            },
            "k": [
             "≤13 cm"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Borderline",
             "data-sev": "caution",
             "class": ""
            },
            "k": [
             "13.1 to 16 cm"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "Past a threshold",
             "data-sev": "danger",
             "class": ""
            },
            "k": [
             ">16 cm"
            ]
           },
           {
            "t": "td",
            "p": {
             "data-label": "High risk",
             "data-sev": "critical",
             "class": "none"
            },
            "k": [
             "—"
            ]
           }
          ]
         }
        ]
       }
      ]
     }
    ]
   },
   {
    "t": "p",
    "p": {
     "class": "sub"
    },
    "k": [
     "The guidelines grade the HVPG, not the pressure at a single vessel; the portal vein pressure rows above are the model’s own reference. HVPG {fact:csph.hvpg} is clinically significant portal hypertension (CSPH) in cirrhosis. HVPG ≥20 mmHg is prognostic when measured during acute variceal bleeding. An HVPG of 12 mmHg is not a bleeding threshold: varices can bleed below it. After a TIPS for variceal bleeding, 12 mmHg is the reference for the directly measured portosystemic gradient."
    ]
   },
   {
    "t": "h3",
    "k": [
     "Reference review"
    ]
   },
   {
    "t": "p",
    "k": [
     "The presentations follow Baveno VIII (J Hepatol, 2026). Where it is silent, for example on doses, the speaker notes name the source. Baveno VIII changed the recompensation criteria ({fact:interval.gt-6-months}, Child–Pugh A), the criteria that establish CSPH without a measured gradient (LSM {fact:lsm.rulein} in selected causes, ANTICIPATE probability {fact:anticipate.rulein}, or spleen stiffness {fact:ssm.rulein}), the window for preemptive TIPS and anticoagulation for portal vein thrombosis. A statement number in a talk (for example Baveno VIII 8.18) refers to the full text of the guideline."
    ]
   },
   {
    "t": "h3",
    "k": [
     "Clinical review"
    ]
   },
   {
    "t": "p",
    "k": [
     "Presentation and patient content follows the guidance below. An external clinical advisory review with named reviewers is pending; their sign-off will be listed here."
    ]
   },
   {
    "t": "h3",
    "p": {
     "data-sec": "refs"
    },
    "k": [
     "References"
    ]
   },
   {
    "t": "ol",
    "p": {
     "class": "refs"
    },
    "k": [
     {
      "t": "li",
      "k": [
       "Baveno VIII: advancing consensus in portal hypertension. J Hepatol, August 2026. ",
       {
        "t": "a",
        "p": {
         "href": "https://pubmed.ncbi.nlm.nih.gov/42624290/",
         "target": "_blank",
         "rel": "noopener noreferrer"
        },
        "k": [
         "PMID 42624290"
        ]
       }
      ]
     },
     {
      "t": "li",
      "k": [
       "Kaplan DE, et al. AASLD Practice Guidance on risk stratification and management of portal hypertension and varices in cirrhosis. Hepatology 2024;79:1180–1211."
      ]
     },
     {
      "t": "li",
      "k": [
       "EASL Clinical Practice Guidelines on vascular diseases of the liver. J Hepatol 2026;84:399–456."
      ]
     },
     {
      "t": "li",
      "k": [
       "Biggins SW, et al. Diagnosis, evaluation, and management of ascites, spontaneous bacterial peritonitis and hepatorenal syndrome: 2021 practice guidance by the AASLD. Hepatology 2021;74:1014–1048."
      ]
     },
     {
      "t": "li",
      "k": [
       "Northup PG, et al. Vascular liver disorders, portal vein thrombosis, and procedural bleeding in patients with liver disease: 2020 practice guidance by the AASLD. Hepatology 2021;73:366–413."
      ]
     },
     {
      "t": "li",
      "k": [
       "Bosch J, Garcia-Pagán JC, Berzigotti A, Abraldes JG. Measurement of portal pressure and its role in the management of chronic liver disease. Semin Liver Dis 2006;26:348–362."
      ]
     },
     {
      "t": "li",
      "k": [
       "Prognostic role of endoscopic ultrasound-guided direct portal pressure gradient measurement in porto-sinusoidal vascular disorder. Liver Int 2025. Mean direct gradient 16.7 and mean HVPG 5.5 mmHg. ",
       {
        "t": "a",
        "p": {
         "href": "https://pubmed.ncbi.nlm.nih.gov/40251984/",
         "target": "_blank",
         "rel": "noopener noreferrer"
        },
        "k": [
         "PMID 40251984"
        ]
       }
      ]
     },
     {
      "t": "li",
      "k": [
       "Directly measured portal pressure gradient and variceal hemorrhage in patients undergoing TIPS: 7 of 48 bleeders (14.7%) had a gradient under {fact:gradient.under-12-mmhg}. ",
       {
        "t": "a",
        "p": {
         "href": "https://pubmed.ncbi.nlm.nih.gov/7485008/",
         "target": "_blank",
         "rel": "noopener noreferrer"
        },
        "k": [
         "PMID 7485008"
        ]
       }
      ]
     },
     {
      "t": "li",
      "k": [
       "Hepatic venous pressure gradient and prognosis in patients with acute variceal bleeding treated with pharmacologic and endoscopic therapy. ",
       {
        "t": "a",
        "p": {
         "href": "https://pubmed.ncbi.nlm.nih.gov/18093686/",
         "target": "_blank",
         "rel": "noopener noreferrer"
        },
        "k": [
         "PMID 18093686"
        ]
       }
      ]
     },
     {
      "t": "li",
      "k": [
       "Lautt WW. Hepatic Circulation: Physiology and Pathophysiology. Morgan & Claypool, 2009."
      ]
     },
     {
      "t": "li",
      "k": [
       "Guyton AC. Determination of cardiac output by equating venous return curves with cardiac response curves. Physiol Rev, 1955;35:123–129."
      ]
     }
    ]
   },
   {
    "t": "h3",
    "k": [
     "Licenses"
    ]
   },
   {
    "t": "p",
    "p": {
     "class": "sub"
    },
    "k": [
     "© 2026 Mohammad Almeqdadi, MD. All rights reserved. Fonts: Inter, JetBrains Mono and Fraunces under the SIL Open Font License, served from this site. ",
     "Libraries: React and React DOM (Meta Platforms, Inc. and affiliates), three.js (three.js authors), React Three Fiber and Zustand (Poimandres), each under the MIT License; ",
     {
      "t": "a",
      "p": {
       "href": "third-party-notices.txt",
       "target": "_blank",
       "rel": "noopener noreferrer"
      },
      "k": [
       "their notices"
      ]
     },
     ". Anatomy, pathology art and icons were drawn for this project."
    ]
   },
   {
    "t": "p",
    "p": {
     "class": "disclaimer"
    },
    "k": [
     "Educational simulation. Simplified model with illustrative values; not for diagnosis or treatment decisions."
    ]
   }
  ]
 }
};
export const ABOUT: Page = expandFactsIn(ABOUT_DATA);
const PRIVACY_DATA: Page = {
 "title": "Privacy",
 "sub": null,
 "wide": false,
 "body": { "t": "div", "k": [
   { "t": "p", "k": [
     "The simulator runs entirely in your browser. There are no analytics, no trackers, no advertising and no third-party fonts or scripts. " +
     "There is no account, and the app keeps nothing about you on a server. The site is hosted on GitHub Pages, which logs visitors’ IP addresses for security."
   ] },
   { "t": "p", "k": [
     "Other services are contacted only if you ask to run a talk from an iPhone or iPad. The computer and the phone then find each other through " +
     "the PeerJS project’s free service (0.peerjs.com, behind Cloudflare) and a Google server (stun.l.google.com) that tells each device its network " +
     "address. These services see the devices’ IP addresses. The talk itself passes directly between the two devices, encrypted."
   ] },
   { "t": "p", "k": [
     "What stays on this device, in your browser’s storage: your settings and choices (the theme, the figure’s options, the views you last used, " +
     "where you were in a talk), a patient you entered in From readings, and presenter scripts you create. It leaves the device only when you share it " +
     "(a link or a script file)."
   ] },
   { "t": "p", "k": [
     "Copy feedback report (in Settings) puts a report on your clipboard: your device, screen size, how fast the page is running, which blurs the " +
     "browser is drawing, a short list of recent errors and page reloads, a few lines on what the app's own checks found on the screen, and a link to " +
     "the view you were on. Nothing is sent by the app: you paste the report into a message yourself, wherever you choose."
   ] },
   { "t": "p", "k": [
     "For institutions: no personal data is processed by the publisher, which supports FERPA and GDPR compliance."
   ] },
   { "t": "stored-line" },
   { "t": "clear-row" }
 ] }
};
export const PRIVACY: Page = expandFactsIn(PRIVACY_DATA);
