// The interface words, first taken from the 2D app's inventory (2D app b3058ef3). Kept here since 28 Nov 2026: edit this file directly.
// The 2D app's interface words. Every control, row and hint in the shell renders from here, so the 3D app says what the 2D app says.

export const UI = {
 "topbar": [
  {
   "id": "btnMenu",
   "label": "Menu: presentations and patients",
   "title": "Presentations and patients",
   "text": "Healthy"
  },
  {
   "id": "btnBlood",
   "label": "Show",
   "title": "Show: layers on the figure",
   "text": "Show"
  },
  {
   "id": "btnLayers",
   "label": "Pressure",
   "title": "Color the vessels by… (L cycles)",
   "text": "Pressure"
  },
  {
   "id": "legend",
   "label": "Color legend",
   "title": null,
   "text": null
  },
  {
   "id": "btnTreat",
   "label": "Treat",
   "title": "Treat: drugs, fluids and procedures (T)",
   "text": "Treat"
  },
  {
   "id": "tabInstruments",
   "label": "Tests",
   "title": "Tests: pressures, HVPG, Doppler, endoscopy and more (I)",
   "text": "Tests"
  },
  {
   "id": "btnChart",
   "label": "Chart",
   "title": "Chart: the patient’s course as a story, and what to graph over time",
   "text": "Chart"
  },
  {
   "id": "btnSettings",
   "label": "Settings",
   "title": "Settings",
   "text": null
  },
  {
   "id": "btnPalette",
   "label": "Search",
   "title": "Search",
   "text": "Search Ctrl K"
  }
 ],
 "views": [
  {
   "id": "circuit",
   "label": "Circuit"
  },
  {
   "id": "anatomic",
   "label": "Anatomy"
  },
  {
   "id": "lobule",
   "label": "Lobule"
  },
  {
   "id": "sinusoid",
   "label": "Sinusoid"
  }
 ],
 "zoomGroup": [
  {
   "id": "zoomIn",
   "label": "Zoom in",
   "title": "Zoom in (or scroll / pinch)"
  },
  {
   "id": "zoomOut",
   "label": "Zoom out",
   "title": "Zoom out"
  },
  {
   "id": "zoomFit",
   "label": "Fit the figure to the view",
   "title": "Fit the figure to the view (0)"
  },
  {
   "id": "rotateCircuit",
   "label": "Turn the circuit upright, flowing bottom to top",
   "title": "Turn the circuit upright (flow runs bottom to top)"
  }
 ],
 "playbar": {
  "controls": [
   "Pause",
   "Restart this patient",
   "Playback speed",
   "Chart",
   "Jump ahead",
   "Compare from here"
  ],
  "speeds": [
   0.25,
   0.5,
   1,
   2,
   4,
   8
  ],
  "jumps": [
   {
    "days": 7,
    "short": "+1 wk",
    "long": "1 week"
   },
   {
    "days": 30,
    "short": "+1 mo",
    "long": "1 month"
   },
   {
    "days": 180,
    "short": "+6 mo",
    "long": "6 months"
   }
  ],
  "lapses": [
   {
    "days": 0.041666666666666664,
    "short": "1 h/s",
    "long": "1 hour per second"
   },
   {
    "days": 0.5,
    "short": "12 h/s",
    "long": "12 hours per second"
   },
   {
    "days": 1,
    "short": "24 h/s",
    "long": "1 day per second"
   },
   {
    "days": 7,
    "short": "1 wk/s",
    "long": "1 week per second"
   }
  ],
  "menu": [
   "Real time (every heartbeat)",
   "Time-lapse (averaged, no beat)",
   "Undo the last change",
   "Jump ahead",
   "Until something happens",
   "Settle to equilibrium",
   "Compare from here",
   "Stop comparing"
  ]
 },
 "guide": {
  "lede": "A living model of the portal circulation. Every pressure, flow, collateral and varix comes out of one lumped-parameter hemodynamic model. Nothing is scripted: change a resistance and watch the consequences propagate.",
  "entries": [
   {
    "title": "Act on the anatomy",
    "text": "Click any vessel or organ. A card opens beside it with what you can do there: narrow or thrombose a vein, make the liver cirrhotic, band varices, start a shunt."
   },
   {
    "title": "One timeline",
    "text": "Play runs the heartbeat-scale model; +1 wk, +1 mo and +6 mo jump the disease ahead. Every change is a marker you can go back to, or compare from."
   },
   {
    "title": "Ask “Why?”",
    "text": "Click any readout for a causal breakdown of what is driving it, change by change."
   }
  ],
  "presentIntro": "A presentation clicker sends the same keys. On a touch screen, swipe sideways on the slide to go on or back.",
  "reading": [
   "Veins are colored by mean pressure on a perceptually uniform scale (0–30 mmHg), and the legend names the unit once. A label gives a station’s value. Select the station, color by Change or compare with an earlier moment to see ▲ / ▼, the change from healthy, shown from 5 mmHg. Arteries are thinner, in a fixed red.",
   "Chevrons (Blood menu) point the way blood moves in each vessel, orange where the flow is reversed. Smoke marks stagnant blood in a large vein. Coloring the vessels by blood origin shows where blood comes from. Dotted vessel outlines are closed potential collaterals.",
   "Line width follows vessel diameter (compressed, so the venae cavae do not dwarf the portal tree). Watch collaterals and varices swell.",
   "The circuit view is a transit map: pressure falls from left to right; collaterals and shunts run in their own lanes as bypasses."
  ],
  "thresholds": "Baveno VIII consensus on portal hypertension (2026). Thresholds apply to gradients (HVPG, direct portal–systemic gradient), never to the pressure at a single vessel. Physiology after Guyton; Lautt (hepatic arterial buffer response); Bosch & Groszmann (HVPG).",
  "disclaimer": "Educational simulation. The model is simplified and its values are illustrative; do not use it for diagnosis or treatment decisions."
 },
 "settings": [
  {
   "section": null,
   "label": "Send feedback",
   "kind": "item"
  },
  {
   "section": null,
   "label": "Chart",
   "kind": "item"
  },
  {
   "section": null,
   "label": "Help",
   "kind": "item"
  },
  {
   "section": "Display",
   "label": "Blur effect",
   "kind": "switch",
   "hint": "Frosted glass on cards and labels. Off runs cooler"
  },
  {
   "section": "Display",
   "label": "Figure detail",
   "kind": "title"
  },
  {
   "section": "Display",
   "label": "Sharp while moving",
   "kind": "switch",
   "hint": "Keep the figure at full detail when you pan or zoom, even if it runs slower"
  },
  {
   "section": "Display",
   "label": "Keyboard shortcuts",
   "kind": "switch",
   "hint": "Single keys such as Space, A, L and 1 to 9. Off leaves Esc and Ctrl or Cmd with a key"
  },
  {
   "section": "Model",
   "label": "Advanced physiology",
   "kind": "item"
  },
  {
   "section": "Diagnostics",
   "label": "Show frame rate",
   "kind": "switch",
   "hint": "A small counter in the bottom-left corner"
  },
  {
   "section": "Diagnostics",
   "label": "Show frame breakdown",
   "kind": "switch",
   "hint": "Frame time, script time, which surfaces cost most, and whether the GPU or the script is the limit"
  },
  {
   "section": null,
   "label": "Reset everything…",
   "kind": "item"
  },
  {
   "section": null,
   "label": "Enter full screen",
   "kind": "item"
  },
  {
   "section": "Appearance",
   "label": "Light",
   "kind": "look"
  },
  {
   "section": "Appearance",
   "label": "Soft",
   "kind": "look"
  },
  {
   "section": "Appearance",
   "label": "Dark",
   "kind": "look"
  },
  {
   "section": "Appearance",
   "label": "Navy",
   "kind": "look"
  },
  {
   "section": "Appearance",
   "label": "Black",
   "kind": "look"
  },
  {
   "section": "Appearance",
   "label": "System",
   "kind": "look"
  },
  {
   "section": "Display",
   "label": "Figure detail: Less detail",
   "kind": "step"
  },
  {
   "section": "Display",
   "label": "Figure detail: More detail",
   "kind": "step"
  }
 ],
 "helpPages": [
  {
   "label": "Guide",
   "kb": null
  },
  {
   "label": "Keyboard shortcuts",
   "kb": "?"
  },
  {
   "label": "About the model",
   "kb": null
  },
  {
   "label": "References",
   "kb": null
  },
  {
   "label": "Privacy",
   "kb": null
  }
 ],
 "shortcuts": [
  {
   "group": "Run the model",
   "keys": "Space",
   "what": "Play / pause"
  },
  {
   "group": "Run the model",
   "keys": "[ ]",
   "what": "Slower / faster"
  },
  {
   "group": "Run the model",
   "keys": ".",
   "what": "Step"
  },
  {
   "group": "Run the model",
   "keys": "Z",
   "what": "Settle to equilibrium"
  },
  {
   "group": "Run the model",
   "keys": "Ctrl/⌘ Z",
   "what": "Back one change on the timeline (Shift: forward)"
  },
  {
   "group": "Run the model",
   "keys": "P",
   "what": "Compare from here / stop comparing"
  },
  {
   "group": "Change the view",
   "keys": "A",
   "what": "Anatomy ⇄ circuit"
  },
  {
   "group": "Change the view",
   "keys": "L",
   "what": "Next vessel coloring (Shift: previous)"
  },
  {
   "group": "Change the view",
   "keys": "I",
   "what": "Open / close Tests"
  },
  {
   "group": "Change the view",
   "keys": "T",
   "what": "Open / close Treat"
  },
  {
   "group": "Change the view",
   "keys": "+ / − / 0",
   "what": "Zoom in / out / fit the figure"
  },
  {
   "group": "Change the view",
   "keys": "Ctrl/⌘ K or /",
   "what": "Search"
  },
  {
   "group": "Change the view",
   "keys": "?",
   "what": "This guide"
  },
  {
   "group": "Reach and act",
   "keys": "Click",
   "what": "Open the actions for a vessel or organ"
  },
  {
   "group": "Reach and act",
   "keys": "1 – 9",
   "what": "Run an action on the open card"
  },
  {
   "group": "Reach and act",
   "keys": "Tab · Enter",
   "what": "Reach a vessel, open its actions"
  },
  {
   "group": "Reach and act",
   "keys": "← → ↑ ↓",
   "what": "Step through the stations, mesenteric veins to heart"
  },
  {
   "group": "Reach and act",
   "keys": "Shift ← →",
   "what": "Follow the vessel in focus along the flow"
  },
  {
   "group": "Reach and act",
   "keys": "Esc",
   "what": "Cancel · close the card · close"
  },
  {
   "group": "While presenting",
   "keys": "→ · Space · Enter",
   "what": "Next slide (during a time-lapse, run it to its end)"
  },
  {
   "group": "While presenting",
   "keys": "← · Backspace",
   "what": "Previous slide"
  },
  {
   "group": "While presenting",
   "keys": "↑ · ↓",
   "what": "Change the card (where the two cards share one place: a phone on its side, a short window)"
  },
  {
   "group": "While presenting",
   "keys": "Home · End",
   "what": "First / last slide"
  },
  {
   "group": "While presenting",
   "keys": "Number, then Enter",
   "what": "Jump to that slide"
  },
  {
   "group": "While presenting",
   "keys": "G",
   "what": "The slide list"
  },
  {
   "group": "While presenting",
   "keys": "P",
   "what": "Presenter view: the line to say, the next slide and the talk clock in a second window"
  },
  {
   "group": "While presenting",
   "keys": "B or .",
   "what": "Black screen"
  },
  {
   "group": "While presenting",
   "keys": "F",
   "what": "Full screen"
  },
  {
   "group": "While presenting",
   "keys": "L",
   "what": "Laser pointer on / off (iPad: press and hold)"
  },
  {
   "group": "While presenting",
   "keys": "?",
   "what": "This guide"
  },
  {
   "group": "While presenting",
   "keys": "Esc",
   "what": "Put an enlarged card back, then stop presenting"
  }
 ],
 "menus": {
  "flow": [
   {
    "menu": "Settings",
    "section": "Flow arrows",
    "label": "Off"
   },
   {
    "menu": "Settings",
    "section": "Flow arrows",
    "label": "Main routes"
   },
   {
    "menu": "Settings",
    "section": "Flow arrows",
    "label": "All vessels",
    "hint": "Orange where the flow is reversed"
   }
  ],
  "blood": [
   {
    "menu": "Show",
    "section": "On the figure",
    "label": "Collateral routes",
    "hint": "Dotted, closed until pressure opens them"
   }
  ],
  "lobule": [
   {
    "menu": "Show",
    "section": "On the lobule",
    "label": "Zones 1 to 3",
    "hint": "Portal tract to central vein"
   },
   {
    "menu": "Show",
    "section": "On the lobule",
    "label": "Lymph",
    "hint": "Where lymph forms and drains"
   },
   {
    "menu": "Show",
    "section": "On the lobule",
    "label": "Bile",
    "hint": "Where bile forms and drains"
   }
  ],
  "stain": [
   {
    "menu": "Show",
    "section": "Stain",
    "label": "Gross",
    "hint": "The tissue as it stands, no stain"
   },
   {
    "menu": "Show",
    "section": "Stain",
    "label": "H&E",
    "hint": "Cytoplasm pink, nuclei blue-purple"
   },
   {
    "menu": "Show",
    "section": "Stain",
    "label": "Trichrome",
    "hint": "Collagen blue, young pale and old deep"
   },
   {
    "menu": "Show",
    "section": "Stain",
    "label": "Reticulin",
    "hint": "Silver: the plates' fine framework black, scars pale"
   }
  ],
  "labels": [
   {
    "menu": "Settings",
    "section": "Labels",
    "label": "Key",
    "hint": "Main vessels and organs only"
   },
   {
    "menu": "Settings",
    "section": "Labels",
    "label": "All"
   },
   {
    "menu": "Settings",
    "section": "Labels",
    "label": "None"
   },
   {
    "menu": "Settings",
    "section": "Labels",
    "label": "Organ names",
    "hint": "The caption on each organ"
   },
   {
    "menu": "Settings",
    "section": "Labels",
    "label": "Pressures",
    "hint": "The number beside each vessel’s name"
   }
  ],
  "showMore": [
   {
    "menu": "Show",
    "label": "Labels and flow arrows",
    "hint": "Set once, in Settings"
   }
  ],
  "layersPhone": [
   {
    "menu": "Figure (phone)",
    "label": "Fit to screen"
   },
   {
    "menu": "Figure (phone)",
    "label": "Turn upright"
   }
  ],
  "lensGrid": [
   {
    "label": "Pressure",
    "hint": "Venous pressure in each vessel"
   },
   {
    "label": "Change",
    "hint": "Higher or lower than healthy"
   },
   {
    "label": "Congestion",
    "hint": "Venous pressure above the reference"
   },
   {
    "label": "Pressure drop",
    "hint": "Where pressure is lost across resistance"
   },
   {
    "label": "Flow volume",
    "hint": "Width shows how much blood flows"
   },
   {
    "label": "Velocity",
    "hint": "Against each vessel’s own normal"
   },
   {
    "label": "Flow direction",
    "hint": "Toward the liver or away"
   },
   {
    "label": "Oxygen",
    "hint": "How much oxygen the blood carries"
   },
   {
    "label": "Blood origin",
    "hint": "Where each vessel’s blood comes from"
   },
   {
    "label": "First pass",
    "hint": "Hepatic first-pass extraction"
   }
  ],
  "thumbTabs": [
   {
    "id": "treat",
    "label": "Treat"
   },
   {
    "id": "tests",
    "label": "Tests"
   },
   {
    "id": "search",
    "label": "Search"
   },
   {
    "id": "layers",
    "label": "Figure"
   },
   {
    "id": "settings",
    "label": "Settings"
   }
  ],
  "mainMenu": {
   "tabs": [
    {
     "id": "present",
     "label": "Present"
    },
    {
     "id": "patients",
     "label": "Patients"
    }
   ],
   "actions": [
    "From the start",
    "Present",
    "Presenter view",
    "Copy link",
    "Print notes",
    "Import",
    "Add current state"
   ]
  },
  "behaviours": [
   "view pills: a second tap on the active view refits it",
   "view pills: Sinusoid shows only while the lobule is open, and keeps the full view pill",
   "view pills: Anatomy and Circuit turn the figure between the two views",
   "zoom: Zoom in is off inside the sinusoid view",
   "one Show menu in every view: flow arrows, then collateral routes or the lobule's overlays",
   "phone bottom bar: Treat, Tests, Search, Figure, Settings; a second tap on a tab closes it",
   "colour legend and lens name show on the top bar and open the lens menu",
   "play button: press and hold opens the speed menu",
   "Esc closes one thing at a time"
  ]
 },
 "search": {
  "placeholder": [
   "Vessel, patient or treatment",
   "Search a vessel, patient or treatment: “tips 10”, “+6 months”…"
  ],
  "emptyOrder": [
   "Treat",
   "Go to",
   "Patient",
   "Time",
   "Present"
  ],
  "groups": [
   "Change",
   "Treat",
   "Tests",
   "Time",
   "View",
   "Go to",
   "Patient",
   "Present",
   "App"
  ],
  "commands": [
   {
    "group": "Change",
    "title": "Cirrhosis",
    "kw": "liver fibrosis",
    "num": "%",
    "hint": "cirrhosis 60 → 60%"
   },
   {
    "group": "Treat",
    "title": "TIPS",
    "kw": "stent shunt transjugular",
    "num": "mm",
    "hint": "tips 8 → an 8 mm stent"
   },
   {
    "group": "Treat",
    "title": "Remove TIPS",
    "kw": "take down",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "DIPS",
    "kw": "stent shunt direct intrahepatic caudate budd chiari",
    "num": "mm",
    "hint": "dips 8 → an 8 mm stent"
   },
   {
    "group": "Treat",
    "title": "Remove DIPS",
    "kw": "take down",
    "num": null,
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Serum albumin",
    "kw": "protein oncotic",
    "num": "g/dL",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Right-heart contractility",
    "kw": "heart failure rv",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Tricuspid regurgitation",
    "kw": "tr heart valve",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Pregnancy",
    "kw": "pregnant gestation trimester",
    "num": "weeks",
    "hint": "pregnancy 24 → 24 weeks"
   },
   {
    "group": "Change",
    "title": "Splanchnic arteriolar tone",
    "kw": "vasodilation inflow",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Narrow the portal vein",
    "kw": "stenosis pinch",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Narrow the splenic vein",
    "kw": "stenosis pinch",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Narrow the superior mesenteric vein",
    "kw": "stenosis pinch",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Narrow the right hepatic vein",
    "kw": "stenosis pinch",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Clot the portal vein",
    "kw": "thrombus thrombosis",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Clot the splenic vein",
    "kw": "thrombus thrombosis",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Clot the superior mesenteric vein",
    "kw": "thrombus thrombosis",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Change",
    "title": "Clot the right hepatic vein",
    "kw": "thrombus thrombosis",
    "num": "%",
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Diuretics",
    "kw": "spironolactone furosemide",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Anticoagulation",
    "kw": "heparin",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Band (EVL)",
    "kw": "evl varices",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Paracentesis",
    "kw": "drain ascites tap",
    "num": "L",
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "1 L crystalloid",
    "kw": "fluid saline",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "1 unit PRBC",
    "kw": "transfuse blood",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "BRTO",
    "kw": "occlude gastrorenal balloon-occluded retrograde transvenous obliteration",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Gastric balloon",
    "kw": "tamponade sengstaken minnesota traction first",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Esophageal balloon",
    "kw": "tamponade sengstaken minnesota second",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Distal splenorenal shunt (DSRS)",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Portocaval shunt (end-to-side)",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Portocaval shunt (side-to-side)",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Mesocaval shunt",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Meso-Rex bypass",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Remove distal splenorenal shunt (DSRS)",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Remove portocaval shunt",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Remove mesocaval shunt",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "Tests",
    "title": "Doppler of the portal vein",
    "kw": "ultrasound velocity",
    "num": null,
    "hint": ""
   },
   {
    "group": "Tests",
    "title": "Endoscopy",
    "kw": "scope varices",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "Until something happens",
    "kw": "next event advance",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "Undo (back one change)",
    "kw": "revert back",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "Restart this patient",
    "kw": "restart reset start over beginning",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "Compare from here",
    "kw": "compare snapshot pin",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by pressure",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by change",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by congestion",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by pressure drop",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by flow volume",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by velocity",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by flow direction",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by oxygen",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by blood origin",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Colored by first pass",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Anatomy view",
    "kw": "anatomic",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Circuit view",
    "kw": "schematic map",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Lobule view",
    "kw": "microcirculation sinusoid lobule zoom",
    "num": null,
    "hint": ""
   },
   {
    "group": "View",
    "title": "Tests",
    "kw": "measure instruments charts dock",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Home",
    "kw": "start",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Reset everything",
    "kw": "reset reload refresh clear start over",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Light / dark theme",
    "kw": "appearance",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Appearance: Light",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Appearance: Soft",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Appearance: Dark",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Appearance: Navy",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Appearance: Black",
    "kw": "",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Guide & shortcuts",
    "kw": "help keyboard",
    "num": null,
    "hint": ""
   },
   {
    "group": "App",
    "title": "Copy share link",
    "kw": "url",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Propranolol",
    "kw": "drug start stop",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Carvedilol",
    "kw": "drug start stop",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Terlipressin",
    "kw": "drug start stop",
    "num": null,
    "hint": ""
   },
   {
    "group": "Treat",
    "title": "Octreotide",
    "kw": "drug start stop",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "+1 week",
    "kw": "jump advance months weeks forward disease",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "+1 month",
    "kw": "jump advance months weeks forward disease",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "+6 months",
    "kw": "jump advance months weeks forward disease",
    "num": null,
    "hint": ""
   },
   {
    "group": "Time",
    "title": "+1 year",
    "kw": "jump advance months weeks forward disease",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Common hepatic artery",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Right hepatic artery",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left hepatic artery",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Jejunal & ileal veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Colic veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Inferior mesenteric vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Splenic vein (distal)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Splenic vein (mid)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Superior mesenteric vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Splenic vein (proximal)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left gastric (coronary) vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Portal vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Right portal vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left portal vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Portal venules (right)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Portal venules (left)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Sinusoids (right)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Sinusoids (left)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Central veins → RHV",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Central veins → MHV (right)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Central veins → LHV",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Central veins → MHV (left)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Caudate lobe veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Right hepatic vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Middle hepatic vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left hepatic vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "IVC",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left intrarenal veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Left renal vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Inferior epigastric veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Superior epigastric / internal thoracic veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Brachiocephalic veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Azygos arch",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Superior vena cava",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Coronary vein → esophageal varices",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Esophageal varices → azygos",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Short / posterior gastric veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Paraumbilical vein",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Superior ↔ middle/inferior rectal veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Gastrorenal shunt",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Spontaneous splenorenal shunt",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Retroperitoneal (Retzius) veins",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Ascending lumbar → azygos (caval collateral)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Periportal collaterals (cavernoma)",
    "kw": "select vessel",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Liver",
    "kw": "organ select",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Right heart",
    "kw": "organ select",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Esophageal varices",
    "kw": "organ select",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Fundal varices",
    "kw": "organ select",
    "num": null,
    "hint": ""
   },
   {
    "group": "Go to",
    "title": "Spleen",
    "kw": "organ select",
    "num": null,
    "hint": ""
   }
  ]
 },
 "platform": {
  "pwa": {
   "name": "Portal Pressure Simulator",
   "short_name": "Portal Sim",
   "display": "standalone",
   "icons": 4
  },
  "deepLinks": [
   "home",
   "preset",
   "script",
   "slide"
  ]
 },
 "presets": [
  {
   "id": "healthy",
   "group": "Normal",
   "label": "Healthy",
   "days": 0
  },
  {
   "id": "postprandial",
   "group": "Normal",
   "label": "Postprandial",
   "days": 0
  },
  {
   "id": "pvt-acute",
   "group": "Pre-hepatic",
   "label": "Acute portal vein thrombosis",
   "days": 0
  },
  {
   "id": "pvt-chronic",
   "group": "Pre-hepatic",
   "label": "Chronic PVT (cavernous transformation)",
   "days": 240
  },
  {
   "id": "svt",
   "group": "Pre-hepatic",
   "label": "Splenic vein thrombosis (sinistral PH)",
   "days": 180
  },
  {
   "id": "schisto",
   "group": "Presinusoidal",
   "label": "Schistosomiasis / NCPH",
   "days": 365
  },
  {
   "id": "psvd",
   "group": "Presinusoidal",
   "label": "Porto-sinusoidal vascular disorder",
   "days": 365
  },
  {
   "id": "cirr-comp",
   "group": "Sinusoidal",
   "label": "Compensated cirrhosis",
   "days": 365
  },
  {
   "id": "csph",
   "group": "Sinusoidal",
   "label": "Clinically significant PH",
   "days": 365
  },
  {
   "id": "masld-csph",
   "group": "Sinusoidal",
   "label": "MASLD cirrhosis, HVPG underestimates",
   "days": 365
  },
  {
   "id": "cirr-decomp",
   "group": "Sinusoidal",
   "label": "Decompensated cirrhosis",
   "days": 540
  },
  {
   "id": "cirr-decomp-tips",
   "group": "Sinusoidal",
   "label": "Decompensated cirrhosis + TIPS",
   "days": 540
  },
  {
   "id": "cirr-hepatofugal",
   "group": "Sinusoidal",
   "label": "Cirrhosis with reversed portal flow",
   "days": 540
  },
  {
   "id": "gastric-varix",
   "group": "Sinusoidal",
   "label": "Cirrhosis with gastrorenal shunt",
   "days": 450
  },
  {
   "id": "pregnancy",
   "group": "Sinusoidal",
   "label": "Cirrhosis in pregnancy",
   "days": 365
  },
  {
   "id": "sos",
   "group": "Postsinusoidal",
   "label": "Sinusoidal obstruction syndrome",
   "days": 21
  },
  {
   "id": "budd-chiari",
   "group": "Post-hepatic",
   "label": "Budd–Chiari (hepatic vein occlusion)",
   "days": 60
  },
  {
   "id": "ivc-web",
   "group": "Post-hepatic",
   "label": "IVC web",
   "days": 90
  },
  {
   "id": "rhf",
   "group": "Cardiac",
   "label": "Right heart failure + TR",
   "days": 60
  },
  {
   "id": "constrictive",
   "group": "Cardiac",
   "label": "Constrictive pericarditis",
   "days": 60
  }
 ],
 "looks": [
  {
   "id": "light",
   "name": "Light"
  },
  {
   "id": "soft",
   "name": "Soft"
  },
  {
   "id": "dark",
   "name": "Dark"
  },
  {
   "id": "navy",
   "name": "Navy"
  },
  {
   "id": "black",
   "name": "Black"
  }
 ],
 "lenses": [
  {
   "id": "pressure",
   "name": "Pressure",
   "note": "Venous pressure in each vessel"
  },
  {
   "id": "delta",
   "name": "Change",
   "note": "Higher or lower than healthy"
  },
  {
   "id": "heat",
   "name": "Congestion",
   "note": "Venous pressure above the reference"
  },
  {
   "id": "drop",
   "name": "Pressure drop",
   "note": "Where pressure is lost across resistance"
  },
  {
   "id": "flow",
   "name": "Flow volume",
   "note": "Width shows how much blood flows"
  },
  {
   "id": "velocity",
   "name": "Velocity",
   "note": "Against each vessel’s own normal"
  },
  {
   "id": "direction",
   "name": "Flow direction",
   "note": "Toward the liver or away"
  },
  {
   "id": "oxygen",
   "name": "Oxygen",
   "note": "How much oxygen the blood carries"
  },
  {
   "id": "origin",
   "name": "Blood origin",
   "note": "Where each vessel’s blood comes from"
  },
  {
   "id": "firstpass",
   "name": "First pass",
   "note": "Hepatic first-pass extraction"
  }
 ],
 "treatTabs": [
  "Drugs",
  "Fluids",
  "Procedures"
 ],
 "topics": [
  {
   "topic": "foundations",
   "label": "Foundations",
   "decks": [
    {
     "id": "circulation",
     "short": "The portal circulation",
     "head": "Circulation"
    },
    {
     "id": "circuit",
     "short": "Portal pressure as a circuit",
     "head": "Circuit"
    }
   ]
  },
  {
   "topic": "causes",
   "label": "Causes",
   "decks": [
    {
     "id": "sites",
     "short": "Sites and causes",
     "head": "Sites and causes"
    }
   ]
  },
  {
   "topic": "measuring",
   "label": "Measuring",
   "decks": [
    {
     "id": "hvpg",
     "short": "Measuring HVPG and PPG",
     "head": "HVPG and PPG"
    },
    {
     "id": "doppler",
     "short": "Doppler of the portal system",
     "head": "Doppler"
    },
    {
     "id": "stiffness",
     "short": "Stiffness and the first visit",
     "head": "Stiffness"
    }
   ]
  },
  {
   "topic": "complications",
   "label": "Complications",
   "decks": [
    {
     "id": "varices",
     "short": "Collaterals and varices",
     "head": "Varices"
    },
    {
     "id": "variceal-bleed",
     "short": "Acute variceal bleeding",
     "head": "Variceal bleed"
    },
    {
     "id": "ascites",
     "short": "Ascites and its treatment",
     "head": "Ascites"
    },
    {
     "id": "encephalopathy",
     "short": "Encephalopathy and shunting",
     "head": "Encephalopathy"
    }
   ]
  },
  {
   "topic": "treatment",
   "label": "Treatment",
   "decks": [
    {
     "id": "next-bleed",
     "short": "Preventing the next bleed",
     "head": "Next bleed"
    }
   ]
  },
  {
   "topic": "more",
   "label": "More talks",
   "decks": [
    {
     "id": "two-inflows",
     "short": "Dual hepatic blood supply",
     "head": "Dual supply"
    },
    {
     "id": "hyperdynamic",
     "short": "The circulation in cirrhosis",
     "head": "Hyperdynamic"
    },
    {
     "id": "prehepatic",
     "short": "Portal vein thrombosis",
     "head": "PVT"
    },
    {
     "id": "ncph",
     "short": "Presinusoidal PH",
     "head": "Presinusoidal PH"
    },
    {
     "id": "outflow",
     "short": "Postsinusoidal and posthepatic",
     "head": "Postsinusoidal"
    },
    {
     "id": "lobule",
     "short": "Inside the lobule",
     "head": "Lobule"
    },
    {
     "id": "where-resistance",
     "short": "Where is the resistance?",
     "head": "Find the resistance"
    },
    {
     "id": "endoscopy",
     "short": "The varix and insufflation",
     "head": "Insufflation"
    },
    {
     "id": "gastric-varices",
     "short": "Gastric varices",
     "head": "Gastric varices"
    },
    {
     "id": "recompensation",
     "short": "Decompensation and recovery",
     "head": "Recompensation"
    },
    {
     "id": "pregnancy",
     "short": "Cirrhosis in pregnancy",
     "head": "Pregnancy"
    },
    {
     "id": "ten-years",
     "short": "One patient, ten years",
     "head": "Ten years"
    },
    {
     "id": "kidney",
     "short": "The kidney in cirrhosis",
     "head": "Kidney"
    },
    {
     "id": "carvedilol",
     "short": "Carvedilol, start to stopping",
     "head": "Carvedilol"
    },
    {
     "id": "albumin",
     "short": "Albumin: when to give it",
     "head": "Albumin"
    },
    {
     "id": "budd-chiari",
     "short": "Budd–Chiari syndrome",
     "head": "Budd–Chiari"
    },
    {
     "id": "masld",
     "short": "MASLD and portal hypertension",
     "head": "MASLD"
    },
    {
     "id": "treatment",
     "short": "Lowering portal pressure",
     "head": "Lowering pressure"
    },
    {
     "id": "choose-treatment",
     "short": "Choose the treatment",
     "head": "Choose treatment"
    },
    {
     "id": "cause-treated",
     "short": "Treating the cause",
     "head": "Treating the cause"
    },
    {
     "id": "shunts",
     "short": "TIPS and shunts",
     "head": "TIPS and shunts"
    },
    {
     "id": "tips-doppler",
     "short": "Doppler after TIPS",
     "head": "TIPS Doppler"
    },
    {
     "id": "meso-rex",
     "short": "Pediatric PVT: Meso-Rex bypass",
     "head": "Rex bypass"
    },
    {
     "id": "tipping",
     "short": "Precipitants of decompensation",
     "head": "Precipitants"
    },
    {
     "id": "day",
     "short": "A day in the portal vein",
     "head": "Portal day"
    },
    {
     "id": "landmark-trials",
     "short": "Landmark trials replayed",
     "head": "Landmark trials"
    },
    {
     "id": "gradients",
     "short": "HVPG, PPG and EUS-PPG compared",
     "head": "Compare gradients"
    },
    {
     "id": "same-gradient",
     "short": "Same gradient, different patient",
     "head": "Same gradient"
    },
    {
     "id": "two-lesions",
     "short": "Two lesions, one circulation",
     "head": "Two lesions"
    },
    {
     "id": "tips-candidacy",
     "short": "Who should get a TIPS",
     "head": "TIPS candidacy"
    },
    {
     "id": "tips-complete",
     "short": "TIPS: indication to follow-up",
     "head": "TIPS course"
    }
   ]
  }
 ],
 "testsPanes": [
  {
   "id": "profile",
   "name": "Pressure"
  },
  {
   "id": "scope",
   "name": "Pressure over time"
  },
  {
   "id": "hvpg",
   "name": "IR (HVPG)"
  },
  {
   "id": "doppler",
   "name": "Doppler"
  },
  {
   "id": "endoscopy",
   "name": "Endoscopy"
  },
  {
   "id": "abdomen",
   "name": "Ascites"
  },
  {
   "id": "fibroscan",
   "name": "FibroScan"
  },
  {
   "id": "readouts",
   "name": "Readouts"
  },
  {
   "id": "trials",
   "name": "Trials"
  }
 ],
 "decks": [
  {
   "id": "albumin",
   "title": "Albumin: when to give it",
   "short": "Albumin: when to give it",
   "summary": "The four indications for short-term albumin, large-volume paracentesis, long-term albumin when a TIPS is not possible, and terlipressin with albumin in HRS-AKI, with what the volume does to the pressures.",
   "topic": "more",
   "level": "advanced",
   "minutes": 9,
   "slides": 12
  },
  {
   "id": "ascites",
   "title": "Ascites: why it forms and how it is treated",
   "short": "Ascites and its treatment",
   "summary": "How ascites forms in the sinusoids, what diagnostic paracentesis shows, and what each treatment does: large-volume paracentesis with albumin, diuretics and TIPS.",
   "topic": "complications",
   "level": "advanced",
   "minutes": 18,
   "slides": 22
  },
  {
   "id": "budd-chiari",
   "title": "Budd–Chiari syndrome, step by step",
   "short": "Budd–Chiari syndrome",
   "summary": "Budd–Chiari syndrome from diagnosis through the four steps of management (anticoagulation, angioplasty and stenting, TIPS or DIPS, and transplant), the choice of anticoagulant, assessment of response, acute liver failure and HCC surveillance.",
   "topic": "more",
   "level": "advanced",
   "minutes": 11,
   "slides": 12
  },
  {
   "id": "carvedilol",
   "title": "Carvedilol, from the first visit to stopping",
   "short": "Carvedilol, start to stopping",
   "summary": "Carvedilol through every stage: why not before CSPH, when to start it, who can forgo screening endoscopy, when to reduce or hold it and when to restart it, EVL after a bleed, a TIPS, and the HVPG that lets it stop.",
   "topic": "more",
   "level": "advanced",
   "minutes": 12,
   "slides": 14
  },
  {
   "id": "cause-treated",
   "title": "Treating the cause",
   "short": "Treating the cause",
   "summary": "Four patients whose cause is treated: hepatitis C cured early, hepatitis C cured with CSPH that persists, MASH cirrhosis with weight loss, and alcohol-associated cirrhosis after abstinence. LSM shows whether CSPH has resolved.",
   "topic": "more",
   "level": "core",
   "minutes": 10,
   "slides": 14
  },
  {
   "id": "choose-treatment",
   "title": "Choose the treatment",
   "short": "Choose the treatment",
   "summary": "Five cases, one slide each: a variceal bleed, refractory ascites, PVT in cirrhosis, recent PVT without cirrhosis and Budd–Chiari syndrome, each with the choice the guidelines make and why.",
   "topic": "more",
   "level": "advanced",
   "minutes": 12,
   "slides": 12
  },
  {
   "id": "circuit",
   "title": "Portal pressure as a circuit",
   "short": "Portal pressure as a circuit",
   "summary": "Portal hypertension as a circuit: increased inflow, increased resistance, collaterals in parallel and TIPS, each interpreted as ΔP = Q × R.",
   "topic": "foundations",
   "level": "foundation",
   "minutes": 8,
   "slides": 10
  },
  {
   "id": "circulation",
   "title": "The portal circulation",
   "short": "The portal circulation",
   "summary": "The normal portal circulation, from the splanchnic bed to the right atrium. Ends with the definition of portal hypertension.",
   "topic": "foundations",
   "level": "foundation",
   "minutes": 8,
   "slides": 9
  },
  {
   "id": "day",
   "title": "A day in the portal vein",
   "short": "A day in the portal vein",
   "summary": "What changes the portal pressure within hours: a meal, a 1 L saline bolus and deep breathing, in one man with CSPH, and why liver stiffness is measured fasting.",
   "topic": "more",
   "level": "core",
   "minutes": 6,
   "slides": 6
  },
  {
   "id": "doppler",
   "title": "Doppler of the portal system",
   "short": "Doppler of the portal system",
   "summary": "What Doppler measures in the portal and hepatic veins, and how to read a waveform in order: direction, velocity, shape. Five cases to interpret before the answer, from hepatofugal portal flow to TIPS stenosis, then a table that compares them.",
   "topic": "measuring",
   "level": "core",
   "minutes": 14,
   "slides": 12
  },
  {
   "id": "encephalopathy",
   "title": "Encephalopathy and shunting",
   "short": "Encephalopathy and shunting",
   "summary": "How shunted splanchnic blood reaches the brain: covert HE, a large splenorenal shunt and the consequences of closing it, and the stent diameter and rifaximin that lower the risk of HE after a TIPS.",
   "topic": "complications",
   "level": "core",
   "minutes": 9,
   "slides": 13
  },
  {
   "id": "endoscopy",
   "title": "The varix changes when you insufflate",
   "short": "The varix and insufflation",
   "summary": "Small and large varices, red wale marks as a separate finding, and what insufflation does to the varix seen at endoscopy and to its transmural pressure.",
   "topic": "more",
   "level": "core",
   "minutes": 8,
   "slides": 7
  },
  {
   "id": "gastric-varices",
   "title": "Gastric varices",
   "short": "Gastric varices",
   "summary": "The Sarin classes, carvedilol before a first bleed, cyanoacrylate and TIPS after one, what balloon-occluded retrograde transvenous obliteration (BRTO) does to the portal pressure, and splenic vein thrombosis: EUS-guided coils and cyanoacrylate for the varix, then splenectomy cures it.",
   "topic": "more",
   "level": "core",
   "minutes": 9,
   "slides": 12
  },
  {
   "id": "gradients",
   "title": "HVPG, PPG and EUS-PPG compared",
   "short": "HVPG, PPG and EUS-PPG compared",
   "summary": "How the HVPG, the EUS-PPG and the PPG are measured, and what each detects in cirrhosis, MASLD, porto-sinusoidal vascular disorder, Budd–Chiari syndrome, right heart failure and after a TIPS.",
   "topic": "more",
   "level": "advanced",
   "minutes": 15,
   "slides": 12
  },
  {
   "id": "hvpg",
   "title": "Measuring HVPG and PPG",
   "short": "Measuring HVPG and PPG",
   "summary": "How the HVPG is measured and interpreted, where it misleads, and when to measure the PPG instead.",
   "topic": "measuring",
   "level": "core",
   "minutes": 15,
   "slides": 13
  },
  {
   "id": "hyperdynamic",
   "title": "The circulation in cirrhosis",
   "short": "The circulation in cirrhosis",
   "summary": "Why cirrhosis raises the cardiac output and the heart rate and lowers the arterial pressure, how splanchnic vasodilation raises the portal pressure, what a 1 L blood loss does to both, and why overtransfusion raises the portal pressure.",
   "topic": "more",
   "level": "foundation",
   "minutes": 8,
   "slides": 10
  },
  {
   "id": "kidney",
   "title": "The kidney in cirrhosis",
   "short": "The kidney in cirrhosis",
   "summary": "Why the abdominal perfusion pressure is the MAP minus the intra-abdominal pressure and not a measure of kidney function, how tense ascites, large-volume paracentesis, carvedilol and hemorrhage change it, and the Baveno VIII steps for HRS-AKI and before a TIPS.",
   "topic": "more",
   "level": "advanced",
   "minutes": 10,
   "slides": 11
  },
  {
   "id": "landmark-trials",
   "title": "Landmark trials, replayed on the model",
   "short": "Landmark trials replayed",
   "summary": "The trials behind beta-blockers in CSPH, restrictive transfusion, early TIPS, TIPS for recurrent ascites and rifaximin before a TIPS, in the order a patient meets them. For each, who was enrolled, the treatment on the model, and what the trial found.",
   "topic": "more",
   "level": "advanced",
   "minutes": 14,
   "slides": 15
  },
  {
   "id": "lobule",
   "title": "Inside the lobule: the site of each disease",
   "short": "Inside the lobule",
   "summary": "The lobule from portal tract to central vein, and the point in it where each disease adds resistance. Ends with what the wedged pressure reflects at each site.",
   "topic": "more",
   "level": "advanced",
   "minutes": 7,
   "slides": 10
  },
  {
   "id": "masld",
   "title": "MASLD and portal hypertension",
   "short": "MASLD and portal hypertension",
   "summary": "MASLD cirrhosis with obesity, where part of the resistance is presinusoidal and the HVPG underestimates the portal pressure gradient: what to measure, how a BMI ≥30 changes the liver stiffness rule, what weight loss may do, and which drugs and alcohol advice apply.",
   "topic": "more",
   "level": "advanced",
   "minutes": 9,
   "slides": 11
  },
  {
   "id": "meso-rex",
   "title": "Children with portal vein thrombosis",
   "short": "Pediatric PVT: Meso-Rex bypass",
   "summary": "A child with chronic PVT: cavernous transformation, the normal HVPG and high PPG, liver and spleen stiffness that cannot be relied on alone, the meso-Rex bypass and its effect on hepatic blood flow, and the distal splenorenal shunt (DSRS) when a bypass is not feasible.",
   "topic": "more",
   "level": "advanced",
   "minutes": 10,
   "slides": 10
  },
  {
   "id": "ncph",
   "title": "Presinusoidal portal hypertension",
   "short": "Presinusoidal PH",
   "summary": "Schistosomiasis and porto-sinusoidal vascular disorder (PSVD): varices and splenomegaly with normal liver stiffness and a normal HVPG, because the resistance is in the portal tracts.",
   "topic": "more",
   "level": "core",
   "minutes": 8,
   "slides": 12
  },
  {
   "id": "next-bleed",
   "title": "Preventing the next variceal bleed",
   "short": "Preventing the next bleed",
   "summary": "After a first variceal bleed: why EVL alone lets varices recur, how carvedilol lowers the portal pressure behind them, why the two together are first-line, and the TIPS that follows when they fail.",
   "topic": "treatment",
   "level": "core",
   "minutes": 8,
   "slides": 10
  },
  {
   "id": "outflow",
   "title": "After the sinusoids: central veins and the heart",
   "short": "Postsinusoidal and posthepatic",
   "summary": "Sinusoidal obstruction syndrome, heart failure, constrictive pericarditis and an IVC web: hepatic venous outflow obstruction, and what hepatic venous catheterization and Doppler show in each.",
   "topic": "more",
   "level": "advanced",
   "minutes": 14,
   "slides": 10
  },
  {
   "id": "pregnancy",
   "title": "Cirrhosis in pregnancy",
   "short": "Cirrhosis in pregnancy",
   "summary": "One woman with compensated cirrhosis through pregnancy: increased blood volume and portal inflow, enlarging varices, second-trimester EGD, propranolol, and delivery.",
   "topic": "more",
   "level": "advanced",
   "minutes": 10,
   "slides": 8
  },
  {
   "id": "prehepatic",
   "title": "Portal vein thrombosis",
   "short": "Portal vein thrombosis",
   "summary": "Prehepatic resistance from PVT: acute thrombosis on Doppler, the normal HVPG and high PPG, cavernous transformation months later, and partial PVT in cirrhosis from diagnosis to 6 months of anticoagulation.",
   "topic": "more",
   "level": "core",
   "minutes": 10,
   "slides": 18
  },
  {
   "id": "recompensation",
   "title": "Decompensation and recompensation",
   "short": "Decompensation and recovery",
   "summary": "One patient over two years: CSPH, the first ascites, diuretics, then removal of the cause and recompensation. The portal pressure falls, but recompensation is not a cure.",
   "topic": "more",
   "level": "advanced",
   "minutes": 11,
   "slides": 13
  },
  {
   "id": "same-gradient",
   "title": "Same gradient, different patient",
   "short": "Same gradient, different patient",
   "summary": "Four patients with the same HVPG and different PPGs, portal flow and collaterals: what the wedged pressure leaves out, and what to read beside it.",
   "topic": "more",
   "level": "advanced",
   "minutes": 11,
   "slides": 7
  },
  {
   "id": "shunts",
   "title": "TIPS and shunts",
   "short": "TIPS and shunts",
   "summary": "Spontaneous portosystemic shunts, TIPS indications and the pre-TIPS evaluation, the effects of the stent on portal pressure, hepatic perfusion and the heart, stent diameter, and the distal splenorenal shunt (DSRS). Ends with a comparison of gradient, sinusoidal flow and hepatic encephalopathy risk.",
   "topic": "more",
   "level": "advanced",
   "minutes": 12,
   "slides": 14
  },
  {
   "id": "sites",
   "title": "Sites and causes of portal hypertension",
   "short": "Sites and causes",
   "summary": "Six levels of resistance, each with its pressure profile from the splanchnic veins to the right atrium and its HVPG. Ends with a comparison table.",
   "topic": "causes",
   "level": "core",
   "minutes": 15,
   "slides": 12
  },
  {
   "id": "stiffness",
   "title": "Stiffness, platelets and the first visit",
   "short": "Stiffness and the first visit",
   "summary": "LSM by VCTE, spleen size and the platelet count against the portal pressure gradient, then five compensated patients at a first visit: the Baveno VIII LSM and platelet zones, the indeterminate zone, screening endoscopy, carvedilol, and the patients the rules do not fit.",
   "topic": "measuring",
   "level": "core",
   "minutes": 15,
   "slides": 16
  },
  {
   "id": "ten-years",
   "title": "One patient, ten years",
   "short": "One patient, ten years",
   "summary": "One man with cirrhosis over ten years: the tests that find CSPH and carvedilol at once, the first ascites, diuretics and a transplant referral, a variceal bleed and banding, rebleeding and TIPS, hepatic encephalopathy, and the transplant evaluation, with a decision at each step.",
   "topic": "more",
   "level": "advanced",
   "minutes": 15,
   "slides": 20
  },
  {
   "id": "tipping",
   "title": "What precipitates decompensation in compensated cirrhosis",
   "short": "Precipitants of decompensation",
   "summary": "A man with CSPH can stay compensated for years, until a second hit precipitates decompensation: a liver injury, an infection or surgery. What each does, what dental care may prevent, and why no long-term antibiotic is started after the first decompensation only to prevent the next.",
   "topic": "more",
   "level": "advanced",
   "minutes": 8,
   "slides": 10
  },
  {
   "id": "tips-candidacy",
   "title": "Who should get a TIPS",
   "short": "Who should get a TIPS",
   "summary": "Seven patients, one decision each: a bleed that qualifies and one that does not, a rebleed, ascites that returns, a failing liver, a congested heart, a past episode of encephalopathy, and an older, frail patient. Ends on a table of what the stent did and what was decided.",
   "topic": "more",
   "level": "advanced",
   "minutes": 14,
   "slides": 12
  },
  {
   "id": "tips-complete",
   "title": "TIPS: indication to follow-up",
   "short": "TIPS: indication to follow-up",
   "summary": "TIPS from the indication to the follow-up: preemptive, rescue, salvage and elective stents, who should be prepared or turned away, the placement and the PPG after it, the width, encephalopathy and its reduction, the follow-up Doppler, a stent that narrows, the DIPS and TIPS against balloon-occluded retrograde transvenous obliteration (BRTO). Ends on a table of what each state does to the PPG and the liver.",
   "topic": "more",
   "level": "advanced",
   "minutes": 24,
   "slides": 25
  },
  {
   "id": "tips-doppler",
   "title": "Doppler ultrasound of TIPS",
   "short": "Doppler after TIPS",
   "summary": "TIPS Doppler: the pre-TIPS baseline, a patent stent, aliasing, and a stenosed stent with its velocity jet, with the vessels colored by velocity and direction.",
   "topic": "more",
   "level": "advanced",
   "minutes": 8,
   "slides": 11
  },
  {
   "id": "treatment",
   "title": "Lowering portal pressure",
   "short": "Lowering portal pressure",
   "summary": "Propranolol, carvedilol, octreotide, terlipressin and TIPS in one patient with decompensated cirrhosis, the HVPG fall with each, and a patient with schistosomiasis whose resistance is presinusoidal, where carvedilol adds little.",
   "topic": "more",
   "level": "advanced",
   "minutes": 10,
   "slides": 11
  },
  {
   "id": "two-inflows",
   "title": "Dual blood supply of the liver",
   "short": "Dual hepatic blood supply",
   "summary": "The portal vein and the hepatic artery share hepatic blood flow. The artery buffers every fall in portal flow, after portal vein thrombosis, after TIPS or in cirrhosis; nothing buffers a fall in arterial flow.",
   "topic": "more",
   "level": "foundation",
   "minutes": 8,
   "slides": 10
  },
  {
   "id": "two-lesions",
   "title": "Two lesions, one circulation",
   "short": "Two lesions, one circulation",
   "summary": "One man with cirrhosis and CSPH gets an occlusive portal vein clot, then constrictive pericarditis, then loses each lesion in turn. The clot raises the PPG and lowers the HVPG, congestion lowers both gradients, and together they pull the HVPG well under the CSPH line and leave the PPG where it began.",
   "topic": "more",
   "level": "advanced",
   "minutes": 10,
   "slides": 9
  },
  {
   "id": "variceal-bleed",
   "title": "Resuscitating an acute variceal bleed",
   "short": "Acute variceal bleeding",
   "summary": "One acute variceal bleed from rupture to TIPS: early shock with a normal hemoglobin, octreotide and volume before endoscopy, restrictive transfusion, band ligation and a preemptive TIPS; then rebleeding by day 5, the stent or balloon bridge, and the rescue TIPS.",
   "topic": "complications",
   "level": "core",
   "minutes": 12,
   "slides": 17
  },
  {
   "id": "varices",
   "title": "Collaterals and varices",
   "short": "Collaterals and varices",
   "summary": "Six months of progression, then the esophageal varices, carvedilol at CSPH, and the other collateral routes. Ends with why heart failure rarely causes varices.",
   "topic": "complications",
   "level": "core",
   "minutes": 17,
   "slides": 13
  },
  {
   "id": "where-resistance",
   "title": "Where is the resistance?",
   "short": "Where is the resistance?",
   "summary": "Six unnamed patients. Read each case and its pressure ladder and locate the resistance; one tap then shows where the pressure is lost.",
   "topic": "more",
   "level": "advanced",
   "minutes": 12,
   "slides": 11
  }
 ]
} as const;
