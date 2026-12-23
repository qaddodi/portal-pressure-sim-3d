// The deck "treatment" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';
import { limitLine } from '../../../clinical/model-limits.ts';

// The flow and pressure plane's axes, shared by the "Compared" slides below (the busy one with every treatment, and the one-treatment steps).
const FLOW_AXES = {
 "x": { "key": "pvFlow", "min": 0, "max": 1.6, "ticks": [0, 0.4, 0.8, 1.2, 1.6], "name": "Portal flow, L/min", "short": "Flow, L/min", "abbr": "Flow" },
 "y": { "key": "ppg", "min": 0, "max": 18, "ticks": [0, 6, 12, 18], "name": "PPG (PV − IVC), mmHg", "short": "PPG, mmHg", "abbr": "PPG" },
};

// The treatments as the "Compared" slides name them: the slide each one's state comes from, its name and its short name on the plane.
const TREATMENTS = [['prop', 'Propranolol', 'Prop.'], ['carv', 'Carvedilol', 'Carv.'], ['terli', 'Terlipressin', 'Terli.'], ['oct', 'Octreotide', 'Oct.'], ['vs', 'TIPS', '']] as const;
type Treat = (typeof TREATMENTS)[number][0];
const treatment = (id: Treat) => TREATMENTS.find((t) => t[0] === id)!;
/** A treatment's row on a summary: the patient before treatment (the ring) and on it (the dot). */
const ringAndDot = (id: Treat) => { const [, name, short] = treatment(id); return { id, from: 'target', name, ...(short ? { short } : {}) }; };

// The "Compared" slides: the plane with every treatment (below, in the deck), the ladders and the ranking.
// The one-treatment replays of the plane (7 Dec pick) became the plane's own notes (11 Dec, deck review).
const FIRST_MINUTES = 'Terlipressin and octreotide are the model\'s peak and first-minutes effects, not their effect over hours.';
const MODEL_ONLY = 'The numbers are the model\'s for this one patient, not trial results.';
const COMPARED_SLIDES: CopiedDeck['slides'] = [
 {
  id: 'lad', cam: 'fit', visual: 'ladders',
  of: [{ id: 'target', name: 'No treatment', kicker: 'Baseline' }, ...TREATMENTS.map(([id, name]) => ({ id, name, kicker: id === 'vs' ? 'Shunt' : 'Treatment' }))],
  kicker: 'Compared', title: 'Where does the pressure fall in each ladder?',
  line: 'Each ladder is one treatment, from the gut to the right atrium. The red blocks mark where the pressure falls. '
    + 'The drugs lower the gut side by a few mmHg; only the TIPS changes how far it falls across the liver.',
  caveat: FIRST_MINUTES,
  notes: 'Read each ladder against the first: the red block is the fall across the sinusoids, and it is the largest drop in every one. '
    + 'The drugs leave that block close to where it was and shift the whole ladder down on the gut side. '
    + 'A TIPS opens a channel from the portal vein to a hepatic vein, so the portal vein pressure falls toward the hepatic vein pressure and the block shortens. '
    + `${MODEL_ONLY} Terlipressin's size is a fitted peak effect and octreotide's is its first minutes: see the slide before.`,
  ask: [
   'Where does the pressure fall in every ladder, and what does a TIPS change?',
   'Across the liver, in every ladder. The drugs lower the gut side; a TIPS shortens the fall across the liver by bypassing it.',
  ],
 },
 {
  id: 'ranked', cam: 'liver', visual: 'ranked', of: TREATMENTS.map(([id]) => ringAndDot(id)),
  kicker: 'Compared', title: 'How far each treatment lowers the pressure',
  line: 'The ring is the patient before treatment, the dot on treatment. A TIPS lowers the gradient most; each drug lowers it by a fifth or less.',
  caveat: 'Terlipressin is a fitted peak value; octreotide\'s fall is gone within a quarter of an hour.',
  notes: 'One row for each treatment given alone to the same decompensated patient, best at the top: the ring is the gradient before treatment '
    + '(the PPG, or the PSG once a stent is in) and the dot on treatment, on a scale that starts at zero. '
    + `A TIPS lowers the gradient by more than half; each drug lowers it by about a fifth or less. ${MODEL_ONLY} `
    + 'Terlipressin\'s fall is fitted to small studies and a larger cohort measured less; octreotide\'s fall is its first minutes only.',
  ask: ['Which treatment lowers the gradient most, and which drug comes next?',
    'A TIPS lowers it most. Of the drugs, the model has carvedilol lowering it furthest, and trials find it lowers the HVPG at least as much as propranolol.'],
 },
];

const TREATMENT_DATA: CopiedDeck = {
 "id": "treatment",
 "level": "advanced",
 "title": "Lowering portal pressure",
 "minutes": 15,
 "sections": [
  [
   "The patient",
   [
    "Lowering portal pressure"
   ]
  ],
  [
   "Beta-blockers",
   [
    "Nonselective beta-blocker"
   ]
  ],
  [
   "Bleeding and HRS-AKI",
   [
    "Octreotide",
    "Terlipressin"
   ]
  ],
  [
   "Compared",
   [
    "Compared"
   ]
  ],
  [
   "Before the sinusoids",
   [
    "Schistosomiasis"
   ]
  ]
 ],
 "summary": "Propranolol, carvedilol, octreotide, terlipressin and TIPS in one patient with decompensated cirrhosis, the HVPG fall with each, and a patient with schistosomiasis whose resistance is presinusoidal, where carvedilol adds little.",
 "objectives": [
  "Explain how each drug lowers portal pressure: inflow, resistance or both",
  "Explain why carvedilol beats propranolol only where the resistance is sinusoidal",
  "Judge a drug by the fall in the HVPG, and know when the HVPG misleads"
 ],
 "checks": [
  [
   "Why does carvedilol lower the HVPG more than propranolol?",
   "It also blocks α1 receptors, so it lowers both intrahepatic resistance and portal inflow."
  ],
  [
   "In another patient on propranolol the heart rate falls from 80 to 58 bpm, but the HVPG only from 18 to 17.5 mmHg. Has the portal pressure responded?",
   "No. The heart rate shows the β1 blockade, not the portal response; a response needs {fact:nsbb.response}, and this is a fall of about 3%."
  ],
  [
   "Why does the α1 effect of carvedilol add little in schistosomiasis?",
   "The resistance is periportal fibrosis of the portal venules, upstream of the sinusoids where its α1 effect acts."
  ],
  [
   "On carvedilol the HVPG barely changes in schistosomiasis, yet the portal pressure falls. Which reading shows the response?",
   "The portal pressure. The HVPG reflects sinusoidal pressure, which is normal here, so it misses a fall in portal pressure that is about as large as on propranolol."
  ]
 ],
 "slides": [
  {
   "id": "target",
   "preset": "cirr-decomp",
   "cam": "route",
   "labels": [
    "CONF",
    "SIN_R",
    "RHV",
    "RA"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "hvpg"
   ],
   "tiles": [
    "varix"
   ],
   "kicker": "Lowering portal pressure",
   "site": "sin",
   "title": "A patient with decompensated cirrhosis",
   "vignette": "A 58-year-old woman with MASH cirrhosis has ascites controlled on spironolactone and furosemide. A surveillance EGD shows large esophageal varices. She has never bled.",
   "line": "In this case the HVPG is {hvpg}, with large varices and ascites. Treatment lowers portal inflow or intrahepatic resistance, or bypasses the liver.",
   "notes": "Portal pressure = flow × resistance. The hepatic venous pressure gradient (HVPG), the wedged minus the free hepatic venous pressure, reflects the "
     + "sinusoidal part of that pressure. Nonselective beta-blockers (NSBBs) and the vasoactive drugs used in variceal bleeding reduce portal inflow; "
     + "carvedilol also lowers intrahepatic resistance; TIPS bypasses it. Endoscopic variceal ligation (EVL) treats the varix, not the pressure. Treating the "
     + "cause (alcohol abstinence, antiviral therapy) lowers the resistance over months to years. On an NSBB, {fact:nsbb.response} "
     + "counts as a response before any bleed, a criterion Baveno VIII carries forward from earlier consensus. After a bleed the fall has to reach {fact:nsbb.response.secondary} (Feu 1995).",
   "ask": [
    "Name a treatment that reduces portal inflow and one that lowers intrahepatic resistance.",
    "Inflow: propranolol, octreotide, terlipressin. Resistance: carvedilol, treating the cause; TIPS bypasses it."
   ]
  },
  {
   "id": "prop",
   "lens": "flow",
   "params": {
    "drugs": {
     "propranolol": true,
     "carvedilol": false
    }
   },
   "cam": [
    380,
    110,
    930,
    710
   ],
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "trial",
    "pressure": true
   },
   "data": "tiles",
   "key": [
    "hvpgFall"
   ],
   "tiles": ["pvFlow"],
   "delta": "target",
   "hvpgResp": "target",
   "whatIf": {
    "label": "Response to the drug",
    "param": "nsbbGain",
    "min": 0,
    "max": 2,
    "step": 0.1,
    "ends": [
     "Non-responder",
     "Strong responder"
    ]
   },
   "kicker": "Nonselective beta-blocker",
   "site": "sin",
   "title": "Propranolol at a starting dose",
   "line": "At a starting dose, β1 blockade lowers cardiac output and β2 blockade leaves splanchnic α-adrenergic vasoconstriction unopposed. Portal inflow falls to {pvFlow}, the HVPG from {hvpg@target} to {hvpg}. For this patient a response is {fact:nsbb.response}.",
   "notes": "Propranolol (or nadolol) is titrated to a resting heart rate of 55 to 60 bpm, keeping systolic blood pressure {fact:pressure.gt-90-mmhg}. It prevents a first variceal "
     + "bleed from large varices and, with EVL, rebleeding. About a third to a half of patients achieve a protective HVPG fall. In refractory ascites with "
     + "hypotension or hepatorenal syndrome with acute kidney injury (HRS-AKI), the dose is reduced or stopped. This is a starting dose: the heart rate falls "
     + "to about 73 bpm, and the lower portal flow narrows the mesenteric and portal veins. The percent fall is measured from the untreated patient; because "
     + "she has never bled, the response rule is the one that applies before a bleed.",
   "ask": [
    "How is propranolol titrated?",
    "To a resting heart rate of 55 to 60 bpm, keeping systolic blood pressure {fact:pressure.gt-90-mmhg}."
   ]
  },
  {
   "id": "carv",
   "question": "How does carvedilol lower portal pressure?",
   "lens": "since",
   "since": "prop",
   "sinceLabel": "propranolol",
   "params": {
    "drugs": {
     "propranolol": false,
     "carvedilol": true
    }
   },
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "trial",
    "pressure": true
   },
   "data": "tiles",
   "key": [
    "hvpgFall"
   ],
   "tiles": ["map"],
   "delta": "target",
   "hvpgResp": "target",
   "whatIf": {
    "label": "Response to the drug",
    "param": "nsbbGain",
    "min": 0,
    "max": 2,
    "step": 0.1,
    "ends": [
     "Non-responder",
     "Strong responder"
    ]
   },
   "cite": "Baveno VIII 3.15",
   "kicker": "Nonselective beta-blocker",
   "site": "sin",
   "title": "Carvedilol on the same patient",
   "line": "Carvedilol’s α1 blockade is thought to lower sinusoidal tone: the HVPG falls further, from {hvpg@target} to {hvpg}, and the blood pressure to {map}. Reduce or stop it if systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, or with HRS-AKI. A response is {fact:nsbb.response}.",
   "notes": "Carvedilol {fact:carvedilol.dose-6p25-to-12p5-mgday}. Its α1 blockade relaxes activated, contractile hepatic stellate cells and lowers intrahepatic resistance, so it lowers "
     + "the HVPG more than propranolol and achieves a protective fall in about half of propranolol nonresponders. Baveno VIII recommends a nonselective "
     + "beta-blocker, preferably carvedilol, in compensated cirrhosis with clinically significant portal hypertension, to prevent decompensation. In PREDESCI "
     + "(Villanueva, Lancet 2019), 201 patients with compensated cirrhosis and clinically significant portal hypertension (CSPH) took a beta-blocker "
     + "(propranolol, or carvedilol according to their HVPG response to propranolol) or placebo; decompensation or death occurred in 16% versus 27% (hazard ratio 0.51), "
     + "mostly because fewer patients developed ascites. Monitor blood pressure, especially with ascites. Portal inflow falls as well, as with propranolol, so "
     + "carvedilol acts on both inflow and intrahepatic resistance. When comparing the two drugs in this patient, look at the change in arterial pressure and "
     + "at the change in HVPG, because α1 blockade also lowers blood pressure.",
   "ask": [
    "Why does carvedilol lower HVPG more than propranolol?",
    "Its α1 blockade also lowers intrahepatic vascular resistance."
   ]
  },
  {
   "id": "carv-sin",
   "lens": "flow",
   "cam": "lobule:sinusoid",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "tool": {
    "kind": "trial",
    "pressure": true
   },
   "data": "tiles",
   "key": [
    "hvpgFall"
   ],
   "tiles": [],
   "delta": "target",
   "hvpgResp": "target",
   "compare": [
    {
     "label": "Propranolol",
     "params": {
      "drugs": {
       "propranolol": true,
       "carvedilol": false
      }
     },
     "line": "Propranolol has no α1 blockade, so the HVPG falls less. A response is {fact:nsbb.response}."
    },
    {
     "label": "Carvedilol",
     "own": true,
     "params": {
      "drugs": {
       "propranolol": false,
       "carvedilol": true
      }
     }
    }
   ],
   "kicker": "Nonselective beta-blocker",
   "site": "sin",
   "title": "Carvedilol and propranolol in the sinusoid",
   "line": "Carvedilol’s α1 blockade may also relax sinusoidal stellate cells, so the HVPG falls further. A response is {fact:nsbb.response}.",
   "notes": "In trials carvedilol lowers the HVPG by about 2 mmHg more than propranolol. In this patient the difference between the two widens as the sinusoidal "
     + "resistance grows, from under {fact:pressure.under-1-mmhg} in mild cirrhosis to about 2 mmHg in advanced disease. Baveno VIII prefers carvedilol in compensated cirrhosis "
     + "with clinically significant portal hypertension, to prevent decompensation, and it remains a choice with ascites and varices. Whenever systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, "
     + "or HRS-AKI develops, reduce the dose or stop the drug, and restart it once these resolve. Sources: Baveno VIII 3.15, 4.6.",
   "ask": [
    "Why does carvedilol lower the HVPG more than propranolol in cirrhosis?",
    "Unlike propranolol, it lowers sinusoidal resistance, which is most of the resistance in cirrhosis."
   ]
  },
  {
   "id": "oct",
   "lens": "flow",
   "params": {
    "drugs": {
     "carvedilol": false,
     "octreotide": true
    }
   },
   "cam": "portal",
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "pv"
   ],
   "tiles": [
    "pvFlow"
   ],
   "delta": "target",
   "kicker": "Octreotide",
   "site": "sin",
   "title": "Octreotide in an acute bleed",
   "line": "In acute variceal bleeding, octreotide, a somatostatin analog, blocks vasodilator peptides, so splanchnic inflow falls to {pvFlow}. Its effect on portal pressure is modest, partly transient.",
   "notes": "Octreotide is started as soon as variceal bleeding is suspected (a {fact:octreotide.dose-50-ug} bolus, then 25 to 50 µg/h) and is continued for {fact:bleed.vasoactive.days}. The full management "
     + "sequence is in the {talk:variceal-bleed} talk. Terlipressin and somatostatin are alternatives. Octreotide's fall in portal pressure is shorter-lived "
     + "than terlipressin's; the model holds each drug's effect and draws this "
     + "as a smaller fall (splanchnic resistance × 1.35 against × 1.9), in line with HVPG studies of somatostatin analogs (Escorsell 2001, Baik 2005). "
     + "The lower flow narrows the portal vein.",
   "ask": [
    "How does octreotide lower the portal pressure, and why is the effect modest?",
    "It reduces splanchnic inflow; the effect is modest and partly transient."
   ]
  },
  {
   "id": "terli",
   "lens": "flow",
   "params": {
    "drugs": {
     "octreotide": false,
     "terlipressin": true
    }
   },
   "cam": "portal",
   "labels": [
    "SMV",
    "CONF"
   ],
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "map"
   ],
   "tiles": [
    "map",
    "rpp",
    "pvFlow"
   ],
   "delta": "target",
   "compare": [
    {
     "label": "Octreotide",
     "params": {
      "drugs": {
       "octreotide": true,
       "terlipressin": false
      }
     }
    },
    {
     "label": "Terlipressin",
     "own": true,
     "params": {
      "drugs": {
       "octreotide": false,
       "terlipressin": true
      }
     }
    }
   ],
   "kicker": "Terlipressin",
   "site": "sin",
   "title": "Terlipressin in HRS-AKI and variceal bleeding",
   "line": "Terlipressin, a vasopressin analog, constricts the splanchnic arterioles, so portal inflow falls to {pvFlow}. In HRS-AKI it is given with albumin, and the abdominal perfusion pressure (APP) rises to {rpp}. In an acute variceal bleed, terlipressin is given for the bleed itself, and albumin is not part of that regimen.",
   "notes": "Terlipressin is a first-line vasoactive drug for acute variceal bleeding ({fact:terlipressin.dose-2-mg} IV {fact:terlipressin.every-4-to-6-hours} for the first "
     + "{fact:interval.range-24-to-48-hours}, then {fact:drug.dose-1-mg} {fact:interval.every-4-to-6-hours}), and it lowers the portal pressure more than octreotide. In the US it is labeled only "
     + "for hepatorenal syndrome, so octreotide is the usual drug for a bleed there. In hepatorenal syndrome with acute kidney injury (HRS-AKI) it is given with albumin: Baveno VIII advises "
     + "terlipressin and albumin for HRS-AKI, and terlipressin preferably as a continuous infusion, starting at {fact:terlipressin.dose-2-to-3-mg} in 24 hours, because it causes fewer adverse "
     + "events than boluses. The US label gives boluses of {fact:terlipressin.label.dose} {fact:terlipressin.label.every}, for at most {fact:terlipressin.label.max}. It is avoided with hypoxia "
     + "or volume overload, because of the risk of respiratory failure; ischemia is another risk, and serum sodium is monitored for hyponatremia. Norepinephrine is the alternative where "
     + "terlipressin is unavailable or not tolerated. The abdominal perfusion pressure (APP) is the MAP minus the intra-abdominal pressure (APP = MAP − IAP), a pressure with no normal range; it "
     + "is not a measure of renal function. The lower portal inflow narrows the mesenteric and portal veins. Sources: Baveno VIII 5.9, 6.18, 6.19, 6.20; AASLD 2024.",
   "caveat": limitLine('terli-days'),
   "ask": [
    "What is given with terlipressin for HRS-AKI?",
    "Albumin."
   ]
  },
  {
   "id": "vs",
   "params": {
    "tips": {
     "on": true
    },
    "drugs": {
     "propranolol": false,
     "carvedilol": false,
     "octreotide": false,
     "terlipressin": false
    }
   },
   "cam": "liver",
   "tool": {
    "kind": "profile"
   },
   "data": "tiles",
   "key": [
    "ppg"
   ],
   "tiles": [
    "liver"
   ],
   "delta": "target",
   "kicker": "Compared",
   "site": "sin",
   "title": "TIPS versus drug therapy",
   "line": "Drugs lower the gradient by a few mmHg. A TIPS lowers the gradient, read across the stent as the portosystemic gradient (PSG), to {ppg}, but diverts portal blood away from the liver.",
   "notes": "The same patient with a TIPS; each drug alone is taught on the slides before. In the model propranolol lowers the HVPG from {hvpg@target} to {hvpg@prop} and carvedilol to {hvpg@carv}, close to what they do in patients. The {talk:tips-complete} and {talk:tips-doppler} talks cover the stent, its flow and its cost.",
   "ask": [
    "Why does TIPS lower the gradient so much more than any drug?",
    "The drugs reduce portal inflow or vascular tone; TIPS creates a low-resistance channel that bypasses the sinusoids."
   ]
  },
  {
   "id": "flowres",
   "cam": "liver",
   "visual": "plane",
   "plane": { "base": "flow-ppg", ...FLOW_AXES, "iso": { "rays": [5, 10, 20, 30, 40] } },
   "of": [
    {
     "id": "target",
     "name": "No treatment",
     "short": "Before"
    },
    {
     "id": "prop",
     "from": "target",
     "name": "Propranolol",
     "short": "Prop."
    },
    {
     "id": "carv",
     "from": "target",
     "name": "Carvedilol",
     "short": "Carv."
    },
    {
     "id": "oct",
     "from": "target",
     "name": "Octreotide",
     "short": "Oct."
    },
    {
     "id": "terli",
     "from": "target",
     "name": "Terlipressin",
     "short": "Terli."
    },
    {
     "id": "vs",
     "from": "target",
     "name": "TIPS"
    }
   ],
   "kicker": "Compared",
   "caveat": FIRST_MINUTES,
   "title": "Where does each treatment move the patient?",
   "line": "Each ring is the patient before treatment, each dot on treatment. Drugs that reduce inflow move the dot left; a TIPS drops it to a lower resistance line.",
   "notes": "Portal pressure = flow × resistance (Ohm's law), so a patient is a point on a plane: portal flow across, the gradient up (the PPG, or the PSG once a "
     + "stent is in), and every line from the origin is one resistance (the gradient divided by the flow, in mmHg per L/min). Propranolol, octreotide and "
     + "terlipressin reduce inflow, so the dot moves left; the pressure falls less than the flow, so it ends on a steeper line. Carvedilol takes the dot "
     + "lowest of the drugs. It lowers inflow about as much as propranolol (terlipressin lowers it most), so it also ends on a steeper line; its α1 effect on "
     + "intrahepatic resistance does not appear as a lower line on this plane. The TIPS creates a portosystemic channel: the flow rises and the pressure "
     + "falls, so the dot lands on a much lower line. Resistance here means the whole portal circuit (gradient ÷ flow), not intrahepatic resistance alone. "
     + "Terlipressin narrows the splanchnic arterioles and the mean arterial pressure rises with it; its size here is the model's fitted peak, from small "
     + "studies, and a larger 2-hour cohort measured a much smaller fall, so read it as a direction. Octreotide blocks vasodilatory peptides in the gut and "
     + "tolerance builds quickly: a bolus helps for minutes and the model has the dot back at the ring within a quarter of an hour. The stent is a channel "
     + "from the portal vein to a hepatic vein, so blood skips the sinusoids and the gradient is read across it, as the PSG. The numbers are the model's for "
     + "this one patient, not trial results.",
   "ask": [
    "On this plane, which treatments lower the flow, and which lower the resistance of the whole circuit?",
    "The drugs move it left, each onto a steeper line because inflow falls, and carvedilol ends lowest. A TIPS lowers the resistance of the whole circuit, so the dot drops to a much lower line."
   ]
  },
  ...COMPARED_SLIDES,
  {
   "id": "schisto",
   "preset": "schisto",
   "params": {
    "drugs": {
     "propranolol": false,
     "carvedilol": true
    }
   },
   "caseQ": "Will carvedilol add much to propranolol here?",
   "cam": "lobule:triad",
   "callout": {
    "at": "triad",
    "label": "Resistance"
   },
   "terms": {
    "portal venules": "lobule:triad"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "key": [
    "pv"
   ],
   "compare": [
    {
     "label": "Propranolol",
     "params": {
      "drugs": {
       "propranolol": true,
       "carvedilol": false
      }
     }
    },
    {
     "label": "Carvedilol",
     "own": true,
     "params": {
      "drugs": {
       "propranolol": false,
       "carvedilol": true
      }
     }
    }
   ],
   "vignette": "A 38-year-old woman from the Senegal River region has a large spleen and large esophageal varices on EGD. Her liver tests are normal, and she has never bled.",
   "kicker": "Schistosomiasis",
   "site": "presin",
   "title": "A woman with schistosomiasis on a beta-blocker",
   "line": "The resistance lies in fibrosed portal venules, upstream of the sinusoids that carvedilol's α1 effect relaxes. "
    + "The portal vein pressure falls mainly by lowering inflow, to {pv}; carvedilol takes it a little lower than propranolol, through its fall in blood pressure.",
   "notes": "Schistosome eggs lodge in the small portal venules, and the granulomas heal as periportal fibrosis. The sinusoids are spared, so the wedged hepatic "
     + "venous pressure (WHVP) reflects near-normal sinusoidal pressure and the HVPG underestimates portal pressure. Porto-sinusoidal vascular disorder (PSVD) "
     + "gives the same presinusoidal picture without the parasite. The HVPG does fall a little more on carvedilol, as sinusoidal tone falls, but in "
     + "presinusoidal disease the HVPG never reflected portal pressure, so that fall does not protect the varices. Of the drugs, only those that reduce inflow can "
     + "then lower portal pressure; most trials in non-cirrhotic portal hypertension used propranolol. In hepatosplenic schistosomiasis, a randomized trial (61 "
     + "patients) and a retrospective study (57) found no difference in rebleeding between carvedilol and propranolol; neither measured portal pressure. For "
     + "vascular liver disease Baveno VIII finds the evidence insufficient to prefer carvedilol over other beta-blockers, and no evidence to favor banding "
     + "over a beta-blocker for primary prophylaxis. In practice, carvedilol is preferred in cirrhosis with CSPH; in PSVD, either an NSBB or EVL is "
     + "acceptable, with no beta-blocker preferred; and with hypotension or HRS-AKI the dose is reduced or the drug stopped. Sources: Baveno VIII 3.15, 4.6, 8.8, 8.9.",
   "ask": [
    "Switch to propranolol. What happens to the portal vein pressure, and why?",
    "It rises a little. The α1 effect of carvedilol acts on the sinusoids, downstream of the resistance in the portal venules, so its extra benefit here is small."
   ]
  },
  {
   "id": "relation",
   "preset": "cirr-decomp",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "curve",
    "x": "hvpg",
    "param": "cirrhosis",
    "from": 0.5,
    "to": 1,
    "step": 0.05,
    "lines": [
     "hvpg"
    ],
    "gap": true,
    "label": "HVPG before the drug",
    "against": [
     {
      "label": "Carvedilol",
      "params": {
       "drugs": {
        "propranolol": false,
        "carvedilol": true
       }
      },
      "pair": true,
      "own": "No change"
     },
     {
      "label": "Propranolol",
      "params": {
       "drugs": {
        "propranolol": true,
        "carvedilol": false
       }
      },
      "pair": true
     }
    ],
    "zone": {
     "fall": 10,
     "under": 12,
     "label": "Response"
    },
    "title": "HVPG on the drug by HVPG before it"
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Both drugs across the range of fibrosis",
   "line": "The dashed diagonal is no change. In the first patient, with MASH cirrhosis, carvedilol lowers the HVPG from {hvpg} to {hvpg@carv}, and propranolol only to {hvpg@prop}. Both are a response ({fact:nsbb.response}), carvedilol by more.",
   "notes": "Each point is the same liver at a different degree of fibrosis, with the HVPG read before a drug (across) and on it (up). The green zone is a response "
     + "by the rule before a bleed, a criterion Baveno VIII carries forward from earlier consensus; after a bleed the fall needed is {fact:nsbb.response.secondary}. Carvedilol lies "
     + "below propranolol all the way along because it also lowers sinusoidal tone. In this example the HVPG falls to some degree at every stage of fibrosis; "
     + "in practice about half of patients do not respond to propranolol, which is why the HVPG fall, not the heart rate, is the measure of response. Real "
     + "responses vary far more than this single patient suggests. Sources: Baveno VIII; Feu, Lancet 1995, PMID 7564785.",
   "ask": [
    "Her HVPG falls from {hvpg@target} to {hvpg@prop} on propranolol. Has she responded?",
    "Yes. The HVPG falls by more than 10%, so it meets the response rule, {fact:nsbb.response}, though it is still {fact:pressure.gt-12-mmhg}."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "ppg",
    "map",
    "liver"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Treatment",
   "note": "How it works",
   "of": [
    {
     "id": "target",
     "kicker": "Baseline",
     "title": "Decompensated cirrhosis",
     "note": "Large varices, ascites"
    },
    {
     "id": "prop",
     "title": "Propranolol",
     "note": "Lower inflow"
    },
    {
     "id": "carv",
     "title": "Carvedilol",
     "note": "Lower inflow and resistance"
    },
    {
     "id": "oct",
     "kicker": "Vasoactive drug",
     "title": "Octreotide",
     "note": "Lower inflow, in variceal bleeding"
    },
    {
     "id": "terli",
     "kicker": "Vasoactive drug",
     "title": "Terlipressin",
     "note": "Lower inflow; bleeding and HRS-AKI"
    },
    {
     "id": "vs",
     "kicker": "Shunt",
     "title": "TIPS",
     "note": "Bypasses the liver"
    }
   ],
   "kicker": "Summary",
   "title": "Effect of each treatment on the gradient",
   "line": "Each treatment given alone to the same patient: drugs lower the gradient modestly, TIPS bypasses the resistance. Where the resistance is presinusoidal, carvedilol adds little.",
   "notes": "Drugs reduce portal inflow (propranolol, octreotide, terlipressin) or intrahepatic resistance as well (carvedilol). Reduce or stop an NSBB when systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, or HRS-AKI develops. EVL eradicates varices but leaves portal pressure high. TIPS lowers the gradient most and resolves ascites, at the cost of hepatic portal perfusion and a risk of hepatic encephalopathy. In practice they are combined: an NSBB with EVL after a bleed; octreotide or terlipressin, EVL and, for high-risk patients, preemptive TIPS in acute variceal bleeding. In schistosomiasis the HVPG misleads, because the WHVP reflects the sinusoids, which the periportal fibrosis spares. The table has no varix column: a varix shrinks over weeks after the pressure falls, in patients and in the model, so a column read days after a drug would show the lag, not the drug. The MAP column shows the pressure to watch on a beta-blocker.",
   "ask": [
    "Which treatment lowers the portal pressure gradient most, and what is its downside?",
    "TIPS, at the cost of lower hepatic portal perfusion and a risk of hepatic encephalopathy."
   ]
  }
 ],
 "topic": "more",
 "short": "Lowering portal pressure",
 "head": "Lowering pressure"
};
export const TREATMENT: CopiedDeck = expandFactsIn(TREATMENT_DATA);
