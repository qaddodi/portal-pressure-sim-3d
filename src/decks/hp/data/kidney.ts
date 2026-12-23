// The deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "kidney",
 "level": "advanced",
 "title": "Same pressure, different kidney",
 "minutes": 13,
 "objectives": [
  "Explain why the kidney retains sodium behind a raised sinusoidal pressure and not a raised portal vein pressure, and name the two studies that showed it",
  "Hold carvedilol for systolic BP {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map} or HRS-AKI",
  "Name the drugs for HRS-AKI, and the renal assessment before a TIPS",
  "Explain why the abdominal perfusion pressure is a pressure, not kidney function"
 ],
 "checks": [
  [
   "A man with schistosomiasis has a portal pressure as high as a man with cirrhosis. Why does his kidney not retain sodium?",
   "His block is presinusoidal, so the pressure inside the liver stays near normal. Dogs with cirrhosis whose liver was drained by a side-to-side shunt, " +
    "on 35 mEq of sodium a day, did not retain it until the shunt closed (Unikowsky 1983), and occluding a TIPS cut renal blood flow by almost half (Jalan 1997)."
  ],
  [
   "Why is the blood pressure low in decompensated cirrhosis although the cardiac output is high?",
   "Vasodilation lowers vascular resistance more than the output rises; the kidneys sense underfilled arteries and retain sodium. Late renal vasoconstriction is the hepatorenal syndrome."
  ],
  [
   "When is carvedilol dose-reduced or stopped, and when is it restarted?",
   "With persistently low blood pressure (systolic {fact:carvedilol.hold.sbp} or MAP {fact:carvedilol.hold.map}) or HRS-AKI. It is restarted once the " +
    "HRS-AKI has resolved or the blood pressure has recovered (Baveno VIII 4.6, 4.7)."
  ],
  [
   "Which drug treats HRS-AKI, how is it given, and what is the alternative?",
   "Terlipressin with albumin, preferably as a continuous IV infusion starting at 2 to 3 mg/24 h. Norepinephrine if terlipressin is unavailable, " +
    "contraindicated or not tolerated (Baveno VIII 6.18 to 6.20)."
  ],
  [
   "Why can no pressure on the card replace a renal assessment before a TIPS for ascites?",
   "The MAP and the APP are pressures; neither measures filtration. Baveno VIII 6.9 recommends that renal function be assessed and chronic kidney disease "
     + "staged by eGFR for risk stratification."
  ]
 ],
 "summary": "Why the kidney holds sodium behind the sinusoids and not the portal vein, what months off diuretics do, when carvedilol is held, HRS-AKI, and the steps before a TIPS.",
 "topic": "more",
 "short": "Same pressure, different kidney",
 "head": "Kidney",
 "slides": [
  {
   "id": "two",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false
   },
   "days": 1,
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "pv",
    "asc",
    "una",
    "renin"
   ],
   "key": [
    "una"
   ],
   "compare": [
    {
     "label": "Cirrhosis",
     "own": true
    },
    {
     "label": "Schistosomiasis",
     "short": "Schisto",
     "preset": "schisto",
     "line": "With schistosomiasis his portal vein pressure is {pv}, yet his urine sodium is {una} and his renin {renin}. His sinusoids are near normal, and he has no ascites."
    }
   ],
   "vignette": "Two men have a portal vein pressure in the twenties. One, 58, has alcohol-associated cirrhosis with ascites, and his spironolactone and furosemide " +
    "were held yesterday. The other, 28, grew up by the Nile, has schistosomiasis and has bled from varices.",
   "caseQ": "They eat the same diet. Which kidney is holding on to sodium?",
   "kicker": "Two kidneys",
   "site": "sin",
   "title": "The man with schistosomiasis",
   "line": "With his diuretics held, the man with cirrhosis has a portal vein pressure of {pv}, a urine sodium of only {una} and a renin of {renin}. The other " +
    "button shows the man with schistosomiasis.",
   "notes": "Schistosomiasis blocks the flow in the portal venules, upstream of the sinusoids, so his portal vein pressure is high while the pressure inside his " +
    "liver stays near normal. His kidney excretes the sodium he eats, less what leaves by other routes, and he forms no ascites. The man with cirrhosis has " +
    "a similar portal pressure behind a sinusoidal block, and his kidney retains sodium the day his diuretics stop. The next two slides are the " +
    "studies that separated the two pressures. The model's kidney reads the sinusoidal gradient, the pressure an HVPG measures, together with the filling " +
    "of the arteries; the {talk:lobule} talk shows where each lesion lies.",
   "ask": [
    "Why does the man with schistosomiasis not retain sodium, although his portal pressure is high?",
    "His block is presinusoidal, so the pressure inside the liver, which the investigators propose signals the kidney to retain sodium, stays near normal."
   ]
  },
  {
   "id": "dogs",
   "cam": "fit",
   "tool": {
    "kind": "study",
    "authors": "Unikowsky",
    "year": 1983,
    "journal": "J Clin Invest",
    "who": "13 dogs given biliary cirrhosis by bile duct ligation, with a side-to-side portacaval shunt made at the same operation so the cirrhotic liver could drain",
    "counted": "Sodium retention and ascites for up to 12 weeks on set sodium intakes, with the GFR and the plasma volume",
    "found": "On 35 mEq of sodium a day, the 11 dogs with an open shunt kept their balance, a normal GFR and no ascites (on 85 mEq, 1 of 9 retained sodium and formed ascites); " +
     "the 2 whose shunt closed retained sodium and formed ascites at 5 to 6 weeks",
    "limit": "Dogs, and few of them. An earlier model with an end-to-side shunt, which lowers the portal vein pressure but leaves the liver's outflow blocked, did retain sodium",
    "result": {
     "what": "Sodium retention and ascites",
     "numbers": [
      {
       "value": "0 of 11",
       "label": "shunt open, 35 mEq/d"
      },
      {
       "value": "2 of 2",
       "label": "shunt closed"
      }
     ]
    },
    "pmid": "6630520"
   },
   "kicker": "The dogs",
   "site": "sin",
   "title": "Two groups of dogs",
   "line": "On 35 mEq of sodium a day, dogs with the same cirrhosis kept their balance while a side-to-side shunt kept the pressure inside the liver normal. " +
    "The two whose shunt closed retained sodium and formed ascites.",
   "notes": "Earlier work had shown that dogs with the same cirrhosis and an end-to-side shunt, which lowers the portal vein pressure but leaves the liver's "
     + "outflow blocked, still retained sodium before ascites formed. "
    + "A side-to-side shunt also lets the liver drain backward through the portal vein, so the sinusoids are decompressed. "
    + "Nine were then fed 85 mEq a day: eight stayed in balance, and one retained sodium and formed ascites. "
    + "Given a mineralocorticoid, the dogs that formed ascites had a narrowed shunt or a gradient left across it, and those that escaped had a wide-open one, though both were equally cirrhotic. "
    + "The authors concluded that normalizing the pressure inside the liver removes the early renal sodium retention, which they attributed neither to portal "
    + "venous hypertension nor to the ascites itself.",
   "ask": [
    "What separated the dogs that retained sodium from those that did not?",
    "Whether the liver could drain: with the shunt open the pressure inside the liver was normal and, on 35 mEq of sodium a day, none retained it; when it closed, they did."
   ]
  },
  {
   "id": "jalan",
   "cam": "fit",
   "tool": {
    "kind": "study",
    "authors": "Jalan",
    "year": 1997,
    "journal": "Gut",
    "who": "20 patients with cirrhosis and a TIPS, in two matched groups, studied at a routine portogram",
    "counted": "The blood flow to one kidney in one group and the cardiac output in the other, before and after the shunt was occluded, with the renal and systemic hormones",
    "found": "Renal blood flow fell progressively, by 43.5%, in step with the rise in the portal-atrial gradient; heart rate, MAP, right atrial pressure and the hormones measured did not change",
    "limit": "Small and acute, in one kidney; renal blood flow was measured, not sodium, and the reflex is inferred rather than shown",
    "where": "Royal Infirmary of Edinburgh, UK",
    "result": {
     "what": "Fall when the shunt was occluded",
     "numbers": [
      {
       "value": "−43.5%",
       "label": "renal blood flow"
      },
      {
       "value": "−10.9%",
       "label": "cardiac output"
      }
     ]
    },
    "pmid": "9203948"
   },
   "kicker": "The patients",
   "site": "sin",
   "title": "Occluding the TIPS",
   "line": "As the shunt was occluded the portal pressure rose and renal blood flow fell by almost half, while the blood pressure, the right atrial pressure and the hormones measured did not change.",
   "notes": "Jalan and colleagues proposed a hepatorenal reflex to explain the fall in renal blood flow: a signal from the liver to the renal circulation, because "
     + "nothing they measured in the systemic circulation accounted for it. "
    + "The study did not directly measure a neural signal, so the reflex remains the investigators' proposed explanation. The cardiac output fell too, by much less. "
    + "If such a reflex operates, the kidney would retain sodium as the sinusoidal gradient rises, which would explain why the two men described first differ.",
   "ask": [
    "What happened to renal blood flow when a TIPS was occluded, and what did not change?",
    "It fell by almost half as the portal pressure rose, while the blood pressure, the right atrial pressure and the hormones measured stayed the same."
   ]
  },
  {
   "id": "arteries",
   "preset": "cirr-decomp",
   "cam": "fit",
   "tool": {
    "kind": "vitals",
    "show": [
     "hr",
     "map",
     "co"
    ]
   },
   "vignette": "Back on spironolactone and furosemide, the man with cirrhosis has his ascites controlled. He has large esophageal varices and a serum albumin of {salb}.",
   "kicker": "Blood pressure",
   "site": "sin",
   "title": "Arterial vasodilation and the MAP in decompensation",
   "line": "His splanchnic and systemic arteries are dilated and underfilled. His heart rate is {hr} and cardiac output {co}, and because the output is high his "
     + "blood pressure is still {map}, with the MAP in parentheses.",
   "notes": "The kidneys retain sodium and water, and at a late stage compensatory renal vasoconstriction contributes to hepatorenal syndrome-acute kidney injury (HRS-AKI). "
    + "The decisions about the nonselective beta-blocker that follow depend on this blood pressure: Baveno VIII reduces or stops it at a systolic "
    + "{fact:carvedilol.hold.sbp} or a mean arterial pressure (MAP) {fact:carvedilol.hold.map}, or with HRS-AKI. "
    + "In the model the kidney reads this underfilling: its renin is raised, and its urine sodium falls as soon as the diuretics stop. "
    + "Sources: AASLD 2024, introduction and Figure 2; Baveno VIII 4.6.",
   "ask": [
    "Why is the MAP low in decompensated cirrhosis although the cardiac output is high?",
    "Arterial vasodilation lowers the systemic vascular resistance by more than the cardiac output rises."
   ]
  },
  {
   "id": "pressure",
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "rpp",
    "map",
    "iap"
   ],
   "key": [
    "rpp"
   ],
   "eq": [
    "<mi>APP</mi><mo>=</mo><mi>MAP</mi><mo>−</mo><mi>IAP</mi>",
    "Abdominal perfusion pressure: mean arterial pressure minus intra-abdominal pressure"
   ],
   "caveat": "The APP is a pressure, not kidney function: the model has no GFR or creatinine, and no guideline gives the APP a normal range.",
   "kicker": "A pressure, not a function",
   "site": "sin",
   "title": "The abdominal perfusion pressure is MAP minus IAP",
   "line": "The intra-abdominal pressure (IAP) is subtracted from the MAP. At a blood pressure of {map} and an IAP of {iap}, the abdominal perfusion pressure (APP) is {rpp}.",
   "notes": "The definition comes from the World Society of the Abdominal Compartment Syndrome (WSACS). In critically ill adults a normal IAP is about 5 to 7 mmHg, too low to matter much. "
    + "The WSACS consensus made no recommendation on an APP-directed resuscitation target. "
    + "The blood pressure itself keeps the lines Baveno VIII sets (systolic {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}). "
    + "The tile is not the renal perfusion pressure either, which is the renal artery pressure minus the renal vein pressure. "
    + "The model has no creatinine, so it cannot say whether a kidney is injured or recovering. "
    + "Tense ascites lowers the APP by raising the IAP, and paracentesis raises it again; this is the one slide that shows it, because the decisions that "
    + "follow read the blood pressure and the creatinine, not the APP. "
    + "Sources: WSACS consensus, PMID 23673399; Baveno VIII 4.6.",
   "ask": [
    "The MAP is 80 mmHg and the IAP is 15 mmHg. What is the APP?",
    "65 mmHg: the MAP minus the IAP."
   ]
  },
  {
   "id": "tense",
   "params": {
    "diuretics": false
   },
   "days": 120,
   "ramp": {
    "albumin": [
     2.8,
     2.4
    ]
   },
   "lapse": {
    "seconds": 8,
    "from": "On diuretics",
    "to": "Four months off diuretics"
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "map",
     "iap"
    ],
    "keepTiles": true,
    "title": "MAP and IAP over four months"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "iap",
    "una",
    "renin"
   ],
   "key": [
    "una"
   ],
   "delta": "pressure",
   "kicker": "Tense ascites",
   "site": "sin",
   "title": "Off diuretics, ascites full",
   "line": "Later he stops his diuretics. Four months on, {asc} of ascites has accumulated and the IAP has risen from {iap@pressure} to {iap}, with his MAP at {map}. His urine sodium, " +
    "{una@two} the day after he stopped, is back to {una}.",
   "notes": "The IAP rises with the volume of ascites, and more steeply once the ascites is tense. The MAP hardly changes, so the APP falls because the IAP rises. "
     + "At steady state sodium is in balance: even a kidney signaled to retain it excretes what is eaten once the retained sodium has collected somewhere. Here it "
     + "has " +
    "gone into the ascites, so the urine sodium recovers while the ascites stays. In the model, renin falls as the retained fluid refills the circulation, " +
    "and stays raised. In patients, tense ascites also compresses the renal veins and reduces urine output; the model has no GFR or creatinine and does not " +
    "diagnose HRS-AKI. The serum albumin falls over the four months, as in the {talk:ascites} talk.",
   "ask": [
    "His urine sodium is back to what he eats, but his abdomen is full of ascites. Is his kidney still retaining sodium?",
    "It is in balance again, but only because the sodium it kept is now in the ascites; stop the retention, or remove the fluid, and the balance moves."
   ]
  },
  {
   "id": "tap",
   "action": {
    "kind": "paracentesis",
    "mL": 5100,
    "albumin": true
   },
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "map",
    "iap"
   ],
   "key": [
    "iap"
   ],
   "delta": "tense",
   "kicker": "Large-volume paracentesis",
   "site": "sin",
   "title": "Large-volume paracentesis with albumin lowers the IAP",
   "line": "Large-volume paracentesis (LVP) drains the ascites to {asc}, so the IAP falls to {iap}. Albumin is given with it, and his blood pressure stays close to before, {map} from {map@tense}.",
   "notes": "The IAP is back at its resting level. "
    + "Albumin is given with large-volume paracentesis because, without it, LVP can lower the effective arterial blood volume further and cause AKI, which "
    + "the model, with no creatinine, does not show. "
    + "In the model the albumin raises the serum albumin, and the APP rises as the IAP falls. The MAP changes little with the paracentesis. Sources: AASLD 2021; EASL 2018.",
   "ask": [
    "Why is albumin given with large-volume paracentesis?",
    "It maintains the effective arterial blood volume, so arterial underfilling does not worsen and AKI is prevented."
   ],
   "procedure": "paracentesis",
   "lineAhead": "Large-volume paracentesis (LVP) will drain the ascites, so the IAP will fall. Albumin is given with it."
  },
  {
   "id": "carv",
   "params": {
    "drugs": {
     "carvedilol": true
    }
   },
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": "tap",
   "compare": [
    {
     "label": "No beta-blocker",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false
      }
     }
    },
    {
     "label": "Carvedilol",
     "own": true,
     "params": {
      "drugs": {
       "carvedilol": true
      }
     }
    }
   ],
   "kicker": "Carvedilol",
   "site": "sin",
   "title": "The blood pressure sets when carvedilol is held",
   "cite": "Baveno VIII 4.4, 4.6",
   "line": "Carvedilol's α1 blockade lowers his MAP to {map:mean}. Reduce or stop it if the systolic stays {fact:carvedilol.hold.sbp} or the MAP {fact:carvedilol.hold.map}, or with HRS-AKI.",
   "notes": "In this patient the fall is small, and the MAP stays above the Baveno VIII threshold. "
    + "In a patient with a lower baseline MAP, or with hemorrhage or infection, the same fall can take the MAP below that threshold. "
    + "AASLD 2024 adds that a low systolic pressure may attenuate the survival benefit of a nonselective beta-blocker (NSBB), possibly by lowering renal "
    + "perfusion and raising the risk of HRS-AKI, and suggests a switch to propranolol or nadolol for a patient whose blood pressure is low on low-dose "
    + "carvedilol. "
    + "Carvedilol is the preferred NSBB, so the question is how to use it safely; the {talk:carvedilol} talk walks through when to dose-reduce, stop and restart it. "
    + "Sources: Baveno VIII 4.4, 4.6, 4.7.",
   "ask": [
    "What does carvedilol do to the blood pressure, and why does that matter for the beta-blocker rule?",
    "It lowers the MAP through α1 blockade. A systolic {fact:carvedilol.hold.sbp} or a MAP {fact:carvedilol.hold.map} is a reason to dose-reduce or stop it (Baveno VIII 4.6), as is HRS-AKI."
   ]
  },
  {
   "id": "terli",
   "params": {
    "drugs": {
     "carvedilol": false,
     "terlipressin": true
    }
   },
   "action": [
    {
     "kind": "infuse",
     "fluid": "albumin"
    }
   ],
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
    "map"
   ],
   "key": [
    "map"
   ],
   "delta": "carv",
   "compare": [
    {
     "label": "Terlipressin",
     "short": "Terli.",
     "own": true
    },
    {
     "label": "No terlipressin",
     "short": "None",
     "params": {
      "drugs": {
       "carvedilol": false,
       "terlipressin": false
      }
     },
     "line": "Without terlipressin his blood pressure stays at {map}. Terlipressin with albumin is considered for HRS-AKI."
    }
   ],
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "Terlipressin with albumin raises the MAP in HRS-AKI",
   "cite": "Baveno VIII 6.18, 6.19, 6.20",
   "line": "Terlipressin with albumin is considered for HRS-AKI, preferably as a continuous infusion from {2 to 3 mg/24 h}; his blood pressure rises to " +
    "{map}. Norepinephrine, the alternative, is not modeled.",
   "notes": "Baveno VIII recommends terlipressin with albumin for HRS-AKI (LoE 1, strong) and prefers the infusion to reduce adverse events. "
    + "Terlipressin constricts the splanchnic and systemic arteries, so the MAP rises; the albumin expands the circulating volume. The tiles compare with the state on carvedilol. "
    + "Carvedilol is held in this state, so the heart rate is slightly higher than in the state on carvedilol. "
    + "Norepinephrine is for when terlipressin is unavailable, contraindicated or not tolerated (LoE 1, strong). The other button shows the same infusion without terlipressin. "
    + "AASLD 2021 gives norepinephrine as a continuous infusion starting at 0.5 mg/h, up to 3 mg/h, usually in an intensive care unit. "
    + "The US label gives terlipressin by bolus, not infusion: {fact:terlipressin.label.dose} by slow IV injection {fact:terlipressin.label.every} on days 1 to 3. "
    + "On day 4, continue if the creatinine has fallen by {fact:terlipressin.label.continue}, consider {fact:terlipressin.label.raise} if it has fallen by less, "
    + "and stop if it is at or above baseline; the limit is {fact:terlipressin.label.max}. Do not start it while the oxygen saturation is {fact:terlipressin.label.spo2}, "
    + "or with ongoing coronary, peripheral or mesenteric ischemia. The infusion is off label in the US. "
    + "The model has no creatinine, so it cannot show renal recovery.",
   "ask": [
    "How is terlipressin given in HRS-AKI, and what is given with it?",
    "Preferably as a continuous IV infusion, starting at 2 to 3 mg/24 h, with albumin."
   ]
  },
  {
   "id": "staging",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "map"
   ],
   "key": [
    "map"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Evaluating for a TIPS",
    "short": "Before a TIPS",
    "ticks": false,
    "lead": "For recurrent or refractory ascites.",
    "rule": "Baveno VIII 6.9",
    "rows": [
     "**Renal function** assessed in every patient",
     "**Chronic kidney disease** staged by eGFR"
    ],
    "verdict": "The CKD stage stratifies the risk."
   },
   "kicker": "Before a TIPS",
   "site": "sin",
   "title": "Assess renal function before a TIPS for ascites",
   "line": "Before a TIPS for recurrent or refractory ascites, assess renal function in every patient and stage chronic kidney disease by eGFR. No pressure on the card can do this.",
   "notes": "Baveno VIII asks for this assessment for risk stratification (LoE 2, strong). "
    + "Renal function is assessed first because baseline renal dysfunction predicts a worse course after a TIPS. The shunt itself raises venous return and cardiac output. "
    + "In patients with refractory ascites, a month after a TIPS the urinary sodium excretion had risen and renin, aldosterone and norepinephrine had fallen, "
    + "with the arterial pressure unchanged (Quiroga 1995). "
    + "How a given patient's kidneys and heart respond cannot be predicted from the pressures. Sources: Baveno VIII 6.9.",
   "ask": [
    "What renal assessment is needed before a TIPS for refractory ascites?",
    "Renal function in every patient, with chronic kidney disease staged by eGFR for risk stratification."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "map",
    "iap"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "State",
   "of": [
    {
     "id": "arteries",
     "kicker": "Start",
     "title": "Back on diuretics"
    },
    {
     "id": "tense",
     "kicker": "Tense ascites",
     "title": "Four months off diuretics",
     "vs": "arteries"
    },
    {
     "id": "tap",
     "kicker": "LVP",
     "title": "Paracentesis with albumin",
     "vs": "tense"
    },
    {
     "id": "carv",
     "kicker": "Drug",
     "title": "Carvedilol",
     "vs": "arteries"
    },
    {
     "id": "terli",
     "kicker": "HRS-AKI",
     "title": "Terlipressin and albumin",
     "vs": "carv"
    }
   ],
   "kicker": "Summary",
   "title": "What moves the MAP and the IAP, and when carvedilol is held",
   "line": "Stopping the diuretics lets ascites build until the urine sodium matches the diet again; paracentesis lowers the IAP. Carvedilol lowers the MAP and " +
    "terlipressin with albumin raises it. Each row's arrows compare it with the earlier row it names.",
   "notes": "A raised sinusoidal pressure may signal the kidney to retain sodium, as the hepatorenal reflex proposes, and arterial vasodilation in the splanchnic "
     + "bed keeps the MAP low, which is why a vasoconstrictor helps. "
    + "Carvedilol is dose-reduced or stopped with a systolic {fact:carvedilol.hold.sbp}, a MAP {fact:carvedilol.hold.map} or HRS-AKI, and restarted once these have resolved. "
    + "Norepinephrine is the alternative to terlipressin, and chronic kidney disease is staged by eGFR before a TIPS. No pressure in the table measures renal function.",
   "ask": [
    "Which treatment in this talk acts on the MAP, and which on the IAP?",
    "Carvedilol lowers the MAP and terlipressin with albumin raises it; large-volume paracentesis lowers the IAP."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
