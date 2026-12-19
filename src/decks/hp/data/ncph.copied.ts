// Copied from src/ui/decks/*.js of qaddodi/portal-pressure-simulator at b3058ef392. Kept here since 28 Nov 2026: edit this file directly.
// The 2D deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck } from '../types.ts';
import { EUS_LADDER } from '../../shared-slides.ts';
import { WEDGE_COMMUNICATION, WEDGE_SEQUENCE } from '../../psvd-wedge.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

const DECK_DATA: CopiedDeck = {
 "id": "ncph",
 "level": "advanced",
 "title": "Presinusoidal portal hypertension",
 "minutes": 8,
 "objectives": [
  "Recognize portal hypertension: preserved function, normal stiffness",
  "Explain the near-normal HVPG in presinusoidal resistance",
  "Name two causes: schistosomiasis, porto-sinusoidal vascular disorder"
 ],
 "checks": [
  [
   "Name the two main causes of presinusoidal portal hypertension.",
   "Schistosomiasis and porto-sinusoidal vascular disorder (PSVD)."
  ],
  [
   "Why is the HVPG near normal?",
   "The resistance is presinusoidal, so the WHVP reflects normal sinusoidal pressure. The portal vein pressure, read directly, sits well above the vena cava and shows what the HVPG misses."
  ],
  [
   "Varices with normal liver stiffness. What does that suggest?",
   "Presinusoidal or prehepatic resistance. In PSVD and other presinusoidal disease, LSM stays low despite portal hypertension; in cirrhosis it tracks the HVPG."
  ],
  [
   "After a variceal bleed, liver stiffness is 6 kPa, the HVPG 4 mmHg and the portal vein patent on Doppler. Where is the resistance?",
   "Presinusoidal, in the portal venules: the WHVP reflects the normal sinusoids downstream of them. Think of PSVD or schistosomiasis."
  ]
 ],
 "summary": "Schistosomiasis and porto-sinusoidal vascular disorder (PSVD): varices and splenomegaly with normal liver stiffness and a normal HVPG, because the resistance is in the portal tracts.",
 "topic": "more",
 "short": "Presinusoidal PH",
 "head": "Presinusoidal PH",
 "slides": [
  {
   "id": "patient",
   "preset": "schisto",
   "cam": "fit",
   "terms": [
    "varix",
    "spleen"
   ],
   "normalOutline": [
    "spleen"
   ],
   "calipers": [
    "spleen"
   ],
   "data": "tiles",
   "tiles": [
    "varix",
    "spleen",
    "plt"
   ],
   "key": [
    "varix"
   ],
   "kicker": "The patient",
   "site": "presin",
   "title": "Varices with normal liver function: what do you consider?",
   "vignette": "A 27-year-old woman who grew up near Lake Victoria in Uganda is admitted with hematemesis. She has never had jaundice, and she does not drink alcohol.",
   "line": "A young adult with varices of {varix}, a spleen length of {spleen} and platelets of {plt}, but no jaundice, no ascites and normal liver tests.",
   "notes": "A first variceal bleed, or incidental splenomegaly, is the typical presentation of noncirrhotic portal hypertension. The bleed is usually well tolerated because hepatic reserve is preserved. Worldwide, schistosomiasis is a leading cause; where it is absent, porto-sinusoidal vascular disorder is the most common intrahepatic cause.",
   "ask": [
    "A patient has variceal bleeding, normal liver tests and no ascites. What should you consider?",
    "Noncirrhotic portal hypertension: prehepatic or presinusoidal resistance."
   ]
  },
  {
   "id": "tract",
   "lens": "drop",
   "cam": "lobule:triad",
   "callout": {
    "at": "triad",
    "label": "Resistance"
   },
   "terms": {
    "portal venules": "lobule:triad",
    "sinusoids": "lobule:sinusoid"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "sin"
   ],
   "key": [
    "pv"
   ],
   "whatIf": {
    "label": "Periportal fibrosis",
    "param": [
     "fibrosis.R.pre",
     "fibrosis.L.pre"
    ],
    "min": 1,
    "max": 80,
    "step": 1,
    "ends": [
     "None",
     "Severe"
    ]
   },
   "kicker": "Site of resistance",
   "site": "presin",
   "title": "Why does her liver function stay normal?",
   "line": "Schistosome eggs lodge in the portal venules; granulomas and fibrosis narrow them, while the sinusoids downstream stay at {sin}.",
   "notes": "Adult Schistosoma mansoni and S. japonicum live in the mesenteric veins; their eggs embolize to the liver. The granulomas heal as periportal (pipestem) fibrosis. The sinusoids and hepatocytes are spared, which is why liver function is preserved and ascites is less common. Praziquantel treats the infection and belongs in her care, but it does not undo the periportal fibrosis already laid down. When the fibrosis does regress, it regresses slowly (on ultrasound from 7 months to more than 2 years after treatment) and more often with earlier treatment, though some adults improve too. She therefore still needs variceal prophylaxis and bleeding management as in cirrhosis, and the evidence for choosing among beta-blockers, ligation, surgery and TIPS in hepatosplenic schistosomiasis is thin. Sources: Richter, Acta Trop 2003, PMID 12745135; Tamarozzi, PLoS Negl Trop Dis 2021, PMID 33764979.",
   "ask": [
    "Why is liver function preserved for years in schistosomiasis?",
    "The resistance is in the portal venules; the sinusoids and hepatocytes are spared."
   ]
  },
  {
   "id": "wedge",
   "cath": "result",
   "tool": {
    "kind": "profile"
   },
   "key": [
    "pv",
    "whvp",
    "hvpg"
   ],
   "kicker": "Site of resistance",
   "site": "presin",
   "title": "Why does the wedge pressure read normal?",
   "line": "The resistance is presinusoidal, so the HVPG is {hvpg}. The portal vein reads {pv}. Over the vena cava that is a PPG of {ppg}, a gradient the wedged catheter does not see.",
   "notes": "In presinusoidal resistance the HVPG is normal or only mildly elevated and underestimates portal pressure, often by a wide margin. A normal HVPG in a patient with varices or splenomegaly points to a presinusoidal or prehepatic cause. Direct measurement is possible at TIPS, with a percutaneous transhepatic needle or with an EUS-guided needle. The gradient here is the portal vein minus the vena cava (the porto-caval gradient); the EUS-guided gradient is a different subtraction, the left portal vein minus the left hepatic vein.",
   "ask": [
    "Varices and a 17 cm spleen; Doppler shows a patent portal vein. At the transjugular hemodynamic study the HVPG is 3 mmHg. What do you do before the catheter is removed?",
    "Perform a transjugular liver biopsy: clinically evident portal hypertension with a normal HVPG points to a presinusoidal cause such as PSVD."
   ]
  },
  {
   "id": "eus",
   "procedure": "eus",
   "cam": "liver",
   "tool": {
    "kind": "reading"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "eus",
    "pv"
   ],
   "key": [
    "eus"
   ],
   "kicker": "Site of resistance",
   "site": "presin",
   "title": "Can the portal pressure gradient be measured directly?",
   "line": "An EUS-guided needle passed through the stomach measures the portal and hepatic vein pressures. Here the EUS-PPG is {eus} with the portal vein at {pv}; the HVPG was {hvpg}.",
   "notes": "Press Next to step through it: the echoendoscope in, the portal vein, the hepatic vein, and the gradient. A linear echoendoscope in the proximal stomach images the left lobe. The needle enters the left portal vein first and then the left hepatic vein, and the gradient is the difference between the two pressures, from one needle in one session. Because the needle measures the pressure inside the vein itself, the gradient detects the presinusoidal resistance the HVPG misses. Read the absolute portal vein pressure beside the gradient: it is the pressure the portal system actually carries, and a recent multicenter study of cirrhotic and noncirrhotic patients together found its discrimination of later decompensation comparable to the gradient's (Tarantino 2026). That cohort was not PSVD alone, so it gives no PSVD threshold. The value of EUS-guided portal pressure gradient measurement in PSVD or noncirrhotic portal fibrosis (NCPF) is still a research question for Baveno VIII, so it is not a standard test; it is done in expert centers under sedation, which can lower the measured pressures. Sources: Baveno VIII RA8.18, RA8.24.",
   "ask": [
    "Why can EUS-PPG detect portal hypertension that the HVPG missed?",
    "It measures the portal vein itself, upstream of the presinusoidal resistance; the WHVP reflects only sinusoidal pressure."
   ]
  },
  {
   ...EUS_LADDER,
   "id": "eus-ladder",
   "kicker": "Site of resistance"
  },
  ...WEDGE_SEQUENCE, ...WEDGE_COMMUNICATION,
  {
   "id": "stiff",
   "cam": "liver",
   "terms": [
    "liver"
   ],
   "tool": {
    "kind": "fibroscan"
   },
   "data": "tiles",
   "tiles": [
    "lsm"
   ],
   "key": [
    "lsm"
   ],
   "kicker": "Site of resistance",
   "site": "presin",
   "title": "Why does liver stiffness stay low?",
   "line": "In presinusoidal disease such as schistosomiasis or PSVD, liver stiffness (LSM) stays low despite portal hypertension: here {lsm}, {fact:lsm.lt-10-kpa}. In cirrhosis it tracks the HVPG. Varices with a normal LSM point to a noncirrhotic cause.",
   "notes": "LSM rises with fibrosis and with hepatic congestion, and it stays normal or only mildly elevated in presinusoidal and prehepatic disease. Spleen stiffness (SSM), where available, is typically high in portal hypertension because it tracks portal pressure; Baveno VIII counts an SSM {fact:ssm.gt-40-kpa} as a specific sign of portal hypertension in PSVD. The LSM and platelet rules that spare a screening EGD in cirrhosis do not apply in PSVD: screen with EGD at diagnosis unless the SSM is {fact:ssm.spare} with a bilirubin {fact:bilirubin.lt-1-mgdl}. Sources: Baveno VIII 8.44, 8.46, 8.47.",
   "ask": [
    "LSM {lsm} with large varices. Does that rule out portal hypertension?",
    "No: it argues against cirrhosis. Portal hypertension with a normal LSM points to a noncirrhotic cause."
   ]
  },
  {
   "id": "psvd",
   "preset": "psvd",
   "cam": "lobule:triad",
   "terms": {
    "portal venules": "lobule:triad"
   },
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "What narrows the portal venules without schistosomiasis?",
   "vignette": "A 34-year-old man who has never left Europe has splenomegaly and a platelet count of {plt}. His liver tests are normal, his liver stiffness is {lsm}, and he takes no medications.",
   "line": "In another patient, without schistosomiasis, the same picture comes from obliterative portal venopathy: the portal venules narrow, and in " +
     "some tracts disappear. Liver biopsy makes the diagnosis.",
   "causesHead": "Associated with",
   "causes": [
    "Immune disorders",
    "Thiopurines, oxaliplatin",
    "HIV, didanosine",
    "Thrombophilia"
   ],
   "notes": "Porto-sinusoidal vascular disorder replaces older names such as idiopathic noncirrhotic portal hypertension and hepatoportal sclerosis. It is associated with immune disorders and immunodeficiency, with thiopurines, oxaliplatin and didanosine, with HIV and with thrombophilia. The biopsy shows no cirrhosis, and besides obliterative portal venopathy it can show nodular regenerative hyperplasia or incomplete septal fibrosis. Hepatosplenic schistosomiasis excludes the diagnosis. As in schistosomiasis, the HVPG and LSM underestimate the severity of portal hypertension. Portal vein thrombosis (PVT) can coexist, so Doppler ultrasound is advised {fact:doppler.every-6-months} once there are signs of portal hypertension. Sources: Baveno VIII Table S2, 8.40, 8.50.",
   "ask": [
    "How is porto-sinusoidal vascular disorder diagnosed?",
    "An adequate liver biopsy that excludes cirrhosis, then the Baveno VIII score: a specific sign of portal hypertension (varices, collaterals) " +
      "scores 3, a major lesion (nodular regenerative hyperplasia, muscularized portal venules, or stenosis of the venules in " +
      "{fact:share.ormore-50-pct} or more of the tracts) 5, and a total of 5 or more is definite."
   ]
  },
  {
   "id": "psvd-venule",
   "preset": "psvd",
   "cam": "lobule:triad",
   "beats": [{"cam": "lobule"}, {"cam": "sinusoid"}],
   "terms": {
    "portal venules": "lobule:triad",
    "sinusoid": "sinusoid:lumen"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "Which portal venules are still open?",
   "line": "Find the artery and the bile duct in this tract, then the venule: it has narrowed to a small opening inside a thick wall. Step back, and the tracts " +
     "differ: some are spared, some narrowed, one has no venule at all. Then follow a narrowed venule into its sinusoid.",
   "notes": "Obliterative portal venopathy is the lesion most often found in porto-sinusoidal vascular disorder. A portal tract normally holds a venule, " +
     "an arteriole and a bile duct, and the venule is the largest of the three, so on a biopsy look for the artery and the duct first and then ask " +
     "where the venule is. The lesion runs from a narrowed lumen to a venule that has gone, and a narrowed venule inside a thickened muscular wall " +
     "is called muscularized. Tracts are affected unevenly, so the tract next door can look normal, and in the drawing the mix of spared, narrowed " +
     "and closed tracts is a drawing choice, not a measured proportion. Baveno VIII counts muscularized portal venules, or stenosis of the portal " +
     "venules in {fact:share.ormore-50-pct} or more of the portal tracts, as a major histologic criterion, and less extensive stenosis as a minor " +
     "one (8.43). A venule that has gone cannot carry portal blood to its sinusoids, which is why the resistance sits upstream of them. Sources: " +
     "Baveno VIII 8.43; the 2026 multisociety consensus (Hernandez-Gea et al., Hepatol Int 2026, PMID 42207228).",
   "ask": [
    "A biopsy tract shows a hepatic artery and a bile duct but no portal venule. What is the lesion, and what share of the tracts must show it to count as a major criterion?",
    "Obliterative portal venopathy. Stenosis of the portal venules in {fact:share.ormore-50-pct} or more of the portal tracts is a major criterion, and less than that a minor one (Baveno VIII 8.43)."
   ]
  },
  {
   "id": "psvd-sinusoid",
   "preset": "psvd",
   "cam": "sinusoid",
   "terms": {
    "sinusoid": "sinusoid:lumen"
   },
   "data": "tiles",
   "tiles": [
    "pv",
    "hvpg"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "What lies beyond the narrowed venule?",
   "line": "Beyond the block the sinusoid stays open, and in some biopsies it is patchily widened. The wedged catheter reads downstream of the block, " +
     "so the HVPG is {hvpg} while the portal vein reads {pv}.",
   "notes": "In porto-sinusoidal vascular disorder the block sits in the portal venules, upstream of the sinusoids, and the sinusoid itself is not " +
     "narrowed. Patchy, non-zonal sinusoidal dilatation is among the less specific lesions in the EASL vascular liver disease guideline, and " +
     "megasinusoids with fibrosis were one of the subtypes in a series of PSVD biopsies (Bihari et al., J Clin Pathol 2025, PMID 38242555). " +
     "In the drawing the venule narrows into the sinusoid over a short throat and the blood speeds up through it; the length of the throat and " +
     "the share of the lumen lost are drawing choices, not measurements. Nothing is claimed here about fenestration or hepatic lymph in PSVD. " +
     "The wedged catheter reads the pressure downstream of the block, which is why the HVPG stays normal or only mildly raised while the portal " +
     "vein pressure is high.",
   "ask": [
    "A biopsy shows a narrowed portal venule and open sinusoids. Where is the resistance, and what does the wedged catheter read?",
    "Upstream of the sinusoids, in the portal venule. The wedged catheter reads the sinusoid beyond the block, so the HVPG stays normal or only mildly raised."
   ]
  },
  {
   "id": "psvd-stain",
   "preset": "psvd",
   "cam": "lobule",
   "layers": [
    "trichrome"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "lsm"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "What does the trichrome stain show in PSVD?",
   "line": "The collagen stays in the portal tracts, with no septa ringing nodules. That absence is part of the diagnosis, and it is why the LSM is only {lsm}.",
   "notes": "Thin, incomplete septa can occur and are one of the specific lesions (incomplete septal fibrosis). The portal venules are narrowed or absent (obliterative portal venopathy), and a reticulin stain shows nodular regenerative hyperplasia better than the trichrome does. The stain shows only the portal tract collagen. A biopsy counts as adequate at 15 mm or more with a fragment of 10 mm or more, or when an expert pathologist finds it adequate. Sources: Baveno VIII 8.41.",
   "ask": [
    "Why must the biopsy be adequate to diagnose PSVD?",
    "The diagnosis requires the absence of cirrhosis, and a short or fragmented core can miss it."
   ]
  },
  {
   "id": "psvd-nodules",
   "preset": "psvd",
   "params": {
    "nrh": 0.8
   },
   "cam": "lobule:field",
   "layers": [
    "reticulin"
   ],
   "compare": [
    {
     "label": "Nodular regenerative hyperplasia",
     "own": true
    },
    {
     "label": "Cirrhosis",
     "preset": "cirr-comp"
    }
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "Are those nodules separated by scar?",
   "line": "Under reticulin both livers look nodular. The stain outlines the cell plates: it does not say whether collagen walls the nodules in.",
   "notes": "Nodular regenerative hyperplasia is defined by hepatocellular nodules throughout the liver with no fibrous septa between them (Wanless " +
     "1990). The nodules are small, with broad plates of hypertrophic hepatocytes inside them and compressed, atrophic plates between them. " +
     "Reticulin outlines that pattern better than the trichrome does: the network crowds along the edges of the nodules. Cirrhosis can look the " +
     "same under reticulin, so the stain that separates them is the trichrome, which shows whether collagen runs from tract to tract. In the " +
     "drawing the nodules center on tracts that still have a venule, which follows Wanless's reading of the lesion as an adaptation to uneven " +
     "blood flow; that is a choice made in the drawing and not a measured rule. Sources: Wanless 1990 (PMID 2189821); Bartow et al., Am J Clin " +
     "Pathol 2025 (PMID 39213447).",
   "ask": [
    "Reticulin shows two nodular livers. How do you tell nodular regenerative hyperplasia from cirrhosis?",
    "By the collagen on a trichrome stain: in nodular regenerative hyperplasia it stays in the portal tracts, and in cirrhosis it forms septa that wall in the nodules."
   ]
  },
  {
   "id": "psvd-nodules-trichrome",
   "preset": "psvd",
   "params": {
    "nrh": 0.8
   },
   "cam": "lobule:field",
   "layers": [
    "trichrome"
   ],
   "compare": [
    {
     "label": "Nodular regenerative hyperplasia",
     "own": true
    },
    {
     "label": "Cirrhosis",
     "preset": "cirr-comp"
    }
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "Where does the collagen lie on trichrome?",
   "line": "In nodular regenerative hyperplasia the blue stays at the portal tracts. In cirrhosis it runs from tract to tract and walls the nodules in.",
   "notes": "The same two fields as the reticulin stain, with the camera held. A normal portal tract keeps its collagen in both livers. What differs is " +
     "the septa: cirrhosis draws bands of collagen between tracts and around the nodules, and nodular regenerative hyperplasia draws none. This is " +
     "why a biopsy needs both a reticulin stain and a trichrome. Sources: Wanless 1990 (PMID 2189821); Baveno VIII 8.43.",
   "ask": [
    "Why does a biopsy for PSVD need both a reticulin stain and a trichrome?",
    "Reticulin shows nodular regenerative hyperplasia that a trichrome can miss, and the trichrome then shows that no septa wall the nodules in."
   ]
  },
  {
   "id": "nrh-no-ph",
   "preset": "nrh",
   "cam": "lobule:field",
   "layers": [
    "hne"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "pv",
    "plt"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "Do nodules on the biopsy mean portal hypertension?",
   "line": "A patient with nodular regenerative hyperplasia on the biopsy has an HVPG of {hvpg}, a portal vein pressure of {pv} and platelets of {plt}.",
   "notes": "In Wanless's 2,500 consecutive autopsies, nodular regenerative hyperplasia was present in 2.6% of livers, small portal veins were " +
     "obliterated in every one of them, and only {fact:nrh.ph-autopsy} had portal hypertension. He read the lesion as an adaptation to an uneven " +
     "distribution of blood flow, and Bissonnette read the pressures the other way, as nodules compressing the portal venules. Both place the " +
     "block in the portal venules. Series of patients referred because of varices or ascites show the other end of the range, so the two kinds of " +
     "series answer different questions. The 2026 consensus and Baveno VIII 8.40 say PSVD or NCPF can be diagnosed with no sign of portal " +
     "hypertension, and it can coexist with other liver disease. Sources: Wanless 1990 (PMID 2189821); Bissonnette et al., J Gastroenterol Hepatol " +
     "2012 (PMID 22554152); Baveno VIII 8.40.",
   "ask": [
    "A biopsy for abnormal liver tests shows nodular regenerative hyperplasia in a patient with normal platelets and no varices. Does that mean portal hypertension?",
    "No. At autopsy only {fact:nrh.ph-autopsy} of livers with nodular regenerative hyperplasia had portal hypertension, and Baveno VIII 8.40 says " +
      "the absence of portal hypertension does not rule out PSVD."
   ]
  },
  {
   "id": "path-psvdscope",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "tool": {
    "kind": "path",
    "of": "psvdscope",
    "short": "EGD screening",
    "patient": {
     "bili": 0.8,
     "v": "small"
    }
   },
   "data": "tiles",
   "tiles": [
    "ssm"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "In PSVD, do the stiffness rules spare the endoscopy?",
   "line": "A spleen stiffness of {ssm} does not spare the endoscopy: the stiffness and platelet rules for compensated cirrhosis do not apply to PSVD, so screen with EGD at diagnosis.",
   "notes": "The same approach covers noncirrhotic portal fibrosis (NCPF), and screening is set at diagnosis. Screening can be omitted, at diagnosis and in follow-up, only when the spleen stiffness is {fact:ssm.spare} and the bilirubin is {fact:bilirubin.lt-1-mgdl} (<17 µmol/L), because varices are then unlikely; a patient at exactly 40 kPa or 1 mg/dL is not spared. When EGD is done, it is repeated {fact:egd.every-2-years} if it shows no varices and every year if it shows small varices. At his spleen stiffness, EGD is indicated regardless of the bilirubin. The bilirubin of 0.8 mg/dL and the small varices are given with the case, and the follow-up intervals apply after an EGD that showed no varices or small varices. Sources: Baveno VIII 8.46 to 8.48.",
   "ask": [
    "A patient with PSVD has a spleen stiffness of 35 kPa and a bilirubin of 1.3 mg/dL. Does he need screening EGD?",
    "Yes. His spleen stiffness is {fact:ssm.spare}, but his bilirubin is not {fact:bilirubin.lt-1-mgdl}, so the PSVD rule that spares the endoscopy does not hold: screen with EGD. Sources: Baveno VIII 8.47."
   ]
  },
  {
   "id": "path-psvdscore",
   "cam": "lobule:triad",
   "glow": [
    "lobule:triad"
   ],
   "tool": {
    "kind": "path",
    "of": "psvdscore",
    "short": "Diagnostic score",
    "patient": {
     "sg": 0,
     "hi": 1,
     "ac": 1,
     "cc": 1
    }
   },
   "data": "tiles",
   "tiles": [
    "ssm"
   ],
   "kicker": "Another patient",
   "site": "presin",
   "title": "How is PSVD scored from the signs and the biopsy?",
   "line": "A spleen stiffness of {ssm}, above {fact:ssm.above-40-kpa} without a myeloproliferative neoplasm, is a specific sign of portal hypertension and scores 3. With a minor lesion on the biopsy (2) the total is 5: definite PSVD. A specific sign with normal histology scores 3, possible PSVD. Cirrhosis must first be excluded on an adequate biopsy.",
   "notes": "This is the diagnostic score of Baveno VIII (Fig. 4). It applies only when cirrhosis has been ruled out on an adequate liver biopsy (a " +
     "specimen of 15 mm or more with a fragment of 10 mm or more, or one an expert pathologist finds adequate) and no exclusion criterion is " +
     "present. Clinical signs of portal hypertension score 3 if specific (medium or large esophageal varices, gastric varices, spontaneous " +
     "portosystemic collaterals), 2 if nonspecific (clinical ascites, small " +
     "esophageal varices, platelets <150K, splenomegaly) and 0 if there is none. Histology scores 5 for a major lesion (nodular regenerative " +
     "hyperplasia, muscularized portal venules, or stenosis of the portal venules in {fact:share.ormore-50-pct} or more of the portal tracts), 2 " +
     "for a minor lesion (an abnormal distribution of the vascular structures, stenosis in 25% to 49% of the tracts, or regenerative changes " +
     "without clear nodules) and 0 if normal; all three minor criteria together count as a major one. A condition known to be associated with PSVD " +
     "adds 1, and a concomitant cause of cirrhosis subtracts 1. A total of 5 or more is a definite PSVD or NCPF; 3 or 4 is possible, which calls " +
     "for further tests such as a repeat biopsy or elastography, referral to an expert center in vascular liver disease and follow-up for new " +
     "signs. The biopsy and the associated conditions are facts of the case. A major lesion on the biopsy still scores 5 when there is no sign of " +
     "portal hypertension: the 2026 multisociety consensus allows the diagnosis without portal hypertension (Baveno VIII 8.40 and 8.42). Sources: " +
     "Baveno VIII 8.41 to 8.44.",
   "ask": [
    "A patient with no cirrhosis on an adequate biopsy has portosystemic collaterals on imaging and normal histology. Is PSVD established?",
    "Not yet: a specific sign (3) with normal histology (0) is possible PSVD. Refer him to an expert vascular liver center and follow for new signs; a lesion on a repeat biopsy makes it definite."
   ]
  },
  {
   "id": "psvd-care",
   "cam": "liver",
   "glow": [
    "liver"
   ],
   "data": "tiles",
   "tiles": [
    "ssm",
    "plt"
   ],
   "key": [
    "ssm"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Management of PSVD",
    "short": "PSVD care",
    "ticks": false,
    "lead": "After the diagnosis.",
    "rule": "Baveno VIII 8.12, 8.13, 8.49, 8.53",
    "rows": [
     "Variceal bleeding: **managed** as in cirrhosis",
     "**TIPS** for recurrent or refractory bleeding",
     "**Cross-sectional imaging** of the portal venous system at diagnosis",
     "**Liver transplant** for severe, refractory complications"
    ],
    "verdict": "Every 6 months: Doppler to screen for PVT (8.50)."
   },
   "kicker": "Another patient",
   "site": "presin",
   "title": "How is variceal bleeding in PSVD managed?",
   "line": "If he bleeds, acute management and secondary prophylaxis follow the cirrhosis guidelines. TIPS is for recurrent or refractory bleeding, and liver transplant for severe complications.",
   "notes": "Acute portal hypertensive bleeding is managed as in cirrhosis in every vascular liver disease. There is no evidence to favor endoscopic variceal ligation over a beta-blocker, or carvedilol over another nonselective beta-blocker. TIPS should be considered for recurrent or refractory bleeding, but there are no data for preemptive TIPS. At diagnosis, contrast-enhanced cross-sectional imaging shows the portal veins, any collaterals or hepatic veno-venous communications and any nodules. With signs of portal hypertension, Doppler ultrasound {fact:doppler.every-6-months} screens for PVT. Transplant indications are refractory portal hypertension, hepatopulmonary syndrome, HCC or advanced liver dysfunction, discussed in a transplant center with vascular liver disease expertise. Baveno VIII gives no recommendation to anticoagulate in PSVD to prevent PVT, and its research agenda still asks whether it helps. He is therefore not anticoagulated for the PSVD alone: the Doppler screen is what finds a thrombus, and if one appears it is treated as PVT, since the thrombus does not rule out PSVD. When anticoagulation is indicated, DOACs may be the first choice, except in pregnancy, double or triple positive antiphospholipid syndrome, Child-Pugh C and a GFR under 30, and the treatment is revisited regularly. Sources: Baveno VIII 8.6 to 8.9, 8.12 to 8.14, 8.40, 8.49, 8.50, 8.53, RA8.15, RA8.16.",
   "ask": [
    "A man with PSVD has recurrent variceal bleeding despite a beta-blocker and band ligation. What comes next?",
    "TIPS should be considered for recurrent or refractory bleeding. Sources: Baveno VIII 8.13."
   ]
  },
  {
   "id": "relation",
   "preset": "schisto",
   "cam": "fit",
   "terms": [
    "varix",
    "spleen"
   ],
   "tool": {
    "kind": "curve",
    "x": "lsm",
    "xCuts": [
     10
    ],
    "patient": {
     "preset": "healthy"
    },
    "param": "cirrhosis",
    "from": 0,
    "to": 1,
    "step": 0.1,
    "days": 365,
    "lines": [
     "ppg",
     "spleen"
    ],
    "dots": [
     {
      "preset": "csph",
      "name": "Cirrhosis, CSPH"
     }
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "spleen",
    "lsm"
   ],
   "kicker": "Summary",
   "site": "presin",
   "title": "When do liver stiffness and the PPG rise together?",
   "line": "Along the line, cirrhosis raises LSM, PPG and spleen length together. The schistosomiasis patient has a PPG of {ppg} and a spleen of {spleen}, yet an LSM of only {lsm}.",
   "notes": "The line follows one liver as cirrhosis progresses from none to severe, each degree allowed a year to settle. The marked point is cirrhosis with CSPH. The ring is the schistosomiasis patient; at the same stiffness the cirrhosis line reads a PPG of about 5 mmHg and a spleen of about 11 cm. The resistance is presinusoidal, so LSM stays normal while the pressure upstream of the portal tracts climbs. PSVD gives the same picture, and in PSVD and chronic portal vein thrombosis the LSM is normal or only mildly elevated. An LSM {fact:lsm.lt-10-kpa} with signs of portal hypertension points to vascular liver disease. Each point is the same liver at a different degree of fibrosis, so the points show the direction of change and not the spread seen in real patients, who vary far more. Sources: Baveno VIII 1.6; EASL 2025.",
   "ask": [
    "A patient has large varices, a 17 cm spleen and an LSM of 6 kPa. Is that cirrhosis?",
    "No. The LSM is far below the cirrhosis line. Portal hypertension with a normal LSM points to presinusoidal or prehepatic resistance."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "pv",
    "hvpg",
    "ppg",
    "lsm",
    "spleen"
   ],
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "preset": "healthy",
     "kicker": "Reference",
     "title": "Healthy",
     "ref": true
    },
    {
     "id": "patient",
     "kicker": "Presinusoidal",
     "title": "Schistosomiasis"
    },
    {
     "preset": "csph",
     "kicker": "Sinusoidal",
     "title": "Cirrhosis with CSPH"
    }
   ],
   "kicker": "Summary",
   "title": "Presinusoidal resistance versus cirrhosis",
   "line": "Both have a high PPG and splenomegaly. Only cirrhosis raises the HVPG and liver stiffness.",
   "notes": "Suspect a noncirrhotic cause when signs of portal hypertension come with normal liver tests. Image the portal venous system, take a travel and medication history, and obtain a liver biopsy. Variceal bleeding is managed as in cirrhosis, and TIPS should be considered for recurrent or refractory bleeding. Sources: Baveno VIII 8.12, 8.13.",
   "ask": [
    "Which two tests are falsely reassuring in presinusoidal portal hypertension?",
    "The HVPG and the liver stiffness."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
