// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "lobule",
 "level": "foundation",
 "title": "Inside the lobule: the site of each disease",
 "minutes": 9,
 "sections": [
  [
   "The lobule",
   [
    "The lobule"
   ]
  ],
  [
   "Where the resistance lies",
   [
    "Presinusoidal",
    "Sinusoidal",
    "Postsinusoidal",
    "Cardiac"
   ]
  ],
  [
   "Measuring",
   [
    "Measuring"
   ]
  ]
 ],
 "objectives": [
  "Trace blood through the lobule from the portal tract to the central vein",
  "Locate each cause of resistance in the lobule and predict the HVPG and ascites protein",
  "Explain what the wedged pressure reflects and what it misses"
 ],
 "checks": [
  [
   "Which zone of the lobule is injured first by hypoperfusion or congestion?",
   "Zone 3, around the central vein, which receives the least oxygen."
  ],
  [
   "Where does schistosomiasis add resistance to the flow?",
   "In the portal venules of the portal tract, upstream of the sinusoids, so the HVPG stays near normal."
  ],
  [
   "Why does the HVPG rise in sinusoidal obstruction syndrome?",
   "The resistance is in the small central veins, upstream of the free hepatic venous position, so the wedged pressure rises."
  ],
  [
   "In cirrhosis the fenestrae close. What happens to the ascitic protein?",
   "It falls: a capillarized sinusoid lets less protein out, so the fluid has a high SAAG and a total protein {fact:protein.lt-2p5-gdl}."
  ]
 ],
 "summary": "The lobule from portal tract to central vein, the point in it where each disease adds resistance, and what the wedged pressure reflects at each site.",
 "topic": "more",
 "short": "Inside the lobule",
 "head": "Lobule",
 "slides": [
  {
   "id": "lobule",
   "preset": "healthy",
   "cam": "lobule:triad-close",
   "layers": [
    "zones",
    "zonemarks"
   ],
   "beats": [
    {
     "cam": "lobule:sinusoid-close"
    },
    {
     "cam": "lobule:central-close"
    },
    {
     "cam": "lobule:fit"
    }
   ],
   "terms": {
    "portal venules": "lobule:triad",
    "hepatic arterioles": "lobule:arteriole",
    "sinusoids": "lobule:sinusoid",
    "central vein": "lobule:central"
   },
   "kicker": "The lobule",
   "title": "Which way does blood run in the lobule?",
   "line": "Blood from portal venules and hepatic arterioles enters at the corners, runs through the sinusoids and drains to the central vein.",
   "notes": "Start in a portal tract, at one corner of the classic lobule, a hexagon about a millimeter across. Blood from a portal venule and a hepatic arteriole enters the sinusoids, runs along hepatocyte plates one cell thick, and drains to the central vein, the terminal hepatic venule. Bile travels in the opposite direction, toward the bile ductule in the portal tract. Each disease below adds resistance at one point on this path, and that site determines the pressures, the HVPG and the character of the ascites.",
   "ask": [
    "Which way does blood run in the lobule?",
    "From the portal tracts at the edge, through the sinusoids, to the central vein."
   ]
  },
  {
   "id": "zones",
   "lens": "oxygen",
   "terms": [
    "lobule:zone3"
   ],
   "cam": "lobule",
   "layers": [
    "zones"
   ],
   "compare": [
    {
     "label": "Oxygen",
     "lens": "oxygen",
     "own": true
    },
    {
     "label": "Pressure",
     "lens": "pressure"
    }
   ],
   "kicker": "The lobule",
   "title": "Which zone is injured first?",
   "line": "Oxygen tension falls as blood crosses the lobule from the portal tract to the central vein, so zone 3 hepatocytes are injured first.",
   "notes": "The zones belong to Rappaport's acinus, the functional unit used in pathology. In the acinus, zone 1 lies next to the portal tract and zone 3 around the central vein. Zone 3 hepatocytes contain most of the cytochrome P450 enzymes, and the zone is injured first by hypoperfusion (ischemic hepatitis), by congestion and by toxins activated there, such as acetaminophen. Zone 1 is injured first by directly acting toxins, and is where periportal disease begins.",
   "ask": [
    "Why is zone 3 the vulnerable zone?",
    "It is last along the sinusoid, so it receives the least oxygen, and it is where many drugs are metabolically activated."
   ]
  },
  {
   "id": "stain",
   "preset": "healthy",
   "cam": "lobule",
   "layers": [
    "trichrome"
   ],
   "compare": [
    {
     "label": "Healthy",
     "own": true
    },
    {
     "label": "Cirrhosis",
     "preset": "cirr-decomp"
    }
   ],
   "kicker": "The lobule",
   "title": "What does a trichrome stain show?",
   "line": "Masson's trichrome colors hepatocyte cytoplasm red and collagen blue, so a biopsy shows where in the lobule the fibrosis lies.",
   "notes": "Masson's trichrome is the routine stain for fibrosis on a liver biopsy. Nuclei stain blue-black; thin new collagen stains pale and dense old collagen deep blue. In a normal liver the blue is limited to the portal tract stroma and the wall of the central vein. The healthy lobule is drawn without any collagen, because the stains that follow show only the collagen that disease adds. Fibrosis is staged on this stain. METAVIR: F0 no fibrosis, F1 portal fibrosis without septa, F2 portal fibrosis with few septa, F3 numerous septa without cirrhosis, F4 cirrhosis. The stains that follow show where each disease deposits collagen, not how far it has advanced.",
   "ask": [
    "What does a trichrome stain show that H&E does not?",
    "Collagen, in blue, so the stage and the pattern of fibrosis can be read."
   ]
  },
  {
   "id": "schisto",
   "terms": {
    "portal venules": "lobule:triad",
    "sinusoids": "lobule:sinusoid"
   },
   "preset": "schisto",
   "cam": "lobule:triad",
   "callout": {
    "at": "triad",
    "label": "Resistance"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Presinusoidal",
   "site": "presin",
   "title": "Schistosomiasis",
   "vignette": "A 28-year-old man raised by the Nile has had variceal bleeding. His liver tests are normal, and he has splenomegaly and no ascites.",
   "line": "Eggs lodge in the portal venules, and granulomas cause portal tract fibrosis upstream of the sinusoids. The portal vein pressure is {pv}, but the HVPG only {hvpg}.",
   "notes": "Schistosoma mansoni and japonicum eggs reach the liver in the portal blood, and the granulomas heal into pipestem fibrosis. The sinusoidal pressure, and the wedged pressure that reflects it, stay near normal. Liver function is preserved for years. Porto-sinusoidal vascular disorder can behave the same way. A direct portal pressure measurement, or an EUS-guided PPG, shows the gradient that the HVPG misses or underestimates.",
   "ask": [
    "Why do patients with schistosomiasis bleed from varices but have ascites less often?",
    "The resistance is presinusoidal: the portal pressure is high, but the sinusoidal pressure, which drives ascites formation, is not."
   ]
  },
  {
   "id": "schisto-stain",
   "preset": "schisto",
   "cam": "lobule",
   "layers": [
    "trichrome"
   ],
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Presinusoidal",
   "site": "presin",
   "title": "Schistosomiasis on trichrome",
   "line": "The blue stays around the portal venules, with little in the sinusoids, so the resistance sits upstream of them. The HVPG is {hvpg}.",
   "notes": "Portal fibrosis that keeps the lobular architecture and forms no nodules is Symmers pipestem fibrosis. With the sinusoids spared, liver function is preserved. On biopsy the granulomas, sometimes with eggs, sit in the portal tracts. A needle core can miss the large tracts, and ultrasound grades periportal fibrosis better than biopsy does.",
   "ask": [
    "A trichrome shows broad portal fibrosis without nodules. Why is the HVPG normal?",
    "The collagen surrounds the portal venules, upstream of the sinusoids, and the wedged pressure reflects the sinusoids."
   ]
  },
  {
   "id": "cirr",
   "terms": {
    "space of Disse": "sinusoid:disse",
    "fenestrae": "sinusoid:fenestrae",
    "stellate cells": "sinusoid:stellate",
    "sinusoid": "sinusoid:lumen"
   },
   "preset": "cirr-decomp",
   "cam": "sinusoid",
   "callout": {
    "at": "sin",
    "label": "Resistance"
   },
   "scales": {
    "anatomy": {
     "cam": "liver",
     "labels": [
      "CONF",
      "SIN_R",
      "RHV"
     ]
    },
    "lobule": {
     "cam": "lobule:sinusoid",
     "glow": [
      "lobule:sinusoid"
     ]
    }
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "hvpg"
   ],
   "compare": [
    {
     "label": "Fenestrae open",
     "short": "Open",
     "params": {
      "fenestrae": 1
     }
    },
    {
     "label": "Closed (cirrhosis)",
     "short": "Closed",
     "own": true
    }
   ],
   "kicker": "Sinusoidal",
   "site": "sin",
   "title": "Cirrhosis",
   "vignette": "A 61-year-old woman with MASH cirrhosis has ascites controlled on spironolactone and furosemide. Her albumin is {salb}, and her platelets are {plt}.",
   "line": "Collagen fills the space of Disse, the fenestrae close, and stellate cells contract around the sinusoid.",
   "notes": "The collagen comes from activated stellate cells, and the endothelium gains a basement membrane (capillarization). Fibrosis and regenerative nodules distort and compress the sinusoids. This structural component accounts for about three quarters of the increased resistance. The rest is dynamic tone: reduced intrahepatic nitric oxide and stellate cell contraction, which is why carvedilol can lower it. With the sinusoidal wall capillarized, protein no longer crosses freely, so cirrhotic ascites is low in protein.",
   "ask": [
    "Name the two parts of the raised resistance in cirrhosis.",
    "Structural (fibrosis, nodules, capillarized sinusoids) and dynamic (vascular tone)."
   ]
  },
  {
   "id": "cirr-stain",
   "preset": "cirr-decomp",
   "cam": "lobule",
   "layers": [
    "trichrome"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "compare": [
    {
     "label": "Compensated",
     "preset": "cirr-comp"
    },
    {
     "label": "Decompensated",
     "own": true
    }
   ],
   "kicker": "Sinusoidal",
   "site": "sin",
   "title": "Cirrhosis on trichrome",
   "line": "Blue septa link the portal tracts and ring nodules of hepatocytes. Thin pale septa are young collagen; broad deep blue septa are older. The HVPG is {hvpg}.",
   "notes": "The septa connect to central veins and to portal tracts. Septal thickness and small nodule size on biopsy each correlate with the HVPG (Nagula, J Hepatol 2006), which is why the Laennec system splits F4 into 4A to 4C by septal width. CSPH is still not diagnosed by histology: Baveno VIII defines it as an HVPG {fact:csph.hvpg}, and in viral or alcohol-associated cACLD, or MASLD-related cACLD with a BMI below 30, an LSM {fact:lsm.rulein} rules it in without a catheter. In the model the stain shows how far the collagen has matured from compensated to decompensated disease.",
   "ask": [
    "Two biopsies are both F4. Which patient likely has the higher HVPG?",
    "The one with broad septa and small nodules: septal thickness tracks the HVPG."
   ]
  },
  {
   "id": "sos",
   "terms": {
    "central veins": "lobule:central",
    "sinusoids": "lobule:sinusoid"
   },
   "preset": "sos",
   "cam": "lobule:central",
   "callout": {
    "at": "cv",
    "label": "Resistance"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Postsinusoidal",
   "site": "postsin",
   "title": "Sinusoidal obstruction syndrome (SOS)",
   "vignette": "Three weeks after busulfan conditioning for a hematopoietic stem cell transplant, a 45-year-old woman has tender hepatomegaly, 4 kg of weight gain and a bilirubin of 3.1 mg/dL.",
   "line": "Sloughed endothelial cells occlude the sinusoids and small central veins, between the wedged and free positions. The HVPG rises to {hvpg} and the portal vein pressure to {pv}.",
   "notes": "Toxic injury to the sinusoidal endothelium, from myeloablative conditioning, oxaliplatin or pyrrolizidine alkaloids in herbal teas, causes the cells to round up and slough. Red cells join them in the occlusion, and the small central veins then become fibrotic. An HVPG {fact:hvpg.ge-10-mmhg} at transjugular biopsy supports the diagnosis (EASL 2016); Baveno VIII gives no cut-off of its own for sinusoidal obstruction. The SAAG is {fact:saag.ge-1p1-gdl}, but the ascitic protein varies: most of 116 patients with pyrrolizidine alkaloid–induced disease had a total protein {fact:protein.lt-2p5-gdl} (Liu, BMC Gastroenterol 2020), so the protein does not separate sinusoidal obstruction syndrome from cirrhosis. Defibrotide is the treatment for severe disease. Sources: PMID 32019495.",
   "ask": [
    "Why does the HVPG rise in sinusoidal obstruction syndrome, but not in Budd–Chiari syndrome?",
    "The resistance lies upstream of the hepatic veins, between the wedged and free positions; in Budd–Chiari the resistance is downstream of both."
   ]
  },
  {
   "id": "sos-stain",
   "preset": "sos",
   "cam": "lobule:central",
   "layers": [
    "trichrome"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg"
   ],
   "kicker": "Postsinusoidal",
   "site": "postsin",
   "title": "SOS on trichrome",
   "line": "In established disease, collagen rings the central vein and reaches into zone 3, downstream of the sinusoids. The wedged pressure reflects it, and the HVPG is {hvpg}.",
   "notes": "As sinusoidal obstruction syndrome evolves, the collagen is loose and is laid down first under the venular endothelium. Trichrome shows it best: the vein lumen narrows to a slit inside a blue collar. Early disease is mostly sinusoidal dilatation, congestion and hemorrhage in zone 3, with little collagen. When the diagnosis is unclear and the platelet count is low, a transjugular biopsy gives the histology and the HVPG in one procedure.",
   "ask": [
    "Where is the collagen in established SOS?",
    "In and around the small central veins and in zone 3, downstream of the sinusoids."
   ]
  },
  {
   "id": "cong",
   "terms": {
    "zone 3": "lobule:zone3",
    "central vein": "lobule:central",
    "sinusoids": "lobule:sinusoid"
   },
   "layers": [
    "zones"
   ],
   "callout": {
    "at": "cv",
    "label": "Dilated zone 3 sinusoids"
   },
   "preset": "rhf",
   "cam": "lobule:central",
   "scales": {
    "anatomy": {
     "cam": "heart",
     "labels": [
      "RHV",
      "IVCS",
      "RA"
     ]
    },
    "sinusoid": {}
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Cardiac",
   "site": "cardiac",
   "title": "Congestive hepatopathy",
   "vignette": "A 71-year-old woman with pulmonary hypertension and severe TR has an elevated JVP, ascites and tender hepatomegaly. Her ALT is mildly elevated.",
   "line": "Venous congestion dilates the sinusoids around the central vein, so zone 3 hepatocytes are injured first. The portal vein pressure is {pv} and the HVPG {hvpg}.",
   "notes": "A high right atrial pressure is transmitted back through the hepatic veins into zone 3, and the cut surface has a nutmeg appearance. Low cardiac output adds hypoxia, and zone 3 hepatocytes atrophy and undergo necrosis. Over years, bridging fibrosis develops between central veins (cardiac cirrhosis). The high pressure reaches every vein back from the right atrium, so the wedged and free pressures rise together. The sinusoidal wall remains fenestrated, so the ascites is protein-rich.",
   "ask": [
    "Why is the HVPG normal in congestive hepatopathy although the portal pressure is high?",
    "The WHVP and FHVP rise together with the right atrial pressure."
   ]
  },
  {
   "id": "wedge",
   "preset": "schisto",
   "cath": "wedge",
   "tool": {
    "kind": "profile"
   },
   "key": [
    "hvpg"
   ],
   "column": true,
   "kicker": "Measuring",
   "site": "presin",
   "title": "What does the wedged pressure reflect?",
   "line": "In cirrhosis sinusoidal pressure approximates portal pressure, so the wedged pressure (WHVP) estimates it. In schistosomiasis the portal pressure is high but sinusoidal pressure is not: the WHVP stays normal.",
   "notes": "Wedging the catheter, or inflating its balloon, stops flow in that hepatic vein. The static column of blood upstream of the tip then equilibrates with the pressure where it next meets flowing blood: the sinusoids. In schistosomiasis the HVPG is normal as well. A direct portal pressure measurement or the PPG shows presinusoidal resistance that the HVPG misses or underestimates. Part of the resistance is presinusoidal in some sinusoidal disease too: Baveno VIII keeps its statement that in MASLD-related cirrhosis signs of portal hypertension can appear below an HVPG of {fact:hvpg.below-10-mmhg}, and the {talk:masld} talk takes it up.",
   "ask": [
    "Which sites of resistance does the wedged pressure miss?",
    "Prehepatic and presinusoidal resistance, such as portal vein thrombosis and schistosomiasis."
   ]
  },
  {
   "id": "wedge-sinusoid",
   "cathKeep": true,
   "wash": true,
   "cam": "lobule:sinusoid",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "data": "tiles",
   "tiles": [
    "whvp",
    "sin",
    "pv"
   ],
   "key": [
    "sin"
   ],
   "kicker": "Measuring",
   "site": "presin",
   "title": "Why is the sinusoidal pressure well below the portal pressure?",
   "line": "Resistance upstream of the sinusoids holds the sinusoidal pressure to {sin} while the portal pressure is {pv}. The wedged column ends in the sinusoids, so the WHVP, {whvp}, is normal.",
   "notes": "In schistosomiasis the eggs obstruct the portal venules in the portal tracts. The HVPG stays normal as well. A direct portal pressure measurement or the PPG shows the presinusoidal resistance that the HVPG misses or underestimates.",
   "ask": [
    "Why is the wedged pressure normal when the portal vein pressure is high in schistosomiasis?",
    "The resistance lies upstream of the sinusoids, so the sinusoidal pressure, which the WHVP reflects, is normal."
   ],
   "callout": {
    "at": "sin",
    "kind": "wedge",
    "label": "WHVP {whvp}",
    "reads": [
     "sin",
     "cv"
    ],
    "lit": [
     "sin"
    ]
   }
  },
  {
   "id": "relation",
   "cam": "fit",
   "visual": "plane",
   "plane": {
    "x": {
     "key": "pv",
     "min": 0,
     "max": 30,
     "ticks": [
      0,
      10,
      20,
      30
     ],
     "name": "Portal vein pressure, mmHg",
     "short": "Portal, mmHg"
    },
    "y": {
     "key": "whvp",
     "min": 0,
     "max": 30,
     "ticks": [
      0,
      10,
      20,
      30
     ],
     "name": "Wedged pressure, mmHg",
     "short": "WHVP, mmHg"
    },
    "zones": [],
    "key": "never",
    "diag": {
     "label": "WHVP = portal"
    }
   },
   "of": [
    {
     "preset": "healthy",
     "name": "Healthy"
    },
    {
     "id": "cirr",
     "name": "Cirrhosis"
    },
    {
     "preset": "sos",
     "name": "Sinusoidal obstruction syndrome",
     "short": "SOS",
     "site": "postsin"
    },
    {
     "id": "cong",
     "name": "Right heart failure",
     "short": "Rt HF"
    },
    {
     "id": "wedge",
     "name": "Schistosomiasis",
     "short": "Schisto"
    },
    {
     "preset": "pvt-chronic",
     "name": "Portal vein thrombosis",
     "short": "PVT",
     "site": "pre"
    }
   ],
   "kicker": "Summary",
   "title": "The wedge reads portal pressure only for sinusoidal or later block",
   "line": "On the dashed line the wedged pressure equals the portal pressure, as in cirrhosis and right heart failure (Rt HF). " +
    "Below it, the resistance is prehepatic or presinusoidal, as in portal vein thrombosis (PVT), and the wedged pressure misses it.",
   "notes": "Each point is one disease, shown as a calculated example rather than a measured patient, with the portal pressure on the x-axis and the WHVP on the y-axis. Cirrhosis and sinusoidal obstruction syndrome lie on the line, because the resistance is in or downstream of the sinusoids and the WHVP reflects the pressure upstream of it. Right heart failure lies on it as well, with every pressure high and no gradient. Schistosomiasis and portal vein thrombosis fall far below it, with near-normal sinusoids and a normal HVPG. A direct portal pressure measurement, or the PPG, shows what the HVPG misses. The right atrial pressure is measured to rule out a posthepatic component, as an earlier Baveno statement, retained in Baveno VIII, advises. The placement of each disease follows from where its resistance lies. Sources: AASLD 2024 Table 1 and p. 1181.",
   "ask": [
    "A patient has varices, a portal vein pressure of 20 mmHg and a wedged pressure of 8 mmHg. Where is the resistance?",
    "Upstream of the sinusoids: in the portal vein or the portal venules, as in portal vein thrombosis or schistosomiasis."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "hvpg"
   ],
   "asc": true,
   "note": "Site in the lobule",
   "rowHead": "Disease",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "note": "No added resistance",
     "ref": true
    },
    {
     "preset": "schisto",
     "kicker": "Presinusoidal",
     "title": "Schistosomiasis",
     "note": "Portal venules, in the portal tract"
    },
    {
     "id": "cirr",
     "title": "Decompensated cirrhosis",
     "note": "Sinusoids, the space of Disse"
    },
    {
     "preset": "sos",
     "kicker": "Postsinusoidal",
     "title": "Sinusoidal obstruction syndrome",
     "note": "Central veins"
    },
    {
     "id": "cong",
     "title": "Right heart failure",
     "note": "No added resistance: congestion of zone 3"
    }
   ],
   "kicker": "Summary",
   "title": "Site of resistance in each disease",
   "line": "The wedged pressure reflects the sinusoids, so the HVPG rises only when the resistance is in them or in the central veins.",
   "notes": "The rows follow the lobule: the resistance moves from the portal tract to the central vein. The HVPG rises only in cirrhosis and sinusoidal obstruction syndrome. The ascitic total protein follows the sinusoidal wall: low when the wall is capillarized, high when it remains fenestrated, as in congestive hepatopathy. In sinusoidal obstruction syndrome it varies, so it does not locate the resistance there. Presinusoidal disease causes ascites less often, and not through the sinusoids, which stay at normal pressure.",
   "ask": [
    "Three weeks after a stem cell transplant: weight gain, tender hepatomegaly, ascites with a high serum–ascites albumin gradient (SAAG) and an elevated HVPG. Where does the resistance lie?",
    "At the central veins: sinusoidal obstruction syndrome. The history and the timing make the diagnosis; the ascitic protein does not, because it varies. " +
    "Without that history, think first of cirrhosis."
   ]
  },
  {
   "id": "units",
   "preset": "healthy",
   "cam": "lobule:unit-classic",
   "layers": [
    "units"
   ],
   "unit": "classic",
   "compare": [
    {
     "label": "Classic",
     "unit": "classic",
     "own": true
    },
    {
     "label": "Portal",
     "unit": "portal"
    },
    {
     "label": "Acinus",
     "unit": "acinus"
    }
   ],
   "kicker": "Optional",
   "title": "The lobule can be drawn three ways",
   "line": "Each drawing is a fair cut of the same tissue. They differ in what sits in the middle, and zones 1 to 3 belong only to the acinus.",
   "notes": "Classic lobule (Kiernan, 1833): drawn around the central vein, with a portal tract at each corner, it is the unit used above to follow the blood. " +
    "Portal lobule (Mall, 1906): centered on one portal tract, which makes it the unit of bile secretion. " +
    "Acinus (Rappaport, 1954): built on the terminal portal branches along the edge two lobules share, " +
    "with zone 1 nearest the inflow and zone 3 nearest the outflow. " +
    "The zones are functional: no histologic landmark marks them in any species (Lau and colleagues, Sci Rep 2021). " +
    "The primary lobule (Matsumoto), the single-sinusoid unit and the cholehepaton are used less and are not drawn.",
   "ask": [
    "Which unit gives us zones 1 to 3?",
    "The acinus: zone 1 beside the portal tract, zone 3 toward the central veins."
   ]
  },
  {
   "id": "voronoi",
   "preset": "healthy",
   "cam": "lobule:unit-voronoi",
   "layers": [
    "units"
   ],
   "unit": "voronoi",
   "compare": [
    {
     "label": "Textbook",
     "unit": "classic",
     "line": "The textbook lobule is a regular hexagon around one central vein, with a portal tract at each corner."
    },
    {
     "label": "Voronoi",
     "unit": "voronoi",
     "own": true
    }
   ],
   "tool": {
    "kind": "criteria",
    "title": "Voronoi model, human liver",
    "short": "Voronoi lobules",
    "ticks": false,
    "rows": [
     {
      "text": "Heptagons",
      "note": "34 %"
     },
     {
      "text": "Hexagons",
      "note": "32 %"
     },
     {
      "text": "Mean lobule area",
      "note": "0.89 mm²"
     },
     {
      "text": "Landmarks in the right zone",
      "note": "85 to 90 %"
     }
    ]
   },
   "kicker": "Optional",
   "title": "Is the lobule really a hexagon?",
   "line": "Grow a cell outward from each central vein and the cells meet in the pattern a Voronoi diagram predicts. Most human lobules have 6 or 7 sides.",
   "caveat": "The lobule in focus keeps six sides, one of the shapes the study found.",
   "notes": "Lau and colleagues (Sci Rep 2021) traced classic lobules in normal pig and human liver and drew the Voronoi diagram of the central veins. " +
     "In 1,035 human lobules from five sections, heptagons were the most common shape (34 %), then hexagons (32 %); the mean lobule area was 0.89 mm². " +
     "Zones drawn from the Voronoi cells in five different ways placed 85 to 90 % of the landmarks in the correct zone " +
     "(portal tracts in zone 1, glutamine synthetase-positive hepatocytes in zone 3). " +
     "Pig lobules were most often pentagons (40 %). The study is two-dimensional and the human sections came from one center. " +
     "Under Voronoi the figure lets the cells round the lobule in focus vary, and gives that one a cell of its own so that it meets its neighbors with no gap.",
   "ask": [
    "Why is the hexagon only a drawing?",
    "Central veins sit off the lattice, so each lobule is the region nearer its own vein than any other: a Voronoi cell, most often with 6 or 7 sides."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
