// "The first 72 hours" (id bleed-72h) (11 Dec 2026, deck review talk D, approved by Mohammad the same morning): one variceal bleed, hour by hour, from the door to the first week.
// One patient throughout. Every slide but the summary asks first (decks/interact.ts): the question is on the slide's first card, and the slide's own state and words are the answer.
// The clock is the kicker (Hour 0 to Day 7). Sources read for it: the Baveno VIII accepted pre-proof (Panel 5, 5.2 to 5.37, and its bleeding algorithm), and the PubMed records
// of Villanueva 2013 (PMID 23281973), García-Pagán 2010 (20573925), Lv 2019 (31153882), Monescillo 2004 (15382120), Feu 1995 (7564785) and Dong 2024 (38863871).
// Generated words are plain strings; every guideline threshold is read from the clinical facts table. tests/bleed-72h.test.ts holds it.
import type { CopiedDeck } from '../hp/types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

/** The case's liver, read by the Child–Pugh card on the endoscopy slide: B 9 (bilirubin 2, albumin 2, INR 2, ascites on diuretics 2, no encephalopathy 1). */
const LIVER = { bili: 2.6, albumin: 2.9, inr: 1.8, creatinine: 1.0, ascites: 'mild', he: 'none', ascitesNote: 'controlled on diuretics' } as const;

const BLEED_72H_DATA: CopiedDeck = {
  id: "bleed-72h",
  level: "advanced",
  title: "The first 72 hours",
  short: "The first 72 hours of a variceal bleed",
  head: "The 72 hours",
  topic: "complications",
  minutes: 12,
  summary: "One variceal bleed hour by hour, from the door to the first week.",
  objectives: [
    "Order the first hours of care in a variceal bleed",
    "Decide at the endoscopy who needs a TIPS, and by when",
    "Recognize treatment failure and what follows it",
    "Plan the first week after the bleed",
  ],
  checks: [
    [
      "A man with cirrhosis vomits blood. What starts before the endoscopy?",
      "A vasoactive drug and a third-generation cephalosporin at presentation, with resuscitation and restrictive transfusion (Baveno "
        + "VIII 5.4, 5.7, 5.10).",
    ],
    [
      "Child–Pugh B 9 with a spurting varix at endoscopy, banded. Does he need a TIPS?",
      "Yes: Child–Pugh B above 7 with active bleeding meets the preemptive TIPS criterion, within {fact:tips.window.max}, ideally "
        + "{fact:tips.within-24-hours} (Baveno VIII 5.31).",
    ],
    [
      "The earliest TIPS slot is after 72 hours. Is it still worth placing?",
      "Probably: Baveno VIII 5.32 allows {fact:tips.within-1-week} for Child–Pugh B above 7 with active bleeding and "
        + "{fact:tips.within-2-weeks} for C 10 to 13, as a weak recommendation.",
    ],
    [
      "He rebleeds on day 3, on octreotide, with bands in place. What is it, and what follows?",
      "Treatment failure (5.16). A salvage TIPS (5.36), with a covered esophageal stent as the bridge if needed (5.35).",
    ],
  ],
  sections: [
    ["The door", ["Hour 0", "Hour 1", "Hour 3"]],
    ["The endoscopy", ["Hour 10"]],
    ["Hours 58 to 62", ["Hour 58", "Hour 60", "Hour 62"]],
    ["The first week", ["Day 7"]],
  ],
  slides: [
    {
      id: "door",
      preset: "cirr-decomp",
      params: { respiration: false, anemia: 0.18 },
      action: [{ kind: "hemorrhage", mL: 1000 }, { kind: "rupture", tear: 0.35 }],
      cam: "bleed",
      labels: ["VAR"],
      mark: { edges: ["C1a", "C1b"], label: "Bleeding varix" },
      tool: { kind: "trace", range: "beats", deltaLabel: "at the door", bp: true },
      data: "tiles",
      tiles: ["hr", "map", "hb", "hbTo"],
      key: ["hr", "map"],
      kicker: "Hour 0",
      site: "sin",
      title: "A 57-year-old man vomiting blood",
      line: "Heart rate {hr}, blood pressure {map}. The hemoglobin, {hb}, is still near his usual; it will settle near {hbTo} as the "
        + "plasma refills.",
      interact: {
        prompt: "A 57-year-old man with alcohol-associated cirrhosis and ascites on diuretics is vomiting blood. He stopped his carvedilol a month "
          + "ago. What tells you how much he has lost?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "His first hemoglobin",
              why: "The first hemoglobin can be near normal even after a large bleed. It may fall as plasma volume recovers.",
            },
            {
              text: "Heart rate and blood pressure",
              why: "He loses whole blood, red cells and plasma together, so the hemoglobin barely moves at first. The pulse and the pressure move now.",
              right: true,
            },
            { text: "The lactate alone", why: "A raised lactate supports shock, but the vital signs come first and change first." },
          ],
        },
      },
      notes: "The initial hemoglobin may underestimate the acute blood loss, because plasma and red cells are lost together, so it reads near his usual value until "
        + "the plasma refills over the next day or two. His pulse and the history of hematemesis matter more than the first hemoglobin. He is no longer "
        + "taking carvedilol, which would have blunted the heart-rate response; on a beta-blocker, a normal heart rate would not reassure. The model shows the "
        + "hemoglobin it will settle to beside the one the lab would report now. Intubation before the endoscopy is for altered consciousness or active "
        + "hematemesis. He goes to an ICU or intermediate care unit. Sources: Baveno VIII 5.5, 5.21.",
      ask: ["What tells you how much blood he has lost?", "The heart rate and blood pressure. The first hemoglobin lags until the plasma refills."],
    },
    {
      id: "first-hour",
      params: { drugs: { octreotide: true } },
      action: [{ kind: "infuse", fluid: "prbc" }, { kind: "infuse", fluid: "crystalloid" }],
      cam: "bleed",
      labels: ["VAR"],
      tool: { kind: "vitals", show: ["hr", "map", "hb"], rail: "hb" },
      data: "tiles",
      tiles: ["map", "hb", "hbTo"],
      key: ["map"],
      delta: "door",
      cite: "Baveno VIII 5.7, 5.10, 5.20, 5.22",
      kicker: "Hour 1",
      site: "sin",
      title: "The first hour",
      line: "Octreotide and ceftriaxone are running, with lactulose, and a first unit of red cells for shock. Blood pressure {map}. The"
        + " endoscopist is called.",
      interact: {
        prompt: "What does he get before the endoscope?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "Endoscopy first, drugs after",
              why: "The drugs do not wait for the endoscope. It follows resuscitation, {fact:endoscopy.within-12-hours} (5.18).",
            },
            {
              text: "Plasma to correct the INR",
              why: "Plasma does not correct the coagulopathy of cirrhosis, and its volume raises the portal pressure (5.23).",
            },
            {
              text: "Octreotide and ceftriaxone now",
              why: "Both start at presentation, with IV access and resuscitation (Baveno VIII 5.7, 5.10). The endoscopy comes once he is resuscitated.",
              right: true,
            },
          ],
        },
      },
      notes: "Ask what goes in before the endoscope. The usual answer is the endoscope itself. Baveno VIII advises the vasoactive drug as soon as a variceal bleed "
        + "is suspected and an antibiotic at presentation, a third-generation cephalosporin where local resistance allows; lactulose by mouth or enema. In the US "
        + "the drug is octreotide, a {fact:octreotide.dose-50-ug} IV bolus and then an infusion; ceftriaxone {fact:ceftriaxone.dose-1-gday}. Plasma is not given "
        + "for the INR; platelets and fibrinogen are not "
        + "routine. Erythromycin {fact:erythromycin.dose-250-mg} IV, {fact:erythromycin.before-endoscopy} before the endoscope, clears the stomach if the QT "
        + "allows. A proton pump inhibitor started before "
        + "the endoscopy stops once the bleed proves variceal. The first unit is given for shock, because the hemoglobin has not yet caught up. Sources: Baveno "
        + "VIII 5.7, 5.10, 5.11, 5.14, 5.20, 5.22 to 5.24; AASLD 2024 "
        + "(doses).",
      ask: [
        "What does he get before the endoscope?",
        "Octreotide and ceftriaxone as soon as the bleed is suspected, IV access, resuscitation, lactulose (Baveno VIII 5.7, 5.10, 5.22).",
      ],
    },
    {
      id: "volume",
      action: [{ kind: "infuse", fluid: "prbc" }],
      cam: "portal",
      labels: ["SMV", "CONF"],
      tool: {
        kind: "curve",
        x: "bv",
        lines: ["pv", "map"],
        points: [
          { action: { kind: "hemorrhage", mL: 1500 } },
          { action: { kind: "hemorrhage", mL: 1000 } },
          { action: { kind: "hemorrhage", mL: 500 } },
          { action: [] },
          { action: [{ kind: "infuse", fluid: "prbc" }] },
          { action: [{ kind: "infuse", fluid: "prbc" }, { kind: "infuse", fluid: "prbc" }] },
          { action: [{ kind: "infuse", fluid: "prbc" }, { kind: "infuse", fluid: "prbc" }, { kind: "infuse", fluid: "prbc" }] },
        ],
      },
      data: "tiles",
      tiles: ["map", "pv", "hbTo"],
      key: ["pv"],
      delta: "first-hour",
      cite: "Baveno VIII 5.3, 5.4; Villanueva, NEJM 2013",
      kicker: "Hour 3",
      site: "sin",
      title: "How much blood?",
      line: "The target is {fact:hb.transfuse.target} once he is stable. A second unit brings the blood pressure to {map}, and the portal pressure rises to {pv}.",
      interact: {
        prompt: "Once he is stable, what hemoglobin do you aim for?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "{fact:hb.transfuse.target}",
              why: "Restrictive transfusion (Baveno VIII 5.4). In Villanueva's trial, transfusing below {fact:hemoglobin.below-7-gdl} rather than "
                + "below {fact:hemoglobin.below-9-gdl} raised 6-week survival from 91% to 95%.",
              right: true,
            },
            {
              text: "Above 9 g/dL",
              why: "That was the liberal arm of Villanueva's trial: more further bleeding, 16% against 10%, and the portal pressure gradient rose over"
                + " the first 5 days.",
            },
            {
              text: "Back to his usual",
              why: "Each unit raises the portal pressure. The aim is a stable circulation, not a normal hemoglobin (5.3, 5.4).",
            },
          ],
        },
      },
      notes: "Ask the target, then show the trial. The trial of Villanueva and colleagues (NEJM 2013, Barcelona, Spain) was done at one center, excluded massive "
        + "bleeding, and randomized 921 patients with severe upper GI bleeding to transfusion below {fact:hemoglobin.below-7-gdl} or below "
        + "{fact:hemoglobin.below-9-gdl}, stratified by cirrhosis. Survival at 6 "
        + "weeks was 95% against 91% (hazard ratio 0.55), further bleeding 10% against 16%, adverse events 40% against 48%. The benefit held in Child–Pugh A and "
        + "B (hazard ratio 0.30) but not in C (1.04). In the liberal arm the portal pressure gradient rose over the first 5 days; in the restrictive arm it did "
        + "not. Baveno VIII sets the target at {fact:hb.transfuse.target} and allows more for heart disease, age, instability or ongoing bleeding. In this illustration the "
        + "blood pressure and the portal pressure climb together as blood is replaced; the curve is illustrative, not measured. Sources: Baveno VIII 5.4; PMID 23281973.",
      ask: ["Once he is stable, what hemoglobin do you aim for?", "{fact:hb.transfuse.target} (Baveno VIII 5.4; Villanueva, NEJM 2013)."],
    },
    {
      id: "scope",
      action: [{ kind: "band" }, { kind: "band" }],
      procedure: "evl",
      cam: "varices",
      labels: ["VAR"],
      mark: { edges: ["C1a", "C1b"], label: "Banded varix", kind: "treat" },
      tool: { kind: "scores", facts: LIVER },
      data: "tiles",
      tiles: ["pv", "map"],
      key: ["pv"],
      delta: "volume",
      cite: "Baveno VIII 5.2, 5.18, 5.29",
      kicker: "Hour 10",
      site: "sin",
      title: "The endoscopy",
      line: "At hour 10 a large esophageal varix is spurting. Band ligation stops it, and the scope now shows it small and banded. The portal pressure is {pv}: the bands do not lower it.",
      lineAhead: "At hour 10 a large esophageal varix is spurting. Band ligation will stop it. Watch whether the portal pressure falls.",
      interact: {
        prompt: "When should he have the endoscopy?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "Endoscopy {fact:endoscopy.within-12-hours}",
              why: "After resuscitation, {fact:endoscopy.within-12-hours} of arrival, and as soon as possible if he stays unstable (Baveno "
                + "VIII 5.18).",
              right: true,
            },
            {
              text: "Endoscopy {fact:interval.within-24-hours}",
              why: "Baveno VIII sets endoscopy {fact:endoscopy.within-12-hours} for a suspected variceal bleed (5.18).",
            },
            {
              text: "Once the hemoglobin settles",
              why: "Hemoglobin may fall as plasma volume recovers. Endoscopy should not wait for it to stabilize (5.18).",
            },
          ],
        },
      },
      notes: "Ask when, then show what the endoscopist found. Baveno VIII advises endoscopy after hemodynamic resuscitation, {fact:endoscopy.within-12-hours} of presentation (LoE 2, "
        + "strong), and as soon as possible if he stays unstable. Band ligation is the treatment for esophageal and GOV-1 varices; clips, powders and glue are "
        + "not first line. Active bleeding is blood coming from a varix, spurting or oozing, and observers agree on it only moderately. Have the room add up his "
        + "Child–Pugh score from the card: bilirubin 2.6, albumin 2.9, INR 1.8, ascites on diuretics, no encephalopathy. The total and the spurting varix decide "
        + "the next question. Sources: Baveno VIII 5.2, 5.18, 5.28, 5.29.",
      ask: ["When should he have the endoscopy?", "After resuscitation, {fact:endoscopy.within-12-hours} of arrival (Baveno VIII 5.18)."],
    },
    {
      id: "ptips",
      cam: "varices",
      labels: ["VAR"],
      mark: { edges: ["C1a", "C1b"], label: "Banded varix", kind: "treat" },
      tool: { kind: "path", of: "bleed", short: "Bleed path", patient: { src: "ov", cp: 9, active: true, ctrl: true, fit: true, hvpg: null } },
      data: "tiles",
      tiles: ["pv", "map"],
      key: ["pv"],
      delta: "volume",
      cite: "Baveno VIII 5.31, 5.33; García-Pagán, NEJM 2010",
      kicker: "Hour 10",
      site: "sin",
      title: "After the bands",
      line: "He meets the preemptive criterion: a covered TIPS within {fact:tips.window.max}, ideally {fact:tips.within-24-hours}. The "
        + "bands stopped this bleed; they did not change his risk.",
      interact: {
        prompt: "Child–Pugh B 9 and a spurting varix, now banded. Does he need a transjugular intrahepatic portosystemic shunt (TIPS)?",
        commit: {
          kind: "choose",
          options: [
            { text: "No, the bands stopped it", why: "The criterion is what the endoscopist saw, not whether banding worked (5.31)." },
            {
              text: "Only if he bleeds again",
              why: "That was the old way. In García-Pagán's trial, 7 patients needed a TIPS after failing drugs and banding, and 4 of them died.",
            },
            {
              text: "Yes, within {fact:tips.window.max}",
              why: "Child–Pugh B above 7 with active bleeding at endoscopy meets Baveno VIII 5.31: a covered TIPS within {fact:tips.window.max}, "
                + "ideally {fact:tips.within-24-hours}.",
              right: true,
            },
          ],
        },
      },
      notes: "Ask, and let someone argue for waiting. Baveno VIII gives three ways to qualify after bleeding from esophageal or GOV-1 varices (LoE 1, strong): "
        + "Child–Pugh C 10 to 13, a Child–Pugh score of 8 or 9 with blood seen coming from the varix at the first endoscopy, or an HVPG (hepatic venous pressure "
        + "gradient) of {fact:tips.preemptive.hvpg} at the time of the bleed. The footnote of its algorithm adds age {fact:tips.preemptive.trial-age}, creatinine "
        + "under {fact:creatinine.under-3-mgdl} and no heart failure. "
        + "Acute-on-chronic liver failure (ACLF), encephalopathy, a high bilirubin or MELD, and alcohol-related hepatitis are not absolute contraindications. The "
        + "evidence comes from two trials. García-Pagán and colleagues (NEJM 2010, centers in Europe) randomized 63 patients with Child–Pugh C 10 to 13, or B "
        + "with active bleeding: 1-year survival was 86% with the early TIPS against 61%, and rebleeding or failure to control occurred in 1 patient against 14. "
        + "Lv and colleagues (Lancet Gastroenterol Hepatol 2019, one center in China) randomized 132 patients with Child–Pugh B or C: transplant-free survival at 6 "
        + "weeks was 99% against 84%, and at 1 year 86% against 73%. Sources: Baveno VIII 5.31, 5.33; PMID 20573925, 31153882.",
      ask: [
        "Child–Pugh B 9 with a spurting varix, now banded. Does he need a TIPS?",
        "Yes, a covered TIPS within {fact:tips.window.max}, ideally {fact:tips.within-24-hours} (Baveno VIII 5.31).",
      ],
    },
    {
      id: "slot",
      days: 2,
      cam: "varices",
      labels: ["VAR"],
      mark: { edges: ["C1a", "C1b"], label: "Banded varix", kind: "treat" },
      tool: { kind: "vitals", show: ["hr", "map", "hb"], rail: "hb" },
      data: "tiles",
      tiles: ["hb", "map"],
      key: ["hb"],
      delta: "ptips",
      cite: "Baveno VIII 5.31, 5.32",
      kicker: "Hour 58",
      site: "sin",
      title: "Two days on the ward",
      line: "A later TIPS may still help: {fact:tips.within-1-week} for Child–Pugh B above 7 with active bleeding (Baveno VIII, a weak recommendation). The bands hold and his "
        + "hemoglobin has settled to {hb}.",
      interact: {
        prompt: "The earliest TIPS slot is at hour 84, past 72 hours. Is it still worth placing?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "No, the window has closed",
              why: "Baveno VIII keeps a late window (5.32): {fact:tips.within-1-week} for him, {fact:tips.within-2-weeks} for Child–Pugh C.",
            },
            {
              text: "Yes, within a week",
              why: "Baveno VIII 5.32: {fact:tips.within-1-week} for Child–Pugh B above 7 with active bleeding, "
                + "{fact:tips.within-2-weeks} for C 10 to 13. It rests on low-grade evidence.",
              right: true,
            },
            {
              text: "Only if he is Child–Pugh C",
              why: "C 10 to 13 allows a TIPS {fact:tips.within-2-weeks}; B above 7 with active bleeding allows one {fact:tips.within-1-week} (5.32).",
            },
          ],
        },
      },
      notes: "Ask whether hour 84 is too late. This statement is new in Baveno VIII: when the criteria are met but the preferred window was missed, a later TIPS may "
        + "still help, and Child–Pugh C 10 to 13 has the longer window, {fact:tips.within-2-weeks} (LoE 4). Its research agenda asks for the trial that would settle it: a "
        + "delay of 1 or 2 weeks against carvedilol or a beta-blocker with banding. One retrospective series (Dong and colleagues, Heliyon 2024, Wuhan, China; 63 "
        + "patients) found no difference in death or rebleeding between a TIPS before 72 hours and one between 72 hours and 5 days. Baveno VIII still asks for 72 "
        + "hours, ideally 24: the late window is for when that could not be done. The octreotide keeps running until the TIPS. The hemoglobin has now caught up "
        + "with the blood he lost. Sources: Baveno VIII 5.7, 5.31, 5.32, RA5.7; PMID 38863871.",
      ask: [
        "The earliest TIPS slot is at hour 84. Is it still worth placing?",
        "Yes: {fact:tips.within-1-week} for Child–Pugh B above 7 with active bleeding (Baveno VIII 5.32, weak).",
      ],
    },
    {
      id: "rebleed",
      action: { kind: "rupture", tear: 0.6 },
      cam: "bleed",
      labels: ["VAR"],
      mark: { edges: ["C1a", "C1b"], label: "Bleeding varix" },
      tool: { kind: "trace", range: "beats", deltaLabel: "before the rebleed", bp: true },
      data: "tiles",
      tiles: ["hr", "map", "hb"],
      key: ["map"],
      delta: "slot",
      cite: "Baveno VIII 5.16, 5.17",
      kicker: "Hour 60",
      site: "sin",
      title: "Hematemesis again",
      line: "Within minutes of the hematemesis the heart rate is {hr} and the blood pressure {map}, on octreotide, with the bands in place: this is treatment failure.",
      interact: {
        prompt: "At hour 60 he vomits blood again, on octreotide, with the bands on. What is this?",
        commit: {
          kind: "choose",
          options: [
            {
              text: "A new bleed",
              why: "A rebleed {fact:interval.within-5-days} of the first bleed counts as treatment failure, not a new episode (5.16).",
            },
            {
              text: "A banding ulcer to watch",
              why: "A banding ulcer can bleed (5.47), but {fact:interval.within-5-days} any rebleed counts as treatment failure (5.16), and "
                + "nobody watches it.",
            },
            {
              text: "Treatment failure",
              why: "Rebleeding {fact:interval.within-5-days} counts as treatment failure (Baveno VIII 5.16).",
              right: true,
            },
          ],
        },
      },
      notes: "Ask what this is before what to do. Treatment failure is uncontrolled bleeding or rebleeding {fact:interval.within-5-days}, and with Child–Pugh C and MELD it is one "
        + "of the strongest predictors of death at 6 weeks. This is what the early TIPS prevents: in García-Pagán's trial, rebleeding or failure to control "
        + "happened in 14 of 31 patients on drugs and banding against 1 of 32 with an early TIPS. Monescillo and colleagues (Hepatology 2004, Gran Canaria, "
        + "Spain) showed the same with the HVPG: with an HVPG of {fact:hvpg.ormore-20-mmhg} or more in the first 24 hours, treatment failed in 50% without a TIPS and 12% with one. "
        + "Sources: Baveno VIII 5.16, 5.17; PMID 15382120.",
      ask: ["He rebleeds at hour 60, on octreotide, with bands on. What is this?", "Treatment failure (Baveno VIII 5.16)."],
    },
    {
      id: "salvage",
      params: { tips: { on: true } },
      action: [{ kind: "infuse", fluid: "prbc" }, { kind: "stopBleed" }],
      procedure: "tips",
      cam: "liver",
      ripple: true,
      tool: { kind: "profile", from: "rebleed", fromLabel: "Before TIPS" },
      data: "tiles",
      tiles: ["ppg", "map"],
      key: ["ppg"],
      delta: "rebleed",
      cite: "Baveno VIII 5.35, 5.36, 5.37",
      kicker: "Hour 62",
      site: "sin",
      title: "What now?",
      line: "He needs a salvage TIPS. A covered esophageal stent holds the bleeding until it is in. The portosystemic gradient (PSG) falls to {ppg} and the "
        + "bleeding stops. A rescue TIPS is different: it is for a later rebleed on carvedilol and banding.",
      lineAhead: "A salvage TIPS. A covered esophageal stent will hold the bleeding until it is in, and the portosystemic gradient (PSG) will fall.",
      interact: {
        prompt: "Treatment failure at hour 60. What now?",
        commit: {
          kind: "choose",
          options: [
            { text: "Band again, keep hour 84", why: "This is treatment failure, not a new bleed (5.16). It calls for a salvage TIPS now (5.36)." },
            {
              text: "A TIPS now",
              why: "Failure to control the bleed with drugs and endoscopy is best managed by a salvage TIPS (Baveno VIII 5.36).",
              right: true,
            },
            {
              text: "Balloon, then wait",
              why: "A covered esophageal stent, or a balloon if none, is a bridge to the TIPS, not the treatment (5.35).",
            },
          ],
        },
      },
      notes: "The words matter at the bedside. A salvage TIPS is for bleeding that drugs and endoscopy do not control, and that includes rebleeding {fact:interval.within-5-days}; "
        + "it is discussed whatever the age, Child–Pugh class or MELD, case by case. The word rescue is AASLD 2024's, which uses it for any rebleed despite drugs "
        + "and banding, even in the first days; these notes follow Baveno VIII, where that early rebleed is treatment failure and a rescue TIPS is for a later "
        + "rebleed. A preemptive TIPS is the one he qualified for at hour 10. As the bridge, a dedicated covered self-expanding esophageal stent is preferred "
        + "over balloon tamponade. The Baveno VIII algorithm pairs the salvage TIPS with an evaluation for transplant, so call transplant hepatology now. His "
        + "pressures are compared before and after the stent. Sources: Baveno VIII 4.13, 5.16, 5.35 to 5.37; AASLD 2024.",
      ask: ["Treatment failure at hour 60. What now?", "A salvage TIPS (Baveno VIII 5.36), bridged by a covered esophageal stent if needed (5.35)."],
    },
    {
      id: "week",
      days: 5,
      cam: "liver",
      tool: { kind: "vitals", show: ["hr", "map", "hb"], rail: "hb" },
      data: "tiles",
      tiles: ["hb", "ppg"],
      key: ["hb"],
      delta: "salvage",
      cite: "Baveno VIII 5.7, 5.10, 5.22, 5.27",
      kicker: "Day 7",
      site: "sin",
      title: "Day 7",
      line: "The octreotide stopped when the TIPS went in. The ceftriaxone ran {fact:bleed.antibiotic.duration}; the lactulose continues. His "
        + "hemoglobin is {hb}, so he goes home on iron.",
      interact: {
        prompt: "Which drug stopped when the TIPS went in?",
        commit: {
          kind: "choose",
          options: [
            { text: "Octreotide", why: "The vasoactive drug runs {fact:bleed.vasoactive.days} or until a TIPS (Baveno VIII 5.7).", right: true },
            { text: "Ceftriaxone", why: "The antibiotic is prophylaxis for the bleed, TIPS or not: {fact:bleed.antibiotic.duration}; Baveno VIII leaves the length to the patient (5.10)." },
            { text: "Lactulose", why: "Lactulose clears the blood from the gut and prevents encephalopathy (5.22). It stays." },
          ],
        },
      },
      notes: "The first week, in order: the vasoactive drug for {fact:bleed.vasoactive.days} or until a TIPS; the antibiotic for {fact:bleed.antibiotic.duration}, the duration AASLD 2024 "
        + "gives, while Baveno VIII lets Child–Pugh A patients have a shorter course or none and the ACG's 2026 guideline conditionally suggests {fact:bleed.antibiotic.short}; lactulose; oral "
        + "nutrition as soon as possible; contrast CT or MRI of the abdomen for portal vein thrombosis, hepatocellular carcinoma and the collaterals; anticoagulation held until the bleeding is "
        + "controlled; and iron for blood loss anemia (the Baveno VIII algorithm names a hemoglobin under 10 g/dL). Six-week mortality is the outcome that counts for this bleed. Had there been "
        + "no TIPS, carvedilol and banding would start as the octreotide stopped. Where an HVPG is measured on treatment after a bleed, the response is "
        + "{fact:nsbb.response.after-bleed}, a larger fall than before a bleed. In the study of Feu and colleagues (Lancet 1995, Barcelona; 69 patients on "
        + "propranolol), rebleeding at 1, 2 and 3 years was 4%, 9% and 9% with a fall of 20% or more, against 28%, 39% and 66%; none of the 8 who reached {fact:nsbb.response.hvpg} rebled. "
        + "Sources: Baveno VIII 4.8, 5.7, 5.8, 5.10, 5.12, 5.15, 5.22, 5.26, 5.27, 5.30; AASLD 2024; PMID 7564785.",
      ask: [
        "Which drug stopped when the TIPS went in?",
        "The vasoactive drug, which runs {fact:bleed.vasoactive.days} or until a TIPS (Baveno VIII 5.7).",
      ],
    },
    {
      id: "summary",
      visual: "table",
      cols: ["hr", "map", "hb", "pv", "ppg"],
      asc: false,
      vs: "first",
      rowHead: "Hour",
      of: [
        { id: "door", kicker: "Hour 0", title: "At the door", note: "Hemoglobin not yet fallen" },
        { id: "first-hour", kicker: "Hour 1", title: "Drugs, one unit", note: "Octreotide, ceftriaxone, lactulose" },
        { id: "volume", kicker: "Hour 3", title: "Second unit", note: "Portal pressure rises with volume" },
        { id: "scope", kicker: "Hour 10", title: "Band ligation", note: "Bleeding stopped, pressure unchanged" },
        { id: "slot", kicker: "Hour 58", title: "Waiting for the TIPS", note: "Hemoglobin caught up" },
        { id: "rebleed", kicker: "Hour 60", title: "Rebleed", note: "Treatment failure" },
        { id: "salvage", kicker: "Hour 62", title: "Salvage TIPS", note: "Gradient falls, bleeding stops" },
        { id: "week", kicker: "Day 7", title: "Before discharge", note: "Iron for the anemia" },
      ],
      kicker: "Summary",
      title: "Hour 0 to day 7",
      line: "The heart rate and blood pressure track the blood lost; the hemoglobin lags. Banding stops the bleeding but leaves the portal "
        + "pressure. The TIPS lowers it.",
      notes: "Run down the table with the room. The order of care: the vasoactive drug and the antibiotic at the door, restrictive transfusion to {fact:hb.transfuse.target}, the endoscopy {fact:endoscopy.within-12-hours}, "
        + "and the TIPS decided at the endoscopy, not after a rebleed. His came at hour 62 as a salvage TIPS because the earliest slot was hour 84. Baveno VIII "
        + "asks for 72 hours, ideally 24, and allows a week for him as a weak recommendation. Treatment failure, Child–Pugh C and MELD predict death at 6 weeks. "
        + "Sources: Baveno VIII 5.17, 5.31, 5.32.",
      ask: [
        "Put these in order: band ligation, octreotide, a transfusion target, ceftriaxone, the TIPS decision.",
        "Octreotide and ceftriaxone first, transfusion as needed, band ligation {fact:endoscopy.within-12-hours}, and the TIPS "
          + "decided at the endoscopy.",
      ],
    },
  ],
};

export const BLEED_72H: CopiedDeck = expandFactsIn(BLEED_72H_DATA);
