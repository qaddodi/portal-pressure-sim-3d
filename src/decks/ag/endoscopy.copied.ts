// Copied from src/ui/decks/ of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The deck as the 2D app holds it, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const ENDOSCOPY_DATA: CopiedDeck = {
 "id": "endoscopy",
 "level": "advanced",
 "title": "What the scope sees",
 "minutes": 9,
 "summary": "What the endoscopist sees and decides: varix size and red wale marks, the Sarin classes of gastric varices, gastropathy against GAVE, the banding " +
  "ulcer, ectopic varices, and why a varix flattened by insufflation is no better.",
 "objectives": [
  "Tell small ({fact:varix.small}) from large ({fact:varix.large}) varices, and read red wale marks separately",
  "Name the Sarin classes of gastric varices and which are managed as esophageal",
  "Tell gastropathy from GAVE, and manage a bleeding banding ulcer or ectopic varix",
  "Explain why a flatter varix under insufflation is not milder portal hypertension"
 ],
 "checks": [
  [
   "When is a varix called large?",
   "At {fact:varix.large}; a varix {fact:varix.small} is small. Red wale marks are a separate finding and do not change the size grade."
  ],
  [
   "Which gastric varices are managed like esophageal varices?",
   "GOV1, which continue from the esophagus along the lesser curve. GOV2 and IGV1 are cardiofundal and are treated differently."
  ],
  [
   "A patient with cirrhosis needs repeated transfusions for GAVE. What is the treatment?",
   "Endoscopic therapy, with band ligation preferred over argon plasma coagulation (Baveno VIII 5.43). Lowering the portal pressure does not treat GAVE."
  ],
  [
   "The varix looks flatter at endoscopy. Has the portal hypertension improved?",
   "No. Insufflation changes how the varix looks, not the portal pressure. The HVPG and the intravariceal pressure are unchanged."
  ]
 ],
 "topic": "more",
 "short": "What the scope sees",
 "head": "Endoscopy",
 "slides": [
  {
   "id": "size",
   "preset": "cirr-decomp",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "scope",
    "open": true
   },
   "vignette": "A 61-year-old man with alcohol-associated cirrhosis has ascites that is controlled on spironolactone and furosemide. He is undergoing surveillance "
     + "upper endoscopy (EGD), and his varices are to be sized.",
   "compare": [
    {
     "label": "Small",
     "preset": "csph",
     "title": "A small varix is narrower and straighter than a large one"
    },
    {
     "label": "Large",
     "own": true
    }
   ],
   "kicker": "Size and signs",
   "title": "A large varix is wider and more tortuous than a small one",
   "line": "A varix {fact:varix.small} is small and one {fact:varix.large} is large; this one measures {varix}.",
   "notes": "Here a varix is graded by size alone, and AASLD 2024 also names a medium grade. AASLD 2024 classes large varices, and small varices with red wale "
     + "marks or in Child–Pugh C cirrhosis, as high risk and calls for primary prophylaxis. The small varix is in the patient with clinically significant "
     + "portal hypertension (CSPH); the large varix is in the decompensated patient shown first, and the same patient is used throughout.",
   "ask": [
    "What size separates a small varix from a large one?",
    "A small varix is {fact:varix.small} and a large one is {fact:varix.large}."
   ]
  },
  {
   "id": "red",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "scope",
    "open": true
   },
   "compare": [
    {
     "label": "No red wale marks",
     "tool": {
      "red": false
     }
    },
    {
     "label": "Red wale marks",
     "own": true
    }
   ],
   "kicker": "Size and signs",
   "title": "Red wale marks are a separate finding, not another size",
   "line": "Red wale marks raise the bleeding risk of a varix of any size and do not change its size grade.",
   "notes": "Red wale marks are areas of wall thinning on the varix; cherry-red spots are another red sign. AASLD 2024 counts such a varix as high risk, and the "
     + "risk of a first bleed also rises with varix size and Child–Pugh class. In this patient the marks appear as the wall stress nears the tear "
     + "stress (70% of it); they can also be shown on a small varix, because red wale marks and size are separate findings.",
   "ask": [
    "A small varix has red wale marks. Does that make it large?",
    "No. Size and red wale marks are separate findings, and a small varix with red wale marks is already high risk."
   ]
  },
  {
   "id": "classes",
   "cam": "fundus",
   "labels": [
    "LGV"
   ],
   "terms": [
    "gv"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Sarin classes",
    "ticks": false,
    "lead": "Classified by location.",
    "rule": "Baveno VIII 5.38",
    "rows": [
     "**GOV1**, along the lesser curvature",
     "**GOV2**, toward the fundus",
     "**IGV1**, isolated in the fundus",
     "**IGV2**, elsewhere in the stomach"
    ]
   },
   "question": "A varix runs on from the esophagus down the lesser curve. Is it treated like an esophageal varix?",
   "kicker": "Where they lie",
   "title": "GOV1 follow esophageal rules; cardiofundal varices do not",
   "line": "Gastric varices are named by where they lie: GOV1 continue down the lesser curve, GOV2 run toward the fundus, IGV1 sit alone in the fundus and IGV2 lie elsewhere in the stomach.",
   "notes": "Baveno VIII recommends the Sarin classification for every gastric varix, to report them the same way, judge the bleeding risk and choose the "
     + "treatment. GOV1 are managed like esophageal varices. GOV2 and IGV1 are the cardiofundal varices: a bleed from one is a high-risk event, stopped with "
     + "cyanoacrylate or EUS-guided therapy and followed as soon as possible by a TIPS, with or without embolization. Before any bleed, a patient with gastric "
     + "varices has CSPH and is given a nonselective beta-blocker (NSBB), carvedilol preferred. The endoscope here stays in the esophagus, so the fundus is "
     + "shown from outside. The {talk:gastric-varices} talk follows one patient with a fundal varix. Sources: Baveno VIII 5.38, 5.39, 5.40, 5.41, 3.21.",
   "ask": [
    "Which gastric varices are managed like esophageal varices?",
    "GOV1, which continue from the esophagus along the lesser curve."
   ]
  },
  {
   "id": "phg",
   "cam": "fundus",
   "labels": [
    "LGV"
   ],
   "terms": [
    "gv"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Two red stomachs",
    "ticks": false,
    "lead": "Told apart at endoscopy, because the treatments differ.",
    "rule": "Baveno VIII 5.43, 5.44",
    "rows": [
     "**Portal hypertensive gastropathy**: a mosaic pattern with red spots, mostly in the fundus and body; lower the portal pressure",
     "**GAVE**: red stripes or spots in the antrum; treat at endoscopy, band ligation over argon plasma coagulation"
    ]
   },
   "question": "He oozes from a red stomach. Will lowering the portal pressure stop it?",
   "kicker": "Gastropathy",
   "title": "Gastropathy follows the portal pressure; GAVE does not",
   "line": "Portal hypertensive gastropathy is treated by lowering the portal pressure, with an NSBB first and a TIPS for severe or refractory bleeding. GAVE is " +
    "not a lesion of portal pressure and is treated at endoscopy.",
   "notes": "Baveno VIII keeps the earlier statement that gastropathy and GAVE must be told apart, because their treatments differ. Baveno VIII puts the NSBB first "
     + "for gastropathy and calls the TIPS its most effective rescue; endoscopic therapy is kept for focal lesions or salvage, because it does not lower the "
     + "portal pressure where it was. For GAVE that needs repeated transfusion, band ligation is recommended over argon plasma coagulation: it eradicates the "
     + "lesions more often and in fewer sessions, with less rebleeding, fewer admissions and fewer transfusions. Gastropathy occurs only with portal "
     + "hypertension, mostly as a mosaic pattern in the proximal stomach; GAVE lies in the antrum and also occurs without portal hypertension. In a series of "
     + "patients given a TIPS, gastropathy improved and GAVE did not (Kamath, Gastroenterology 2000). The model has no gastric mucosa, so the card carries the "
     + "difference. Sources: Baveno VIII 5.43, 5.44; PMID 10784589.",
   "ask": [
    "A patient with cirrhosis bleeds from GAVE. Will a TIPS help?",
    "No. GAVE does not respond to lowering the portal pressure; it is treated at endoscopy, with band ligation preferred when transfusions are repeated."
   ]
  },
  {
   "id": "ulcer",
   "cam": "gej",
   "labels": [
    "VAR"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Bleeding from a banding ulcer",
    "ticks": false,
    "lead": "Chosen for each patient.",
    "rule": "Baveno VIII 5.47, 5.48",
    "rows": [
     "A vasoactive drug",
     "Endoscopic hemostasis",
     "A temporary stent or balloon tamponade",
     "A rescue TIPS with embolization, above all when the MELD is above 18 or the banding was an emergency",
     "No routine PPI to prevent it"
    ]
   },
   "vignette": "A 58-year-old man with alcohol-associated cirrhosis had his large varices banded last week. Today he vomits blood.",
   "caseQ": "His varices were banded. What is bleeding now?",
   "kicker": "After banding",
   "title": "A bleed after banding can come from the banding ulcer",
   "line": "Banding leaves ulcers, and bleeding from one is rare but serious. It is managed case by case, and a TIPS is the rescue.",
   "notes": "Baveno VIII calls bleeding from a post-banding ulcer rare but serious and names the steps, chosen for each patient: a vasoactive drug, endoscopic " +
    "hemostasis, a temporary esophageal stent or balloon tamponade, and a rescue TIPS with embolization when needed, above all in high-risk patients (a "
      + "MELD above 18, or banding done as an emergency). The evidence is too thin to recommend a proton pump inhibitor routinely to prevent these ulcers or "
      + "their bleeding. The model draws the varix, not the ulcer, so the card carries the steps. Sources: Baveno VIII 5.47, 5.48.",
   "ask": [
    "Should every patient get a PPI after banding to prevent ulcer bleeding?",
    "No. Baveno VIII finds the evidence too thin to recommend it routinely (5.48)."
   ]
  },
  {
   "id": "ectopic",
   "cam": "rectum",
   "labels": [],
   "terms": [],
   "site": "sin",
   "marks": [
    {
     "edges": [
      "C4"
     ],
     "label": "Rectal varices",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "question": "Blood at the stoma of a patient with cirrhosis. Could it be a varix?",
   "kicker": "Elsewhere",
   "title": "Varices can open anywhere portal and systemic veins meet",
   "line": "Ectopic varices are collaterals outside the esophagus and stomach: in the duodenum, the rectum or around a stoma. A bleed from one is treated at " +
    "endoscopy or from inside the veins, with a TIPS or transvenous obliteration.",
   "notes": "Baveno VIII advises either endovascular treatment (a TIPS or transvenous obliteration) or endoscopic treatment for ectopic varices; the evidence is " +
   "case series (level of evidence 4). Reviews define them as dilated portosystemic collaterals outside the gastroesophageal region. Duodenal " +
    "varices occur most often with extrahepatic portal vein obstruction. Rectal varices lie above the dentate line and collapse with pressure, unlike " +
    "hemorrhoids, and portal hypertension does not make hemorrhoids more common. Stomal varices give a purple ring around the stoma, as after colectomy for " +
    "" +
    "ulcerative colitis in primary sclerosing cholangitis (Clinicopathological features and treatment of ectopic varices with portal hypertension). The "
      + "figure shows the rectal veins carrying portal flow to the systemic veins. Sources: Baveno VIII 5.42; PMC3170857.",
   "ask": [
    "Where do ectopic varices form?",
    "Outside the gastroesophageal region: most often the duodenum, the rectum and around a stoma."
   ]
  },
  {
   "id": "air",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "scope",
    "open": true,
    "readings": true
   },
   "whatIf": {
    "label": "Insufflation pressure",
    "tool": "air",
    "min": 0,
    "max": 20,
    "step": 1,
    "unit": "mmHg"
   },
   "kicker": "Insufflation",
   "title": "Insufflation flattens the varix and lowers its transmural pressure",
   "line": "Insufflation raises the intraluminal pressure around the varix, so it looks narrower, and at a high enough pressure it looks flat.",
   "notes": "The intraluminal (esophageal) pressure from insufflation is varied from {fact:pressure.range-0-to-20-mmhg}, a teaching range rather than a clinical " +
   "one; it is not a setting on an endoscope. The varix keeps its size grade, because its resting diameter does not change; only its apparent size " +
    "does. The intravariceal pressure and the HVPG are held constant, a teaching assumption rather than a claim that insufflation never changes the " +
    "circulation. This is not advice to insufflate until a varix flattens. Transmural pressure is the intravariceal pressure minus the intraluminal "
      + "pressure, so the transmural pressure, and the wall tension with it, falls as the varix looks narrower. Variceal wall tension depends on the transmural "
      + "pressure, the diameter and the wall thickness. An insufflation pressure of about 9 mmHg was reported in one diagnostic study (Ushimaru et al., Sci "
      + "Rep 2020), with a wide spread; that is context, not a dose. Sources: AASLD 2024; PMID 33097772.",
   "ask": [
    "The intravariceal pressure is 18 mmHg and the intraluminal pressure is 10 mmHg. What is the transmural pressure?",
    "8 mmHg: the intravariceal pressure minus the intraluminal pressure (18 − 10)."
   ]
  },
  {
   "id": "flat",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "scope",
    "open": true,
    "readings": true,
    "air": 10
   },
   "whatIf": {
    "label": "Insufflation pressure",
    "tool": "air",
    "min": 0,
    "max": 20,
    "step": 1,
    "unit": "mmHg"
   },
   "question": "If the varix looks flatter, has the portal hypertension improved?",
   "kicker": "Insufflation",
   "title": "A flatter varix does not mean milder portal hypertension",
   "line": "A flatter varix can reflect a higher intraluminal pressure, not improved portal hypertension; the HVPG is still {hvpg}.",
   "notes": "The intravariceal pressure is held the same across the insufflation pressures shown. More air in the esophagus can flatten a varix, so compare views "
     + "obtained at similar degrees of insufflation before concluding that it has regressed: a varix that looks smaller at a later endoscopy may only have "
     + "been examined with more insufflation.",
   "ask": [
    "The varix flattens with insufflation. Has the HVPG changed?",
    "No. Insufflation changes how the varix looks, not the portal pressure."
   ]
  },
  {
   "id": "bridge",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "terms": [
    "varix"
   ],
   "site": "sin",
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "scope",
    "open": true,
    "readings": true,
    "air": 10
   },
   "kicker": "Pressure",
   "title": "Endoscopy shows the varix, not the portal pressure behind it",
   "line": "Endoscopy grades the varix; how to lower the portal pressure behind it is taught in {talk:next-bleed}.",
   "notes": "Endoscopy grades and treats the varix, but it does not measure the portal pressure; the HVPG does. NSBBs, endoscopic variceal ligation (EVL) and TIPS "
     + "are taught in “Lowering portal pressure”.",
   "ask": [
    "What does the HVPG tell you that endoscopy does not?",
    "The portal pressure behind the varix, which stays high however the varix looks."
   ]
  }
 ]
};
export const ENDOSCOPY: CopiedDeck = expandFactsIn(ENDOSCOPY_DATA);
