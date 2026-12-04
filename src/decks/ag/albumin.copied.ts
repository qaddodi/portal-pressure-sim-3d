// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const ALBUMIN_DATA: CopiedDeck = {
 "id": "albumin",
 "level": "advanced",
 "title": "Albumin: when to give it",
 "minutes": 9,
 "summary": "The four indications for short-term albumin, large-volume paracentesis, long-term albumin when a TIPS is not possible, and terlipressin with albumin in HRS-AKI, with what the volume does to the pressures.",
 "objectives": [
  "Name the indications for short-term albumin, and who may be considered for long-term albumin",
  "Explain why albumin is given with large-volume paracentesis",
  "Pair albumin with terlipressin in HRS-AKI, and give the doses"
 ],
 "checks": [
  [
   "Which four situations call for short-term albumin in cirrhosis?",
   "SBP, AKI beyond stage 1A, a large-volume paracentesis, and HRS-AKI together with terlipressin (Baveno VIII 6.18 for HRS-AKI)."
  ],
  [
   "Who may be considered for long-term albumin?",
   "A patient with recurrent or refractory ascites who is not a TIPS candidate. The recommendation is weak (Baveno VIII 6.10)."
  ],
  [
   "Terlipressin raises the MAP of a man with HRS-AKI from 62 to 70 mmHg. What is given with it, and why?",
   "Albumin. It expands the circulating volume while terlipressin constricts the arteries (Baveno VIII 6.18)."
  ],
  [
   "How much albumin goes with a large-volume paracentesis of {fact:albumin.gt-5-l}?",
   "{fact:albumin.lvp.dose} for every liter of ascites removed, which is about {fact:albumin.dose-36-to-48-g} after a 6 L paracentesis."
  ],
  [
   "What albumin dose goes with antibiotics for SBP?",
   "{fact:albumin.dose-1p5-gkg} on day 1 and {fact:albumin.dose-1-gkg} on day 3."
  ],
  [
   "Does Baveno VIII set an albumin dose to give with terlipressin in HRS-AKI?",
   "No. Baveno VIII advises albumin with terlipressin (6.18) but gives no dose; the dose follows the local protocol."
  ],
  [
   "In the model a second and third albumin infusion raise the MAP and the portal pressure. What does that say about the dose?",
   "More volume is not more benefit. The portal pressure rises with the blood volume, so the dose follows the indication."
  ]
 ],
 "topic": "more",
 "short": "Albumin: when to give it",
 "head": "Albumin",
 "slides": [
  {
   "id": "ind",
   "preset": "cirr-decomp",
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
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Short-term albumin",
    "short": "Albumin",
    "ticks": false,
    "lead": "Any one of these.",
    "rows": [
     "**Spontaneous bacterial peritonitis**: {fact:drug.dose-1p5-gkg} on day 1, {fact:drug.dose-1-gkg} on day 3",
     "**AKI** >stage 1A: {fact:drug.dose-1-gkg} a day for 2 days",
     {
      "text": "**Large-volume paracentesis**: {fact:albumin.lvp.dose} per liter removed",
      "lit": true
     },
     "**HRS-AKI**, together with terlipressin"
    ],
    "verdict": "He needs the third: large-volume paracentesis."
   },
   "vignette": "A 61-year-old man with alcohol-associated cirrhosis stopped his diuretics 4 months ago. He has tense ascites, and his serum albumin is 2.4 g/dL.",
   "kicker": "Four indications",
   "site": "sin",
   "title": "Short-term albumin has four indications",
   "line": "Albumin is given for SBP, AKI >stage 1A and large-volume paracentesis (LVP), and with terlipressin for HRS-AKI (Baveno VIII 6.18). He has {asc} of ascites, so LVP comes first.",
   "notes": "Sources: AASLD 2021 and EASL 2018 for SBP, AKI and LVP. The HRS-AKI indication, with terlipressin, is statement 6.18. Baveno VIII and AASLD 2024 give no dose; the doses on the card are AASLD 2021: {fact:drug.dose-1p5-gkg} on day 1 and {fact:drug.dose-1-gkg} on day 3 for SBP, {fact:drug.dose-1-gkg} a day for 2 days as the volume challenge in AKI, {fact:albumin.lvp.dose} for every liter of ascites removed at paracentesis, and {fact:drug.dose-1-gkg} on day 1 then a daily dose with terlipressin in HRS-AKI. Local protocols vary. The model has no infection and no kidney function, so the slides that follow show what it can: the serum albumin, the blood volume and the pressures.",
   "ask": [
    "Name the four indications for short-term albumin in cirrhosis.",
    "SBP, AKI beyond stage 1A, a large-volume paracentesis, and HRS-AKI together with terlipressin."
   ]
  },
  {
   "id": "tap",
   "action": {
    "kind": "paracentesis",
    "mL": 5100
   },
   "params": {
    "albumin": 2.74
   },
   "cam": "fit",
   "tool": {
    "kind": "abdomen"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "delta": "ind",
   "kicker": "Large-volume paracentesis",
   "site": "sin",
   "title": "Give albumin with large-volume paracentesis",
   "line": "LVP drains the ascites to {asc}. After a paracentesis of more than {fact:paracentesis.morethan-5-l}, albumin is recommended at {fact:albumin.lvp.dose|pill} per liter removed. His serum albumin ({salb}) is a separate reading and does not set the dose.",
   "notes": "Sources: AASLD 2021 and EASL 2018. Albumin maintains the effective arterial blood volume after LVP. Without it, splanchnic vasodilation worsens over the following days, which can cause AKI, hyponatremia and faster reaccumulation of ascites (post-paracentesis circulatory dysfunction). The model has no renal function, and its circulatory dysfunction needs removal of {fact:volume.gt-5-l} without albumin, so it shows the drainage and the serum albumin but no AKI. This dose is AASLD 2021's, as expert opinion; the risk of post-paracentesis circulatory dysfunction may rise above {fact:paracentesis.above-8-l} in one session. Baveno VIII and AASLD 2024 give no dose.",
   "ask": [
    "Why is albumin given with large-volume paracentesis, and how much?",
    "It protects the effective arterial blood volume and renal function after LVP. The dose is {fact:albumin.lvp.dose} for every liter removed when {fact:volume.gt-5-l} is drained."
   ],
   "procedure": "paracentesis",
   "lineAhead": "LVP will drain 6 L. Above 5 L, albumin is recommended at {fact:albumin.lvp.dose|pill} per liter removed: {fact:albumin.dose-36-to-48-g} here. His serum albumin is a separate reading and does not set the dose."
  },
  {
   "id": "long",
   "params": {
    "diuretics": true,
    "albumin": 3.6
   },
   "days": 56,
   "lapse": {
    "seconds": 7,
    "from": "After LVP",
    "to": "Eight weeks on"
   },
   "cam": "fit",
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "asc",
     "salb"
    ],
    "keepTiles": true,
    "title": "Ascites and albumin over eight weeks"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "delta": "tap",
   "compare": [
    {
     "label": "No albumin",
     "short": "None",
     "params": {
      "albumin": 2.7
     },
     "line": "Suppose his ascites keeps recurring and he cannot have a TIPS. Without albumin his serum albumin stays at {salb} and the ascites stabilizes at {asc}."
    },
    {
     "label": "Long-term albumin",
     "short": "Albumin",
     "own": true,
     "params": {
      "albumin": 3.6
     }
    }
   ],
   "kicker": "Long-term albumin",
   "site": "sin",
   "title": "Long-term albumin may improve ascites control",
   "line": "Suppose his ascites keeps recurring and he cannot have a TIPS. On long-term albumin his serum albumin is {salb} and the ascites stabilizes at {asc}.",
   "notes": "Source: Baveno VIII 6.10, RA4.12, RA4.13. Baveno VIII says this treatment may be considered here because it can improve control and reduce ascites-related complications (LoE 3, a weak recommendation). Who benefits, the best albumin level to start at, and long-term albumin against TIPS are research questions in the same report. In the model a higher serum albumin raises the plasma oncotic pressure, so peritoneal reabsorption increases. The model has no renal function, and its time course is not a patient's: it sets the serum albumin at its target at once, where in patients repeated infusions raise it slowly and by less.",
   "ask": [
    "Who may be considered for long-term albumin?",
    "A patient with recurrent or refractory ascites who is not a TIPS candidate (Baveno VIII 6.10, a weak recommendation)."
   ]
  },
  {
   "id": "path",
   "cam": "fit",
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "asc"
   ],
   "delta": "tap",
   "tool": {
    "kind": "path",
    "of": "ascites",
    "short": "Ascites path",
    "patient": {
     "tips": false,
     "lt": true
    }
   },
   "kicker": "Long-term albumin",
   "site": "sin",
   "title": "Without a TIPS, the algorithm adds long-term albumin",
   "line": "For recurrent or refractory ascites the algorithm recommends a TIPS. When a TIPS is not possible, long-term albumin may help while liver transplantation is discussed.",
   "notes": "Source: Baveno VIII 6.3 to 6.11. The TIPS recommendation is 6.3; TIPS and liver transplantation are discussed together (6.4), and renal function is assessed first (6.9). Statement 6.10 also covers a TIPS that is not enough. A patient who is not a transplant candidate may have a home drainage device, a tunneled peritoneal catheter or a low-flow pump, instead of repeated LVP (6.11). The algorithm is applied to a man who cannot have a TIPS and is a transplant candidate.",
   "ask": [
    "A man with refractory ascites cannot have a TIPS and is not a transplant candidate. What does the algorithm offer?",
    "A home drainage device instead of repeated LVP, and long-term albumin may help (Baveno VIII 6.10, 6.11)."
   ]
  },
  {
   "id": "answer",
   "cam": "fit",
   "tool": {
    "kind": "trial",
    "id": "answer",
    "at": "long"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "delta": "tap",
   "kicker": "Long-term albumin",
   "site": "sin",
   "title": "ANSWER tested long-term albumin and measured survival",
   "line": "The model shows the serum albumin and the ascites. ANSWER gave albumin to patients with uncomplicated ascites on diuretics and counted deaths to 18 months.",
   "notes": "ANSWER (Caraceni, Lancet 2018) randomized 440 patients at 33 hospitals in Italy to standard care with or without albumin, {fact:albumin.dose-40-g} twice weekly for 2 weeks and then {fact:albumin.dose-40-g} weekly. The diuretics were an aldosterone antagonist at {fact:drug.dose-200-mgday} or more and furosemide at {fact:furosemide.dose-25-mgday} or more. Survival at 18 months was 77% with albumin against 66% (hazard ratio 0.62). The trial was open label. Baveno VIII 6.10 is narrower than the trial: it is for recurrent or refractory ascites in a patient who cannot have a TIPS, and it is weak. The model has no deaths, so it cannot repeat the trial.",
   "ask": [
    "Whom did ANSWER enroll, and how is Baveno VIII 6.10 narrower?",
    "Patients with uncomplicated ascites on diuretics. Baveno VIII 6.10 covers only recurrent or refractory ascites when a TIPS is not possible (weak)."
   ]
  },
  {
   "id": "macht",
   "cam": "fit",
   "tool": {
    "kind": "trial",
    "id": "macht",
    "at": "long"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "delta": "tap",
   "kicker": "Long-term albumin",
   "site": "sin",
   "title": "Midodrine plus albumin did no better than placebo",
   "line": "MACHT gave patients with ascites on the transplant list midodrine plus albumin or placebo. Complications and 1-year mortality did not differ.",
   "notes": "MACHT (Solà, J Hepatol 2018) randomized 196 patients, double blind, to midodrine {fact:midodrine.dose-15-to-30-mg} a day plus albumin {fact:albumin.dose-40-g} every {fact:interval.every-15-days}, or to placebos, for up to a year. The complications counted were renal failure, hyponatremia, infection, hepatic encephalopathy and gastrointestinal bleeding (P = 0.402); for 1-year mortality P = 0.527. The abstract gives no result per arm, so the card shows none. This regimen is not Baveno VIII 6.10, which concerns albumin alone when a TIPS is not possible.",
   "ask": [
    "Did midodrine plus albumin improve outcomes in patients with ascites awaiting transplant?",
    "No. Complications and 1-year mortality did not differ from placebo in MACHT."
   ]
  },
  {
   "id": "attire",
   "cam": "fit",
   "tool": {
    "kind": "trial",
    "id": "attire",
    "at": "ind"
   },
   "data": "tiles",
   "tiles": [
    "asc",
    "salb"
   ],
   "key": [
    "salb"
   ],
   "delta": "tap",
   "kicker": "Short-term albumin",
   "site": "sin",
   "title": "ATTIRE raised the serum albumin in hospital and found no benefit",
   "line": "A low serum albumin is not an indication by itself. ATTIRE infused albumin to a serum level of 3.0 g/dL in hospitalized patients, and outcomes did not change.",
   "notes": "ATTIRE (China, N Engl J Med 2021) randomized 777 patients with decompensated cirrhosis and a serum albumin under 30 g/L to targeted albumin infusions or standard care. A new infection, renal dysfunction or death within days 3 to 15 occurred in 29.7% with albumin and 30.2% with standard care (adjusted odds ratio 0.98), and pulmonary edema or fluid overload occurred in 23 against 8 events. Baveno VIII has no statement that encourages albumin to a target level in hospital; the four indications of the first slide stand.",
   "ask": [
    "Does raising a hospitalized patient's serum albumin to 3.0 g/dL improve outcomes?",
    "No. Infection, renal dysfunction or death occurred in 29.7% against 30.2% (adjusted odds ratio 0.98), and fluid overload was more frequent with albumin."
   ]
  },
  {
   "id": "terli",
   "params": {
    "drugs": {
     "terlipressin": true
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
    "map",
    "pv"
   ],
   "key": [
    "map"
   ],
   "delta": "long",
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "Terlipressin raises the MAP in HRS-AKI",
   "line": "Suppose he now has HRS-AKI. Terlipressin constricts the splanchnic arteries: his blood pressure rises to {map} and the portal pressure falls to {pv}. Baveno VIII pairs it with albumin.",
   "notes": "Source: Baveno VIII 6.18 to 6.20. Pairing terlipressin with albumin is LoE 1, strong. Terlipressin is preferably given as a continuous intravenous infusion starting at 2 to 3 mg/24 h, which causes fewer adverse events than boluses (6.19). Norepinephrine is the alternative when terlipressin is unavailable, contraindicated or not tolerated (6.20). Terlipressin also constricts the systemic arteries, and the portal inflow falls with the pressure. The model cannot show renal recovery. Baveno VIII gives no albumin dose here; the dose of {fact:albumin.dose-1-gkg} on day 1 and then a daily dose for the duration of therapy is AASLD 2021.",
   "ask": [
    "What is given with terlipressin in HRS-AKI?",
    "Albumin (Baveno VIII 6.18). Norepinephrine stands in for terlipressin if it cannot be used."
   ]
  },
  {
   "id": "terli-alb",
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
    "map",
    "pv",
    "salb"
   ],
   "key": [
    "map"
   ],
   "delta": "terli",
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "Albumin expands volume while terlipressin constricts the arteries",
   "line": "One albumin infusion raises his serum albumin to {salb} and his cardiac output from {co@terli} to {co}. His blood pressure is {map}.",
   "notes": "Source: Baveno VIII 6.18. Albumin expands the circulating volume while terlipressin constricts the arteries, which is why they are given together. In the model every infusion is worth about 0.25 g/dL, and it adds blood volume. The model cannot show the renal response. The dose is from AASLD 2021, not Baveno VIII or AASLD 2024: {fact:drug.dose-1-gkg} on day 1, then a daily dose for the duration of therapy. Watch for pulmonary edema from the albumin.",
   "ask": [
    "Why is albumin given with terlipressin rather than terlipressin alone?",
    "It expands the circulating volume while terlipressin constricts the arteries (Baveno VIII 6.18)."
   ]
  },
  {
   "id": "confirm",
   "cam": "fit",
   "tool": {
    "kind": "trial",
    "id": "confirm"
   },
   "data": "tiles",
   "tiles": [
    "map",
    "pv"
   ],
   "key": [
    "map"
   ],
   "delta": "terli",
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "CONFIRM measured whether terlipressin reverses HRS-AKI",
   "line": "The model shows the pressures. CONFIRM counted verified reversal of type 1 HRS (now HRS-AKI) in adults given terlipressin or placebo.",
   "notes": "CONFIRM (Wong, N Engl J Med 2021) randomized 300 patients 2 to 1 for up to {fact:interval.upto-14-days}, and 32% (63 of 199) reversed with terlipressin against 17% (17 of 101) with placebo (P = 0.006). Deaths from respiratory disorders by day 90 were 11% (22 of 199) against 2% (2 of 101), so oxygenation and volume status are watched. More reversal did not establish a survival benefit. Baveno VIII 6.18: terlipressin and albumin should be considered in HRS-AKI. The model has no renal function, so it cannot show reversal.",
   "ask": [
    "What did CONFIRM show for terlipressin plus albumin, and what was its main risk?",
    "More verified HRS reversal, 32% against 17%, with more deaths from respiratory disorders, 11% against 2%."
   ]
  },
  {
   "id": "more",
   "action": [
    {
     "kind": "infuse",
     "fluid": "albumin"
    },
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
    "map",
    "pv"
   ],
   "key": [
    "pv"
   ],
   "delta": "terli",
   "kicker": "HRS-AKI",
   "site": "sin",
   "title": "More albumin raises the portal pressure with the blood volume",
   "line": "Two more albumin infusions raise his blood pressure to {map} and the portal pressure to {pv}. Volume beyond the need has a cost, so the dose follows the indication.",
   "notes": "This is the model's behavior, not a guideline statement. In patients the harm of albumin beyond the need is mostly volume overload and pulmonary edema, as in ATTIRE and CONFIRM, more than a rise in portal pressure. Blood volume rises with each infusion, and the portal pressure, which terlipressin had lowered, rises with the volume that reaches the splanchnic circulation. Baveno VIII gives no ceiling, and the AASLD 2021 dose is a weight-based figure, not a count of infusions. At the bedside the response also guides the dose, and the patient is monitored for volume overload.",
   "ask": [
    "In the model each extra albumin infusion raises the portal pressure. Why?",
    "The blood volume rises, and more of it reaches the splanchnic circulation and the portal vein."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "asc",
    "map",
    "co",
    "pv"
   ],
   "asc": false,
   "rowHead": "Step",
   "of": [
    {
     "id": "ind",
     "kicker": "Baseline",
     "title": "Tense ascites",
     "ref": true
    },
    {
     "id": "tap",
     "kicker": "LVP",
     "title": "Paracentesis with albumin",
     "vs": "ind"
    },
    {
     "id": "long",
     "kicker": "Long term",
     "title": "Long-term albumin, 8 weeks",
     "vs": "ind"
    },
    {
     "id": "terli",
     "kicker": "HRS-AKI",
     "title": "Terlipressin",
     "ref": true
    },
    {
     "id": "terli-alb",
     "kicker": "HRS-AKI",
     "title": "Terlipressin and one infusion",
     "vs": "terli"
    },
    {
     "id": "more",
     "kicker": "HRS-AKI",
     "title": "Three infusions",
     "vs": "terli-alb"
    }
   ],
   "kicker": "Summary",
   "title": "What albumin changes",
   "line": "Albumin protects the circulation after LVP, may improve ascites control in selected patients who cannot have a TIPS, and goes with terlipressin in HRS-AKI. More volume raises the portal pressure. The arrows in each row compare it with the row named after “vs” under its title.",
   "notes": "The four short-term indications also include SBP and AKI beyond stage 1A (AASLD 2021 and EASL 2018; HRS-AKI is Baveno VIII 6.18). The long-term use is for recurrent or refractory ascites (6.10, weak). The doses for the short-term indications are from AASLD 2021: {fact:albumin.lvp.dose} per liter removed at LVP, {fact:drug.dose-1p5-gkg} then {fact:drug.dose-1-gkg} for SBP, and {fact:drug.dose-1-gkg} then a daily dose with terlipressin in HRS-AKI.",
   "ask": [
    "Which of the four indications does the model show best?",
    "LVP and HRS-AKI, through the serum albumin and the pressures. It has no infection and no renal function."
   ]
  }
 ]
};
export const ALBUMIN: CopiedDeck = expandFactsIn(ALBUMIN_DATA);
