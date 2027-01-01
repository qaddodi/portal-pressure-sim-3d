// Edit this file directly: no script makes it any more.
// Treat's words: every string the Treat card, its Changes list and its toasts say.
export const TREAT_WORDS = {
  "drugs": [
    {
      "id": "propranolol",
      "label": "Propranolol",
      "note": "Nonselective beta-blocker. β1 lowers cardiac output; β2 blockade leaves α-constriction unopposed in splanchnic arterioles, so portal inflow falls."
    },
    {
      "id": "carvedilol",
      "label": "Carvedilol",
      "note": "NSBB with α1 blockade: also lowers intrahepatic (sinusoidal) tone, so HVPG falls more than with propranolol, at the cost of lower MAP."
    },
    {
      "id": "terlipressin",
      "label": "Terlipressin",
      "note": "Vasopressin analog: strong splanchnic vasoconstriction lowers portal inflow and variceal pressure. Raises systemic resistance, so the mean arterial pressure rises by about 5 to 10 mmHg."
    },
    {
      "id": "octreotide",
      "label": "Octreotide",
      "note": "Somatostatin analog: inhibits vasodilatory splanchnic peptides, causing splanchnic vasoconstriction."
    }
  ],
  "procedures": {
    "band": {
      "label": "Band (EVL)",
      "long": "Endoscopic variceal ligation (band ligation)"
    },
    "balloon": {
      "label": "Balloon tamponade",
      "long": "Balloon tamponade of bleeding varices"
    },
    "tips": {
      "label": "TIPS",
      "long": "Transjugular intrahepatic portosystemic shunt (TIPS)"
    },
    "dips": {
      "label": "DIPS",
      "long": "Direct intrahepatic portosystemic shunt (DIPS)"
    },
    "brto": {
      "label": "BRTO",
      "long": "Balloon-occluded retrograde transvenous obliteration (BRTO)"
    },
    "bato": {
      "label": "BATO",
      "long": "Balloon-occluded antegrade transvenous obliteration (BATO)"
    },
    "dsrs": {
      "label": "Distal splenorenal shunt (DSRS)",
      "long": "Distal splenorenal shunt (DSRS), the selective surgical shunt also called the Warren shunt"
    },
    "paracentesis": {
      "label": "Paracentesis",
      "long": "Large-volume paracentesis"
    }
  },
  "surgical": [
    {
      "id": "warren",
      "key": "dsrs",
      "edge": "S_DSR",
      "proc": "dsrs",
      "label": "Distal splenorenal shunt (DSRS)",
      "the": "distal splenorenal shunt (DSRS)",
      "short": null,
      "sub": "splenic → left renal vein, coronary vein ligated",
      "kw": "distal splenorenal dsrs warren selective surgical shunt coronary left gastric tie ligate varices",
      "done": "Distal splenorenal shunt (DSRS) created: splenic vein → left renal vein, with ligation of the coronary vein."
    },
    {
      "id": "pc-es",
      "key": "portocaval",
      "edge": "S_PC",
      "proc": null,
      "label": "Portocaval, end-to-side",
      "the": "end-to-side portocaval shunt",
      "short": "Portocaval shunt (end-to-side)",
      "sub": "portal vein transected → IVC",
      "kw": "portocaval shunt pcs end to side surgical total diversion ivc",
      "done": "End-to-side portocaval shunt created: the portal vein is transected at the hilum and anastomosed to the IVC."
    },
    {
      "id": "pc-ss",
      "key": "portocaval",
      "edge": "S_PC",
      "proc": null,
      "label": "Portocaval, side-to-side",
      "the": "side-to-side portocaval shunt",
      "short": "Portocaval shunt (side-to-side)",
      "sub": "portal vein in continuity, anastomosed to the IVC",
      "kw": "portocaval shunt pcs side to side surgical ivc liver decompress",
      "done": "Side-to-side portocaval shunt created: the portal vein stays in continuity, so the liver can decompress retrograde through it."
    },
    {
      "id": "mesocaval",
      "key": "mesocaval",
      "edge": "S_MC",
      "proc": null,
      "label": "Mesocaval shunt",
      "the": "mesocaval shunt",
      "short": null,
      "sub": "superior mesenteric vein → IVC",
      "kw": "mesocaval shunt surgical smv ivc graft",
      "done": "Mesocaval shunt created: superior mesenteric vein → IVC."
    },
    {
      "id": "rex",
      "key": "rex",
      "edge": "REX",
      "proc": null,
      "label": "Meso-Rex bypass",
      "the": "Meso-Rex bypass",
      "short": null,
      "sub": "SMV → left portal vein, bypassing the thrombosed trunk",
      "kw": "meso rex mesorex bypass graft shunt surgical left portal vein clot thrombosis pvt",
      "done": "Meso-Rex bypass placed: superior mesenteric vein → left portal vein."
    }
  ],
  "lines": {
    "tabs": [
      [
        "drugs",
        "Drugs"
      ],
      [
        "fluids",
        "Fluids"
      ],
      [
        "procs",
        "Procedures"
      ]
    ],
    "anticoag": [
      "Anticoagulation",
      "Thrombosed veins recanalize gradually."
    ],
    "diuretics": [
      "Diuretics",
      "Spironolactone + furosemide: natriuresis mobilizes ascites."
    ],
    "fluids": [
      [
        "crystalloid",
        "1 L crystalloid",
        "about 25% stays intravascular"
      ],
      [
        "prbc",
        "1 unit PRBC",
        "packed red cells"
      ],
      [
        "albumin",
        "Albumin",
        "raises oncotic pressure"
      ]
    ],
    "procSubs": {
      "band": "on the esophageal varices",
      "balloon": "gastric balloon first, then esophageal",
      "tips": "right portal vein → right hepatic vein",
      "dips": "portal vein → intrahepatic IVC",
      "brto": "occlude the gastrorenal shunt",
      "paracentesis": "drain ascites",
      "splenicEmbolization": "partial splenic artery embolization",
      "splenectomy": "spleen removed",
      "splenicLigation": "splenic artery tied, spleen left in",
      "ldlt": "a healthy graft in place of this liver",
      "hemi": "portal vein branch → IVC, on a graft"
    },
    "spleenOrders": [
      [
        1,
        "Splenic embolization",
        "partial splenic artery embolization",
        "Partial splenic embolization"
      ],
      [
        2,
        "Splenectomy",
        "spleen removed",
        "Splenectomy"
      ]
    ],
    "toasts": {
      "balloonUp": "The gastric balloon is already up; the esophageal balloon is the second step, in the varices card.",
      "balloonDone": "Gastric balloon inflated. The esophageal balloon is the second step, in the varices card.",
      "tipsHave": "The TIPS is already in place.",
      "tipsDone": "TIPS placed: right portal vein → right hepatic vein.",
      "dipsHave": "The DIPS is already in place.",
      "dipsDone": "DIPS placed: portal vein → IVC, through the caudate lobe.",
      "dipsGraft": "This liver is a graft: its shunt from the portal vein to the IVC is the hemiportocaval shunt.",
      "graftOut": "The graft is out and the patient's own liver is back.",
      "graftDone": "Living-donor graft in place. The spleen, collaterals and ascites are the recipient's own.",
      "hemiNoGraft": "A hemiportocaval shunt is made with a graft: place the living-donor transplant first.",
      "hemiOut": "The hemiportocaval shunt is closed.",
      "hemiDone": "Hemiportocaval shunt made: portal vein → IVC.",
      "ligationDone": "Splenic artery ligated. The spleen stays in.",
      "ligationOut": "The splenic artery is open again.",
      "brtoNone": "There is no gastrorenal shunt (see Advanced › anatomical variants).",
      "brtoHave": "The gastrorenal shunt is already occluded; the Fundal varices card takes it down.",
      "brtoDone": "BRTO: the gastrorenal shunt is occluded and the fundal varices are obliterated."
    },
    "labels": {
      "gastricBalloon": "Gastric balloon",
      "tips": "TIPS",
      "dips": "DIPS",
      "brto": "BRTO",
      "spleenUntreated": "Spleen untreated",
      "clearAll": "Clear all changes",
      "clear": "Clear all",
      "nothing": [
        "Nothing changed yet.",
        " Move a slider or treat, and it shows here."
      ],
      "aboutThis": "About this patient",
      "yours": "Your changes",
      "changes": "Changes",
      "treat": "Treat",
      "showIt": "Show it on the figure",
      "undoThis": "Undo this change"
    },
    "rex": {
      "had": "A Meso-Rex bypass is already in place.",
      "patent": "The portal trunk is patent: a Meso-Rex bypass is for a thrombosed trunk.",
      "leftClot": "The left portal vein is thrombosed: there is no patent Rex recess for the anastomosis."
    }
  }
} as const;
