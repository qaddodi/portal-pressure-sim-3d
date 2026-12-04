// Copied from src/ui/anatomy.js, stage-label-items.js and presenter-words.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The names, short forms, priorities and key words are the 2D app's, character for character.
// content hash 74c3e69b69ad

export const LABEL_NAMES = {
  "CALLOUTS": {
    "free": {
      "kicker": "FHVP",
      "unit": "mmHg"
    },
    "wedge": {
      "kicker": "WHVP",
      "unit": "mmHg"
    },
    "result": {
      "kicker": "HVPG",
      "unit": "mmHg"
    }
  },
  "KEY_COLOURS": {
    "light": {
      "vel-slow": "#D8B26A",
      "vel-fast": "#6E4FB0",
      "ramp-oxygen": "#3A4F8F 0, #6E6A9F .35, #A9578A .65, #D2386F .9, #DC2F5E 1",
      "delta-low": "#2D6CDF",
      "delta-mid": "#9696A0",
      "delta-high": "#D22846",
      "origin-smv": "#E69929",
      "origin-imv": "#179E8C",
      "origin-spleen": "#7D5CDB",
      "origin-artery": "#D63347",
      "origin-systemic": "#708FBF",
      "fp-raw": "#D9731F",
      "fp-clear": "#2BB5A0",
      "flow-normal": "#16988F",
      "flow-reversed": "#EC7424",
      "ramp-pressure": "#B8D5ED 0, #85B6E9 5, #6787E8 10, #925CDD 12, #A4216E 20, #680C2F 30",
      "ramp-flow": "#9CC7B5 0, #72BFA4 .25, #3EAA98 .5, #1E6F8C .75, #1B366A 1",
      "ramp-velocity": "#C9973F 0, #E2CF9A .2, #5DB4A4 .5, #9A7ED6 .8, #4A2A8C 1",
      "ramp-heat": "#B4B8C2 0, #F4D35E .12, #F08A24 .45, #D7263D .75, #6E0B2E 1",
      "ramp-drop": "#DCE6D2 0, #A8C97A .3, #4F8C3C .65, #1D4724 1"
    },
    "soft": {
      "vel-slow": "#D8B26A",
      "vel-fast": "#6E4FB0",
      "ramp-oxygen": "#3A4F8F 0, #6E6A9F .35, #A9578A .65, #D2386F .9, #DC2F5E 1",
      "delta-low": "#2D6CDF",
      "delta-mid": "#9696A0",
      "delta-high": "#D22846",
      "origin-smv": "#E69929",
      "origin-imv": "#179E8C",
      "origin-spleen": "#7D5CDB",
      "origin-artery": "#D63347",
      "origin-systemic": "#708FBF",
      "fp-raw": "#D9731F",
      "fp-clear": "#2BB5A0",
      "flow-normal": "#16988F",
      "flow-reversed": "#EC7424",
      "ramp-pressure": "#8DB8E2 0, #6A9FDE 5, #6787E8 10, #925CDD 12, #A4216E 20, #680C2F 30",
      "ramp-flow": "#9CC7B5 0, #72BFA4 .25, #3EAA98 .5, #1E6F8C .75, #1B366A 1",
      "ramp-velocity": "#C9973F 0, #E2CF9A .2, #5DB4A4 .5, #9A7ED6 .8, #4A2A8C 1",
      "ramp-heat": "#B4B8C2 0, #F4D35E .12, #F08A24 .45, #D7263D .75, #6E0B2E 1",
      "ramp-drop": "#DCE6D2 0, #A8C97A .3, #4F8C3C .65, #1D4724 1"
    },
    "dark": {
      "vel-slow": "#D8B26A",
      "vel-fast": "#6E4FB0",
      "ramp-oxygen": "#3A4F8F 0, #6E6A9F .35, #A9578A .65, #D2386F .9, #DC2F5E 1",
      "delta-low": "#2D6CDF",
      "delta-mid": "#9696A0",
      "delta-high": "#D22846",
      "origin-smv": "#E69929",
      "origin-imv": "#179E8C",
      "origin-spleen": "#7D5CDB",
      "origin-artery": "#D63347",
      "origin-systemic": "#708FBF",
      "fp-raw": "#D9731F",
      "fp-clear": "#2BB5A0",
      "flow-normal": "#2CC5BD",
      "flow-reversed": "#FF8C42",
      "ramp-pressure": "#D7E7F4 0, #9DC9F7 5, #7BA1FC 10, #A074F4 12, #BD2C92 20, #B31553 30",
      "ramp-flow": "#9CC7B5 0, #72BFA4 .25, #3EAA98 .5, #1E6F8C .75, #3F5C94 1",
      "ramp-velocity": "#C9973F 0, #E2CF9A .2, #5DB4A4 .5, #9A7ED6 .8, #684DB1 1",
      "ramp-heat": "#B4B8C2 0, #F4D35E .12, #F08A24 .45, #D7263D .75, #9E3D55 1",
      "ramp-drop": "#DCE6D2 0, #A8C97A .3, #4F8C3C .65, #456F4A 1"
    }
  },
  "LABEL_STYLE": {
    "KEY": {
      "TYPE": {
        "gap": 0.55,
        "padTop": 0.22,
        "padX": 14,
        "padBottom": 0.26,
        "weight": 400,
        "floor": 12,
        "scale": 0.9,
        "line": 1.25
      },
      "GRAD": {
        "gap": 0.2,
        "padTop": 0.28,
        "padX": 14,
        "padBottom": 0.34,
        "floor": 12,
        "scale": 0.78,
        "barW": 4,
        "barH": 0.5
      },
      "BAR": {
        "w": 4.4,
        "h": 0.55
      },
      "SWATCH": {
        "w": 1.1,
        "h": 0.4,
        "radius": 0.2
      },
      "CAP": {
        "floor": 12,
        "perPzh": 1.733,
        "max": 21
      },
      "DOCK": {
        "aboveWide": 8,
        "aboveSide": 4,
        "pillH": 44,
        "phoneSide": 21,
        "phoneRow": 21,
        "phoneMinH": 38,
        "phoneUp": 65,
        "tabLeftShare": 0.15,
        "tabLeftPx": 13,
        "tabRow": 29,
        "tabUp": 73
      }
    },
    "LEGEND": {
      "width": 168,
      "height": 30,
      "barTop": 4,
      "barHeight": 8,
      "barRadius": 2,
      "tickTop": 12,
      "tickHeight": 3,
      "numTop": 15,
      "numWeight": 600,
      "captionBelow": 1599
    },
    "ROLES": {
      "cap": [
        12,
        12
      ],
      "lab": [
        12,
        14
      ],
      "body": [
        14,
        16
      ],
      "val": [
        16,
        22
      ],
      "big": [
        20,
        32
      ],
      "title": [
        28,
        44
      ]
    },
    "FLUID_FROM": 390,
    "FLUID_SPAN": 510,
    "ROLE_VAL_FROM": 13,
    "ROLE_LAB_FROM": 10.5,
    "LABEL_K": 1.5,
    "LINE_H": 1.24,
    "BASELINE": 0.78,
    "PAD": {
      "x": 3,
      "y": 2
    },
    "NAME": {
      "size": 11.5,
      "weight": 600
    },
    "VALUE": {
      "size": 14,
      "weight": 650
    },
    "NAME_TO_VALUE": 4,
    "UNIT": {
      "size": 10,
      "weight": 500,
      "gap": 2.5
    },
    "DELTA": {
      "size": 10.5,
      "weight": 650,
      "gap": 6
    },
    "REVERSED": {
      "size": 12,
      "weight": 650,
      "gap": 5
    },
    "ORGAN": {
      "size": 9.5,
      "weight": 600,
      "track": 0.06,
      "padX": 2,
      "padY": 1
    },
    "ORGAN_PHONE": {
      "maxWidth": 760,
      "mixPercent": 68
    },
    "HALO": {
      "min": 2,
      "perK": 3
    },
    "RING": {
      "r": 2.4,
      "stroke": 1.3
    },
    "LEADER_WIDTH": 1,
    "TAP_DIM": 0.65,
    "LOOKS": {
      "light": {
        "stage-bg": "#F1EBE0",
        "surface": "#FCF9F3",
        "hairline": "rgba(70, 52, 30, .10)",
        "text": "#1B1710",
        "text-2": "#463F34",
        "text-3": "#5A5347",
        "accent-ink": "#243C96",
        "ok": "#157A58",
        "caution": "#B07A0A",
        "danger": "#C23F2A",
        "flow-reversed": "#EC7424",
        "leader": "rgba(44, 38, 30, .5)",
        "label-halo": "rgba(241, 235, 224, .92)",
        "label-panel": "rgba(241, 235, 224, .74)",
        "tr-wedge": "#C98500",
        "tr-hv": "#2A78D6"
      },
      "soft": {
        "stage-bg": "#DDD0B9",
        "surface": "#F0E9DC",
        "hairline": "rgba(70, 52, 30, .11)",
        "text": "#1F1A12",
        "text-2": "#463E31",
        "text-3": "#585043",
        "accent-ink": "#2A4399",
        "ok": "#0F6B57",
        "caution": "#845200",
        "danger": "#AA3622",
        "flow-reversed": "#EC7424",
        "leader": "rgba(40, 42, 52, .42)",
        "label-halo": "rgba(228, 218, 200, 0.9)",
        "label-panel": "rgba(228, 218, 200, 0.72)",
        "tr-wedge": "#C98500",
        "tr-hv": "#2A78D6"
      },
      "dark": {
        "stage-bg": "#1A1917",
        "surface": "#242321",
        "hairline": "rgba(255, 244, 228, .09)",
        "text": "#EEEBE5",
        "text-2": "#B7B1A8",
        "text-3": "#A69E95",
        "accent-ink": "#A5BAFF",
        "ok": "#34C38F",
        "caution": "#F0B43C",
        "danger": "#F2634D",
        "flow-reversed": "#FF8C42",
        "leader": "rgba(236, 228, 214, .42)",
        "label-halo": "rgba(26, 25, 23, .9)",
        "label-panel": "rgba(26, 25, 23, .72)",
        "tr-wedge": "#EDA100",
        "tr-hv": "#5CA4F2"
      },
      "navy": {
        "stage-bg": "#0E1422",
        "surface": "#161E30",
        "hairline": "rgba(200, 215, 255, .08)",
        "text": "#E9EDF6",
        "text-2": "#A9B2C7",
        "text-3": "#8F99B3",
        "accent-ink": "#A5BAFF",
        "ok": "#34C38F",
        "caution": "#F0B43C",
        "danger": "#F2634D",
        "flow-reversed": "#FF8C42",
        "leader": "rgba(200, 212, 240, .42)",
        "label-halo": "rgba(11, 17, 32, .9)",
        "label-panel": "rgba(14, 20, 34, .72)",
        "tr-wedge": "#EDA100",
        "tr-hv": "#5CA4F2"
      },
      "black": {
        "stage-bg": "#000000",
        "surface": "#0D0D0E",
        "hairline": "rgba(255, 255, 255, .1)",
        "text": "#F4F4F5",
        "text-2": "#B6B6BC",
        "text-3": "#9C9CA4",
        "accent-ink": "#A5BAFF",
        "ok": "#34C38F",
        "caution": "#F0B43C",
        "danger": "#F2634D",
        "flow-reversed": "#FF8C42",
        "leader": "rgba(230, 230, 235, .42)",
        "label-halo": "rgba(0, 0, 0, .9)",
        "label-panel": "rgba(0, 0, 0, .72)",
        "tr-wedge": "#EDA100",
        "tr-hv": "#5CA4F2"
      }
    },
    "CATH": {
      "CARD": {
        "gap": 1,
        "padTop": 7,
        "padX": 16,
        "padBottom": 8,
        "border": 2,
        "radius": 14
      },
      "PRESENTING": {
        "padTop": 7,
        "cap": 1.7,
        "padX": 16,
        "padBottom": 8,
        "radius": 14
      },
      "NAME": {
        "weight": 700,
        "size": 12,
        "track": 0.06,
        "resultTrack": 0.02
      },
      "NUMBER": {
        "size": 26,
        "line": 1.1,
        "weight": 700
      },
      "UNIT": {
        "size": 12,
        "weight": 600,
        "lift": -2
      },
      "CAUTION_MIX": 70,
      "STACK": {
        "gap": 10,
        "beside": 4,
        "tightGap": 6,
        "tightRow": {
          "gap": 5,
          "padTop": 4,
          "padX": 10,
          "padBottom": 5,
          "radius": 11,
          "numberSize": 17
        },
        "tightBelow": 300,
        "swapDy": 4,
        "besideAt": 4,
        "top": 70,
        "topPad": 6,
        "off": 16
      },
      "BAND": {
        "top": 6,
        "bottom": 6
      },
      "BRACE": {
        "width": 22,
        "stroke": 2,
        "x0": 2,
        "x1": 9,
        "x2": 2,
        "x3": 9,
        "x4": 20
      },
      "LEAD": {
        "stroke": 1.6,
        "dotR": 4.5,
        "dotStroke": 1.5
      },
      "MS": {
        "small": 240,
        "surface": 420,
        "goneMs": 450,
        "braceDelay": 650,
        "calcDelay": 750
      },
      "RISE": 6,
      "EASE_MOVE": [
        0.5,
        0,
        0.5,
        1
      ],
      "EASE_ARRIVE": [
        0.2,
        0.8,
        0.2,
        1
      ]
    }
  },
  "SHORT": {
    "AO": "Aorta",
    "HA": "Hepatic artery",
    "INT": "Bowel",
    "COL": "Colon",
    "SPL": "Spleen",
    "STO": "Stomach",
    "SMV": "Superior mesenteric vein",
    "IMV": "Inferior mesenteric vein",
    "SV": "Splenic vein",
    "LGV": "Left gastric vein",
    "CONF": "Portal vein",
    "PVH": "Hilar portal vein",
    "RPV": "Right portal vein",
    "LPV": "Left portal vein",
    "VAR": "Varices",
    "GV": "Fundal varices",
    "SIN_R": "Right sinusoids",
    "SIN_L": "Left sinusoids",
    "CV_R": "Right central vein",
    "CV_L": "Left central vein",
    "W_R": "Right wedge",
    "W_M": "Middle wedge",
    "W_L": "Left wedge",
    "RHV": "Right hepatic vein",
    "MHV": "Middle hepatic vein",
    "LHV": "Left hepatic vein",
    "IVCI": "Lower IVC",
    "IVCS": "IVC",
    "RA": "Right atrium",
    "SVC": "SVC",
    "AZY": "Azygos",
    "UPPV": "Upper body",
    "LOWV": "Lower body",
    "ILI": "Iliac vein",
    "EPI": "Umbilicus",
    "KID_L": "Left kidney",
    "KID_R": "Right kidney",
    "LRV": "Left renal vein",
    "RRV": "Right renal vein"
  },
  "ABBR": {
    "HA": "HA",
    "CONF": "PV",
    "PVH": "PV",
    "RPV": "RPV",
    "LPV": "LPV",
    "SV": "SV",
    "RHV": "RHV",
    "MHV": "MHV",
    "LHV": "LHV",
    "LGV": "LGV",
    "SMV": "SMV",
    "IMV": "IMV",
    "IVCI": "IVC",
    "RA": "RA",
    "LRV": "LRV",
    "RRV": "RRV"
  },
  "LABEL_VESSEL": {
    "HA": "A_HEP",
    "CONF": "PV_TRUNK",
    "SMV": "SMV_CONF",
    "SV": "V_SPL",
    "IMV": "V_IMV",
    "LGV": "LGV_CONF",
    "RPV": "PVH_R_2",
    "LPV": "PVH_L",
    "SIN_R": "SIN_RR",
    "SIN_L": "SIN_LL",
    "RHV": "RHV_IVC_1",
    "MHV": "MHV_IVC",
    "LHV": "LHV_IVC",
    "IVCS": "IVCS_RA",
    "IVCI": "IVC_IS_1",
    "SVC": "SVC_RA",
    "AZY": "AZY_SVC",
    "LRV": "LRV_IVC",
    "ILI": "ILI_IVC",
    "VAR": "C1a",
    "TIPS": "TIPS",
    "DIPS": "DIPS"
  },
  "CHIP_NODES": [
    "CONF",
    "SV",
    "SMV",
    "SIN_R",
    "RHV",
    "IVCS",
    "IVCI",
    "RA",
    "VAR"
  ],
  "ORGAN_NAMES": [
    "Liver",
    "Stomach",
    "Spleen",
    "Colon",
    "Kidney",
    "Small bowel",
    "Esophagus",
    "Right atrium"
  ],
  "ORGAN_AT": {
    "Liver": [
      455,
      432
    ],
    "Stomach": [
      918,
      432
    ],
    "Spleen": [
      1066,
      250
    ],
    "Colon": [
      960,
      865.7
    ],
    "Kidney": [
      978,
      716
    ],
    "Small bowel": [
      820,
      816
    ],
    "Esophagus": [
      860,
      40
    ],
    "Right atrium": [
      685,
      80
    ]
  },
  "ANAT_PRI": {
    "HA": 3,
    "CONF": 10,
    "VAR": 9,
    "SIN_R": 9,
    "RHV": 8,
    "RA": 8,
    "SV": 7,
    "SMV": 7,
    "GV": 7,
    "IVCS": 6,
    "MHV": 5,
    "LHV": 5,
    "RPV": 5,
    "LPV": 5,
    "SIN_L": 5,
    "IMV": 4,
    "LGV": 4,
    "W_R": 12,
    "W_M": 12,
    "W_L": 12
  },
  "ANAT_EXTRA": [
    "MHV",
    "LHV",
    "RPV",
    "LPV",
    "SIN_L",
    "IMV",
    "LGV"
  ],
  "CIRCUIT_PRI": {
    "INT": 5,
    "COL": 3,
    "SPL": 5,
    "STO": 3,
    "SMV": 8,
    "IMV": 3,
    "SV": 8,
    "LGV": 5,
    "CONF": 10,
    "RPV": 5,
    "LPV": 5,
    "VAR": 9,
    "GV": 7,
    "SIN_R": 9,
    "SIN_L": 7,
    "CV_R": 4,
    "CV_L": 4,
    "RHV": 8,
    "MHV": 4,
    "LHV": 5,
    "IVCI": 5,
    "IVCS": 8,
    "RA": 9,
    "SVC": 4,
    "AZY": 5,
    "ILI": 3,
    "EPI": 3,
    "KID_L": 2,
    "LRV": 3,
    "HA": 1
  },
  "LENS_KEY": {
    "pressure": {
      "name": "pressure",
      "ramp": "pressure",
      "lo": "Low",
      "hi": "High"
    },
    "velocity": {
      "name": "velocity",
      "swatches": [
        {
          "cssVar": "--vel-slow",
          "label": "Slow"
        },
        {
          "cssVar": "--vel-fast",
          "label": "Fast"
        }
      ]
    },
    "flow": {
      "name": "flow volume",
      "ramp": "flow",
      "lo": "Low",
      "hi": "High"
    },
    "direction": {
      "name": "direction",
      "swatches": [
        {
          "cssVar": "--flow-normal",
          "label": "Hepatopetal"
        },
        {
          "cssVar": "--flow-reversed",
          "label": "Reversed"
        }
      ]
    },
    "heat": {
      "name": "congestion",
      "ramp": "heat",
      "lo": "None",
      "hi": "High"
    },
    "drop": {
      "name": "pressure drop",
      "ramp": "drop",
      "lo": "Low",
      "hi": "High"
    },
    "delta": {
      "name": "change",
      "ramp": "delta",
      "lo": "Lower",
      "hi": "Higher"
    },
    "oxygen": {
      "name": "oxygen",
      "ramp": "oxygen",
      "lo": "Low",
      "hi": "High"
    },
    "origin": {
      "name": "origin",
      "swatches": [
        {
          "cssVar": "--origin-smv",
          "label": "SMV"
        },
        {
          "cssVar": "--origin-imv",
          "label": "IMV"
        },
        {
          "cssVar": "--origin-spleen",
          "label": "Spleen",
          "short": "SV"
        },
        {
          "cssVar": "--origin-artery",
          "label": "Artery",
          "short": "HA"
        },
        {
          "cssVar": "--origin-systemic",
          "label": "Systemic",
          "short": "Sys"
        }
      ]
    },
    "firstpass": {
      "name": "first pass, not ammonia",
      "swatches": [
        {
          "cssVar": "--fp-raw",
          "label": "Not cleared",
          "short": "Raw"
        },
        {
          "cssVar": "--fp-clear",
          "label": "Cleared by the liver",
          "short": "Clear"
        },
        {
          "cssVar": "--origin-artery",
          "label": "Artery",
          "short": "HA"
        },
        {
          "cssVar": "--origin-systemic",
          "label": "Systemic",
          "short": "Sys"
        }
      ]
    }
  }
} as const;
