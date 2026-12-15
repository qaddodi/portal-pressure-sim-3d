// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const CIRCUIT_DATA: CopiedDeck = {
 "id": "circuit",
 "level": "foundation",
 "title": "Portal pressure as a circuit",
 "minutes": 8,
 "summary": "Portal hypertension as a circuit: increased inflow, increased resistance, collaterals in parallel and TIPS, each interpreted as ΔP = Q × R.",
 "objectives": [
  "Interpret the portal pressure gradient as flow times resistance",
  "Explain why a meal raises portal pressure more in cirrhosis, and why collaterals fail",
  "Place a TIPS on the resistance side of ΔP = Q × R"
 ],
 "checks": [
  [
   "How does pressure relate to flow and resistance?",
   "The pressure drop equals flow times resistance: ΔP = Q × R."
  ],
  [
   "Why does a meal raise the gradient more in cirrhosis?",
   "The extra flow crosses a higher resistance, so even a smaller rise in flow adds more pressure."
  ],
  [
   "Why does a TIPS lower the gradient when collaterals do not?",
   "The stent has far less resistance than the sinusoids or any collateral, so most portal flow is diverted through it."
  ],
  [
   "Collaterals open and carry most of the portal blood, yet the PPG stays high. Which terms of ΔP = Q × R explain it?",
   "Splanchnic inflow rises with arteriolar vasodilation and the collaterals' own resistance is still high, so the flow that still crosses the liver meets the high intrahepatic resistance (R)."
  ]
 ],
 "sections": [
  [
   "Flow and resistance",
   [
    "ohm",
    "where",
    "meal"
   ]
  ],
  [
   "Cirrhosis",
   [
    "resist",
    "both"
   ]
  ],
  [
   "Collaterals",
   [
    "parallel"
   ]
  ],
  [
   "Treatment",
   [
    "tips"
   ]
  ]
 ],
 "topic": "foundations",
 "short": "Portal pressure as a circuit",
 "head": "Circuit",
 "keepPinch": true,
 "zoomTiles": true,
 "slides": [
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "ohm",
   "preset": "healthy",
   "view": "circuit",
   "cam": "series",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "span": [
    {
     "from": "CONF",
     "to": "IVCS",
     "label": "PPG {ppg}"
    }
   ],
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "ppg"
   ],
   "kicker": "The circuit",
   "title": "Pressure, flow and resistance",
   "eq": [
    "<mrow><mi mathvariant=\"normal\">Δ</mi><mi>P</mi></mrow><mo>=</mo><mi>Q</mi><mo>×</mo><mi class=\"eq-wedge\">R</mi>",
    "ΔP pressure drop · Q flow · R resistance"
   ],
   "line": "The pressure drop across a segment equals its flow times its resistance (ΔP = Q × R). Across the liver it rises when flow or resistance rises, usually both.",
   "notes": "The pressure drop across a segment is the pressure at its entrance minus the pressure at its exit; across the liver it is the portal vein pressure "
     + "minus the IVC pressure, the portal pressure gradient (PPG). The drop equals the flow times the resistance, the analog of Ohm's law, so at a fixed "
     + "resistance doubling the flow doubles the gradient. Arterioles, capillaries, sinusoids and veins are resistors in series. Portal hypertension is an "
     + "increase in the pressure drop across the liver, and to calculate the portal vein pressure itself we also need the downstream pressure.",
   "ask": [
    "Name the two ways the pressure drop across the liver can rise.",
    "Increased flow through it, or increased resistance to that flow."
   ]
  },
  {
   "terms": [
    "rGut"
   ],
   "id": "where",
   "lens": "drop",
   "view": "circuit",
   "zone": "splanchnic",
   "sites": [
    "rLiver",
    "rColl",
    "rGut"
   ],
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "hvpg"
   ],
   "kicker": "The circuit",
   "title": "Where does the arterial pressure go?",
   "line": "Most of the arterial pressure is dissipated across the splanchnic arterioles; a healthy liver adds a drop of only a few mmHg.",
   "notes": "Mean arterial pressure (MAP) is about 90 mmHg; portal vein pressure is {fact:pressure.lt-10-mmhg}. The splanchnic arterioles also regulate portal "
     + "inflow. Normal sinusoids are wide and numerous, so the HVPG is {fact:hvpg.range-1-to-5-mmhg}.",
   "ask": [
    "Which resistance regulates portal inflow?",
    "The splanchnic arterioles: they are the largest resistance upstream of the portal vein."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "meal",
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
   "view": "circuit",
   "cam": "gutLiver",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "span": [
    {
     "from": "CONF",
     "to": "IVCS",
     "label": "PPG {ppg}"
    }
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "meal",
    "lines": [
     "ppg",
     "pvFlow"
    ],
    "keepTiles": true,
    "title": "PPG and portal flow around a meal"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "ppg"
   ],
   "delta": true,
   "kicker": "The circuit",
   "title": "A meal in a healthy liver",
   "line": "A healthy liver offers very little resistance, so even a large rise in flow adds little pressure (gradient = flow × resistance).",
   "notes": "In humans portal flow rises by {fact:flow.range-40-to-80-pct} after a meal; in this example it rises about 50%. The extra flow is the Q term. The same "
     + "meal in cirrhosis is shown below. The response takes 30 minutes in a patient, and the disease does not advance in that time.",
   "ask": [
    "Why does a meal barely change portal pressure in a healthy liver?",
    "The extra flow crosses a very low resistance."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "resist",
   "preset": "csph",
   "view": "circuit",
   "zone": "liver",
   "kMax": 2.6,
   "sites": [
    "rLiver",
    "rColl"
   ],
   "span": [
    {
     "from": "CONF",
     "to": "IVCS",
     "label": "PPG {ppg}"
    }
   ],
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "hvpg",
    "ppg"
   ],
   "delta": "ohm",
   "whatIf": {
    "label": "Fibrosis",
    "param": "cirrhosis",
    "min": 0,
    "max": 1,
    "step": 0.05,
    "ends": [
     "None",
     "Severe"
    ]
   },
   "compare": [
    {
     "label": "No drug",
     "own": true,
     "params": {
      "drugs": {
       "propranolol": false,
       "carvedilol": false
      }
     }
    },
    {
     "label": "Propranolol",
     "short": "Prop.",
     "params": {
      "drugs": {
       "propranolol": true,
       "carvedilol": false
      }
     }
    },
    {
     "label": "Carvedilol",
     "short": "Carv.",
     "params": {
      "drugs": {
       "propranolol": false,
       "carvedilol": true
      }
     }
    }
   ],
   "kicker": "The circuit",
   "site": "sin",
   "title": "Cirrhosis: the resistance term",
   "vignette": "A 58-year-old woman with alcohol-associated cirrhosis, abstinent from alcohol for a year, has small varices on screening EGD. She has never had ascites.",
   "line": "Fibrosis raises intrahepatic resistance several-fold. Part of the rise is vascular tone, which drugs can reduce.",
   "notes": "Resistance is the R term. In cirrhosis about three quarters of the added resistance is structural (fibrosis, regenerative nodules, capillarized "
     + "sinusoids) and a quarter is dynamic: stellate cell contraction and reduced intrahepatic nitric oxide. The structural part does not respond to drugs. "
     + "Compared with the healthy liver, portal flow is almost the same, so the higher gradient comes from the resistance. Of the two drugs, propranolol "
     + "lowers the portal pressure by reducing flow (Q); carvedilol reduces flow and also relaxes intrahepatic vascular tone, so it lowers resistance (R) too. "
     + "Sources: AASLD 2024.",
   "ask": [
    "What part of the intrahepatic resistance can drugs lower?",
    "The dynamic component, stellate cell and vascular tone; fibrosis and nodules are fixed."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "both",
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
   "question": "In cirrhosis, will the same meal raise the gradient more?",
   "view": "circuit",
   "cam": "gutLiver",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "span": [
    {
     "from": "CONF",
     "to": "IVCS",
     "label": "PPG {ppg}"
    }
   ],
   "tool": {
    "kind": "flowtime",
    "clock": "meal",
    "lines": [
     "ppg",
     "pvFlow"
    ],
    "keepTiles": true,
    "title": "PPG and portal flow around a meal"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "ppg"
   ],
   "delta": true,
   "kicker": "The circuit",
   "site": "sin",
   "title": "The same meal in cirrhosis",
   "line": "The gradient rises although the flow rises only modestly, because the extra flow now crosses a higher resistance.",
   "notes": "In cirrhosis the splanchnic arterioles are persistently dilated (nitric oxide, glucagon, bacterial products), so portal inflow stays high: the "
     + "hyperdynamic circulation. Increased resistance and increased inflow multiply. The rise is smaller than the higher resistance alone would predict, "
     + "because in cirrhosis the meal raises flow less and part of the flow is diverted through collaterals. Large-volume transfusion raises portal pressure "
     + "the same way and can precipitate variceal bleeding; meals may do the same.",
   "ask": [
    "Why does the same meal raise the gradient more in cirrhosis?",
    "The extra flow, though smaller, crosses a higher resistance (ΔP = Q × R)."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "parallel",
   "lens": "flow",
   "preset": "cirr-decomp",
   "view": "circuit",
   "cam": "collaterals",
   "sites": [
    "rLiver",
    "rColl",
    "split"
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "liver",
    "ppg"
   ],
   "delta": false,
   "kicker": "The circuit",
   "site": "sin",
   "title": "Collaterals open: does the gradient fall?",
   "eq": [
    "<mfrac><mrow><mn>1</mn></mrow><mrow><msub><mi>R</mi><mtext>total</mtext></msub></mrow></mfrac><mo>=</mo><mfrac><mrow><mn>1</mn></mrow><mrow><msub "
      + "class=\"eq-wedge\"><mi>R</mi><mtext>liver</mtext></msub></mrow></mfrac><mo>+</mo><mfrac><mrow><mn>1</mn></mrow><mrow><msub "
      + "class=\"eq-var\"><mi>R</mi><mtext>collaterals</mtext></msub></mrow></mfrac>",
    "Resistances in parallel: the total is lower than either"
   ],
   "line": "Collaterals run in parallel with the liver and carry a large share of portal flow, yet the remaining flow still meets the high intrahepatic resistance.",
   "notes": "Q here is the flow in the portal vein trunk, to the liver: it falls as the collaterals open, because they take part of the splanchnic blood around the "
     + "liver. Portosystemic collaterals form where the portal and systemic veins communicate: the esophagus, the umbilicus, the rectum and the "
     + "retroperitoneum. They lower the total resistance, but they are narrow and the splanchnic inflow keeps rising with vasodilation, so the gradient stays "
     + "high. They also shunt blood and its ammonia past the liver, and hepatic portal perfusion falls.",
   "ask": [
    "Why do collaterals not relieve portal hypertension?",
    "Their resistance is still high and the splanchnic inflow rises with vasodilation, so the gradient stays high."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "tips",
   "lens": "flow",
   "params": {
    "tips": {
     "on": true
    }
   },
   "view": "circuit",
   "cam": "tips",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "tool": {
    "kind": "curve",
    "param": "tips.d",
    "from": 6,
    "to": 12,
    "step": 1,
    "lines": [
     "ppg",
     "liver"
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "shunt",
    "liver"
   ],
   "delta": true,
   "whatIf": {
    "label": "Stent width",
    "param": "tips.d",
    "min": 6,
    "max": 12,
    "step": 1,
    "unit": "mm"
   },
   "kicker": "The circuit",
   "site": "sin",
   "title": "A covered stent in parallel",
   "line": "A covered stent in parallel with the sinusoids has far lower resistance than they or any collateral, so it carries most portal flow: the gradient "
     + "falls from a PPG of {ppg@parallel} without a stent to a portosystemic gradient (PSG) of {ppg}.",
   "notes": "Covered stents are {fact:tips.stent.range} wide. The gradient falls to {fact:pressure.lt-12-mmhg}; the cost is reduced hepatic portal perfusion and a "
     + "risk of hepatic encephalopathy. An 8 mm stent is a compromise between the two. The wider the stent, the lower the PSG and the more portal blood "
     + "bypasses the liver, while liver blood flow barely moves because the hepatic artery makes up the difference. The graph shows the PSG and the shunted "
     + "share of the blood at each stent width, and the ring marks this stent. Drag Stent width and the ring follows.",
   "ask": [
    "What does the liver lose with a TIPS?",
    "Most of its portal perfusion; splanchnic blood and its ammonia now bypass hepatic clearance and reach the systemic circulation."
   ]
  },
  {
   "terms": {
    "resistance": "rLiver",
    "collaterals": "rColl"
   },
   "id": "relation",
   "preset": "csph",
   "view": "circuit",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "tool": {
    "kind": "curve",
    "x": "pvFlow",
    "param": "splanchnicTone",
    "from": 0.6,
    "to": 1.6,
    "step": 0.1,
    "lines": [
     "ppg"
    ],
    "against": {
     "label": "Healthy liver",
     "params": {
      "cirrhosis": 0
     },
     "own": "Cirrhosis"
    }
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "ppg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "The slope of each line is its resistance",
   "line": "Each line is one liver as its inflow changes. The same rise in flow raises the PPG about three times as much in cirrhosis; this liver carries {pvFlow} at {ppg}.",
   "notes": "Along each line only splanchnic arteriolar tone varies, from constricted to dilated. Read as ΔP = Q × R, the slope of each line is the resistance the "
     + "flow meets: about 2 mmHg per L/min in the healthy liver and about 6 in cirrhosis, read from the graph. That slope is the resistance extra flow meets "
     + "across the whole circuit, collaterals included, so it is lower than the liver's own resistance. For the same reason a drug that lowers inflow lowers "
     + "the gradient more in cirrhosis. The ring marks this patient with CSPH. Portal pressure is proportional to the splanchnic inflow and to the resistance "
     + "opposing it. Sources: AASLD 2024 p. 1181.",
   "ask": [
    "Two livers receive the same extra 0.5 L/min of portal flow. Why does the portal pressure rise more in the cirrhotic liver?",
    "Its resistance is higher, so each L/min of flow adds more pressure: the line is steeper."
   ]
  },
  {
   "id": "flowres",
   "preset": "csph",
   "view": "circuit",
   "sites": [
    "rLiver",
    "rColl"
   ],
   "visual": "plane",
   "plane": {
    "base": "flow-ppg",
    "y": {
     "key": "ppg",
     "min": 0,
     "max": 24,
     "ticks": [
      0,
      6,
      12,
      18,
      24
     ]
    },
    "iso": {
     "rays": [
      4,
      8,
      16,
      24
     ]
    }
   },
   "of": [
    {
     "id": "ohm",
     "name": "Healthy"
    },
    {
     "id": "meal",
     "from": "ohm",
     "name": "Healthy, after a meal",
     "short": "Healthy + meal"
    },
    {
     "id": "resist",
     "from": "ohm",
     "name": "Cirrhosis"
    },
    {
     "id": "both",
     "from": "resist",
     "name": "Cirrhosis, after a meal",
     "short": "Cirrhosis + meal"
    },
    {
     "id": "parallel",
     "name": "Advanced cirrhosis",
     "short": "Advanced"
    },
    {
     "id": "tips",
     "from": "parallel",
     "name": "TIPS"
    }
   ],
   "kicker": "Summary",
   "title": "Every patient lies on a line of constant resistance",
   "line": "A meal moves a patient to the right, close to the same line, because flow rises. Cirrhosis moves the patient onto a steeper line, and a TIPS onto a shallower one.",
   "notes": "A line from the origin joins all the points that share one resistance, the PPG divided by the flow in mmHg per L/min, so a steeper line is a higher "
     + "resistance. Portal flow is on the x-axis and the PPG on the y-axis. In cirrhosis, where the line is steeper, the same meal carries the patient further "
     + "up it. Collaterals and a TIPS are resistors in parallel, which lower the resistance of the whole circuit. In this context resistance means the "
     + "resistance of the whole portal circuit, not the intrahepatic resistance alone. Portal pressure is proportional to the splanchnic inflow and to the "
     + "resistance opposing it. Sources: AASLD 2024 p. 1181.",
   "ask": [
    "A patient moves right along a line from the origin. What changed, and what did not?",
    "The flow rose and the resistance changed little; the pressure rose almost in proportion to the flow."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pvFlow",
    "res",
    "ppg"
   ],
   "asc": false,
   "rowHead": "Circuit",
   "foot": "Across the whole circuit R = PPG ÷ Q; collaterals and TIPS lower it as resistors in parallel, while the liver R column shows the intrahepatic resistance alone.",
   "of": [
    {
     "kicker": "Reference",
     "id": "ohm",
     "title": "Healthy"
    },
    {
     "kicker": "More flow",
     "id": "meal",
     "title": "Healthy, after a meal",
     "vs": "ohm",
     "calm": [
      "ppg"
     ]
    },
    {
     "kicker": "More resistance",
     "id": "resist",
     "title": "Cirrhosis",
     "vs": "ohm"
    },
    {
     "kicker": "Both",
     "id": "both",
     "title": "Cirrhosis, after a meal",
     "vs": "resist",
     "calm": [
      "ppg"
     ]
    },
    {
     "preset": "cirr-decomp",
     "params": {
      "occluded": {
       "C1a": true,
       "C1b": true,
       "C2": true,
       "C3": true,
       "C4": true,
       "C5": true,
       "C6": true,
       "C7": true,
       "C8": true,
       "C9": true
      }
     },
     "key": "nocoll",
     "kicker": "More resistance",
     "title": "Advanced cirrhosis, no collaterals",
     "vs": "resist"
    },
    {
     "kicker": "Parallel resistor",
     "id": "parallel",
     "title": "With collaterals",
     "vs": "nocoll"
    },
    {
     "kicker": "Parallel resistor",
     "id": "tips",
     "title": "TIPS",
     "vs": "parallel"
    }
   ],
   "kicker": "Summary",
   "title": "Each change, read as ΔP = Q × R",
   "line": "Each row shows how one change altered flow (Q), resistance (R) and the gradient (PPG), compared with its reference row.",
   "notes": "A meal raises Q; cirrhosis raises R; collaterals and TIPS add resistors in parallel, which lower the resistance of the whole circuit. Drugs that lower "
     + "Q or R are covered in the {talk:treatment} talk.",
   "ask": [
    "Classify TIPS, a meal and cirrhosis by the term they change.",
    "TIPS lowers the circuit's R as a resistor in parallel, while the liver's own R is unchanged; a meal raises Q through splanchnic vasodilation; cirrhosis raises R."
   ]
  }
 ]
};
export const CIRCUIT: CopiedDeck = expandFactsIn(CIRCUIT_DATA);
