// Copied from src/ui/decks.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck "treatment" as it is, field for field. The 3D fields are derived from it in ../plan.ts.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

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

// 7 Dec 2026, Mohammad's pick of the treatments slide's options 1, 2 and 4 (the busy plane above, drawn three less busy ways). The words are placeholders for the copy thread to settle.
const FIRST_MINUTES = 'Terlipressin and octreotide are the model\'s peak and first-minutes effects, not what they hold for hours.';
const STEP_OF_TERLI = 'Terlipressin\'s fall here is the model\'s peak effect, fitted to small studies; a larger 2-hour cohort measured a much smaller fall. Read it as a direction, not a size.';
const STEP_OF_OCT = 'Octreotide\'s effect on the portal pressure is brief: this is its first minutes, and the model has it gone within a quarter of an hour.';
const MODEL_ONLY = 'The numbers are the model\'s for this one patient, not trial results.';
/** A "Compared" slide that shows one treatment on the plane: the ring, its dot and the two resistance lines between them (`rays`). */
const step = (id: Treat, title: string, line: string, notes: string, ask: [string, string], caveat?: string, rays: number[] = [20, 30], beside: Treat[] = []) => ({
  id: `step-${id}`, cam: 'liver', visual: 'plane', plane: { base: 'flow-ppg', ...FLOW_AXES, iso: { rays } }, of: [ringAndDot(id), ...beside.map((b) => ({ ...ringAndDot(b), faint: true }))],
  kicker: 'Compared', title, line, ...(caveat ? { caveat } : {}), notes: `${notes} ${MODEL_ONLY}`, ask,
});
const COMPARED_SLIDES: CopiedDeck['slides'] = [
 {
  id: 'lad', cam: 'fit', visual: 'ladders',
  of: [{ id: 'target', name: 'No treatment', kicker: 'Baseline' }, ...TREATMENTS.map(([id, name]) => ({ id, name, kicker: id === 'vs' ? 'Shunt' : 'Treatment' }))],
  kicker: 'Compared', title: 'Where each treatment takes the pressure down',
  line: 'Each ladder is one treatment, from the gut to the right atrium. The red blocks mark where the pressure falls. '
    + 'The drugs lower the gut side by a few mmHg; only the TIPS changes how far it falls across the liver.',
  caveat: FIRST_MINUTES,
  notes: 'Read each ladder against the first: the red block is the fall across the sinusoids, and it is the largest drop in every one. '
    + 'The drugs leave that block close to where it was and shift the whole ladder down on the gut side. '
    + 'A TIPS opens a channel from the portal vein to a hepatic vein, so the portal vein falls to meet the hepatic vein and the block shortens. '
    + `${MODEL_ONLY} Terlipressin's size is a fitted peak effect and octreotide's is its first minutes: see their steps.`,
  ask: [
   'Where does the pressure fall in every ladder, and what does a TIPS change?',
   'Across the liver, in every ladder. The drugs lower the gut side; a TIPS shortens the fall across the liver by bypassing it.',
  ],
 },
 {
  id: 'ranked', cam: 'liver', visual: 'ranked', of: TREATMENTS.map(([id]) => ringAndDot(id)),
  kicker: 'Compared', title: 'How far each treatment lowers the pressure',
  line: 'The ring is the patient before treatment, the dot on treatment. A TIPS takes the gradient furthest; each drug takes a fifth of it or less.',
  caveat: 'Terlipressin is a fitted peak value; octreotide\'s fall is gone within a quarter of an hour.',
  notes: 'One row for each treatment given alone to the same decompensated patient, best at the top: the ring is the gradient before treatment '
    + '(the PPG, or the PSG once a stent is in) and the dot on treatment, on a scale that starts at zero. '
    + `A TIPS lowers the gradient by more than half; each drug lowers it by about a fifth or less. ${MODEL_ONLY} `
    + 'Terlipressin\'s fall is fitted to small studies and a larger cohort measured less; octreotide\'s fall is its first minutes only.',
  ask: ['Which treatment lowers the gradient most, and which drug comes next?', 'A TIPS lowers it most. Of the drugs, carvedilol lowers it furthest here.'],
 },
 step('prop', 'Propranolol moves the patient left',
  'The ring is the patient before treatment, the dot on propranolol. Less blood flows in, so the dot moves left; the pressure falls less than the flow, so it lands on a steeper line.',
  'Propranolol lowers cardiac output, and the portal inflow follows it down. Pressure divided by flow is the resistance, so a smaller fall in pressure than in flow puts the patient on a higher line.',
  ['What does propranolol do to the portal flow on this plane?', 'It lowers it: less portal inflow, so the dot sits further left. The resistance line gets slightly steeper.']),
 step('carv', 'Carvedilol moves the patient lowest',
  'The ring is the patient before treatment, the dot on carvedilol. Its inflow cut is about propranolol\'s, and it also lowers the resistance inside the liver, so the dot ends lowest of them.',
  'Carvedilol also blocks α1 receptors, which lowers tone inside the liver, so on this plane the dot sinks further than on propranolol. '
  + 'The inflow still falls by more than the pressure does, so the line it lands on is steeper, not lower.',
  ['Why does carvedilol land lower than propranolol?', 'It also lowers the resistance inside the liver, so the pressure falls further for the same drop in inflow.'], undefined, [20, 30], ['prop']),
 step('terli', 'Terlipressin cuts the inflow most of the drugs',
  'The ring is the patient before treatment, the dot on terlipressin. It constricts the gut\'s arterioles, so the flow falls furthest of the drugs and the line gets steeper.',
  'Terlipressin is a vasopressin analog: it narrows the splanchnic arterioles, and the mean arterial pressure rises with it. '
  + 'Its size comes from one trial\'s reading at the drug\'s peak; a longer follow-up in a bigger group found far less.',
  ['Why is the terlipressin line steeper than the others?', 'The inflow falls by more than the pressure does, so the same pressure now divides across a smaller flow.'], STEP_OF_TERLI),
 step('oct', 'Octreotide moves the patient only a little',
  'The ring is the patient before treatment, the dot on octreotide in its first minutes. The dot barely leaves the ring, and it comes back.',
  'Octreotide blocks vasodilatory peptides in the gut, which narrows the inflow a little. Tolerance builds quickly, so a bolus helps for minutes and an infusion adds little by the hour.',
  ['Does octreotide hold the pressure down?', 'Not for long. Its effect fades within minutes, so the dot returns to where the patient started.'], STEP_OF_OCT),
 step('vs', 'A TIPS drops the patient to a lower line',
  'The ring is the patient before treatment, the dot after a TIPS. The flow rises and the pressure falls: the dot lands on a much lower resistance line.',
  'The stent is a channel from the portal vein to a hepatic vein, so blood skips the sinusoids and more of it returns to the heart. The gradient is read across the stent, as the PSG. '
  + 'The resistance on this plane is that of the whole circuit, not the liver alone.',
  ['Why does a TIPS move the dot down instead of left?', 'It lowers the resistance of the whole circuit instead of the inflow, so the flow rises while the pressure falls.'], undefined, [5, 20]),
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
    "Acute variceal bleeding",
    "Hepatorenal syndrome"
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
   "It also blocks α1 receptors, so it lowers intrahepatic resistance as well as portal inflow."
  ],
  [
   "On propranolol the heart rate falls from 80 to 58 bpm, but the HVPG only from 18 to 17.5 mmHg. Has the portal pressure responded?",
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
   "notes": "Portal pressure = flow × resistance. Nonselective beta-blockers (NSBBs) and the vasoactive drugs used in variceal bleeding reduce portal inflow; carvedilol also lowers intrahepatic resistance; TIPS bypasses it. Endoscopic variceal ligation (EVL) treats the varix, not the pressure. Treating the cause (alcohol abstinence, antiviral therapy) lowers the resistance over months to years. On an NSBB, before any bleed, {fact:nsbb.response} counts as a response (an earlier Baveno statement that Baveno VIII keeps); after a bleed the rule is {fact:nsbb.response.after-bleed} (Feu 1995).",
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
   "title": "Propranolol lowers portal inflow",
   "line": "At a starting dose, β1 blockade lowers cardiac output and β2 blockade leaves splanchnic α-adrenergic vasoconstriction unopposed. Portal inflow falls to {pvFlow}, the HVPG from {hvpg@target} to {hvpg}. For this patient a response is {fact:nsbb.response}.",
   "notes": "Propranolol (or nadolol) is titrated to a resting heart rate of 55 to 60 bpm, keeping systolic blood pressure {fact:pressure.gt-90-mmhg}. It prevents a first variceal bleed from large varices and, with EVL, rebleeding. About a third to a half of patients achieve a protective HVPG fall. In refractory ascites with hypotension or hepatorenal syndrome with acute kidney injury (HRS-AKI), the dose is reduced or stopped. The model shows a starting dose: the heart rate falls to about 73 bpm. Colored by flow, the mesenteric and portal veins thin. The tile shows the percent fall from the untreated patient; this patient has never bled, so the rule is the one before a bleed.",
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
   "title": "Carvedilol also lowers intrahepatic resistance",
   "line": "Carvedilol’s α1 blockade is thought to lower sinusoidal tone: the HVPG falls further, from {hvpg@target} to {hvpg}, and the blood pressure to {map}. Reduce or stop it if systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, or with HRS-AKI. A response is {fact:nsbb.response}.",
   "notes": "Carvedilol {fact:carvedilol.dose-6p25-to-12p5-mgday}. Its α1 blockade relaxes activated, contractile hepatic stellate cells and lowers intrahepatic resistance, so it lowers the HVPG more than propranolol and achieves a protective fall in about half of propranolol nonresponders. Baveno VIII recommends a nonselective beta-blocker, preferably carvedilol, in compensated cirrhosis with clinically significant portal hypertension, to prevent decompensation. In PREDESCI, 201 patients with compensated cirrhosis and CSPH took a beta-blocker (propranolol, or carvedilol by their response to propranolol) or placebo; decompensation or death occurred in 16% versus 27% (hazard ratio 0.51), driven mostly by less ascites. Monitor blood pressure, especially with ascites. Portal inflow falls as well, as with propranolol, so carvedilol acts on both inflow and intrahepatic resistance. PREDESCI is Villanueva, Lancet 2019.",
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
     "line": "Propranolol has no α1 blockade, so the HVPG falls less, from {hvpg@target} to {hvpg}. A response is {fact:nsbb.response}."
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
   "title": "Carvedilol lowers the HVPG more than propranolol in cirrhosis",
   "line": "Carvedilol’s α1 blockade may also relax sinusoidal stellate cells, so the HVPG falls from {hvpg@target} to {hvpg}. A response is {fact:nsbb.response}.",
   "notes": "Switch between the two drugs: in trials carvedilol lowers the HVPG by about 2 mmHg more than propranolol. In the model the difference between the two widens as the sinusoidal resistance grows, from under {fact:pressure.under-1-mmhg} in mild cirrhosis to about 2 mmHg in advanced disease. Baveno VIII prefers carvedilol in compensated cirrhosis with clinically significant portal hypertension, to prevent decompensation, and it remains a choice with ascites and varices. Whenever systolic BP stays {fact:carvedilol.hold.sbp}, MAP {fact:carvedilol.hold.map}, or HRS-AKI develops, reduce the dose or stop the drug, and restart it once these resolve (Baveno VIII 3.15, 4.6).",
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
   "title": "Octreotide reduces splanchnic inflow",
   "line": "In acute variceal bleeding, octreotide, a somatostatin analog, blocks vasodilator peptides, so splanchnic inflow falls to {pvFlow}. Its effect on portal pressure is modest, partly transient.",
   "notes": "Suspected variceal bleeding: octreotide at once (a {fact:octreotide.dose-50-ug} bolus, then 25 to 50 µg/h), continued for {fact:bleed.vasoactive.days}. The full management sequence is in the {talk:variceal-bleed} talk. Terlipressin and somatostatin are alternatives. Octreotide lowers the portal pressure less than terlipressin, so the model gives it a smaller fall (splanchnic resistance × 1.35 against × 1.9), in line with HVPG studies of somatostatin analogs (Escorsell 2001, Baik 2005). Colored by flow, the portal vein thins.",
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
   "notes": "Terlipressin is a first-line vasoactive drug for acute variceal bleeding ({fact:terlipressin.dose-2-mg} IV every {fact:terlipressin.every-4-to-6-hours} for the first {fact:interval.range-24-to-48-hours}, then {fact:drug.dose-1-mg} every {fact:interval.every-4-to-6-hours}, AASLD 2024), and it lowers the portal pressure more than octreotide. In hepatorenal syndrome with acute kidney injury (HRS-AKI) it is given with albumin: Baveno VIII advises terlipressin and albumin for HRS-AKI (6.18), and terlipressin preferably as a continuous infusion, starting at {fact:terlipressin.dose-2-to-3-mg} in 24 hours, because it causes fewer adverse events than boluses (6.19). It is avoided with hypoxia or volume overload, because of the risk of respiratory failure; ischemia is another risk, and serum sodium is monitored for hyponatremia (Baveno VIII 5.9). Norepinephrine is the alternative where terlipressin is unavailable or not tolerated (6.20). The model has no kidneys: the APP tile is the MAP minus the intra-abdominal pressure (APP = MAP − IAP), a pressure with no normal range, not renal perfusion or renal function. Colored by flow, the mesenteric and portal veins thin further.",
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
   "title": "Each treatment moves the patient along flow or resistance",
   "line": "Each ring is the patient before treatment, each dot on treatment. Drugs that reduce inflow move the dot left; a TIPS drops it to a lower resistance line.",
   "notes": "Portal pressure = flow × resistance (Ohm's law), so a patient is a point on a plane: portal flow across, the gradient up (the PPG, or the PSG once a stent is in), and every line from the origin is one resistance (the gradient divided by the flow, in mmHg per L/min). Propranolol, octreotide and terlipressin reduce inflow, so the dot moves left; the pressure falls less than the flow, so it ends on a steeper line. Carvedilol moves the dot lowest of the drugs, its inflow cut about propranolol's (terlipressin cuts the inflow most); because it lowers the inflow too, it also ends on a steeper line, so its α1 effect does not show as a lower line on this plane. The TIPS creates a portosystemic channel: the flow rises and the pressure falls, so the dot lands on a much lower line. The resistance on this plane is that of the whole portal circuit (gradient ÷ flow), not intrahepatic resistance alone. The numbers are the model's for this one patient, not trial results.",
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
   "title": "Carvedilol adds little when the resistance is before the sinusoids",
   "line": "The resistance lies in fibrosed portal venules. The α1 effect of carvedilol acts on the sinusoids downstream, so the portal vein pressure falls only as far as on propranolol, to {pv}.",
   "notes": "Schistosome eggs lodge in the small portal venules, and the granulomas heal as periportal fibrosis. The sinusoids are spared, so the wedged hepatic venous pressure (WHVP) reflects near-normal sinusoidal pressure and the HVPG underestimates portal pressure. Porto-sinusoidal vascular disorder (PSVD) gives the same presinusoidal picture without the parasite. The HVPG does fall a little more on carvedilol, as sinusoidal tone falls, but in presinusoidal disease the HVPG never reflected portal pressure, so that fall does not protect the varices. Reducing inflow is then the only remaining way to lower portal pressure; most trials in non-cirrhotic portal hypertension used propranolol. For vascular liver disease Baveno VIII finds the evidence insufficient to prefer carvedilol over other beta-blockers (8.9), and no evidence to favor banding over a beta-blocker for primary prophylaxis (8.8). In practice: carvedilol is preferred in cirrhosis with clinically significant portal hypertension (CSPH); in PSVD, an NSBB or EVL, with no beta-blocker preferred; with hypotension or HRS-AKI, reduce the dose or stop (Baveno VIII 3.15, 4.6, 8.8, 8.9).",
   "ask": [
    "Switch to propranolol. What happens to the portal vein pressure, and why?",
    "It barely changes: the α1 effect of carvedilol acts on the sinusoids, downstream of the resistance in the portal venules."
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
   "title": "Carvedilol lowers the HVPG further from any starting point",
   "line": "The dashed diagonal is no change. In the first patient, with MASH cirrhosis, carvedilol lowers the HVPG from {hvpg} to {hvpg@carv}, and propranolol only to {hvpg@prop}. Both are a response ({fact:nsbb.response}), carvedilol by more.",
   "notes": "Each point is this patient with more or less fibrosis, the HVPG read before a drug (across) and on it (up). The green zone is a response by the rule before a bleed (an earlier Baveno statement that Baveno VIII keeps); after a bleed the fall needed is {fact:nsbb.response.secondary}. Carvedilol lies below propranolol all the way along, because it also lowers the sinusoidal tone. In the model every patient responds to some degree; in practice about half do not respond to propranolol, which is why the HVPG fall, not the heart rate, is the measure. One model patient per point: real responses vary far more. (AASLD 2024 statement 12, carvedilol at CSPH.)",
   "ask": [
    "Her HVPG falls from 16.5 to 15.5 mmHg on propranolol. Has she responded?",
    "No. That is a 6% fall and still {fact:pressure.gt-12-mmhg}; a response needs {fact:nsbb.response}."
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
