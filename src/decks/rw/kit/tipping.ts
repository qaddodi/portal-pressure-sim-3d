// The deck "tipping" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const TIPPING_DATA: CopiedDeck = {
 "id": "tipping",
 "level": "advanced",
 "title": "What tips compensated cirrhosis over",
 "minutes": 8,
 "sections": [
  [
   "Starting point",
   [
    "Starting point"
   ]
  ],
  [
   "Second hits",
   [
    "Second hit",
    "Infection",
    "Surgery"
   ]
  ],
  [
   "Prevention",
   [
    "Oral health",
    "After the first"
   ]
  ]
 ],
 "objectives": [
  "Name the second hits that push a compensated patient with CSPH into decompensation",
  "Say why infection matters in CSPH, and the HVPG at which abdominal surgery carries a higher risk",
  "Explain what dental care and long-term antibiotics can and cannot prevent"
 ],
 "summary": "A man with CSPH on carvedilol stays compensated until a second hit: a liver injury, an infection or surgery. What each does, what may prevent it, and the course without the drug.",
 "checks": [
  [
   "Which events can precipitate decompensation in a compensated patient with CSPH?",
   "A second liver injury (alcohol-associated hepatitis, acute viral hepatitis, an HBV flare, autoimmune hepatitis or drug-induced injury), a bacterial infection, and surgery, especially major surgery (Baveno VIII 3.7, 3.10, 3.13)."
  ],
  [
   "What HVPG is associated with a higher short-term mortality after abdominal surgery, and what may be considered before major surgery?",
   "An HVPG {fact:hvpg.ge-16-mmhg} before non-hepatic abdominal surgery (earlier Baveno threshold; 3.13: risk rises with portal hypertension). A TIPS may be considered before major surgery (3.20, weak evidence)."
  ],
  [
   "A man with cirrhosis has just had his first episode of ascites. Should he start a long-term antibiotic to prevent the next decompensation?",
   "No. Long-term primary antibiotic prophylaxis is not recommended after the first decompensating event (Baveno VIII 4.12, strong)."
  ],
  [
   "Another man with CSPH has an HVPG of 12 mmHg and no ascites. After a flare of hepatitis B his HVPG is 17 mmHg and he has ascites. What raised the HVPG?",
   "Intrahepatic resistance. The flare added acute injury to a fibrotic liver, and the same portal inflow meeting a higher resistance gave a higher gradient."
  ]
 ],
 "slides": [
  {
   "id": "stable",
   "preset": "csph",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc"
   ],
   "key": [
    "hvpg"
   ],
   "vignette": "A 56-year-old man has cirrhosis from hepatitis C, cured two years ago, and chronic hepatitis B. He has had no ascites, variceal bleeding or HE. His platelets are {plt} and he has small esophageal varices.",
   "caveat": "He takes carvedilol, and his hepatitis B is treated. The model has no virus, so each second hit is shown as the injury itself.",
   "kicker": "Starting point",
   "site": "sin",
   "title": "What can tip him over?",
   "line": "His HVPG is {hvpg} on carvedilol. He has no ascites today, but a second hit can precipitate ascites, variceal bleeding or overt hepatic encephalopathy. Before carvedilol it was higher.",
   "notes": "CSPH means the portal pressure is high enough for varices and decompensation to develop. Compensated cirrhosis with CSPH can stay stable for years. "
    + "Decompensation is established by the first overt complication: ascites, variceal bleeding or overt hepatic encephalopathy. "
    + "When a patient presents with one of these, first identify that complication, and then ask what precipitated it, including an infection or a superimposed liver injury. "
    + "Carvedilol for CSPH is covered by Baveno VIII, and he takes it; his hepatitis B is treated too. Press Before carvedilol for the reading that made the diagnosis. "
    + "The next slides cover what Baveno VIII names: a second liver injury, an infection and surgery, then the antibiotic question; each is shown on carvedilol, with a button for the same course without it. "
    + "Sources: Baveno VIII 3.15.",
   "ask": [
    "What does an HVPG of 11 mmHg tell you about another man with no ascites?",
    "He has CSPH, so he is at risk of decompensation, but he is still compensated today."
   ],
   "caseQ": "He is compensated, with CSPH, on carvedilol. What can still tip him into decompensation?",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "compare": [
    {
     "label": "On carvedilol",
     "own": true
    },
    {
     "label": "Before carvedilol",
     "short": "Before",
     "preset": "csph",
     "params": {},
     "title": "Before carvedilol",
     "line": "Before carvedilol his HVPG is {hvpg} ({fact:csph.hvpg}): CSPH, with no ascites and no variceal bleeding."
    }
   ]
  },
  {
   "id": "injury",
   "preset": "csph",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "days": 14,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.8
    ],
    "albumin": [
     4,
     3.4
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Compensated",
    "to": "Two weeks after the flare"
   },
   "cam": "fit",
   "terms": [
    "sin"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "stable",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "HVPG and ascites over two weeks"
   },
   "kicker": "Second hit",
   "site": "sin",
   "title": "A second liver injury",
   "line": "A hepatitis B flare raises resistance in his fibrotic sinusoids. Two weeks on carvedilol: HVPG {hvpg}, ascites {asc}. Press No carvedilol for the same two weeks without it.",
   "notes": "Baveno VIII says a superimposed acute liver injury (alcohol-associated hepatitis, acute viral hepatitis, an HBV flare, autoimmune hepatitis or drug-induced liver injury) can precipitate decompensation or acute-on-chronic liver failure in compensated cirrhosis. "
    + "In the model the injury is more fibrosis and a falling serum albumin over two weeks. "
    + "The same portal inflow meets the higher resistance at a higher pressure, and with a lower oncotic pressure, fluid leaves the sinusoids. "
    + "Comparing the two courses of the same patient, the HVPG still rises on carvedilol but less ascites forms in two weeks than without it. "
    + "The model does not tell the causes apart, and its two weeks are one course: a real flare can still decompensate a patient who takes carvedilol. Sources: Baveno VIII 3.7.",
   "ask": [
    "Name two second liver injuries that can precipitate decompensation in compensated cirrhosis.",
    "Two of these: alcohol-associated hepatitis, acute viral hepatitis or an HBV flare, autoimmune hepatitis, drug-induced liver injury (Baveno VIII 3.7)."
   ],
   "compare": [
    {
     "label": "On carvedilol",
     "own": true
    },
    {
     "label": "No carvedilol",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     },
     "title": "The same flare without carvedilol",
     "line": "Without carvedilol the same two weeks take the HVPG to {hvpg} and ascites to {asc}."
    }
   ]
  },
  {
   "id": "infection",
   "preset": "csph",
   "params": {
    "splanchnicTone": 0.6,
    "systemicTone": 0.6,
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "fit",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map",
     "co"
    ]
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": "stable",
   "kicker": "Infection",
   "site": "sin",
   "title": "The same man, now with an infection",
   "cite": "Baveno VIII 3.10",
   "line": "In the same man, before the flare, a bacterial infection causes vasodilation. On carvedilol his heart rate rises only to {hr}, his blood pressure falls to {map} and the HVPG is {hvpg}.",
   "notes": "Baveno VIII says a bacterial infection in compensated cirrhosis with CSPH can precipitate decompensation or ACLF, and so worsen the natural history; without CSPH its effect on the course is unclear (LoE 5). "
    + "Infection dilates the splanchnic and systemic arteries. Splanchnic inflow into the portal vein increases, and the faster heart rate maintains the blood pressure. "
    + "The model has no infection and no inflammation: it shows only the vasodilation, as a lower arterial tone, and the model's reflexes keep the MAP {fact:map.gt-65-mmhg}. "
    + "Carvedilol blunts the rise in heart rate that would maintain the pressure, so in the model the pressure falls further than without it. "
    + "A real infection can take the MAP lower and cause AKI, which the model does not show. Sources: Baveno VIII 3.10, 3.11.",
   "ask": [
    "What does a bacterial infection do to the circulation of a man with CSPH?",
    "It causes arterial vasodilation, so the heart rate rises, the MAP falls, and the portal inflow and the HVPG rise."
   ],
   "compare": [
    {
     "label": "On carvedilol",
     "own": true
    },
    {
     "label": "No carvedilol",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     },
     "title": "The same infection without carvedilol",
     "line": "Without carvedilol the heart rate rises to {hr}, the blood pressure falls only to {map} and the HVPG is {hvpg}."
    }
   ]
  },
  {
   "id": "surgery",
   "preset": "csph",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "map"
   ],
   "key": [
    "hvpg"
   ],
   "whatIf": {
    "label": "Cirrhosis",
    "param": "cirrhosis",
    "min": 0.5,
    "max": 0.9,
    "step": 0.05,
    "ends": [
     "Milder",
     "Worse"
    ]
   },
   "tool": {
    "kind": "criteria",
    "title": "Before abdominal surgery",
    "short": "Before surgery",
    "lead": "The risk after surgery rises with the HVPG.",
    "rule": "Baveno VIII 3.13, 3.20",
    "rows": [
     [
      "**HVPG {fact:hvpg.ge-16-mmhg}**: higher short-term mortality after abdominal surgery (an earlier Baveno threshold)",
      "hvpg",
      ">=",
      16
     ],
     "**Major surgery** can precipitate decompensation or ACLF"
    ],
    "verdict": "Before major surgery: a preoperative TIPS may be considered (weak)."
   },
   "kicker": "Surgery",
   "site": "sin",
   "title": "Before abdominal surgery: how high is too high?",
   "line": "Surgery, especially major surgery, can precipitate decompensation. After abdominal surgery, short-term mortality is higher once the HVPG is {>=16 mmHg}.",
   "notes": "Baveno VIII names both ACLF and decompensation, in compensated cirrhosis with CSPH, and says the risk rises with the severity of portal hypertension. "
    + "The HVPG threshold is an earlier Baveno statement that Baveno VIII leaves standing, in candidates for non-hepatic abdominal surgery. "
    + "Baveno VIII says a preoperative TIPS may be considered before major surgery to reduce the risk of postoperative decompensation (low-quality evidence, weak recommendation). "
    + "The slider increases the fibrosis, so the HVPG rises toward 16 mmHg, on carvedilol as shown. "
    + "Periodontal disease is also associated with a higher risk of decompensation, and regular dental and periodontal care may lower it (weak recommendations); the model has no oral cavity. "
    + "Sources: Baveno VIII 3.12, 3.13, 3.20 (part b), 3.23.",
   "ask": [
    "At what HVPG does short-term mortality after abdominal surgery rise, and what can be considered before major surgery?",
    "An HVPG {fact:hvpg.ge-16-mmhg} (an earlier Baveno threshold; Baveno VIII 3.13: the risk rises with portal hypertension). A preoperative TIPS may be considered, on weak evidence (3.20)."
   ]
  },
  {
   "id": "antibiotic",
   "preset": "csph",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "days": 150,
   "ramp": {
    "cirrhosis": [
     0.6,
     0.85
    ],
    "albumin": [
     4,
     2.8
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "Compensated",
    "to": "Five months on"
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc",
    "tp"
   ],
   "key": [
    "asc"
   ],
   "delta": "stable",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "hvpg",
     "asc"
    ],
    "keepTiles": true,
    "title": "HVPG and ascites over five months"
   },
   "kicker": "After the first",
   "site": "sin",
   "title": "After his first ascites: should he start an antibiotic?",
   "line": "Five months of progression on carvedilol, from the same start, bring {asc} of ascites and protein {tp}. The next slide gives the Baveno VIII advice and the question his protein raises.",
   "notes": "Baveno VIII does not recommend long-term primary antibiotic prophylaxis after the first decompensating event to prevent further decompensation (LoE 2, strong recommendation, new). "
    + "It does not stop the usual treatment of an infection when one occurs. In the model fibrosis progresses and the serum albumin falls over five months. "
    + "SBP is itself a further decompensation, so Baveno VIII advises against long-term primary prophylaxis of it too; AASLD 2021 still allows it in selected patients "
    + "with a low ascitic protein, which the next slide takes up. "
    + "Sources: Baveno VIII 4.12.",
   "ask": [
    "A man has had his first episode of ascites. Should he start a long-term antibiotic to prevent further decompensation?",
    "No. Long-term primary antibiotic prophylaxis is not recommended after the first decompensating event (Baveno VIII 4.12, strong)."
   ]
  },
  {
   "id": "antibiotic-card",
   "cam": "fit",
   "tool": {
    "kind": "criteria",
    "title": "After the first decompensation",
    "short": "After the first",
    "lead": "Two positions.",
    "rule": "Baveno VIII 4.12 (first row)",
    "rows": [
     "**Baveno VIII**: no long-term **antibiotic** after a first decompensation",
     {
      "text": "**Older guidance** still allows it for SBP: protein **{fact:protein.lt-1p5-gdl}**",
      "key": "tp",
      "op": "<",
      "value": 1.5
     },
     "with **Child–Pugh ≥9** and **bilirubin {fact:bilirubin.ge-3-mgdl}**",
     "or **creatinine {fact:creatinine.ge-1p2-mgdl}**, **BUN ≥25** or **Na ≤130**"
    ],
    "verdict": "Baveno VIII advises against; older guidance allows selected patients."
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "tp"
   ],
   "key": [
    "tp"
   ],
   "delta": "stable",
   "kicker": "After the first",
   "site": "sin",
   "title": "No long-term antibiotic to prevent further decompensation",
   "line": "Baveno VIII advises against long-term antibiotics to prevent further decompensation, SBP included. His ascitic protein is {tp}, " +
    "{fact:protein.lt-1p5-gdl|pill}: older guidance still allows primary SBP prophylaxis if liver or kidney function is poor.",
   "notes": "The Baveno VIII statement applies after the first decompensating event (LoE 2, strong recommendation). The same man as the slide before, five months on. "
    + "The statement covers only that preventive use: it does not stop the treatment of an infection, and it leaves other indications for prophylaxis, such as secondary prophylaxis after an episode of SBP, as they are. "
    + "Primary SBP prophylaxis falls under it too, because SBP is a further decompensation. AASLD 2021 still allows it in selected patients. The norfloxacin trial (Fernández 2007) took: no prior SBP or gastrointestinal bleed, low-protein ascites, and advanced liver failure (Child–Pugh score ≥9 with bilirubin {fact:bilirubin.ge-3-mgdl}) or impaired renal function (creatinine {fact:creatinine.ge-1p2-mgdl}, BUN ≥25 mg/dL or sodium ≤130 mEq/L); in that trial, norfloxacin cut first SBP at one year from 60% to 7%. "
    + "The thresholds are the trial's; AASLD 2021 uses strict cut-offs. "
    + "Norfloxacin is not sold in the US, where ciprofloxacin is the reasonable alternative (AASLD 2021). Sources: Baveno VIII 4.12. "
    + "The model has no bilirubin or kidney function, so it cannot say whether he meets the second part.",
   "ask": [
    "Does a man with his first ascites start a long-term antibiotic to prevent the next decompensation?",
    "No. It is not recommended (Baveno VIII 4.12, strong). An infection is still treated when it occurs."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "asc",
    "map",
    "hr"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "State",
   "of": [
    {
     "id": "stable",
     "kicker": "Start",
     "title": "Compensated, CSPH"
    },
    {
     "id": "injury",
     "kicker": "Course 1, second hit",
     "title": "Two weeks after a hepatitis B flare"
    },
    {
     "id": "infection",
     "kicker": "Course 2, infection",
     "title": "Vasodilation"
    },
    {
     "id": "antibiotic",
     "kicker": "Course 3, decompensation",
     "title": "Five months on"
    }
   ],
   "kicker": "Summary",
   "title": "What precipitates decompensation",
   "line": "A second liver injury, an infection or surgery can precipitate decompensation, even on carvedilol. Dental care may help. No long-term antibiotic is started to prevent the next one.",
   "notes": "Each row is its own course from the same start on carvedilol, not one course in sequence. Decompensation in compensated cirrhosis with CSPH often follows a second hit. "
    + "Baveno VIII names these precipitants in separate statements: liver injury, infection and surgery, especially major surgery. "
    + "The risk of surgery rises with the HVPG, and an HVPG {fact:hvpg.ge-16-mmhg} carries a higher short-term mortality (an earlier Baveno statement that Baveno VIII leaves standing). "
    + "The paper behind the number: in 140 patients with cirrhosis Reverter found that an HVPG above that value was independently associated with death after elective extrahepatic surgery, and a still higher one marked a very high risk (Reverter, J Hepatol 2019). "
    + "Two further statements address dental care. The antibiotic statement applies after the first decompensating event; other indications for prophylaxis are unchanged. "
    + "Sources: Baveno VIII 3.7, 3.10, 3.12, 3.13, 3.23, 4.12; Reverter, J Hepatol 2019, PMID 31330170.",
   "ask": [
    "Name three events that can precipitate decompensation in a compensated patient with CSPH.",
    "A second liver injury, a bacterial infection and surgery, especially major surgery."
   ]
  }
 ],
 "topic": "more",
 "short": "Precipitants of decompensation",
 "head": "Precipitants"
};
export const TIPPING: CopiedDeck = expandFactsIn(TIPPING_DATA);
