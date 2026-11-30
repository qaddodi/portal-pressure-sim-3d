// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';

export const DECK: CopiedDeck = {
 "id": "lobule",
 "level": "advanced",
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
   "It falls: a capillarized sinusoid lets less protein out, so the fluid has a high SAAG and a total protein <2.5 g/dL."
  ]
 ],
 "summary": "The lobule from portal tract to central vein, and the point in it where each disease adds resistance. Ends with what the wedged pressure reflects at each site.",
 "topic": "more",
 "short": "Inside the lobule",
 "head": "Lobule",
 "slides": [
  {
   "id": "lobule",
   "preset": "healthy",
   "cam": "lobule:triad",
   "beats": [
    {
     "cam": "lobule:sinusoid"
    },
    {
     "cam": "lobule:central"
    }
   ],
   "terms": {
    "portal venules": "lobule:triad",
    "hepatic arterioles": "lobule:arteriole",
    "sinusoids": "lobule:sinusoid",
    "central vein": "lobule:central"
   },
   "kicker": "The lobule",
   "title": "Blood crosses the lobule from portal tract to central vein",
   "line": "Blood from portal venules and hepatic arterioles enters at the corners, runs through the sinusoids and drains to the central vein.",
   "notes": "The classic lobule is a hexagon about a millimeter across. Blood enters at the portal tracts, where portal venules and hepatic arterioles empty into the sinusoids, runs inward along hepatocyte plates one cell thick, and leaves by the central vein (terminal hepatic venule). Each disease in this talk adds resistance at one point on that path, and that site determines the pressures, the HVPG and the character of the ascites.",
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
   "title": "Zone 3 receives the least oxygen",
   "line": "Oxygen tension falls as blood crosses the lobule from the portal tract to the central vein, so zone 3 hepatocytes are injured first.",
   "notes": "The zones belong to Rappaport's acinus, the functional unit used in pathology. In the acinus, zone 1 lies next to the portal tract and zone 3 around the central vein. Oxygen is extracted along the sinusoid, so zone 3 hepatocytes operate closest to hypoxia; they also contain most of the cytochrome P450 enzymes. Zone 3 is injured first by hypoperfusion (ischemic hepatitis), by congestion and by toxins activated there, such as acetaminophen. Zone 1 is injured first by directly acting toxins, and is where periportal disease begins.",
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
   "title": "Trichrome stains collagen blue",
   "line": "Masson's trichrome colors hepatocyte cytoplasm red and collagen blue, so a biopsy shows where in the lobule the fibrosis lies.",
   "notes": "Masson's trichrome is the routine stain for fibrosis on a liver biopsy. Cytoplasm stains red, nuclei blue-black and collagen blue; thin new collagen stains pale and dense old collagen deep blue. In a normal liver the blue is limited to the portal tract stroma and the wall of the central vein. The model draws only collagen added by disease, so the healthy lobule here shows none. Fibrosis is staged on this stain. METAVIR: F0 no fibrosis, F1 portal fibrosis without septa, F2 portal fibrosis with few septa, F3 numerous septa without cirrhosis, F4 cirrhosis. The slides that follow show where each disease lays the collagen down, not a stage.",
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
   "title": "Schistosomiasis causes fibrosis around the portal venules",
   "vignette": "A 28-year-old man raised by the Nile has had variceal bleeding. His liver tests are normal, and he has splenomegaly and no ascites.",
   "line": "Eggs lodge in the portal venules, and granulomas cause portal tract fibrosis upstream of the sinusoids. The portal vein pressure is {pv}, but the HVPG only {hvpg}.",
   "notes": "Schistosoma mansoni and japonicum eggs reach the liver in the portal blood and lodge in the small portal venules; the granulomas around them heal into the pipestem fibrosis of the portal tracts. The resistance is presinusoidal, so the portal pressure rises while the sinusoidal pressure, and the wedged pressure that reflects it, stay near normal. Liver function is preserved for years, so these patients present with variceal bleeding, little ascites and normal liver tests. Porto-sinusoidal vascular disorder behaves the same way. Only a direct portal pressure measurement, or an EUS-guided PPG, shows the gradient.",
   "ask": [
    "Why do patients with schistosomiasis bleed from varices but rarely have ascites?",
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
   "title": "On trichrome the collagen cuffs the portal tracts",
   "line": "The blue stays around the portal venules, with little in the sinusoids, so the resistance sits upstream of them. The HVPG is {hvpg}.",
   "notes": "This is Symmers pipestem fibrosis: broad collagen around the portal tracts, the lobular architecture kept, no nodules. The sinusoids carry no excess collagen, so the sinusoidal pressure and the WHVP stay near normal and liver function is preserved. On biopsy the granulomas, sometimes with eggs, sit in the portal tracts. A needle core can miss the large tracts, and ultrasound grades periportal fibrosis better than biopsy does.",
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
   "title": "Cirrhosis narrows the sinusoid",
   "vignette": "A 61-year-old woman with MASH cirrhosis has ascites controlled on spironolactone and furosemide. Her albumin is 2.3 g/dL, and her platelets are 54,000/µL.",
   "line": "Collagen fills the space of Disse, the fenestrae close, and stellate cells contract around the sinusoid.",
   "notes": "Activated stellate cells lay down collagen in the space of Disse; the endothelium loses its fenestrae and gains a basement membrane (capillarization). Fibrosis and regenerative nodules distort and compress the sinusoids. This structural component accounts for about three quarters of the increased resistance. The rest is dynamic tone: reduced intrahepatic nitric oxide and stellate cell contraction, which is why carvedilol can lower it. With the sinusoidal wall capillarized, protein no longer crosses freely, so cirrhotic ascites is low in protein.",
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
   "title": "Broad septa come with a higher HVPG",
   "line": "Blue septa link the portal tracts and ring nodules of hepatocytes. Thin pale septa are young collagen; broad deep blue septa are older. The HVPG is {hvpg}.",
   "notes": "In cirrhosis the trichrome shows septa joining portal tracts and central veins around regenerative nodules. Young septa are thin and stain pale; mature septa are broad, dense and deep blue. Septal thickness and small nodule size on biopsy each correlate with the HVPG (Nagula, J Hepatol 2006), which is why the Laennec system splits F4 into 4A to 4C by septal width. Histology is still not how CSPH is found: Baveno VIII defines it as an HVPG ≥10 mmHg, and in most patients an LSM ≥25 kPa rules it in without a catheter. In the model the septa run between portal tracts, and the stain shows how far the collagen has matured from compensated to decompensated disease.",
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
   "title": "Sinusoidal obstruction syndrome (SOS) occludes the small central veins",
   "vignette": "Three weeks after busulfan conditioning for a hematopoietic stem cell transplant, a 45-year-old woman has tender hepatomegaly, 4 kg of weight gain and a bilirubin of 3.1 mg/dL.",
   "line": "Sloughed endothelial cells occlude the sinusoids and small central veins, between the wedged and free positions. The HVPG rises to {hvpg} and the portal vein pressure to {pv}.",
   "notes": "Toxic injury to the sinusoidal endothelium, from myeloablative conditioning, oxaliplatin or pyrrolizidine alkaloids in herbal teas, causes the cells to round up and slough; they and red cells occlude the sinusoids and the small central veins, which then become fibrotic. The resistance lies downstream of the sinusoids but upstream of the hepatic veins where the FHVP is measured, so the WHVP and the HVPG both rise. An elevated HVPG at transjugular biopsy supports the diagnosis; neither Baveno VIII nor AASLD 2024 gives a cut-off for sinusoidal obstruction. The sinusoidal wall remains fenestrated, so the ascites is protein-rich. Defibrotide is the treatment for severe disease.",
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
   "title": "On trichrome, collagen narrows the small central veins",
   "line": "Collagen rings the central vein and reaches into zone 3, downstream of the sinusoids. The wedged pressure sees it, and the HVPG is {hvpg}.",
   "notes": "As sinusoidal obstruction syndrome evolves, the occluded central veins and the zone 3 sinusoids lay down loose collagen, first under the venular endothelium and then out into zone 3. Trichrome shows it best: the vein lumen narrows to a slit inside a blue collar. Early disease is mostly sinusoidal dilatation, congestion and hemorrhage in zone 3, with little collagen. When the diagnosis is unclear and the platelet count is low, a transjugular biopsy gives the histology and the HVPG in one procedure.",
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
   "title": "Congestion dilates the sinusoids of zone 3",
   "vignette": "A 71-year-old woman with pulmonary hypertension and severe TR has an elevated JVP, ascites and tender hepatomegaly. Her ALT is mildly elevated.",
   "line": "Venous congestion dilates the sinusoids around the central vein, so zone 3 hepatocytes are injured first. The portal vein pressure is {pv} and the HVPG {hvpg}.",
   "notes": "A high right atrial pressure is transmitted back through the hepatic veins into the central veins and the sinusoids of zone 3, which dilate and become engorged; the cut surface has a nutmeg appearance. Low cardiac output adds hypoxia, and zone 3 hepatocytes atrophy and undergo necrosis. Over years, bridging fibrosis develops between central veins (cardiac cirrhosis). Every pressure from the portal vein to the right atrium is elevated, so the HVPG is normal. The sinusoidal wall remains fenestrated, so the ascites is protein-rich.",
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
   "title": "The wedged pressure reflects the sinusoids",
   "line": "In cirrhosis sinusoidal pressure approximates portal pressure, so the wedged pressure (WHVP) estimates it. In schistosomiasis the portal pressure is high but sinusoidal pressure is not: the WHVP stays normal.",
   "notes": "Wedging the catheter, or inflating its balloon, stops flow in that hepatic vein. The static column of blood upstream of the tip then equilibrates with the pressure where it next meets flowing blood: the sinusoids. In cirrhosis sinusoidal pressure is about equal to portal pressure, so the wedged pressure is a surrogate for it. In schistosomiasis, shown here, the portal pressure is high but sinusoidal pressure is not, so the wedged pressure, and the HVPG, are normal. Only a direct portal pressure measurement or the PPG shows presinusoidal resistance.",
   "ask": [
    "Which sites of resistance does the wedged pressure miss?",
    "Prehepatic and presinusoidal resistance, such as portal vein thrombosis and schistosomiasis."
   ]
  },
  {
   "id": "wedge-sinusoid",
   "cam": "lobule:sinusoid",
   "terms": {
    "sinusoids": "lobule:sinusoid"
   },
   "data": "tiles",
   "tiles": [
    "sin",
    "pv"
   ],
   "key": [
    "sin"
   ],
   "kicker": "Measuring",
   "site": "presin",
   "title": "In schistosomiasis the sinusoidal pressure stays well below the portal pressure",
   "line": "Resistance upstream of the sinusoids holds the sinusoidal pressure to {sin} while the portal pressure is {pv}. The wedged column ends in the sinusoids, so the WHVP is normal.",
   "notes": "In schistosomiasis the eggs obstruct the portal venules in the portal tracts, upstream of the sinusoids. The sinusoids themselves see a normal pressure, so the static column of blood behind the wedged catheter reads normal and the HVPG stays normal despite a high portal vein pressure. Only a direct portal pressure measurement or the PPG shows the presinusoidal resistance.",
   "ask": [
    "Why is the wedged pressure normal when the portal vein pressure is high in schistosomiasis?",
    "The resistance lies upstream of the sinusoids, so the sinusoidal pressure, which the WHVP reflects, is normal."
   ]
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
   "title": "The wedged pressure equals portal pressure only for sinusoidal or downstream resistance",
   "line": "On the dashed line the wedged pressure equals the portal pressure. Below it, the resistance is prehepatic or presinusoidal, and the wedged pressure misses it.",
   "notes": "Each disease is a point: portal vein pressure on the x-axis, wedged pressure on the y-axis. Cirrhosis and sinusoidal obstruction syndrome lie on the line, because the resistance is in or downstream of the sinusoids and the WHVP reflects the pressure upstream of it. Right heart failure lies on it as well, with every pressure high and no gradient. Schistosomiasis and portal vein thrombosis fall far below it: the portal pressure is high, but the WHVP reflects near-normal sinusoids, so the HVPG is normal. Only a direct portal pressure measurement, or the PPG, shows them. (AASLD 2024 Table 1 and p. 1181; Baveno VIII Table 3, the right atrial pressure measured to rule out a post-hepatic component. That the wedged pressure misses presinusoidal resistance is the model's own result, from the site of the resistance.)",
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
     "title": "Schistosomiasis",
     "note": "Portal venules, in the portal tract"
    },
    {
     "id": "cirr",
     "title": "Cirrhosis",
     "note": "Sinusoids, the space of Disse"
    },
    {
     "preset": "sos",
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
   "notes": "Read from top to bottom, the resistance moves along the lobule from the portal tract to the central vein. The HVPG rises only when the resistance lies between the sinusoids and the free hepatic vein: cirrhosis and sinusoidal obstruction. The ascitic total protein follows the sinusoidal wall: low when it is capillarized (cirrhosis), high when it remains fenestrated (sinusoidal obstruction syndrome, congestive hepatopathy). Presinusoidal disease rarely causes ascites, because the sinusoids are at normal pressure.",
   "ask": [
    "Three weeks after a stem cell transplant: ascites with a high total protein and an elevated HVPG. Where does the resistance lie?",
    "At the central veins: sinusoidal obstruction syndrome. Without that history, think first of cirrhosis, whose ascitic protein can rise after diuresis."
   ]
  }
 ]
};
