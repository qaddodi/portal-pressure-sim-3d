// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "tipping" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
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
 "summary": "A man with CSPH can stay compensated for years, until a second hit: a liver injury, an infection or surgery. What each does, and what may prevent it.",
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
   "A man with CSPH has an HVPG of 12 mmHg and no ascites. After a flare of hepatitis B his HVPG is 17 mmHg and he has ascites. Which lever moved?",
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
   "vignette": "A 56-year-old man has cirrhosis from hepatitis C, cured two years ago, and chronic hepatitis B. He has had no ascites, variceal bleeding or HE. His platelets are 90,000/µL and he has small esophageal varices.",
   "caveat": "He takes no carvedilol and no antiviral, against practice: the case leaves them out so that each second hit shows on its own.",
   "kicker": "Starting point",
   "site": "sin",
   "title": "With CSPH, a second hit can precipitate decompensation",
   "line": "His HVPG is {hvpg} ({fact:csph.hvpg|pill}). He has no ascites today, but a second hit can precipitate ascites, variceal bleeding or overt hepatic encephalopathy.",
   "notes": "CSPH means the portal pressure is high enough for varices and decompensation to develop. Compensated cirrhosis with CSPH can stay stable for years. Carvedilol for CSPH is Baveno VIII 3.15; his hepatitis B would be treated too. The next slides cover what Baveno VIII names: a second liver injury, an infection and surgery, then the mouth and the antibiotic question.",
   "ask": [
    "What does an HVPG of 11 mmHg tell you about a man with no ascites?",
    "He has CSPH, so he is at risk of decompensation, but he is still compensated today."
   ]
  },
  {
   "id": "injury",
   "preset": "csph",
   "params": {},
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
   "title": "A second liver injury raises the HVPG and brings on ascites",
   "line": "A hepatitis B flare raises resistance in his already fibrotic sinusoids. Two weeks later, his HVPG is {hvpg} and {asc} of ascites has formed.",
   "notes": "Baveno VIII 3.7: a superimposed acute liver injury (alcohol-associated hepatitis, acute viral hepatitis, an HBV flare, autoimmune hepatitis or drug-induced liver injury) can precipitate decompensation or acute-on-chronic liver failure in compensated cirrhosis. In the model the injury is more fibrosis and a falling serum albumin over two weeks. The same portal inflow meets the higher resistance at a higher pressure, and with a lower oncotic pressure, fluid leaves the sinusoids and accumulates as ascites. The model does not tell these causes apart.",
   "ask": [
    "A compensated man with CSPH has a flare of hepatitis B. Why can he develop ascites within weeks?",
    "The injury raises sinusoidal resistance and lowers the serum albumin, so the portal pressure rises and ascites accumulates."
   ]
  },
  {
   "id": "injury-card",
   "cam": "fit",
   "terms": [
    "sin"
   ],
   "tool": {
    "kind": "criteria",
    "title": "A second liver injury",
    "short": "Second injury",
    "ticks": false,
    "lead": "Any one of these.",
    "rule": "Baveno VIII 3.7",
    "rows": [
     "**Alcohol-associated hepatitis**",
     "**Acute viral hepatitis** (HEV, HAV, HBV) or an **HBV flare**",
     "**Autoimmune hepatitis**",
     "**Drug-induced** liver injury"
    ],
    "verdict": "Each can precipitate decompensation or ACLF."
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "stable",
   "kicker": "Second hit",
   "site": "sin",
   "title": "A second liver injury can precipitate decompensation",
   "line": "Any one of these injuries can precipitate decompensation or ACLF in a man with compensated cirrhosis.",
   "notes": "Baveno VIII 3.7. The same man as the slide before, two weeks after the flare. The card lists the second injuries the guideline names: alcohol-associated hepatitis, acute viral hepatitis or an HBV flare, autoimmune hepatitis and drug-induced liver injury.",
   "ask": [
    "Name two second liver injuries that can precipitate decompensation in compensated cirrhosis.",
    "Two of these: alcohol-associated hepatitis, acute viral hepatitis or an HBV flare, autoimmune hepatitis, drug-induced liver injury (Baveno VIII 3.7)."
   ]
  },
  {
   "id": "infection",
   "preset": "csph",
   "params": {
    "splanchnicTone": 0.6,
    "systemicTone": 0.6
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
   "title": "Infection dilates vessels and raises portal pressure",
   "cite": "Baveno VIII 3.10",
   "line": "In the same man, before the flare, a bacterial infection causes vasodilation. His heart rate rises to {hr}, his blood pressure falls to {map} and the HVPG rises to {hvpg}.",
   "notes": "Baveno VIII 3.10: a bacterial infection in compensated cirrhosis with CSPH can precipitate decompensation or ACLF, and so worsen the natural history. Infection dilates the splanchnic and systemic arteries. Splanchnic inflow into the portal vein increases, and the faster heart rate maintains the blood pressure. The model has no infection and no inflammation: it shows only the vasodilation, as a lower arterial tone, and the model's reflexes keep the MAP {fact:map.gt-65-mmhg}. A real infection can take the MAP lower and cause AKI, which the model does not show.",
   "ask": [
    "What does a bacterial infection do to the circulation of a man with CSPH?",
    "It causes arterial vasodilation, so the heart rate rises, the MAP falls, and the portal inflow and the HVPG rise."
   ]
  },
  {
   "id": "nocsph",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "map"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Infection and cirrhosis",
    "short": "Infection",
    "ticks": false,
    "lead": "It depends on the portal pressure.",
    "rule": "Baveno VIII 3.10, 3.11",
    "rows": [
     [
      "**With CSPH** ({fact:pressure.ge-10-mmhg}): infection can precipitate decompensation or ACLF",
      "hvpg",
      ">=",
      10
     ],
     "**Without CSPH**: the effect of infection on the course is unclear"
    ],
    "verdict": "He has CSPH, so infection can precipitate decompensation."
   },
   "kicker": "Infection",
   "site": "sin",
   "title": "Infection and decompensation: clear with CSPH, unclear without",
   "line": "Baveno VIII ties infection to decompensation in patients with CSPH. In compensated cirrhosis without CSPH, its effect on the course is unclear.",
   "notes": "With CSPH the statement is Baveno VIII 3.10, which names ACLF as well as decompensation; without CSPH it is 3.11 (LoE 5). This man has CSPH, so 3.10 applies to him. The model keeps the vasodilated state of the last slide.",
   "ask": [
    "Does a bacterial infection precipitate decompensation in a compensated patient without CSPH?",
    "Its effect on the course is unclear (Baveno VIII 3.11); the evidence that it precipitates decompensation is in patients with CSPH (3.10)."
   ],
   "mark": {
    "edges": [
     "RHV_IVC"
    ],
    "label": "HVPG {hvpg}"
   }
  },
  {
   "id": "surgery",
   "preset": "csph",
   "params": {},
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
    "max": 0.8,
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
      "**HVPG {fact:hvpg.ge-16-mmhg}**: higher short-term mortality after abdominal surgery",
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
   "title": "The higher the HVPG, the riskier the surgery",
   "line": "Surgery, especially major surgery, can precipitate decompensation. After abdominal surgery, short-term mortality is higher once the HVPG is {>=16 mmHg}.",
   "notes": "Baveno VIII 3.13 names ACLF as well as decompensation, in compensated cirrhosis with CSPH, and says the risk rises with the severity of portal hypertension. The HVPG threshold is an earlier Baveno statement that Baveno VIII leaves standing, in candidates for non-hepatic abdominal surgery. Baveno VIII 3.20, part b: a preoperative TIPS may be considered before major surgery to reduce the risk of postoperative decompensation (low-quality evidence, weak recommendation). The slider increases the fibrosis, so the HVPG rises toward 16 mmHg; it also produces some ascites, as in patients.",
   "ask": [
    "At what HVPG does short-term mortality after abdominal surgery rise, and what can be considered before major surgery?",
    "An HVPG {fact:hvpg.ge-16-mmhg} (an earlier Baveno threshold; Baveno VIII 3.13: the risk rises with portal hypertension). A preoperative TIPS may be considered, on weak evidence (3.20)."
   ]
  },
  {
   "id": "mouth",
   "preset": "csph",
   "params": {},
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "asc"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Oral health and the liver",
    "short": "Dental care",
    "ticks": false,
    "rule": "Baveno VIII 3.12, 3.23",
    "rows": [
     "**Periodontal disease** is associated with a higher risk of decompensation",
     "**Regular dental care** may lower the risk (weak recommendation)"
    ]
   },
   "kicker": "Oral health",
   "site": "sin",
   "title": "Periodontal disease is linked to decompensation",
   "line": "Periodontal disease is associated with a higher risk of decompensation in compensated cirrhosis. Regular dental and periodontal care may lower the risk, but the recommendation is weak.",
   "notes": "The association is Baveno VIII 3.12 (LoE 4, new); the advice on dental care is 3.23 (LoE 3, weak recommendation, 81% agreement). The panel lists whether preventing infections, including oral and dental health, changes the rate of decompensation as a question for research. The model has no oral cavity, so the values are unchanged.",
   "ask": [
    "What does Baveno VIII say about dental care in compensated cirrhosis?",
    "Periodontal disease is associated with a higher risk of decompensation, and regular dental and periodontal care may lower it (weak recommendation)."
   ]
  },
  {
   "id": "antibiotic",
   "preset": "csph",
   "params": {},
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
   "title": "After decompensation, long-term antibiotics do not prevent the next",
   "line": "In a third course from the same start, five months of progression bring {asc} of ascites, protein {tp}. The next slide gives the Baveno VIII advice and the question his protein raises.",
   "notes": "Baveno VIII 4.12: after the first decompensating event, long-term primary antibiotic prophylaxis is not recommended to prevent further decompensation (LoE 2, strong recommendation, new). It does not stop the usual treatment of an infection when one occurs. In the model fibrosis progresses and the serum albumin falls over five months. The question his ascitic protein raises, primary SBP prophylaxis, is separate from 4.12, covered by AASLD 2021 and taken up on the next slide.",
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
    "lead": "Two different questions.",
    "rule": "Baveno VIII 4.12",
    "rows": [
     "No long-term **antibiotic** against further decompensation",
     {
      "text": "May consider **primary SBP prophylaxis**: protein **{fact:protein.lt-1p5-gdl}**",
      "key": "tp",
      "op": "<",
      "value": 1.5
     },
     "with **Child–Pugh ≥9** and **bilirubin {fact:bilirubin.ge-3-mgdl}**",
     "or **sodium ≤130 mEq/L** or **creatinine {fact:creatinine.ge-1p2-mgdl}**"
    ],
    "verdict": "Two questions: decompensation (4.12), and a first SBP."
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
   "line": "Baveno VIII advises against long-term antibiotics to prevent further decompensation. His ascitic protein is {tp}, {fact:protein.lt-1p5-gdl|pill}, so primary SBP prophylaxis may be considered in selected patients with poor liver or kidney function.",
   "notes": "Baveno VIII 4.12 applies after the first decompensating event (LoE 2, strong recommendation). The same man as the slide before, five months on. The statement covers only that preventive use: it does not stop the treatment of an infection, and it leaves other indications for prophylaxis, such as secondary prophylaxis after an episode of SBP, as they are. The selection is from AASLD 2021 (SBP prophylaxis): no prior SBP or gastrointestinal bleed, low-protein ascites, and advanced liver failure (Child–Pugh score ≥9 with bilirubin {fact:bilirubin.ge-3-mgdl}) or impaired renal function (creatinine {fact:creatinine.ge-1p2-mgdl}, BUN ≥25 mg/dL or sodium ≤130 mEq/L); in the trial behind this, norfloxacin cut first SBP at one year from 60% to 7%. That is a different question from 4.12: whether this ascites puts him at high risk of a first SBP. Norfloxacin is not sold in the US, where ciprofloxacin is the reasonable alternative (AASLD 2021). The model has no bilirubin or kidney function, so it cannot say whether he meets the second part.",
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
   "line": "A second liver injury, an infection or surgery can precipitate decompensation with CSPH. Dental care may help. No long-term antibiotic is started just to prevent the next decompensation.",
   "notes": "Each row is its own course from the same start, not one course in sequence. Decompensation in compensated cirrhosis with CSPH often follows a second hit. The statements are 3.7 (liver injury), 3.10 (infection) and 3.13 (surgery, especially major surgery). The risk of surgery rises with the HVPG, and an HVPG {fact:hvpg.ge-16-mmhg} carries a higher short-term mortality (an earlier Baveno statement that Baveno VIII leaves standing). The dental statements are 3.12 and 3.23. The antibiotic statement, 4.12, applies after the first decompensating event; other indications for prophylaxis are unchanged.",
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
