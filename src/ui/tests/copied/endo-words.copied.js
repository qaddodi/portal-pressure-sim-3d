// Copied from the 2D app at b3058ef3 (instruments.js createEndoscopy, eus-ppg.js, dock.js). Kept here since 28 Nov 2026: edit this file directly.
export const ENDO_WORDS = {
  "position": "Distal esophagus · 36 cm",
  "gradeTip": "Small, <5 mm; Large, ≥5 mm.",
  "redTip": "In the model, red wale marks and cherry-red spots appear once the wall stress exceeds 70% of the rupture threshold.",
  "noBand": "No varices to band",
  "viewAria": "Endoscopic view",
  "switchAria": "Endoscopy view",
  "eusIdle": "EUS-guided portal pressure gradient: portal and hepatic vein pressures measured transgastrically with one needle.",
  "eusBusy": "A procedure is in progress on the figure. Wait for it to finish.",
  "eusAria": "Measure EUS-PPG on the anatomy",
  "tiles": {
    "bands": "Bands",
    "bandsX": " placed",
    "grade": "Grade",
    "diameter": "Diameter",
    "wall": "Wall",
    "wallX": " thickness",
    "stigmata": "Stigmata"
  },
  "red": {
    "word": "Red wale",
    "more": ", cherry spots",
    "none": "None"
  },
  "corner": {
    "noVarices": "No varices",
    "banded": "Banded",
    "noRed": "No red wale marks"
  },
  "figs": {
    "cherry": "Cherry spots",
    "redSpots": "Red spots",
    "yes": "Yes",
    "no": "No"
  },
  "eusButton": "Measure EUS-PPG",
  "measure": "Measure",
  "eusName": "EUS-PPG",
  "eusKeys": [
    [
      "pv",
      "PV"
    ],
    [
      "hv",
      "HV"
    ],
    [
      "ppg",
      "EUS-PPG"
    ]
  ],
  "eusSite": "Site: left portal vein (LPV) minus left hepatic vein (LHV), through the stomach.",
  "eusDone": [
    " (on the HVPG's lines, a model reference). EUS-PPG = LPV − LHV = ",
    " − ",
    " = ",
    " mmHg."
  ],
  "eusLast": [
    " mmHg (PV ",
    ", HV ",
    "). Measure again."
  ],
  "pressures": [
    {
      "name": "Intravariceal",
      "title": "Intravariceal pressure."
    },
    {
      "name": "Intraluminal",
      "title": "Intraluminal esophageal pressure around the varix, set by insufflation (simulated)."
    },
    {
      "name": "Transmural",
      "title": "Transmural pressure = intravariceal − intraluminal pressure: the pressure that distends the varix wall."
    }
  ]
};
