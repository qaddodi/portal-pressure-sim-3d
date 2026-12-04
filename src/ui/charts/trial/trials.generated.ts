// Copied from the 2D app's src/ui/trials.js at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
export interface TrialArm { label: string; short?: string; rate: number; n?: number; events?: number; side: 'treat' | 'control' }
export interface TrialRatio { kind: 'HR' | 'OR' | 'RR'; est: number; lo: number; hi: number; of: string; vs?: string }
export interface TrialEntry { rule: string; test: string | null; value?: number; minor?: boolean; context?: boolean }
/** What a trial's card says (D1, Mohammad, 3 Dec 2026): who was enrolled, what was given against what, what was counted and for how long,
 *  the result in plain words; `big`: the large words of a trial with no per-arm result (MACHT: "No difference"). */
export interface TrialCardWords { patients: string; treatment: string; outcome: string; result: string; big?: string }
export interface Trial { id: string; name: string; short: string; card: TrialCardWords; group: 'decomp' | 'bleed' | 'ascites' | 'kidney' | 'infection' | 'he'; journal: string; year: number; firstAuthor: string; pmid: string | null; doi: string | null; n: number; setting: string; followUp: string | null; endpoint: string; better: 'lower' | 'higher'; arms: TrialArm[]; km?: boolean; effect: string | null; ratios: TrialRatio[]; bav: string[]; entry: TrialEntry[]; note: string | null; verified: string; status: 'checked' | 'unchecked'; [extra: string]: unknown }
export const TRIALS: Record<string, Trial> = {
 "predesci": {
  "id": "predesci",
  "name": "PREDESCI",
  "short": "PREDESCI",
  "card": {
   "patients": "Compensated cirrhosis with CSPH and no high-risk varices",
   "treatment": "Beta-blocker (propranolol or carvedilol) vs placebo",
   "outcome": "Decompensation or death, median 3 years",
   "result": "Fewer decompensated, mostly less ascites (hazard ratio 0.51)"
  },
  "group": "decomp",
  "journal": "Lancet",
  "year": 2019,
  "firstAuthor": "Villanueva",
  "pmid": "30910320",
  "doi": "10.1016/S0140-6736(18)31875-0",
  "n": 201,
  "setting": "Compensated cirrhosis with CSPH (HVPG ≥10 mmHg) and no high-risk varices",
  "followUp": null,
  "endpoint": "Decompensation or death",
  "better": "lower",
  "arms": [
   {
    "label": "Beta-blocker",
    "rate": 16,
    "n": 100,
    "events": 16,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 27,
    "n": 101,
    "events": 27,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Hazard ratio 0.51 (95% CI 0.26–0.97)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.51,
    "lo": 0.26,
    "hi": 0.97,
    "of": "Decompensation or death"
   },
   {
    "kind": "HR",
    "est": 0.44,
    "lo": 0.2,
    "hi": 0.97,
    "of": "Ascites"
   }
  ],
  "bav": [
   "3.15"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Compensated",
    "test": "compensated"
   },
   {
    "rule": "HVPG ≥10 mmHg",
    "test": "hvpg_ge",
    "value": 10
   },
   {
    "rule": "No high-risk varices",
    "test": "varices_not_high_risk"
   }
  ],
  "note": "Propranolol for patients whose HVPG fell ≥10% on IV propranolol, carvedilol for the others; not a carvedilol-only trial.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "decompensated",
  "lesson": "In compensated cirrhosis with CSPH, a beta-blocker lowered decompensation or death, mostly by preventing ascites.",
  "response": "PREDESCI counted a fall of 10% or more on IV propranolol as a response."
 },
 "groszmann": {
  "id": "groszmann",
  "name": "Timolol to prevent varices",
  "short": "Timolol 2005",
  "card": {
   "patients": "Cirrhosis with HVPG ≥6 mmHg, no varices yet",
   "treatment": "Timolol vs placebo",
   "outcome": "New varices or variceal bleeding, median 4.6 years",
   "result": "No difference; more side effects on timolol"
  },
  "group": "bleed",
  "journal": "N Engl J Med",
  "year": 2005,
  "firstAuthor": "Groszmann",
  "pmid": "16306522",
  "doi": "10.1056/NEJMoa044456",
  "n": 213,
  "setting": "Cirrhosis with portal hypertension (HVPG 6 mmHg or more), before varices form",
  "followUp": "Median 54.9 months",
  "endpoint": "Varices or variceal bleeding",
  "better": "lower",
  "arms": [
   {
    "label": "Timolol",
    "rate": 39,
    "n": 108,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 40,
    "n": 105,
    "side": "control"
   }
  ],
  "km": false,
  "effect": null,
  "ratios": [],
  "bav": [
   "3.16"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "HVPG ≥6 mmHg",
    "test": "hvpg_ge",
    "value": 6
   },
   {
    "rule": "No varices yet",
    "test": "no_varices"
   }
  ],
  "note": "Serious adverse events 18% on timolol against 6% on placebo. Varices formed less often with a baseline HVPG under 10 mmHg.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "draft",
  "outcome": "varices or bled",
  "lesson": "In cirrhosis with an HVPG of 6 mmHg or more and no varices, timolol did not prevent varices or bleeding and caused more serious side effects."
 },
 "tripathi": {
  "id": "tripathi",
  "name": "Carvedilol or band ligation for a first bleed",
  "short": "Carvedilol vs EVL 2009",
  "card": {
   "patients": "Grade II or larger varices, never bled",
   "treatment": "Carvedilol vs band ligation",
   "outcome": "First variceal bleed, median 20 months",
   "result": "Fewer first bleeds on carvedilol (relative hazard 0.41)"
  },
  "group": "bleed",
  "journal": "Hepatology",
  "year": 2009,
  "firstAuthor": "Tripathi",
  "pmid": "19610055",
  "doi": "10.1002/hep.23045",
  "n": 152,
  "setting": "Cirrhosis with grade II or larger esophageal varices that have never bled",
  "followUp": "Median 20 months",
  "endpoint": "First variceal bleed",
  "better": "lower",
  "arms": [
   {
    "label": "Carvedilol",
    "rate": 10,
    "n": 77,
    "side": "treat"
   },
   {
    "label": "Band ligation",
    "rate": 23,
    "n": 75,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Relative hazard 0.41 (95% CI 0.19–0.96)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.41,
    "lo": 0.19,
    "hi": 0.96,
    "of": "First variceal bleed"
   }
  ],
  "bav": [
   "3.15",
   "3.19"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Grade II or larger esophageal varices",
    "test": "varices_medium_large"
   },
   {
    "rule": "No previous variceal bleeding",
    "test": null
   }
  ],
  "note": "The per-protocol analysis found no significant difference.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "bled",
  "lesson": "Carvedilol prevented a first variceal bleed better than band ligation, though the per-protocol analysis found no difference."
 },
 "shah": {
  "id": "shah",
  "name": "Carvedilol or band ligation, primary prophylaxis",
  "short": "Carvedilol vs EVL 2014",
  "card": {
   "patients": "Varices needing primary prophylaxis",
   "treatment": "Carvedilol vs band ligation",
   "outcome": "First variceal bleed, about 13 months",
   "result": "No difference (too small to tell)"
  },
  "group": "bleed",
  "journal": "J Hepatol",
  "year": 2014,
  "firstAuthor": "Shah",
  "pmid": "24291366",
  "doi": "10.1016/j.jhep.2013.11.019",
  "n": 168,
  "setting": "Cirrhosis with esophageal varices needing primary prophylaxis",
  "followUp": "Mean 13.3 months (range 1–50)",
  "endpoint": "First variceal bleed",
  "better": "lower",
  "arms": [
   {
    "label": "Carvedilol",
    "rate": 6.9,
    "n": 82,
    "side": "treat"
   },
   {
    "label": "Band ligation",
    "rate": 8.5,
    "n": 86,
    "side": "control"
   }
  ],
  "km": false,
  "effect": null,
  "ratios": [],
  "bav": [
   "3.15",
   "3.19"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Esophageal varices",
    "test": "varices_present"
   },
   {
    "rule": "No previous variceal bleeding",
    "test": null
   }
  ],
  "note": "The authors state the trial was underpowered; no effect size or P value in the abstract.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "bled",
  "lesson": "Carvedilol and band ligation prevented a first bleed about equally; the trial was too small to show a difference."
 },
 "calibre": {
  "id": "calibre",
  "name": "CALIBRE",
  "short": "CALIBRE",
  "card": {
   "patients": "Medium or large varices, never bled",
   "treatment": "Carvedilol vs band ligation",
   "outcome": "First variceal bleed, 1 year",
   "result": "No difference (stopped early, too small to tell)"
  },
  "group": "bleed",
  "journal": "Aliment Pharmacol Ther",
  "year": 2025,
  "firstAuthor": "Tripathi",
  "pmid": "40241373",
  "doi": "10.1111/apt.70080",
  "n": 265,
  "setting": "Cirrhosis with medium (grade II) or large (grade III) varices that have never bled",
  "followUp": "1 year",
  "endpoint": "First variceal bleed within 1 year",
  "better": "lower",
  "arms": [
   {
    "label": "Carvedilol",
    "rate": 3.8,
    "n": 133,
    "events": 5,
    "side": "treat"
   },
   {
    "label": "Band ligation",
    "rate": 7.6,
    "n": 132,
    "events": 10,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Relative risk 0.50 (95% CI 0.17–1.41)",
  "ratios": [
   {
    "kind": "RR",
    "est": 0.5,
    "lo": 0.17,
    "hi": 1.41,
    "of": "First variceal bleed within 1 year"
   },
   {
    "kind": "HR",
    "est": 0.46,
    "lo": 0.16,
    "hi": 1.35,
    "of": "Time to first variceal bleed"
   },
   {
    "kind": "HR",
    "est": 0.58,
    "lo": 0.24,
    "hi": 1.41,
    "of": "Death within 1 year"
   },
   {
    "kind": "RR",
    "est": 0.6,
    "lo": 0.24,
    "hi": 1.5,
    "of": "New ascites"
   }
  ],
  "bav": [
   "3.15",
   "3.19"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Medium or large esophageal varices (grade II or III)",
    "test": "varices_medium_large"
   },
   {
    "rule": "No previous variceal bleeding",
    "test": null
   },
   {
    "rule": "Not already on a beta-blocker or band ligation for prophylaxis",
    "test": null,
    "minor": true
   }
  ],
  "note": "Stopped early: 265 of 2630 planned (10%). Underpowered and open label; a result that is not significant is not proof of equivalence.",
  "verified": "Full text; Tables 1, 3 and 4 verified",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "bled",
  "lesson": "Stopped at a tenth of its planned size, it could not show carvedilol better or worse than band ligation."
 },
 "cavarly": {
  "id": "cavarly",
  "name": "CAVARLY",
  "short": "CAVARLY",
  "card": {
   "patients": "Child–Pugh B or C, high-risk varices, never bled",
   "treatment": "Carvedilol plus band ligation vs band ligation vs carvedilol",
   "outcome": "First variceal bleed, 1 year",
   "result": "Fewest bleeds with both (hazard ratio 0.37 against band ligation)"
  },
  "group": "bleed",
  "journal": "Gut",
  "year": 2024,
  "firstAuthor": "Tevethia",
  "pmid": "39067870",
  "doi": "10.1136/gutjnl-2023-331181",
  "n": 330,
  "setting": "Child–Pugh B or C cirrhosis with high-risk esophageal varices that have never bled",
  "followUp": "12 months",
  "endpoint": "First variceal bleed at 12 months",
  "better": "lower",
  "arms": [
   {
    "label": "Carvedilol plus band ligation",
    "rate": 11.8,
    "n": 110,
    "events": 13,
    "side": "treat"
   },
   {
    "label": "Band ligation",
    "rate": 25.5,
    "n": 110,
    "events": 28,
    "side": "control"
   },
   {
    "label": "Carvedilol",
    "rate": 33.6,
    "n": 110,
    "events": 37,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Combination against band ligation: hazard ratio 0.37 (95% CI 0.192–0.716)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.37,
    "lo": 0.192,
    "hi": 0.716,
    "of": "First variceal bleed",
    "vs": "Combination vs EVL"
   },
   {
    "kind": "HR",
    "est": 0.31,
    "lo": 0.163,
    "hi": 0.578,
    "of": "First variceal bleed",
    "vs": "Combination vs carvedilol"
   }
  ],
  "bav": [],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Child–Pugh B or C",
    "test": null
   },
   {
    "rule": "Varices >5 mm, or smaller with red wale marks",
    "test": "varices_high_risk"
   },
   {
    "rule": "No previous variceal bleeding",
    "test": null
   },
   {
    "rule": "Age 18 to 75 years",
    "test": null,
    "minor": true
   },
   {
    "rule": "No previous band ligation, TIPS or surgical shunt",
    "test": null
   },
   {
    "rule": "No HCC or portal vein thrombosis",
    "test": null
   },
   {
    "rule": "Platelets ≥30 ×10³/µL",
    "test": "platelets_ge",
    "value": 30,
    "minor": true
   }
  ],
  "note": "Single center, open label, Child–Pugh B and C with a high HVPG: not for low-risk compensated patients.",
  "verified": "Full PDF; Table 1, Figure 2 and Table 2 verified",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "bled",
  "lesson": "In Child–Pugh B and C with high-risk varices, carvedilol plus band ligation prevented a first bleed better than either alone."
 },
 "earlytips": {
  "id": "earlytips",
  "name": "Early TIPS after variceal bleeding",
  "short": "Early TIPS 2010",
  "card": {
   "patients": "Variceal bleed at high risk: Child–Pugh C, or B still bleeding at endoscopy",
   "treatment": "TIPS within 72 hours vs drugs plus band ligation",
   "outcome": "Alive at 1 year",
   "result": "More alive at 1 year with early TIPS"
  },
  "group": "bleed",
  "journal": "N Engl J Med",
  "year": 2010,
  "firstAuthor": "García-Pagán",
  "pmid": "20573925",
  "doi": "10.1056/NEJMoa0910102",
  "n": 63,
  "setting": "Cirrhosis with acute variceal bleeding at high risk of treatment failure (Child–Pugh C, or B with active bleeding)",
  "followUp": "Median 16 months",
  "endpoint": "Alive at 1 year",
  "better": "higher",
  "arms": [
   {
    "label": "Early TIPS",
    "rate": 86,
    "n": 32,
    "side": "treat"
   },
   {
    "label": "Drugs plus EVL",
    "rate": 61,
    "n": 31,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "Free of rebleeding or failure at 1 year: 97% vs 50%",
  "ratios": [],
  "bav": [
   "5.31",
   "5.32"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Acute variceal bleeding",
    "test": "acute_bleed"
   },
   {
    "rule": "Child–Pugh C, or B with active bleeding at the first endoscopy",
    "test": null
   },
   {
    "rule": "Randomized within 24 hours of admission, after vasoactive drugs and endoscopic therapy",
    "test": null,
    "minor": true
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "Rebleeding or failure to control bleeding, the primary endpoint, in 1 of 32 against 14 of 31.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive",
  "lesson": "In high-risk patients after a variceal bleed, an early covered TIPS improved one-year survival over drugs and band ligation."
 },
 "lvtips": {
  "id": "lvtips",
  "name": "Early TIPS, covered stents",
  "short": "Early TIPS 2019",
  "card": {
   "patients": "Child–Pugh B or C with a variceal bleed",
   "treatment": "Early covered TIPS vs drugs plus band ligation",
   "outcome": "Alive without transplant, 1 year",
   "result": "More alive with early TIPS (hazard ratio 0.50)"
  },
  "group": "bleed",
  "journal": "Lancet Gastroenterol Hepatol",
  "year": 2019,
  "firstAuthor": "Lv",
  "pmid": "31153882",
  "doi": "10.1016/S2468-1253(19)30090-1",
  "n": 132,
  "setting": "Cirrhosis (Child–Pugh B or C) with acute variceal bleeding treated with vasoactive drugs and endoscopy",
  "followUp": "1 year",
  "endpoint": "Alive and not transplanted at 1 year",
  "better": "higher",
  "arms": [
   {
    "label": "Early TIPS",
    "rate": 86,
    "n": 84,
    "side": "treat"
   },
   {
    "label": "Standard care",
    "rate": 73,
    "n": 45,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "Hazard ratio 0.50 (95% CI 0.25–0.98)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.5,
    "lo": 0.25,
    "hi": 0.98,
    "of": "Death or liver transplant"
   }
  ],
  "bav": [
   "5.31",
   "5.32"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Child–Pugh B or C",
    "test": null
   },
   {
    "rule": "Acute variceal bleeding",
    "test": "acute_bleed"
   },
   {
    "rule": "Treated first with vasoactive drugs and endoscopic therapy",
    "test": null,
    "minor": true
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "Two patients assigned to TIPS for each control; 3 excluded after randomization. Wider than today's criteria for a preemptive TIPS.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive, no LT",
  "lesson": "In Child–Pugh B and C, an early covered TIPS again improved transplant-free survival, in a broader group than the first trial."
 },
 "monescillo": {
  "id": "monescillo",
  "name": "Early TIPS when the HVPG is 20 or more",
  "short": "HVPG-guided TIPS 2004",
  "card": {
   "patients": "Variceal bleed with an HVPG ≥20 mmHg",
   "treatment": "TIPS within 24 hours vs standard care",
   "outcome": "Treatment failure",
   "result": "Fewer failures with early TIPS"
  },
  "group": "bleed",
  "journal": "Hepatology",
  "year": 2004,
  "firstAuthor": "Monescillo",
  "pmid": "15382120",
  "doi": "10.1002/hep.20386",
  "n": 52,
  "setting": "Cirrhosis with acute variceal bleeding treated by sclerotherapy, HVPG ≥20 mmHg within 24 hours of admission",
  "followUp": null,
  "endpoint": "Treatment failure",
  "better": "lower",
  "arms": [
   {
    "label": "TIPS within 24 hours",
    "rate": 12,
    "n": 26,
    "side": "treat"
   },
   {
    "label": "No early TIPS",
    "rate": 50,
    "side": "control"
   }
  ],
  "km": false,
  "effect": null,
  "ratios": [],
  "bav": [
   "5.31"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Acute variceal bleeding",
    "test": "acute_bleed"
   },
   {
    "rule": "HVPG ≥20 mmHg within 24 hours of admission",
    "test": "hvpg_ge",
    "value": 20
   },
   {
    "rule": "One session of sclerotherapy at urgent endoscopy",
    "test": null,
    "minor": true
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "In-hospital and 1-year mortality on early TIPS were 11% and 31%; the abstract gives no rates for the other arm. Uncovered stents, sclerotherapy as the control.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "draft",
  "outcome": "treatment failed",
  "lesson": "In a variceal bleed with an HVPG of 20 mmHg or more, a TIPS within 24 hours lowered treatment failure and mortality."
 },
 "transfusion": {
  "id": "transfusion",
  "name": "Restrictive transfusion",
  "short": "Transfusion 2013",
  "card": {
   "patients": "Severe upper GI bleeding of any cause",
   "treatment": "Transfuse below Hb 7 vs below Hb 9 g/dL",
   "outcome": "Alive at 6 weeks",
   "result": "More alive with the lower threshold (hazard ratio for death 0.55)"
  },
  "group": "bleed",
  "journal": "N Engl J Med",
  "year": 2013,
  "firstAuthor": "Villanueva",
  "pmid": "23281973",
  "doi": "10.1056/NEJMoa1211801",
  "n": 921,
  "setting": "Severe acute upper gastrointestinal bleeding of any cause, with or without cirrhosis",
  "followUp": "6 weeks",
  "endpoint": "Alive at 6 weeks",
  "better": "higher",
  "arms": [
   {
    "label": "Restrictive (Hb 7 g/dL)",
    "rate": 95,
    "n": 461,
    "side": "treat"
   },
   {
    "label": "Liberal (Hb 9 g/dL)",
    "rate": 91,
    "n": 460,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "Hazard ratio for death 0.55 (95% CI 0.33–0.92)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.55,
    "lo": 0.33,
    "hi": 0.92,
    "of": "Death within 6 weeks"
   },
   {
    "kind": "HR",
    "est": 0.3,
    "lo": 0.11,
    "hi": 0.85,
    "of": "Death, cirrhosis Child–Pugh A or B (subgroup)"
   },
   {
    "kind": "HR",
    "est": 1.04,
    "lo": 0.45,
    "hi": 2.37,
    "of": "Death, cirrhosis Child–Pugh C (subgroup)"
   }
  ],
  "bav": [
   "5.4"
  ],
  "entry": [
   {
    "rule": "Severe acute upper GI bleeding",
    "test": "acute_bleed"
   }
  ],
  "note": "Bleeding of every cause, not only varices. In cirrhosis the hazard ratio for death was 0.30 in Child–Pugh A or B and 1.04 in C.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive",
  "lesson": "Transfusing only below a hemoglobin of 7 g/dL improved survival over a threshold of 9; in cirrhosis the gain was in Child–Pugh A and B."
 },
 "gavaprosec": {
  "id": "gavaprosec",
  "name": "GAVAPROSEC",
  "short": "GAVAPROSEC",
  "card": {
   "patients": "Fundal variceal bleed controlled with glue",
   "treatment": "Preemptive TIPS vs glue plus beta-blocker",
   "outcome": "Alive without significant rebleeding, 1 year",
   "result": "Better with preemptive TIPS (hazard ratio 0.25)"
  },
  "group": "bleed",
  "journal": "Lancet Gastroenterol Hepatol",
  "year": 2025,
  "firstAuthor": "Cervoni",
  "pmid": "40517780",
  "doi": "10.1016/S2468-1253(25)00156-6",
  "n": 105,
  "setting": "Cirrhosis with acute fundal variceal bleeding (not GOV1), controlled with glue and vasoactive drugs",
  "followUp": "1 year",
  "endpoint": "Free of death or significant rebleeding at 1 year",
  "better": "higher",
  "arms": [
   {
    "label": "Preemptive TIPS",
    "rate": 77,
    "n": 47,
    "side": "treat"
   },
   {
    "label": "Glue plus beta-blocker",
    "rate": 37,
    "n": 54,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "Hazard ratio 0.25 (95% CI 0.12–0.51)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.25,
    "lo": 0.12,
    "hi": 0.51,
    "of": "Death or clinically significant rebleeding"
   }
  ],
  "bav": [
   "5.39",
   "5.40",
   "5.41"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Fundal varices (GOV1 excluded)",
    "test": "gastric_varices"
   },
   {
    "rule": "Acute bleeding from them",
    "test": "acute_bleed"
   },
   {
    "rule": "Bleeding controlled with glue and vasoactive drugs, stable ≥12 hours",
    "test": null
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "Rescue TIPS in 20 of 54 controls. HE by 1 year 35% against 32%.",
  "verified": "Abstract verified; eligibility, baseline by arm and adverse events pending",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "event-free",
  "lesson": "After fundal variceal bleeding controlled with glue, a preemptive TIPS cut death or significant rebleeding over glue and a beta-blocker."
 },
 "covered": {
  "id": "covered",
  "name": "Covered TIPS for recurrent ascites",
  "short": "Covered TIPS 2017",
  "card": {
   "patients": "Recurrent ascites (≥2 large paracenteses in 3 weeks)",
   "treatment": "Covered TIPS vs repeated paracentesis with albumin",
   "outcome": "Alive without transplant, 1 year",
   "result": "More alive with TIPS"
  },
  "group": "ascites",
  "journal": "Gastroenterology",
  "year": 2017,
  "firstAuthor": "Bureau",
  "pmid": "27663604",
  "doi": "10.1053/j.gastro.2016.09.016",
  "n": 62,
  "setting": "Cirrhosis with recurrent ascites: ≥2 large-volume paracenteses over ≥3 weeks",
  "followUp": "1 year",
  "endpoint": "Alive and not transplanted at 1 year",
  "better": "higher",
  "arms": [
   {
    "label": "Covered TIPS",
    "rate": 93,
    "n": 29,
    "side": "treat"
   },
   {
    "label": "Large-volume paracentesis",
    "short": "LVP",
    "rate": 52,
    "n": 33,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "P = .003",
  "ratios": [],
  "bav": [
   "6.3"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "At least 2 large-volume paracenteses over at least 3 weeks",
    "test": null
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "A small, selected group with recurrent ascites, not all refractory ascites.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive, no LT",
  "lesson": "In recurrent ascites, a covered TIPS improved transplant-free survival over repeated large-volume paracentesis."
 },
 "answer": {
  "id": "answer",
  "name": "ANSWER",
  "short": "ANSWER",
  "card": {
   "patients": "Uncomplicated ascites on full-dose diuretics",
   "treatment": "Weekly albumin plus standard care vs standard care",
   "outcome": "Alive at 18 months",
   "result": "More alive with long-term albumin (hazard ratio for death 0.62)"
  },
  "group": "ascites",
  "journal": "Lancet",
  "year": 2018,
  "firstAuthor": "Caraceni",
  "pmid": "29861076",
  "doi": "10.1016/S0140-6736(18)30840-7",
  "n": 440,
  "setting": "Cirrhosis with uncomplicated ascites on an aldosterone antagonist ≥200 mg/day and furosemide ≥25 mg/day",
  "followUp": "Up to 18 months",
  "endpoint": "Alive at 18 months",
  "better": "higher",
  "arms": [
   {
    "label": "Albumin",
    "rate": 77,
    "n": 218,
    "side": "treat"
   },
   {
    "label": "Standard care",
    "rate": 66,
    "n": 213,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "Hazard ratio for death 0.62 (95% CI 0.40–0.95)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.62,
    "lo": 0.4,
    "hi": 0.95,
    "of": "Death within 18 months"
   }
  ],
  "bav": [
   "6.10"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "On diuretics",
    "test": "diuretics"
   },
   {
    "rule": "Uncomplicated ascites on an aldosterone antagonist ≥200 mg/day and furosemide ≥25 mg/day",
    "test": null
   }
  ],
  "note": "Open label. Crude deaths 38 of 218 against 46 of 213. Baveno VIII is narrower: recurrent or refractory ascites when TIPS is not an option.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive",
  "lesson": "Long-term albumin added to diuretics improved 18-month survival in uncomplicated ascites, in an open-label trial."
 },
 "attire": {
  "id": "attire",
  "name": "ATTIRE",
  "short": "ATTIRE",
  "card": {
   "patients": "In hospital with decompensated cirrhosis, albumin <3.0 g/dL",
   "treatment": "Albumin infusions to ≥3.0 g/dL vs standard care",
   "outcome": "New infection, kidney dysfunction or death, days 3 to 15",
   "result": "No difference; more fluid overload with albumin"
  },
  "group": "ascites",
  "journal": "N Engl J Med",
  "year": 2021,
  "firstAuthor": "China",
  "pmid": "33657293",
  "doi": "10.1056/NEJMoa2022166",
  "n": 777,
  "setting": "Hospitalized with decompensated cirrhosis and a serum albumin <3.0 g/dL (30 g/L)",
  "followUp": "Days 3 to 15",
  "endpoint": "New infection, renal dysfunction or death, days 3 to 15",
  "better": "lower",
  "arms": [
   {
    "label": "Albumin to ≥3.0 g/dL",
    "rate": 29.7,
    "n": 380,
    "events": 113,
    "side": "treat"
   },
   {
    "label": "Standard care",
    "rate": 30.2,
    "n": 397,
    "events": 120,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Adjusted odds ratio 0.98 (95% CI 0.71–1.33)",
  "ratios": [
   {
    "kind": "OR",
    "est": 0.98,
    "lo": 0.71,
    "hi": 1.33,
    "of": "Infection, renal dysfunction or death (adjusted)"
   },
   {
    "kind": "HR",
    "est": 1.04,
    "lo": 0.81,
    "hi": 1.35,
    "of": "Infection, renal dysfunction or death (time to event)"
   }
  ],
  "bav": [],
  "entry": [
   {
    "rule": "Decompensated cirrhosis",
    "test": "decompensated"
   },
   {
    "rule": "In hospital",
    "test": null
   },
   {
    "rule": "Serum albumin <3.0 g/dL",
    "test": "albumin_lt",
    "value": 3
   }
  ],
  "note": "No benefit, and more fluid overload with albumin: pulmonary edema or fluid overload in 23 against 8 events.",
  "verified": "NEJM Results and Table 3 verified; baseline and protocol pending",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "had an event",
  "lesson": "Raising albumin to 3.0 g/dL in hospital did not prevent infection, kidney injury or death, and caused more fluid overload."
 },
 "macht": {
  "id": "macht",
  "name": "MACHT",
  "short": "MACHT",
  "card": {
   "patients": "Cirrhosis with ascites, waiting for a liver transplant",
   "treatment": "Midodrine plus albumin every 15 days vs placebo",
   "outcome": "Kidney failure, low sodium, infection, HE or GI bleeding, and death, over 1 year",
   "result": "In complications or in death",
   "big": "No difference"
  },
  "group": "ascites",
  "journal": "J Hepatol",
  "year": 2018,
  "firstAuthor": "Solà",
  "pmid": "30138685",
  "doi": "10.1016/j.jhep.2018.08.006",
  "n": 196,
  "setting": "Cirrhosis with ascites, listed for liver transplant",
  "followUp": "Up to 1 year, or until transplant or removal from the list",
  "endpoint": "Renal failure, hyponatremia, infection, HE or GI bleeding",
  "better": "lower",
  "arms": [],
  "km": false,
  "effect": "No difference (P = 0.402)",
  "ratios": [],
  "bav": [
   "6.10"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "Listed for liver transplant",
    "test": null
   }
  ],
  "note": "Midodrine 15 to 30 mg/day plus albumin 40 g every 15 days against placebo. No difference in 1-year mortality (P = 0.527). The abstract gives no result per arm.",
  "verified": "Abstract verified; Table 1 and protocol pending",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "no difference",
  "lesson": "Midodrine with albumin did not reduce complications or death in patients waiting for a transplant."
 },
 "confirm": {
  "id": "confirm",
  "name": "CONFIRM",
  "short": "CONFIRM",
  "card": {
   "patients": "Type 1 HRS (now HRS-AKI)",
   "treatment": "Terlipressin vs placebo, albumin in both",
   "outcome": "HRS reversal",
   "result": "More reversal with terlipressin; more respiratory deaths"
  },
  "group": "kidney",
  "journal": "N Engl J Med",
  "year": 2021,
  "firstAuthor": "Wong",
  "pmid": "33657294",
  "doi": "10.1056/NEJMoa2008290",
  "n": 300,
  "setting": "Adults with type 1 HRS (now HRS-AKI); albumin recommended in both arms",
  "followUp": "Up to 14 days of treatment, deaths to day 90",
  "endpoint": "Verified HRS reversal",
  "better": "higher",
  "arms": [
   {
    "label": "Terlipressin",
    "rate": 32,
    "n": 199,
    "events": 63,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 17,
    "n": 101,
    "events": 17,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "P = 0.006",
  "ratios": [],
  "bav": [
   "6.18"
  ],
  "entry": [
   {
    "rule": "Type 1 HRS (now HRS-AKI)",
    "test": null
   }
  ],
  "note": "Death from respiratory disorders by day 90 in 22 of 199 (11%) against 2 of 101 (2%). More reversal did not establish a survival benefit.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "HRS reversed",
  "lesson": "Terlipressin reversed hepatorenal syndrome more often than placebo, with more deaths from respiratory failure."
 },
 "fernandez2007": {
  "id": "fernandez2007",
  "name": "Norfloxacin as primary SBP prophylaxis",
  "short": "SBP prophylaxis 2007",
  "card": {
   "patients": "Advanced cirrhosis, ascitic protein <1.5 g/dL",
   "treatment": "Norfloxacin vs placebo",
   "outcome": "Alive at 3 months",
   "result": "More alive with norfloxacin"
  },
  "group": "infection",
  "journal": "Gastroenterology",
  "year": 2007,
  "firstAuthor": "Fernández",
  "pmid": "17854593",
  "doi": "10.1053/j.gastro.2007.06.065",
  "n": 68,
  "setting": "Advanced cirrhosis, ascitic protein <1.5 g/dL, and Child–Pugh ≥9 with bilirubin ≥3 mg/dL or renal dysfunction",
  "followUp": "1 year",
  "endpoint": "Alive at 3 months",
  "better": "higher",
  "arms": [
   {
    "label": "Norfloxacin",
    "rate": 94,
    "n": 35,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 62,
    "n": 33,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "P = 0.003",
  "ratios": [],
  "bav": [
   "4.12"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "Ascitic fluid protein <1.5 g/dL",
    "test": "ascitic_protein_lt",
    "value": 1.5
   },
   {
    "rule": "Child–Pugh ≥9 with bilirubin ≥3 mg/dL, or creatinine ≥1.2 mg/dL, BUN ≥25 mg/dL or sodium ≤130 mEq/L",
    "test": null
   }
  ],
  "note": "1-year survival 60% against 48% (P = 0.05). Baveno VIII now advises against long-term primary antibiotic prophylaxis after a first decompensation to prevent further decompensation.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "alive",
  "lesson": "In advanced cirrhosis with low ascitic protein, primary norfloxacin prophylaxis improved 3-month survival."
 },
 "gines": {
  "id": "gines",
  "name": "Norfloxacin after SBP",
  "short": "SBP recurrence 1990",
  "card": {
   "patients": "After a first SBP",
   "treatment": "Norfloxacin vs placebo",
   "outcome": "SBP again, about 6 months",
   "result": "Less recurrence with norfloxacin"
  },
  "group": "infection",
  "journal": "Hepatology",
  "year": 1990,
  "firstAuthor": "Ginès",
  "pmid": "2210673",
  "doi": "10.1002/hep.1840120416",
  "n": 80,
  "setting": "Cirrhosis, recovered from an episode of SBP",
  "followUp": "Mean 6.4 months (range 1–19)",
  "endpoint": "SBP recurrence",
  "better": "lower",
  "arms": [
   {
    "label": "Norfloxacin",
    "rate": 12.5,
    "n": 40,
    "events": 5,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 35,
    "n": 40,
    "events": 14,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "P = 0.014",
  "ratios": [],
  "bav": [
   "6.21"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "Recovered from an earlier SBP episode",
    "test": null
   }
  ],
  "note": "Norfloxacin 400 mg daily. 1-year probability of recurrence 20% against 68%. Resistance patterns may differ from 1990.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "SBP again",
  "lesson": "After a first SBP, daily norfloxacin cut its recurrence."
 },
 "fernandez2006": {
  "id": "fernandez2006",
  "name": "Ceftriaxone or norfloxacin in GI bleeding",
  "short": "Ceftriaxone 2006",
  "card": {
   "patients": "Advanced cirrhosis with GI bleeding",
   "treatment": "IV ceftriaxone vs oral norfloxacin",
   "outcome": "Infection by day 10",
   "result": "Fewer infections with ceftriaxone"
  },
  "group": "infection",
  "journal": "Gastroenterology",
  "year": 2006,
  "firstAuthor": "Fernández",
  "pmid": "17030175",
  "doi": "10.1053/j.gastro.2006.07.010",
  "n": 111,
  "setting": "Advanced cirrhosis with GI bleeding and ≥2 of ascites, severe malnutrition, encephalopathy or bilirubin >3 mg/dL",
  "followUp": "10 days",
  "endpoint": "Proved or possible infection by day 10",
  "better": "lower",
  "arms": [
   {
    "label": "IV ceftriaxone",
    "rate": 11,
    "n": 54,
    "side": "treat"
   },
   {
    "label": "Oral norfloxacin",
    "rate": 33,
    "n": 57,
    "side": "control"
   }
  ],
  "km": true,
  "effect": "P = 0.003",
  "ratios": [],
  "bav": [
   "5.10",
   "5.11"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Acute GI bleeding",
    "test": "acute_bleed"
   },
   {
    "rule": "At least 2 of ascites, severe malnutrition, encephalopathy or bilirubin >3 mg/dL",
    "test": null
   }
  ],
  "note": "Ceftriaxone 1 g/day IV against norfloxacin 400 mg twice daily, both for 7 days. Of 7 gram-negative organisms on norfloxacin, 6 were quinolone-resistant.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "infected",
  "lesson": "In advanced cirrhosis with GI bleeding, IV ceftriaxone prevented infection better than oral norfloxacin."
 },
 "sort": {
  "id": "sort",
  "name": "Albumin with antibiotics for SBP",
  "short": "Albumin in SBP 1999",
  "card": {
   "patients": "SBP, all on cefotaxime",
   "treatment": "Albumin plus cefotaxime vs cefotaxime alone",
   "outcome": "Kidney injury that did not reverse",
   "result": "Less kidney injury and fewer deaths with albumin"
  },
  "group": "infection",
  "journal": "N Engl J Med",
  "year": 1999,
  "firstAuthor": "Sort",
  "pmid": "10432325",
  "doi": "10.1056/NEJM199908053410603",
  "n": 126,
  "setting": "Cirrhosis with spontaneous bacterial peritonitis, all treated with cefotaxime",
  "followUp": "Hospital stay and 3 months",
  "endpoint": "Renal impairment that did not reverse, in hospital",
  "better": "lower",
  "arms": [
   {
    "label": "Cefotaxime plus albumin",
    "rate": 10,
    "n": 63,
    "events": 6,
    "side": "treat"
   },
   {
    "label": "Cefotaxime alone",
    "rate": 33,
    "n": 63,
    "events": 21,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "P = 0.002",
  "ratios": [],
  "bav": [],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Ascites",
    "test": "ascites"
   },
   {
    "rule": "Spontaneous bacterial peritonitis",
    "test": null
   }
  ],
  "note": "Albumin 1.5 g/kg at diagnosis and 1.0 g/kg on day 3. Deaths in hospital 6 of 63 against 18 of 63.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "kidney failure",
  "lesson": "Albumin given with antibiotics for SBP prevented kidney failure and lowered deaths in hospital."
 },
 "rifaximin": {
  "id": "rifaximin",
  "name": "Rifaximin before TIPS",
  "short": "Rifaximin before TIPS",
  "card": {
   "patients": "Elective TIPS planned",
   "treatment": "Rifaximin vs placebo, from 2 weeks before",
   "outcome": "Overt HE, 6 months after the TIPS",
   "result": "Less overt HE with rifaximin (odds ratio 0.48)"
  },
  "group": "he",
  "journal": "Ann Intern Med",
  "year": 2021,
  "firstAuthor": "Bureau",
  "pmid": "33524293",
  "doi": "10.7326/M20-0202",
  "n": 197,
  "setting": "Cirrhosis, undergoing elective TIPS for intractable ascites or to prevent variceal rebleeding",
  "followUp": "168 days after the TIPS",
  "endpoint": "Overt hepatic encephalopathy",
  "better": "lower",
  "arms": [
   {
    "label": "Rifaximin",
    "rate": 34,
    "n": 93,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 53,
    "n": 93,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Odds ratio 0.48 (95% CI 0.27–0.87)",
  "ratios": [
   {
    "kind": "OR",
    "est": 0.48,
    "lo": 0.27,
    "hi": 0.87,
    "of": "Overt HE within 168 days"
   }
  ],
  "bav": [
   "6.16"
  ],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Elective TIPS planned, for intractable ascites or to prevent variceal rebleeding",
    "test": null
   },
   {
    "rule": "No TIPS in place",
    "test": "no_tips"
   }
  ],
  "note": "Rifaximin 600 mg twice daily, started 14 days before TIPS and continued 168 days after.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "overt HE",
  "lesson": "Rifaximin started two weeks before an elective TIPS lowered overt HE after it."
 },
 "bass": {
  "id": "bass",
  "name": "Rifaximin to prevent recurrent HE",
  "short": "Rifaximin for HE 2010",
  "card": {
   "patients": "After recurrent overt HE, now in remission",
   "treatment": "Rifaximin vs placebo (most also on lactulose)",
   "outcome": "Overt HE again, 6 months",
   "result": "Less HE with rifaximin (hazard ratio 0.42)"
  },
  "group": "he",
  "journal": "N Engl J Med",
  "year": 2010,
  "firstAuthor": "Bass",
  "pmid": "20335583",
  "doi": "10.1056/NEJMoa0907893",
  "n": 299,
  "setting": "Chronic liver disease in remission after recurrent overt hepatic encephalopathy",
  "followUp": "6 months",
  "endpoint": "Breakthrough overt hepatic encephalopathy",
  "better": "lower",
  "arms": [
   {
    "label": "Rifaximin",
    "rate": 22.1,
    "n": 140,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 45.9,
    "n": 159,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "Hazard ratio 0.42 (95% CI 0.28–0.64)",
  "ratios": [
   {
    "kind": "HR",
    "est": 0.42,
    "lo": 0.28,
    "hi": 0.64,
    "of": "Breakthrough overt HE"
   },
   {
    "kind": "HR",
    "est": 0.5,
    "lo": 0.29,
    "hi": 0.87,
    "of": "Hospitalization for HE"
   }
  ],
  "bav": [],
  "entry": [
   {
    "rule": "Chronic liver disease",
    "test": null
   },
   {
    "rule": "In remission after recurrent overt HE",
    "test": null
   }
  ],
  "note": "Rifaximin 550 mg twice daily; more than 90% also took lactulose.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "overt HE",
  "lesson": "Rifaximin, mostly on top of lactulose, halved breakthrough HE in patients in remission."
 },
 "sharma": {
  "id": "sharma",
  "name": "Lactulose to prevent recurrent HE",
  "short": "Lactulose for HE 2009",
  "card": {
   "patients": "After a first overt HE",
   "treatment": "Lactulose vs placebo",
   "outcome": "Overt HE again, about 14 months",
   "result": "Less HE with lactulose"
  },
  "group": "he",
  "journal": "Gastroenterology",
  "year": 2009,
  "firstAuthor": "Sharma",
  "pmid": "19501587",
  "doi": "10.1053/j.gastro.2009.05.056",
  "n": 140,
  "setting": "Cirrhosis, after recovery from overt hepatic encephalopathy",
  "followUp": "Median 14 months (range 1–20)",
  "endpoint": "Recurrent overt hepatic encephalopathy",
  "better": "lower",
  "arms": [
   {
    "label": "Lactulose",
    "rate": 19.6,
    "n": 61,
    "events": 12,
    "side": "treat"
   },
   {
    "label": "Placebo",
    "rate": 46.8,
    "n": 64,
    "events": 30,
    "side": "control"
   }
  ],
  "km": false,
  "effect": "P = 0.001",
  "ratios": [],
  "bav": [],
  "entry": [
   {
    "rule": "Cirrhosis",
    "test": "cirrhosis"
   },
   {
    "rule": "Recovered from overt HE",
    "test": null
   }
  ],
  "note": "Open label; 125 of the 140 enrolled were analyzed.",
  "verified": "Abstract verified; eligibility and baseline incomplete",
  "status": "checked",
  "lessonStatus": "approved",
  "outcome": "overt HE again",
  "lesson": "Lactulose after recovery from overt HE lowered its recurrence."
 }
};
export const BAVENO_VIII: Record<string, string> = {
 "3.15": "NSBBs, particularly carvedilol, are recommended in compensated cirrhosis with CSPH to prevent decompensation and improve survival.",
 "3.16": "Without CSPH, NSBBs should not be used to prevent decompensation or death.",
 "3.19": "When NSBBs are contraindicated or not tolerated and large varices are found, band ligation is recommended to prevent a first bleed.",
 "4.12": "After a first decompensation, long-term primary antibiotic prophylaxis is not recommended to prevent further decompensation.",
 "5.4": "Transfuse red cells restrictively, to a hemoglobin of 7 to 8 g/dL, individualized to the patient.",
 "5.10": "Preventive antibiotics are recommended at presentation with acute variceal bleeding.",
 "5.11": "Third-generation cephalosporins are generally preferred, with local resistance in mind.",
 "5.31": "Preemptive covered TIPS within 72 h (ideally under 24 h) for Child–Pugh C 10–13, Child–Pugh B over 7 with active bleeding at endoscopy, or HVPG ≥20 mmHg at the bleed.",
 "5.32": "Past the 72-hour window, a TIPS within 2 weeks (Child–Pugh C 10–13) or 1 week (B over 7 with active bleeding) may still help.",
 "5.39": "Bleeding from GOV2 or IGV1 is high risk: stop the bleeding first, then treat definitively, with as short a gap as possible.",
 "5.40": "Glue injection or EUS-guided therapy can stop bleeding from GOV2 or IGV1.",
 "5.41": "TIPS, with or without embolization, as soon as possible is the preferred definitive treatment for GOV2 or IGV1 bleeding.",
 "6.3": "Patients with recurrent or refractory ascites should be considered for TIPS.",
 "6.10": "In recurrent or refractory ascites without the option of TIPS, long-term albumin may be considered.",
 "6.16": "Rifaximin should be considered to prevent HE in candidates for elective TIPS.",
 "6.18": "In HRS-AKI, terlipressin with albumin should be considered.",
 "6.21": "After SBP, antibiotic prophylaxis should be considered to prevent its recurrence."
};
