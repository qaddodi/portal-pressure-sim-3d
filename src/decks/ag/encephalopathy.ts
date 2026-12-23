// The deck, character for character (every slide field; the 3D fields are derived in plate.ts).
import type { CopiedDeck } from './types.ts';
import { expandFactsIn } from '../../clinical/expand.ts';

const ENCEPHALOPATHY_DATA: CopiedDeck = {
 "id": "encephalopathy",
 "level": "core",
 "title": "Encephalopathy and shunting",
 "minutes": 9,
 "summary": "How shunted splanchnic blood reaches the brain: covert HE, a large splenorenal shunt and the consequences of closing it, and the stent diameter and rifaximin that lower the risk of HE after a TIPS.",
 "objectives": [
  "Explain how shunting lets splanchnic blood bypass hepatic clearance and reach the brain",
  "Recognize when to look for a large spontaneous shunt, and the consequences of closing it",
  "Lower HE risk after a TIPS: choose the stent diameter and drug, and treat precipitants first"
 ],
 "checks": [
  [
   "How is covert HE diagnosed and treated?",
   "With a single test, such as animal naming, and lactulose if the test is abnormal."
  ],
  [
   "Who needs a CT or MRI to look for a large spontaneous shunt, and what are the consequences of closing it?",
   "A patient whose HE recurs despite lactulose, rifaximin and treatment of every precipitant. Closing the shunt raises the portal pressure, so varices and ascites can develop or worsen."
  ],
  [
   "What can lower HE risk after elective TIPS for recurrent variceal bleeding?",
   "Choose the smallest stent that controls bleeding and consider rifaximin about 2 weeks before TIPS."
  ],
  [
   "After an 8 mm TIPS, most of the portal blood bypasses the liver and the patient develops overt HE. What do you do first, and what is the last resort?",
   "Identify and treat the precipitant, give lactulose and add rifaximin. Reduce the stent diameter only if the HE persists."
  ]
 ],
 "topic": "complications",
 "short": "Encephalopathy and shunting",
 "head": "Encephalopathy",
 "slides": [
  {
   "id": "firstpass",
   "preset": "healthy",
   "cam": "liver",
   "scales": {
    "lobule": {}
   },
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "shunt"
   ],
   "key": [
    "shunt"
   ],
   "kicker": "First pass",
   "site": "sin",
   "title": "Where does portal blood go in a healthy liver?",
   "line": "First-pass hepatic clearance removes most of the ammonia in portal blood, and no portal blood bypasses the liver.",
   "notes": "Orange is splanchnic venous blood that has not passed through the liver, teal is blood that has passed through the sinusoids, and a collateral, shunt or stent stays orange. "
    + "This coloring shows the path the blood took, not an ammonia level. "
    + "The encephalopathy risk index is built from the fraction of the blood that bypasses the liver, scaled by the severity of cirrhosis. "
    + "It runs from 0 to 1 and is labeled Low, Moderate or High, but it has no clinical validation and is not a calibrated probability of HE. "
    + "Enterocytes and intestinal bacteria produce ammonia, which reaches the liver in portal blood. "
    + "Periportal hepatocytes convert it to urea, and perivenous hepatocytes convert the remainder to glutamine. "
    + "Blood that bypasses the liver escapes both steps, and the ammonia reaches the brain.",
   "ask": [
    "A young adult with a normal liver and a congenital portosystemic shunt is confused. Why?",
    "Portal venous blood reaches the brain without passing through the liver, which would have cleared its ammonia."
   ]
  },
  {
   "id": "collat",
   "preset": "cirr-decomp",
   "cam": "fit",
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "shunt"
   ],
   "key": [
    "shunt"
   ],
   "delta": "firstpass",
   "kicker": "Collaterals",
   "site": "sin",
   "title": "How much portal blood bypasses his liver?",
   "vignette": "A 69-year-old taxi driver with cirrhosis from hepatitis C, cured 2 years ago, has had two minor car crashes this year. His wife notices that he is slower, and EGD shows large varices.",
   "line": "Collaterals now carry {shunt} of the blood around the liver, and the cirrhotic liver clears less of what still reaches it.",
   "notes": "Covert HE is detectable only on testing, as psychomotor slowing and longer reaction times. It does not count as decompensation, but it predicts overt HE and motor vehicle crashes. A single test, such as animal naming, is enough to detect it, and lactulose treats it. Ask about driving, and look for a precipitant.",
   "ask": [
    "He drives a taxi. What do you test, and what do you start?",
    "One test for covert HE, such as animal naming; lactulose if it is abnormal; and advice not to drive until it improves."
   ]
  },
  {
   "id": "grade",
   "cam": "fit",
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "criteria",
    "title": "West Haven grades",
    "short": "Grades",
    "ticks": false,
    "rows": [
     "**Covert**: minimal and grade 1, detected by a test such as animal naming",
     "**Grade 2**: lethargy, disorientation to time, asterixis",
     "**Grade 3**: somnolent but arousable, disorientation to place",
     "**Grade 4**: coma"
    ]
   },
   "kicker": "Overt encephalopathy",
   "site": "sin",
   "title": "How is overt HE graded?",
   "line": "The West Haven criteria grade it at the bedside. A normal ammonia level argues against HE, but a high one does not confirm it.",
   "notes": "The model has no ammonia or brain; the risk index stays as on the last slide. Overt HE, grade 2 or higher, is a clinical diagnosis: disorientation or asterixis in a patient with cirrhosis, once other causes are excluded. Covert HE, minimal and grade 1, is detected only by testing, such as the animal naming test, the psychometric hepatic encephalopathy score (PHES) or the EncephalApp Stroop. A venous ammonia level is not needed to diagnose or grade HE and should not guide treatment; a normal value in a confused patient should prompt a search for another cause. Grades 3 and 4 need airway protection and ICU-level monitoring. Lactulose orally or by nasogastric tube, titrated to two or three soft bowel movements a day, is first line.",
   "ask": [
    "A confused patient with cirrhosis has a normal ammonia level. Is it HE?",
    "Possibly, but a normal ammonia argues against it: look harder for another cause, such as sepsis, intracranial hemorrhage, drugs or hyponatremia."
   ]
  },
  {
   "id": "trigger",
   "cam": "fit",
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Look first for",
    "short": "Precipitants",
    "ticks": false,
    "rows": [
     "**Infection** or **GI bleeding**",
     "**Constipation** or missed **lactulose**",
     "**Sedatives** or **opioids**",
     "**Hyponatremia** or **hypokalemia**, or **dehydration**"
    ],
    "verdict": "Treating them comes first."
   },
   "kicker": "Overt encephalopathy",
   "site": "sin",
   "title": "What comes first in overt HE?",
   "line": "Clinically apparent confusion in cirrhosis may be overt HE. "
    + "Identify and treat the precipitant, titrate lactulose to two or three soft bowel movements a day, and add rifaximin after a recurrence.",
   "notes": "The model has no ammonia or brain, so it cannot show a precipitant or a drug; the risk index stays as on the last slide. Source: Baveno VIII 6.16, 6.17. "
    + "The precipitants are infection or GI bleeding, constipation or missed lactulose, sedatives or opioids, and hyponatremia, hypokalemia or dehydration. "
    + "Treating them often resolves the episode. "
    + "The ACG's 2026 guideline on hepatic encephalopathy also suggests adding rifaximin to lactulose during the acute episode, a conditional recommendation. "
    + "Baveno VIII considers rifaximin before an elective TIPS and reserves reducing the stent diameter or closing a shunt for HE that persists after the precipitants are removed and the drugs given. "
    + "The order of treatment is the authors' teaching; the Baveno VIII statements refer to precipitants without listing them.",
   "ask": [
    "A man on diuretics becomes confused. What do you do first?",
    "Look for the precipitant: infection, GI bleeding, constipation, sedatives, or hyponatremia or hypokalemia. Then lactulose, and rifaximin after a recurrence."
   ]
  },
  {
   "id": "prevent",
   "cam": "fit",
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "tool": {
    "kind": "trialpair",
    "ids": [
     "sharma",
     "bass"
    ],
    "ask": "What prevents the next episode?"
   },
   "kicker": "Overt encephalopathy",
   "site": "sin",
   "title": "What prevents the next episode?",
   "line": "Sharma gave patients who had recovered from overt HE lactulose or placebo."
    + " Bass gave patients in remission after recurrent overt HE rifaximin {fact:rifaximin.dose-550-mg} twice daily or placebo, and more than 90% of them also took lactulose.",
   "notes": "Sharma (Gastroenterology 2009) was open label and ran at one hospital in New Delhi: 140 patients were included and 125 analyzed, with a median follow-up of 14 months."
    + " Overt HE came back in 19.6% on lactulose (12 of 61) and 46.8% on placebo (30 of 64; P = 0.001); deaths did not differ."
    + " Bass (N Engl J Med 2010) was double blind and placebo controlled: 299 patients took rifaximin or placebo for 6 months."
    + " Breakthrough overt HE occurred in 22.1% on rifaximin and 45.9% on placebo (hazard ratio 0.42, 95% confidence interval 0.28 to 0.64),"
    + " and hospitalization for HE in 13.6% and 22.6% (hazard ratio 0.50)."
    + " Nearly all of Bass's patients were on lactulose too, so it tests rifaximin added to lactulose, where Sharma tests lactulose alone."
    + " The two cannot be compared head to head: the patients, the follow-up and the blinding differ. The model has no ammonia or brain, so it cannot repeat either trial.",
   "ask": [
    "A man recovers from a second overt episode while on lactulose. What do you add, and what did the trial show?",
    "Rifaximin. In Bass, over 90% of the patients were already on lactulose, and breakthrough overt HE fell from 45.9% to 22.1% over 6 months."
   ]
  },
  {
   "id": "srs",
   "preset": "cirr-decomp",
   "params": {
    "spontaneous": {
     "C6": true
    },
    "diuretics": false
   },
   "days": 30,
   "cam": [
    "splenic",
    "portal"
   ],
   "lens": "firstpass",
   "marks": [
    {
     "edges": [
      "C6"
     ],
     "label": "Splenorenal shunt",
     "kind": "note"
    },
    {
     "edges": [
      "PV_TRUNK"
     ],
     "label": "Portal vein, near stasis",
     "kind": "note"
    }
   ],
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "pvVel",
    "liver"
   ],
   "key": [
    "liver"
   ],
   "kicker": "Spontaneous shunts",
   "site": "sin",
   "title": "Why does his HE keep recurring?",
   "vignette": "A 58-year-old man with hepatitis B cirrhosis on entecavir has been admitted four times in 8 months with overt hepatic encephalopathy despite lactulose and rifaximin. He has no ascites or varices.",
   "line": "Splenic venous flow is now hepatofugal, into the shunt, so liver blood flow is {liver} of normal and portal venous flow is slow and reversed ({pvVel}).",
   "notes": "Overt HE is treated in order: identify and treat the precipitant, titrate lactulose to two or three soft bowel movements a day, and add rifaximin after a recurrence. "
    + "When HE recurs despite both drugs, look for a large spontaneous portosystemic shunt on contrast-enhanced CT or MRI. "
    + "L-ornithine-L-aspartate (LOLA) can also be considered for recurrent or persistent HE (a weak recommendation). "
    + "A large shunt lowers the portal pressure but diverts splanchnic venous blood directly into the systemic circulation. "
    + "The model calls any velocity {fact:velocity.lt-5-cms} stasis, and the stagnant-flow warning appears. "
    + "Slow portal flow is a known risk factor for portal vein thrombosis: Zocco 2009 (J Hepatol 51:682) found that a portal velocity {fact:velocity.lt-15-cms} predicted it. "
    + "That link, and the idea that a large spontaneous shunt diverts the flow that keeps the portal vein patent, are not stated in the Baveno VIII or AASLD guidance, so the slide shows only the velocity and leaves the thrombosis risk to this note. "
    + "Sources: Baveno VIII 6.13; Zocco, J Hepatol 2009.",
   "ask": [
    "Four admissions despite lactulose and rifaximin. What do you look for?",
    "Missed precipitants first, then a large spontaneous portosystemic shunt on contrast-enhanced CT or MRI."
   ]
  },
  {
   "id": "plug",
   "params": {
    "occluded": {
     "C6": true
    }
   },
   "procedure": {
    "kind": "brto",
    "target": "C6"
   },
   "cam": "fit",
   "lens": "flow",
   "mark": {
    "edges": [
     "C6"
    ],
    "label": "Splenorenal shunt",
    "kind": "note"
   },
   "tool": {
    "kind": "evgraph",
    "title": "PPG and encephalopathy risk after embolization"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "liver"
   ],
   "key": [
    "ppg"
   ],
   "delta": "srs",
   "kicker": "Spontaneous shunts",
   "site": "sin",
   "title": "How is the splenorenal shunt closed?",
   "line": "Via the left renal vein, the shunt is catheterized and occluded. Immediately afterward the portal pressure gradient (PPG) is {ppg}, and hepatic flow is {liver} of normal.",
   "notes": "Baveno VIII 6.12 (strong) says to consider embolizing a large shunt. The occlusion uses coils, a vascular plug or a sclerosant, placed at the shunt's junction with the renal vein. "
    + "The next slide shows the state two months later.",
   "ask": [
    "From which vein is the splenorenal shunt occluded?",
    "Embolize it (Baveno VIII 6.12): from the left renal vein, with coils, a vascular plug or a sclerosant, at the junction of the shunt with the renal vein."
   ],
   "lineAhead": "Via the left renal vein, the shunt will be catheterized and occluded. Immediately afterward the portal pressure gradient (PPG) will rise and hepatic flow will improve."
  },
  {
   "id": "embolize",
   "params": {
    "occluded": {
     "C6": true
    }
   },
   "days": 60,
   "lapse": {
    "seconds": 7,
    "from": "Shunt closed",
    "to": "Two months later"
   },
   "cam": "fit",
   "lens": "flow",
   "mark": {
    "edges": [
     "C6"
    ],
    "label": "Embolized splenorenal shunt",
    "kind": "treat"
   },
   "tool": {
    "kind": "flowtime",
    "clock": "days",
    "lines": [
     "ppg",
     "he"
    ],
    "keepTiles": true,
    "title": "PPG and encephalopathy risk over two months",
    "view": {
     "since": "srs",
     "scales": {
      "ppg": [
       0,
       25,
       5
      ],
      "he": [
       0,
       1,
       0.2
      ]
     }
    }
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "asc"
   ],
   "key": [
    "ppg"
   ],
   "delta": "srs",
   "kicker": "Spontaneous shunts",
   "site": "sin",
   "title": "What happens to the portal pressure once the shunt is closed?",
   "line": "Once the shunt is embolized, portal blood returns to the liver. Ascites or varices can develop; here, two months later, the PPG is {ppg} and {asc} of ascites has formed.",
   "notes": "In the model the varices enlarge as soon as the shunt closes and ascites accumulates within days; in patients the varices take weeks to months, and the ascites is slower too. The flow lens on the figure shows the extra portal blood reaching the liver again, and less of it bypassing the liver than before the closure; the risen pressure drives the remaining collaterals, so the risk index is a little above its value just after the plug. Embolization occludes the shunt via the left renal vein with coils, a vascular plug or a sclerosant. Source: Baveno VIII 6.12 (strong): in recurrent or persistent HE despite optimal drug treatment, embolization of large portosystemic shunts should be considered, along with a discussion of liver transplantation, particularly when liver function is preserved. Because closing the shunt raises portal pressure, some patients then bleed from varices. EGD and abdominal ultrasound follow the embolization, and enlarging varices are treated as in any cirrhosis.",
   "ask": [
    "Who is a good candidate for embolization, and what do you check afterward?",
    "Recurrent or persistent HE despite optimal drug treatment, a large shunt on imaging and preserved liver function; liver transplantation is discussed as well (Baveno VIII 6.12). Afterward, EGD for varices and ultrasound for ascites, because the portal pressure rises."
   ]
  },
  {
   "id": "tips",
   "preset": "cirr-decomp",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "cam": "liver",
   "lens": "firstpass",
   "sites": [
    "split"
   ],
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "flows"
   },
   "compare": [
    {
     "label": "8 mm",
     "own": true,
     "params": {
      "tips": {
       "on": true,
       "d": 8
      }
     }
    },
    {
     "label": "10 mm",
     "params": {
      "tips": {
       "on": true,
       "d": 10
      }
     },
     "line": "A 10 mm stent lowers the portosystemic gradient (PSG) to {ppg}, and liver blood flow is {liver} of normal: more portal blood bypasses the liver."
    }
   ],
   "data": "tiles",
   "tiles": [
    "he",
    "ppg",
    "liver"
   ],
   "key": [
    "ppg",
    "liver"
   ],
   "cite": "Baveno VIII 6.14 to 6.16",
   "kicker": "After TIPS",
   "site": "sin",
   "title": "What does an 8 mm stent do to his HE risk?",
   "vignette": "A 70-year-old man with alcohol-associated cirrhosis, abstinent for 2 years, has recurrent variceal bleeding despite EVL and carvedilol and is scheduled for TIPS. He has no history of hepatic encephalopathy.",
   "line": "The 8 mm stent lowers the portosystemic gradient (PSG) to {ppg}, under its target ({fact:psg.target|pill}), and liver blood flow holds at {liver} of normal, now mostly arterial.",
   "notes": "The encephalopathy risk index, which scales the fraction of blood bypassing the liver by the severity of cirrhosis and has no clinical validation, is High at both diameters and rises with the stent diameter; the wider stent also sends more portal blood around the liver. "
    + "Overt HE follows a TIPS in about a third of patients. Older age, prior HE and poorer liver function raise the risk. "
    + "In a randomized trial to prevent variceal rebleeding, 8 mm covered stents led to less spontaneous overt HE than 10 mm stents, with similar rebleeding rates (Wang, PMID 28506905). "
    + "In another trial (Bureau, Ann Intern Med 2021, 197 patients), rifaximin started 14 days before a TIPS lowered the incidence of overt HE {fact:tips.within-168-days} from 53% to 34%, and Baveno VIII advises considering it before an elective TIPS. "
    + "Before the TIPS, the history of overt HE and its treatment are carefully assessed; a prior episode is not an absolute contraindication, and the decision is individualized. "
    + "In the US rifaximin is available as {fact:rifaximin.dose-550-mg}, and this use is off-label. Sources: Baveno VIII 6.5, 6.14, 6.15, 6.16.",
   "ask": [
    "He has no history of HE. What lowers his risk of HE after the TIPS?",
    "Choose the smallest stent that controls bleeding and consider rifaximin about 2 weeks before TIPS."
   ]
  },
  {
   "id": "narrow",
   "question": "Will a narrower stent reduce the HE?",
   "params": {
    "tips": {
     "on": true,
     "d": 6
    }
   },
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg"
   ],
   "key": [
    "he"
   ],
   "delta": "tips",
   "kicker": "After TIPS",
   "site": "sin",
   "title": "HE persists after the TIPS: what next?",
   "line": "Six weeks later he has grade 2 HE despite lactulose and rifaximin. A narrower stent lets the PSG rise toward the level the TIPS was placed to treat, and the model’s HE risk index (0 to 1, not a chance of HE) falls a little. The bar shows less blood bypassing the liver than on the 8 mm stent, but still most of it.",
   "notes": "HE that persists after a TIPS despite lactulose and rifaximin can be treated by reducing the stent diameter, with a smaller stent placed coaxially inside it, or by occluding the stent. "
    + "If a large spontaneous shunt is also found, embolizing it is another option. "
    + "Baveno VIII allows this as a weak recommendation (spontaneous shunt embolization, or reduction or occlusion of the TIPS). Sources: Baveno VIII 6.17.",
   "ask": [
    "What is the downside of reducing the stent diameter?",
    "The portal pressure rises, so the ascites or variceal bleeding the TIPS treated can recur."
   ]
  },
  {
   "id": "menu",
   "preset": "cirr-decomp",
   "cam": "fit",
   "tool": {
    "kind": "menu"
   },
   "data": "tiles",
   "tiles": [
    "he",
    "ppg"
   ],
   "key": [
    "ppg"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Every option lowers the PPG; shunts bypass the liver",
   "line": "The drugs lower the PPG a little and liver blood flow with it. The stents and shunts lower the PPG further and send portal blood around the liver; the artery holds the flow.",
   "notes": "Each dot is the same patient after one treatment option, calculated from his current state; the ring marks that current state. "
    + "Portal blood bypassing the liver is the link to HE: the more of it, the more of what the intestine absorbs reaches the brain without first-pass clearance. "
    + "The 10 mm stent's dot sits lower and further right than the 8 mm stent's, which is why the narrowest stent that controls the indication is chosen. "
    + "The horizontal axis is the shunted share of the blood.",
   "ask": [
    "Why is the narrowest stent that controls the indication the one to choose?",
    "A wider stent lowers the PPG further but diverts more portal blood around the liver, raising the model’s HE risk index."
   ]
  },
  {
   "id": "relation",
   "preset": "cirr-decomp",
   "params": {
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "cam": "liver",
   "mark": {
    "edges": [
     "TIPS"
    ],
    "label": "Covered stent",
    "kind": "treat"
   },
   "tool": {
    "kind": "curve",
    "param": "tips.d",
    "from": 6,
    "to": 12,
    "step": 1,
    "lines": [
     "ppg",
     "liver"
    ],
    "cuts": [
     12
    ]
   },
   "data": "tiles",
   "tiles": [
    "ppg",
    "liver"
   ],
   "kicker": "Summary",
   "site": "sin",
   "title": "Stent width and the PSG",
   "line": "At 8 mm the portosystemic gradient (PSG) is {ppg}, under its target ({fact:psg.target|pill}), and liver blood flow is {liver} of normal.",
   "notes": "Each point is the same patient with a stent of that diameter: the PSG falls as the diameter increases, and more portal blood bypasses the liver while the artery keeps liver blood flow about level. "
    + "Baveno VIII advises the smallest diameter that works, to limit overshunting (HE, heart failure). "
    + "The HE risk index rises with the diameter too, though it is High at every diameter, so the shunted share of the blood is shown beside the PSG. The ring is the 8 mm stent. "
    + "Sources: Baveno VIII 6.5.",
   "ask": [
    "An 8 mm stent brings the PSG {fact:psg.target}. Why not dilate it to 12 mm?",
    "The PSG is already under its target. A wider stent lowers it slightly more and diverts more portal blood, raising the model’s HE risk index."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "he",
    "shunt",
    "liver",
    "ppg"
   ],
   "asc": false,
   "rowHead": "Patient",
   "of": [
    {
     "id": "firstpass",
     "kicker": "Reference",
     "title": "Healthy"
    },
    {
     "id": "collat",
     "kicker": "Cirrhosis",
     "title": "Collaterals",
     "ref": true
    },
    {
     "id": "srs",
     "kicker": "Spontaneous",
     "title": "Splenorenal shunt",
     "vs": "collat"
    },
    {
     "id": "embolize",
     "kicker": "Spontaneous",
     "title": "Shunt embolized",
     "vs": "srs"
    },
    {
     "id": "tips",
     "kicker": "TIPS",
     "title": "TIPS, 8 mm",
     "vs": "collat"
    },
    {
     "preset": "cirr-decomp",
     "params": {
      "tips": {
       "on": true,
       "d": 10
      }
     },
     "kicker": "TIPS",
     "title": "TIPS, 10 mm",
     "vs": "tips"
    }
   ],
   "kicker": "Summary",
   "title": "In these patients each shunt trades gradient for liver bypass",
   "line": "The more portal blood bypasses the liver, the lower the gradient and the higher the HE risk index. "
    + "The healthy row is the reference; the rows below it come from three patients with cirrhosis, so their differences are the shunt and the disease together.",
   "notes": "A spontaneous shunt and a placed one have the same trade-off, and closing or narrowing either reverses it. Treat the precipitant and give lactulose and rifaximin first; turn to the shunt only when HE recurs.",
   "ask": [
    "What is the trade-off of every portosystemic shunt?",
    "A lower portal pressure gradient, with less portal blood through the liver and a higher risk of HE."
   ]
  }
 ]
};
export const ENCEPHALOPATHY: CopiedDeck = expandFactsIn(ENCEPHALOPATHY_DATA);
