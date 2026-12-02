// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "stiffness" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const STIFFNESS_DATA: CopiedDeck = {
 "id": "stiffness",
 "level": "core",
 "title": "Stiffness, platelets and the first visit",
 "minutes": 15,
 "sections": [
  [
   "The measurements",
   [
    "Liver stiffness",
    "The spleen and the platelets",
    "Spleen stiffness"
   ]
  ],
  [
   "The first visit",
   [
    "The rules",
    "Case 1",
    "Case 2",
    "Case 3",
    "Case 4",
    "Case 5"
   ]
  ],
  [
   "Where LSM misleads",
   [
    "Where LSM misleads"
   ]
  ]
 ],
 "objectives": [
  "Explain what VCTE liver stiffness measures, and why splenomegaly and low platelets matter",
  "Rule CSPH in or out from the LSM and platelets, and handle the indeterminate zone",
  "Decide who needs screening endoscopy and who starts carvedilol, and when the rules mislead"
 ],
 "checks": [
  [
   "LSM is 13 kPa and platelets are 180,000/µL. Is CSPH present, and is screening endoscopy needed?",
   "CSPH is ruled out (LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets}), so no carvedilol and no screening endoscopy. Repeat LSM and platelets in {fact:interval.in-12-months}."
  ],
  [
   "What LSM rules CSPH in at a first visit, and in whom does that rule not apply?",
   "{fact:lsm.ge-25-kpa}, in viral and alcohol-associated cirrhosis and in MASLD with a BMI <30. At a BMI ≥30, ANTICIPATE-NASH decides."
  ],
  [
   "A patient in the indeterminate zone cannot take carvedilol. What spares screening endoscopy?",
   "LSM {fact:lsm.spare} with platelets {fact:lsm.ruleout.platelets}, or spleen stiffness (SSM) {fact:ssm.spare}. Otherwise screening endoscopy goes ahead."
  ],
  [
   "Name two situations where LSM misleads.",
   "A recent meal and congestive hepatopathy from heart failure raise it. Presinusoidal resistance, as in schistosomiasis, keeps it low despite portal hypertension."
  ]
 ],
 "summary": "LSM by VCTE, spleen size and the platelet count against the portal pressure gradient, then five compensated patients at a first visit: the Baveno VIII LSM and platelet zones, the indeterminate zone, screening endoscopy, carvedilol, and the patients the rules do not fit.",
 "slides": [
  {
   "id": "measure",
   "preset": "healthy",
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "kicker": "Liver stiffness",
   "site": "sin",
   "title": "Shear-wave speed measures liver stiffness",
   "line": "Vibration-controlled transient elastography (VCTE) times a shear wave through the right lobe: the faster it travels, the stiffer the liver. Normal liver stiffness measurement (LSM) is {fact:lsm.lt-7-kpa}.",
   "notes": "VCTE (FibroScan) reports the LSM in kPa as the median of 10 valid measurements, with an IQR/median ratio {fact:iqr.lt-30-pct}. A normal liver measures {fact:stiffness.range-4-to-6-kpa}. Obesity, narrow intercostal spaces and ascites cause failed or unreliable measurements; the XL probe helps in obesity. Shear-wave elastography on a conventional ultrasound system gives similar values with its own cut-offs.",
   "ask": [
    "What does VCTE time to estimate liver stiffness?",
    "A shear wave crossing the liver: the faster it travels, the stiffer the tissue."
   ]
  },
  {
   "id": "fibrosis",
   "preset": "cirr-comp",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "hvpg"
   ],
   "key": [
    "lsm"
   ],
   "delta": "measure",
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
   "kicker": "Liver stiffness",
   "site": "sin",
   "title": "Fibrosis stiffens the liver",
   "vignette": "A 50-year-old man with chronic hepatitis B, lost to follow-up for years, is referred for staging. He feels well, and his platelets are 161,000/µL.",
   "line": "LSM is {lsm}, with an HVPG of {hvpg}. An LSM {fact:lsm.lt-10-kpa} makes compensated advanced chronic liver disease (cACLD) unlikely, and {fact:lsm.gt-15-kpa} makes it highly likely.",
   "notes": "Baveno VIII adds that {fact:stiffness.range-10-to-15-kpa} suggests cACLD, and that the rule-out holds only in the absence of other clinical signs. LSM also rises with hepatic inflammation (a hepatitis flare, alcohol), cholestasis and congestion, so a high value is interpreted in clinical context. In the model, LSM follows the sinusoidal gradient and the hepatic venous pressure, which is why it rises with the HVPG. LSM correlates with the HVPG up to about 12 mmHg and only loosely above it, and the model's LSM follows the gradient more closely than a patient's does.",
   "ask": [
    "Why can LSM rule CSPH in or out, yet not track an HVPG {fact:hvpg.gt-12-mmhg}?",
    "Above {fact:hvpg.range-10-to-12-mmhg} the HVPG rises mostly with portal inflow and vascular tone, which LSM does not measure."
   ]
  },
  {
   "id": "fibrosis-lobule",
   "preset": "cirr-comp",
   "cam": "lobule",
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
   "data": "tiles",
   "tiles": [
    "lsm",
    "hvpg"
   ],
   "key": [
    "lsm"
   ],
   "delta": "measure",
   "kicker": "Liver stiffness",
   "site": "sin",
   "title": "Fibrosis narrows the sinusoids",
   "line": "Collagen collects in the space of Disse and in septa between the portal tracts and the central veins. The sinusoids narrow: LSM is {lsm}, HVPG {hvpg}.",
   "notes": "Inside the lobule, fibrosis is what the shear wave meets. Regenerative nodules also compress the sinusoids, and this structural narrowing is most of the raised sinusoidal resistance in cirrhosis. Drag the slider to move the fibrosis and watch the septa thicken as the LSM and the HVPG rise.",
   "ask": [
    "Where in the lobule does the fibrosis that stiffens the liver collect?",
    "In the space of Disse and in septa between the portal tracts and the central veins, which narrow the sinusoids."
   ]
  },
  {
   "id": "spleen",
   "terms": [
    "spleen"
   ],
   "preset": "csph",
   "cam": "spleen",
   "glow": [
    "spleen"
   ],
   "calipers": [
    "spleen"
   ],
   "normalOutline": [
    "spleen"
   ],
   "data": "tiles",
   "tiles": [
    "spleen",
    "plt"
   ],
   "key": [
    "plt"
   ],
   "delta": "fibrosis",
   "kicker": "The spleen and the platelets",
   "site": "sin",
   "title": "Splenomegaly sequesters platelets",
   "vignette": "A 63-year-old woman with MASH cirrhosis and a BMI of 28 has had a lower platelet count at each yearly visit. She feels well and has never had ascites or bleeding.",
   "line": "The thin outline is a normal spleen. Her spleen measures {spleen} and sequesters platelets, which have fallen to {plt}.",
   "notes": "A falling platelet count is often the first laboratory sign. Splenic congestion and hyperplasia cause splenomegaly; a normal spleen sequesters about a third of circulating platelets and an enlarged one up to about 90%, and reduced hepatic thrombopoietin production adds to the thrombocytopenia. A spleen length >12 to 13 cm and platelets <150,000/µL support portal hypertension. Spleen stiffness measurement (SSM), where available, tracks portal pressure more closely than LSM, including in presinusoidal disease. The tile compares her with the patient with compensated cirrhosis on \"Fibrosis stiffens the liver\".",
   "ask": [
    "Give two reasons the platelet count falls in portal hypertension.",
    "Splenic sequestration in a congested, enlarged spleen, and reduced hepatic thrombopoietin production."
   ]
  },
  {
   "id": "ssm",
   "terms": [
    "spleen"
   ],
   "preset": "csph",
   "cam": "spleen",
   "glow": [
    "spleen"
   ],
   "tool": {
    "kind": "fibroscan",
    "organ": "spleen"
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg"
   ],
   "key": [
    "ssm"
   ],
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
   "kicker": "Spleen stiffness",
   "site": "sin",
   "title": "Spleen stiffness follows the portal pressure",
   "line": "Her spleen stiffness (SSM) is {ssm}, with an HVPG of {hvpg}. With the 100 Hz probe, an SSM {fact:ssm.rulein|pill} rules CSPH in and {fact:ssm.spare|pill} spares screening endoscopy.",
   "notes": "The spleen drains through the splenic vein into the portal vein, so portal pressure itself distends the red pulp, and an encapsulated organ stiffens as it fills. Months of congestion add red-pulp hyperplasia and fibrosis, which keep the SSM high after the pressure falls. In the model, SSM is calculated from two inputs: splenic venous pressure minus intra-abdominal pressure (IAP), and spleen size. A normal spleen measures about 17 kPa, and her SSM falls in the indeterminate zone between the two cut-offs. Above an HVPG of about 10 mmHg, SSM follows the gradient more closely than LSM, and it is high in prehepatic and presinusoidal disease, where LSM is low. In the model, SSM falls within days of a TIPS, unlike LSM, and it falls on a beta-blocker; AASLD 2024 gives neither LSM nor SSM a role in monitoring the HVPG. Baveno VIII says SSM may improve the classification of CSPH (1.13); its rule-in holds in cACLD of any etiology (1.16c), and its rule-out of screening endoscopy applies to a patient who cannot take a nonselective beta-blocker (NSBB) (1.19). In recompensated cirrhosis, an LSM {fact:lsm.lt-15-kpa} with an SSM {fact:ssm.lt-25-kpa} may rule CSPH out (7.19b). NICER combines LSM and SSM with the platelet count and the BMI (1.14). Older cut-offs, <21 and {fact:stiffness.gt-50-kpa}, came from the 50 Hz probe in viral hepatitis and do not apply to the 100 Hz probe. Drag Fibrosis to move her across the cut-offs.",
   "ask": [
    "Why does SSM stay high in portal vein thrombosis when LSM is normal?",
    "Portal hypertension congests the spleen wherever the resistance lies; LSM reflects only the liver parenchyma."
   ]
  },
  {
   "id": "rules",
   "preset": "healthy",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Baveno VIII at a first visit",
    "short": "First visit",
    "ticks": false,
    "lead": "Fasting LSM + CBC.",
    "rule": "Baveno VIII 1.15, 1.16, 1.19",
    "zones": "first-visit",
    "key": [
     {
      "text": "**Hatched:** can skip EGD",
      "swatch": "hatch"
     },
     "**Indeterminate:** ANTICIPATE {fact:anticipate.rulein} or SSM {fact:ssm.rulein} = CSPH",
     "**MASLD, BMI ≥30:** ANTICIPATE-NASH, not 25 kPa"
    ]
   },
   "kicker": "The rules",
   "title": "LSM and platelets classify most patients at a first visit",
   "line": "Baveno VIII defines three zones by LSM and platelet count: CSPH ruled out, CSPH ruled in, and an indeterminate zone between.",
   "notes": "These rules apply to cACLD, with LSM measured fasting: a meal raises LSM by a fifth or more for {fact:interval.range-2-to-3-hours}, and a hepatitis flare raises it too, so repeat the LSM once the ALT improves. An LSM of {fact:lsm.range-10-to-15-kpa} suggests cACLD and {fact:lsm.gt-15-kpa} makes it highly likely. The {fact:stiffness.cutoff-25-kpa} rule-in holds for viral and alcohol-associated disease and for MASLD with a BMI <30. The indeterminate zone is resolved by a validated model, ANTICIPATE (ANTICIPATE-NASH at a BMI ≥30), or by an SSM {fact:ssm.rulein}, and an indeterminate result can be repeated in {fact:interval.in-12-months}. A patient who cannot take an NSBB has screening endoscopy unless the LSM is {fact:lsm.lt-20-kpa} with platelets {fact:lsm.ruleout.platelets}, or the SSM is {fact:ssm.spare}. A first visit needs only a fasting VCTE and a CBC. (Baveno VIII 1.15, 1.16, 1.19.)",
   "ask": [
    "Which two numbers does a first visit use, and what are the three zones?",
    "LSM and the platelet count. CSPH ruled out, CSPH ruled in, or an indeterminate zone in between."
   ]
  },
  {
   "id": "path",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.55
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "path",
    "of": "first-visit",
    "short": "First-visit path",
    "patient": {
     "bmi": false,
     "ant": false
    }
   },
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
   "vignette": "A 57-year-old woman with MASH cirrhosis and a BMI of 28 is seen for the first time. She feels well, with no ascites or bleeding. Her ANTICIPATE probability is {fact:anticipate.lt-75-pct}.",
   "caseQ": "Where does she fall on the first-visit algorithm?",
   "kicker": "The rules",
   "title": "Her LSM and platelet count place her on the chart",
   "line": "Her LSM is {lsm} and her platelet count {plt}. The lit branches are her path through the Baveno VIII first-visit algorithm.",
   "notes": "The chart is Baveno VIII Fig. 1, for a patient with suspected cACLD. An LSM {fact:lsm.lt-10-kpa} rules cACLD out (1.3), and testing is repeated according to the etiology. An LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} rules CSPH out (1.15): repeat the LSM in {fact:interval.in-12-months}. An LSM {fact:lsm.rulein} rules CSPH in (1.16b) in viral and alcohol-associated disease and in MASLD with a BMI <30, and carvedilol is started. Between the two, or with platelets <150,000/µL, is the indeterminate zone (1.17): an ANTICIPATE probability {fact:anticipate.rulein} (ANTICIPATE-NASH at a BMI ≥30), a NICER probability {fact:anticipate.rulein}, or an SSM {fact:ssm.rulein} (1.14, 1.16) rules CSPH in. If none does, repeat the tests in {fact:interval.in-12-months} or add SSM, and a patient who cannot take an NSBB has screening endoscopy unless the LSM is {fact:lsm.lt-20-kpa} with platelets {fact:lsm.ruleout.platelets}, or the SSM is {fact:ssm.spare} (1.19). Her numbers place her in the indeterminate zone, and her SSM of {ssm} does not rule CSPH in. ANTICIPATE is not in the model, so her probability is given as a fact of the case. She is a new patient, not the woman of the spleen slides, whose platelets are lower. Drag Fibrosis to carry her through the chart: her LSM crosses 10, 15 and 25 kPa. Baveno VIII Fig. 1 prints the SSM cut-off as {fact:ssm.ge-55-kpa} where statement 1.16c says {fact:ssm.rulein}; the chart follows the statement.",
   "ask": [
    "A patient in the indeterminate zone has an ANTICIPATE probability {fact:anticipate.lt-75-pct} and an SSM of 48 kPa. Is CSPH ruled in?",
    "No. It takes an ANTICIPATE probability {fact:anticipate.rulein} or an SSM {fact:ssm.rulein}. Repeat the tests in {fact:interval.in-12-months}."
   ]
  },
  {
   "id": "aasld",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.55
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "path",
    "of": "first-visit",
    "short": "First-visit path",
    "patient": {
     "bmi": false,
     "ant": false
    }
   },
   "kicker": "The rules",
   "title": "Between the two rules, her LSM and platelets leave her indeterminate",
   "line": "Her LSM is {lsm} and her platelet count {plt}: neither the rule-out nor the rule-in of Baveno VIII applies, so she is in the indeterminate zone until ANTICIPATE, NICER or an SSM {fact:ssm.rulein} decides.",
   "notes": "This is the Baveno VIII first-visit algorithm again (Fig. 1, 1.15 to 1.17), lit for the same patient. CSPH is ruled out at an LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} and ruled in at an LSM {fact:lsm.rulein} in viral and alcohol-associated disease and in MASLD with a BMI <30; the zone between them, or with platelets <150,000/µL, is indeterminate (1.14, 1.16, 1.17). Case 3 below has the same LSM with platelets near 100,000/µL, and he is indeterminate too. For the speaker only, if asked about the US guidance: AASLD 2024 (guidance statement 7) uses a different rule of five from the same two numbers: CSPH is presumed at an LSM {fact:lsm.rulein} regardless of the platelet count, at {fact:lsm.range-20-to-24p9-kpa} with platelets <150,000/µL, or at {fact:lsm.range-15-to-19p9-kpa} with platelets <110,000/µL; it is excluded at an LSM {fact:lsm.lt-15-kpa} with platelets {fact:lsm.ruleout.platelets}; all other combinations are indeterminate, and SSM or the HVPG can decide. So AASLD presumes CSPH where Baveno VIII stays indeterminate at {fact:stiffness.range-20-to-25-kpa} with platelets <150,000/µL and at {fact:stiffness.range-15-to-20-kpa} with platelets <110,000/µL, and at exactly 15 kPa Baveno VIII rules CSPH out where AASLD does not. AASLD advises caution with its rule in MASLD with obesity, an ALT >3 times the upper limit of normal, and primary sclerosing cholangitis with a dominant stricture, where it is less well calibrated.",
   "ask": [
    "A patient has an LSM of 22 kPa and platelets of 120,000/µL. Where does Baveno VIII place him?",
    "In the indeterminate zone: it is not {fact:lsm.ruleout} and not {fact:stiffness.ge-25-kpa}. ANTICIPATE {fact:anticipate.rulein}, NICER {fact:anticipate.rulein} or an SSM {fact:ssm.rulein} decides; if none does, re-evaluate in {fact:interval.in-12-months}."
   ]
  },
  {
   "id": "a1",
   "preset": "cirr-comp",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "plane",
    "plane": "csph"
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg"
   ],
   "key": [
    "ssm",
    "hvpg"
   ],
   "vignette": "A 47-year-old man had hepatitis C diagnosed ten years ago and was never treated. He feels well, drinks no alcohol and has had no ascites or bleeding.",
   "caseQ": "Is CSPH ruled out, ruled in or still open?",
   "kicker": "Case 1",
   "site": "sin",
   "title": "Case 1: CSPH is ruled out",
   "line": "LSM is {lsm}, platelets {plt}: LSM {fact:lsm.ruleout} with platelets {fact:lsm.ruleout.platelets} rules CSPH out. No carvedilol and no screening endoscopy; repeat LSM and platelets in {fact:endoscopy.in-12-months}.",
   "notes": "Of patients who meet this rule-out, {fact:csphmissed.lt-10-pct} have CSPH. Without CSPH an NSBB is not used to prevent decompensation, and screening endoscopy is spared because the LSM is also {fact:lsm.lt-20-kpa} with that platelet count. An LSM of {fact:lsm.range-10-to-15-kpa} still suggests cACLD, so he stays in follow-up, and the hepatitis C is treated. The etiology matters for the next cases, because the rule-in applies to viral and alcohol-associated disease and to MASLD with a BMI <30. His SSM, on the card, is well under the {fact:ssm.under-40-kpa} that spares screening endoscopy. (Baveno VIII 1.9, 1.15, 1.19.)",
   "ask": [
    "Does he need screening endoscopy or carvedilol?",
    "Neither. CSPH is ruled out, so repeat LSM and platelets in {fact:interval.in-12-months}."
   ]
  },
  {
   "id": "a2",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.8
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "plane",
    "plane": "csph"
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg"
   ],
   "key": [
    "ssm",
    "hvpg"
   ],
   "vignette": "A 58-year-old woman with alcohol-associated cirrhosis, abstinent for 2 years, has never decompensated and has never had an EGD.",
   "caseQ": "Is CSPH ruled in, and does she need screening endoscopy?",
   "kicker": "Case 2",
   "site": "sin",
   "title": "Case 2: CSPH is ruled in",
   "line": "LSM is {lsm}, which meets the {fact:lsm.rulein|pill} rule: CSPH is ruled in without HVPG measurement. She starts carvedilol, and on carvedilol she needs no screening endoscopy.",
   "notes": "This rule-in holds in viral or alcohol-associated cirrhosis and in MASLD with a BMI <30. Baveno VIII then recommends an NSBB, preferably carvedilol, to prevent decompensation. Screening endoscopy is skipped because its findings would not change treatment. Her SSM, on the card, is also {fact:ssm.rulein}, which alone establishes CSPH with the 100 Hz probe (1.16c). Continued abstinence remains the most effective treatment of the cause. (Baveno VIII 1.16, 3.15, 3.18.)",
   "ask": [
    "Does she need a screening EGD before carvedilol?",
    "No. She takes a nonselective beta-blocker for CSPH, so screening endoscopy would not change her treatment."
   ]
  },
  {
   "id": "a3",
   "preset": "cirr-comp",
   "params": {
    "cirrhosis": 0.55
   },
   "days": 365,
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "plane",
    "plane": "csph"
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg"
   ],
   "key": [
    "ssm",
    "hvpg"
   ],
   "vignette": "A 61-year-old man with MASH and type 2 diabetes has a BMI of 27 and no ascites or bleeding. Ultrasound shows a nodular liver and splenomegaly.",
   "caseQ": "Which zone is he in, and what comes next?",
   "kicker": "Case 3",
   "site": "sin",
   "title": "Case 3: Baveno VIII leaves him indeterminate",
   "line": "LSM is {lsm}, platelets {plt}. Neither Baveno VIII rule applies, so he is in the indeterminate zone.",
   "sides": [
    {
     "who": "Baveno VIII",
     "text": "Indeterminate zone: neither rule applies. Re-evaluating in {fact:interval.in-12-months} may be the preferred strategy (1.17), or ANTICIPATE {fact:anticipate.rulein} or an SSM {fact:ssm.rulein} decides. Endoscopy or an HVPG settles the grey zone; there is no beta-blocker indication until CSPH is shown (1.19)."
    },
    {
     "who": "What decides it",
     "text": "ANTICIPATE {fact:anticipate.rulein} or an SSM {fact:ssm.rulein} rules CSPH in (1.14, 1.16), and an SSM {fact:ssm.spare} spares the screening endoscopy (1.19). If none of them decides, re-evaluate in {fact:interval.in-12-months} (1.17)."
    }
   ],
   "notes": "Between 15 and 25 kPa, or with platelets <150,000/µL, Baveno VIII does not decide on LSM alone. He is not obese, so the rules and the model both apply. ANTICIPATE estimates the probability of CSPH from LSM and platelet count, and an SSM {fact:ssm.rulein} with the 100 Hz probe also establishes it. Splenomegaly fits portal hypertension but does not establish it. Baveno VIII leaves him there: it prefers re-evaluation at 12 months (1.17, weak), and sends to screening endoscopy only a patient who cannot take an NSBB, unless LSM {fact:lsm.spare} with platelets {fact:lsm.ruleout.platelets} or SSM {fact:ssm.spare} spares it (1.19). AASLD 2024 reads the same numbers differently: its rule of five lets CSPH be presumed at an LSM of {fact:lsm.range-20-to-24p9-kpa} with platelets <150,000/µL (statement 7), an NSBB, preferably carvedilol, is to be considered for CSPH (statements 12, 14), and a patient who takes one needs no screening endoscopy. The model agrees with AASLD here, as his HVPG on the card shows. His SSM, on the card, lies between the two spleen cut-offs: too high to spare endoscopy (1.19) and too low to establish CSPH (1.16c), which is why he remains indeterminate. Most centers do not need HVPG measurement for this decision. (Baveno VIII 1.16, 1.17, 1.19; AASLD 2024 statements 7, 12, 14.)",
   "ask": [
    "An LSM of 21 kPa with platelets of 99,000/µL: what does Baveno VIII do?",
    "He is indeterminate: re-evaluate in {fact:interval.in-12-months} or add ANTICIPATE or an SSM; otherwise endoscopy or an HVPG decides (1.17, 1.19). No beta-blocker is indicated until CSPH is shown."
   ]
  },
  {
   "id": "a4",
   "preset": "csph",
   "params": {
    "cirrhosis": 0.75
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "plane",
    "plane": "csph"
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg"
   ],
   "key": [
    "ssm",
    "hvpg"
   ],
   "vignette": "A 49-year-old man with MASH and type 2 diabetes has a BMI of 36 and no ascites or bleeding. He has had thrombocytopenia for two years, and ultrasound shows a nodular liver.",
   "caseQ": "Does his LSM rule CSPH in?",
   "kicker": "Case 4",
   "site": "sin",
   "title": "Case 4: the BMI decides, not the LSM",
   "line": "LSM is {lsm}, but the {fact:lsm.cutoff-25-kpa} rule needs a BMI <30. At a BMI of 36, a model that includes the BMI, or an SSM {fact:ssm.rulein} ({ssm}), decides.",
   "notes": "Besides MASLD with a BMI <30, the rule-in covers viral and alcohol-associated cirrhosis. The model Baveno VIII uses here is ANTICIPATE-NASH, built on LSM, platelet count and BMI. The LSM is nearly as high as in case 2, so check the etiology and BMI before applying the zones. The BMI limit applies to LSM only: with the 100 Hz probe the SSM rule-in holds at any BMI (1.16c), so his SSM by itself establishes CSPH. If either test establishes CSPH, carvedilol is started, as in case 2. (Baveno VIII 1.14, 1.16.)",
   "ask": [
    "Why does an LSM {fact:lsm.rulein} rule CSPH in for case 2 but not for case 4?",
    "The {fact:lsm.cutoff-25-kpa} rule is for a BMI <30. At a BMI of 36, ANTICIPATE-NASH or an SSM {fact:ssm.rulein} decides."
   ]
  },
  {
   "id": "a5",
   "preset": "schisto",
   "cam": "liver",
   "glow": [
    "liver",
    "spleen"
   ],
   "tool": {
    "kind": "plane",
    "plane": {
     "base": "csph",
     "noWords": true,
     "zoneNote": "Criteria don't apply in this case"
    }
   },
   "data": "tiles",
   "tiles": [
    "ssm",
    "hvpg",
    "spleen"
   ],
   "key": [
    "ssm",
    "hvpg"
   ],
   "vignette": "A 41-year-old man from the Nile Delta was treated for schistosomiasis as a boy. He now has splenomegaly, thrombocytopenia and normal liver tests, and an EGD shows large esophageal varices.",
   "caseQ": "Do the zones apply to him?",
   "kicker": "Case 5",
   "site": "presin",
   "title": "Case 5: the rules do not fit a low LSM",
   "line": "LSM is {lsm}, yet the spleen is {spleen} and the varices are large. A low LSM with portal hypertension points to vascular liver disease, so the zones do not apply.",
   "notes": "The LSM and platelet rules were derived in cACLD, so first ask whether they apply to this patient. The low-LSM threshold is {fact:lsm.lt-10-kpa}, and the vascular liver diseases include portosinusoidal vascular disorder and schistosomiasis. His HVPG is low because the wedged hepatic venous pressure (WHVP) reflects sinusoidal pressure and the resistance lies upstream of the sinusoids. Portal venous Doppler and imaging come next. His SSM, on the card, is high ({fact:ssm.rulein}) while the LSM stays low. (Baveno VIII 1.6.)",
   "ask": [
    "Why can the HVPG be normal when the resistance lies in the portal venules?",
    "The WHVP reflects sinusoidal pressure, and the resistance lies upstream, in the portal venules."
   ]
  },
  {
   "id": "heart",
   "preset": "rhf",
   "cam": "liver",
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "ra"
   ],
   "key": [
    "lsm",
    "ra"
   ],
   "kicker": "Where LSM misleads",
   "site": "cardiac",
   "title": "Hepatic congestion raises the LSM",
   "vignette": "A 70-year-old woman with severe tricuspid regurgitation is admitted with heart failure and ascites. VCTE, done for elevated liver enzymes, gives an LSM in the cirrhosis range.",
   "line": "An LSM {fact:lsm.gt-25-kpa} is common in decompensated heart failure and falls within days of diuresis. Assess the jugular venous pressure and obtain an echocardiogram before diagnosing cirrhosis.",
   "notes": "Elevated right atrial pressure (RAP) distends the hepatic veins and sinusoids and raises the LSM. The HVPG is normal because the wedged and free hepatic venous pressures (WHVP and FHVP) rise together. Hepatic outflow resistance (Budd–Chiari syndrome) does the same.",
   "ask": [
    "LSM 32 kPa with an elevated JVP. What is the likely explanation?",
    "Congestive hepatopathy from right heart failure, not cirrhosis."
   ]
  },
  {
   "id": "reliable",
   "preset": "cirr-comp",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "key": [
    "lsm"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Interpreting an LSM",
    "short": "Interpreting LSM",
    "ticks": false,
    "lead": "Before acting on the value.",
    "rule": "Baveno VIII 1.4, 1.10, 2.3",
    "rows": [
     "Measure it **fasting**",
     "Index LSM **{fact:lsm.ge-10-kpa}**: repeat it or add a second test",
     "Act on the **most recent** value",
     "In alcohol-associated disease, a confirmed **{fact:share.ge-30-pct}** change is meaningful"
    ]
   },
   "kicker": "Where LSM misleads",
   "site": "sin",
   "title": "An LSM is only as reliable as its technique",
   "line": "Measure LSM fasting, repeat or confirm a value {fact:lsm.ge-10-kpa}, and act on the most recent value. In alcohol-associated disease, a confirmed change of {fact:share.ge-30-pct} is meaningful.",
   "notes": "Baveno VIII 1.4: the fasting rule holds for the diagnosis of cACLD and of CSPH alike. Instead of a repeat, another validated test for advanced fibrosis can confirm cACLD. 1.10: changes in LSM carry prognostic information. 2.3: the change is relative, and it goes with a corresponding change in the risk of liver-related events. Congestion and obesity, on the earlier slides, are the other two sources of error. The model gives a single LSM for the patient; it does not show the variability between repeated measurements.",
   "ask": [
    "VCTE done after breakfast gives an LSM of 22 kPa. What next?",
    "Repeat it fasting. LSM is always measured fasting, and a value {fact:lsm.ge-10-kpa} is repeated or confirmed with a second test (Baveno VIII 1.4)."
   ]
  },
  {
   "id": "relation",
   "preset": "schisto",
   "cam": "liver",
   "glow": [
    "liver",
    "spleen"
   ],
   "tool": {
    "kind": "curve",
    "x": "lsm",
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0,
    "to": 1,
    "step": 0.1,
    "days": 365,
    "lines": [
     "hvpg",
     "plt"
    ],
    "xCuts": [
     15,
     25
    ]
   },
   "data": "tiles",
   "tiles": [
    "lsm",
    "plt"
   ],
   "kicker": "Summary",
   "title": "LSM follows the HVPG only in cirrhosis",
   "line": "Along the line, LSM rises with the HVPG as platelets fall. Case 5 lies far off it: an LSM of {lsm} with platelets of {plt}.",
   "notes": "The lines are the model's cirrhosis from none to severe, each point at steady state after a year: LSM on the x-axis, the HVPG and platelet count against it. Because of this link in cirrhosis, LSM and platelets can substitute for HVPG measurement at a first visit. The HVPG rises faster above about {fact:stiffness.above-25-kpa}, where LSM no longer tracks the gradient closely (AASLD 2024: above an HVPG of 10 mmHg, SSM correlates with it better than LSM). Cases 1 and 2 lie on the line. Case 5 is the ring, with large varices: the resistance is presinusoidal, so neither line describes him (EASL 2025: LSM is normal or only mildly elevated in PSVD and chronic portal vein thrombosis). The patient with heart failure has a high LSM with a normal HVPG, from hepatic congestion. (Baveno VIII 1.6, 1.15, 1.16; AASLD 2024 statement 7.) One model patient per point; real patients vary far more.",
   "ask": [
    "Why does case 5 lie so far below the platelet line?",
    "His resistance is presinusoidal: portal pressure is high and the spleen is enlarged, but LSM is low."
   ]
  }
 ],
 "topic": "measuring",
 "short": "Stiffness and the first visit",
 "head": "Stiffness"
};
export const STIFFNESS: CopiedDeck = expandFactsIn(STIFFNESS_DATA);
