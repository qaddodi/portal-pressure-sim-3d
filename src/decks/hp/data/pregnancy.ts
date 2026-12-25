// The deck, every field as it is there. The 3D fields (camera shot, lens, features a slide needs) are derived in src/decks/hp/plan.ts, never written here.
import type { CopiedDeck, CopiedSlide } from '../types.ts';
import { expandFactsIn } from '../../../clinical/expand.ts';

// The two buttons the weeks-of-pregnancy slides share: the patient is on propranolol from her first visit, and Untreated shows what the same weeks do without it
// (its own words, so the card never names propranolol beside a patient who is off it).
const untreatedOrPropranolol = (untreatedLine: string): NonNullable<CopiedSlide['compare']> => [
 { "label": "Untreated", "short": "Untreated", "line": untreatedLine, "params": { "drugs": { "propranolol": false } } },
 { "label": "On propranolol", "short": "Propranolol", "own": true, "params": { "drugs": { "propranolol": true }, "nsbbGain": 2 } },
];

const DECK_DATA: CopiedDeck = {
 "id": "pregnancy",
 "level": "advanced",
 "title": "Cirrhosis in pregnancy",
 "minutes": 10,
 "objectives": [
  "Explain why pregnancy raises portal pressure; when bleeding risk peaks",
  "Plan screening EGD and treatment: band ligation or a beta-blocker",
  "Describe delivery management in a patient with varices"
 ],
 "summary": "One woman with compensated cirrhosis through pregnancy: increased blood volume and portal inflow, enlarging varices, second-trimester upper endoscopy " +
    "(EGD), propranolol, and delivery.",
 "checks": [
  [
   "When is variceal bleeding most likely in pregnancy?",
   "In the second trimester, as blood volume rises toward its peak, and during labor, when repeated Valsalva in the second stage raises portal pressure."
  ],
  [
   "When is screening EGD done, and what is the treatment if the varices are large with red wale marks?",
   "In the second trimester, unless one was done in the year before conception. In primary prophylaxis a beta-blocker or band ligation is used, not both. "
     + "Red wale marks indicate a high-risk varix. With them, either propranolol alone or band ligation in its place is reasonable in pregnancy."
  ],
  [
   "Which vasoactive drug is avoided in variceal bleeding during pregnancy?",
   "Terlipressin, because it stimulates uterine contraction. Octreotide or somatostatin is used instead."
  ],
  [
   "At 28 weeks her HVPG has risen with no change in her liver. What raised it?",
   "Portal inflow: blood volume and cardiac output rise in pregnancy, so more portal flow crosses the same fixed intrahepatic resistance."
  ]
 ],
 "topic": "more",
 "short": "Cirrhosis in pregnancy",
 "head": "Pregnancy",
 "slides": [
  {
   "id": "before",
   "preset": "pregnancy",
   "params": {
    "gestation": 0
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "vignette": "A 31-year-old woman with cirrhosis from autoimmune hepatitis wants to become pregnant. Her platelets are {plt}, and her last EGD, 3 years ago, showed small varices.",
   "caseQ": "What will pregnancy do to her varices?",
   "data": "tiles",
   "tiles": [
    "hvpg",
    "varix",
    "plt"
   ],
   "key": [
    "hvpg"
   ],
   "kicker": "Before pregnancy",
   "site": "sin",
   "title": "What does she need before she conceives?",
   "line": "Her HVPG is {hvpg} ({fact:csph.hvpg|pill}): clinically significant portal hypertension (CSPH). Her last EGD, 3 years ago, is too old to count: arrange " +
    "an updated EGD at this visit, before she conceives. Baveno VIII recommends a nonselective beta-blocker for CSPH; with pregnancy planned, propranolol " +
    "is chosen, so she begins it at this visit and the slides that follow show her on it.",
   "notes": "She wants to become pregnant, so counseling starts from how pregnancy will affect her varices and what can lower her risk. Women with compensated " +
    "cirrhosis can carry a pregnancy, but the risks rise with the severity of the liver disease. Preconception counseling includes upper endoscopy (EGD) " +
    "within the year before conception, with large varices treated first; her last EGD is older than that, so she counts as unscreened. Of the nonselective " +
    "beta-blockers, propranolol is the one named for pregnancy. Her medications are reviewed for safety in pregnancy. For her autoimmune hepatitis, the " +
    "disease should be in remission for at least a year before conception; azathioprine and corticosteroids continue through pregnancy, because a flare is " +
    "the greater risk, while mycophenolate is stopped and replaced {fact:interval.atleast-6-weeks} before conception because it is teratogenic. That advice " +
    "comes from autoimmune hepatitis guidance, not from the portal hypertension guidelines cited here. For counseling: in 103 Swedish pregnancies in women " +
    "with cirrhosis, compared with more than 1.3 million without, cesarean delivery was 36% against 16%, preterm delivery 19% against 5% and low birth " +
    "weight 15% against 3%; severe maternal and fetal events were rare and most ended without complications (Hagström and colleagues, Hepatol Commun 2018). " +
    "Sources: AASLD 2024 statement 55; Baveno VIII 3.15, 8.18; PMID 30411076.",
   "ask": [
    "What should a woman with cirrhosis and CSPH have before she conceives?",
    "An updated EGD at this visit, within the year before conception, with large varices treated first; counseling on her risks; " +
     "and a nonselective beta-blocker such as propranolol for the CSPH (Baveno VIII 3.15, 8.18)."
   ]
  },
  {
   "id": "weeks",
   "params": {
    "gestation": 24,
    "drugs": {
     "propranolol": true
    },
    "nsbbGain": 2
   },
   "cam": "fit",
   "labels": [
    "VAR",
    "CONF"
   ],
   "whatIf": {
    "label": "Weeks of gestation",
    "param": "gestation",
    "min": 0,
    "max": 40,
    "step": 1,
    "unit": "weeks"
   },
   "tool": {
    "kind": "curve",
    "param": "gestation",
    "from": 0,
    "to": 40,
    "step": 2,
    "lines": [
     "varix",
     "hvpg"
    ]
   },
   "data": "tiles",
   "tiles": [
    "bv",
    "co",
    "varix"
   ],
   "key": [
    "bv",
    "co"
   ],
   "delta": "before",
   "kicker": "Pregnancy",
   "site": "sin",
   "title": "How does pregnancy change blood volume and cardiac output?",
   "line": "At 24 weeks’ gestation, in a good responder to propranolol, blood volume is {bv} and cardiac output {co}.",
   "notes": "In the illustrated course she takes propranolol from this point, and her varix does not enlarge as the pregnancy advances; the same pregnancy without " +
    "propranolol is compared in the two sections that follow. This is one illustrated course, so her individual response cannot be predicted from it. Blood " +
    "volume rises by 30% to 50%, mostly in the first and second trimesters, and peaks around 32 weeks. Stroke volume and heart rate rise, and systemic " +
    "vascular resistance falls. In a normal liver none of this raises portal pressure much. In cirrhosis the extra inflow meets a fixed intrahepatic " +
    "resistance, the collaterals fill and the varices enlarge.",
   "ask": [
    "By how much does blood volume rise in pregnancy?",
    "By 30% to 50%, peaking around 32 weeks."
   ]
  },
  {
   "id": "inflow",
   "cam": "portal",
   "labels": [
    "SMV",
    "SV",
    "CONF"
   ],
   "lens": "flow",
   "tool": {
    "kind": "flows"
   },
   "data": "tiles",
   "tiles": [
    "pvFlow",
    "hvpg"
   ],
   "key": [
    "pvFlow",
    "hvpg"
   ],
   "delta": "before",
   "compare": untreatedOrPropranolol("Without propranolol her portal flow is {pvFlow} and her HVPG {hvpg}."),
   "kicker": "Pregnancy",
   "site": "sin",
   "title": "What does more portal inflow do against a fixed resistance?",
   "line": "On propranolol her portal flow is {pvFlow} and her HVPG {hvpg}. Press Untreated to see the flow and the pressure without it: both are higher.",
   "notes": "Splanchnic vasodilation increases portal inflow. A normal liver accommodates it by sinusoidal recruitment; a cirrhotic liver cannot, so pressure rises with flow. That is why the varices enlarge most in the second trimester, when blood volume and cardiac output rise fastest.",
   "ask": [
    "Why does the same rise in flow raise portal pressure more in cirrhosis?",
    "The cirrhotic liver has a fixed, high intrahepatic resistance, so pressure rises with flow."
   ]
  },
  {
   "id": "scope",
   "cam": "gej",
   "labels": [
    "VAR",
    "LGV"
   ],
   "calipers": [
    "varix"
   ],
   "tool": {
    "kind": "scope",
    "red": true
   },
   "data": "tiles",
   "tiles": [
    "varix",
    "hvpg"
   ],
   "key": [
    "varix"
   ],
   "compare": untreatedOrPropranolol("Without propranolol the varix measures {varix} and her HVPG {hvpg}, with red wale marks."),
   "kicker": "Management",
   "site": "sin",
   "title": "Does the second-trimester EGD show an enlarging varix?",
   "cite": "Baveno VIII 8.17",
   "line": "If screening was not done in the year before conception, screen in the second trimester (Baveno VIII 8.17, written for vascular liver disease). On " +
     "propranolol the varix measures {varix}, with red wale marks; press Untreated to see it enlarge.",
   "notes": "AASLD 2024 places the EGD early in the second trimester. That trimester follows organogenesis and " +
    "precedes both the peak in blood volume and labor. Varices can enlarge quickly, so a normal EGD before pregnancy does not settle the question. For " +
    "medium and large varices AASLD 2024 recommends a nonselective beta-blocker or band ligation in pregnancy, and prefers band ligation when cherry-red " +
    "spots or red wale marks are present, as in this patient. AASLD 2024 notes that few data exist to guide the management of varices in pregnancy. " +
    "Sources: Baveno VIII 8.17; AASLD 2024 statements 55, 56.",
   "ask": [
    "Why is the second trimester chosen for screening EGD?",
    "Organogenesis is complete, and it precedes both the peak in blood volume and labor."
   ]
  },
  {
   "id": "propranolol",
   "params": {
    "drugs": {
     "propranolol": true
    },
    "nsbbGain": 2
   },
   "cam": "gej",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "hr"
   ],
   "key": [
    "hvpg"
   ],
   "tool": {
    "kind": "criteria",
    "title": "Monitor on propranolol",
    "short": "Monitor",
    "ticks": false,
    "rows": [
     "Fetal **growth restriction**",
     "Neonatal **bradycardia**",
     "Neonatal **hypoglycemia**"
    ]
   },
   "kicker": "Management",
   "site": "sin",
   "title": "Red wale marks: banding or propranolol?",
   "cite": "Baveno VIII 8.18",
   "line": "She has taken propranolol since her first visit: her HVPG is {hvpg} and her heart rate {hr}. Red wale marks indicate a high-risk varix. Propranolol "
     + "alone or banding in its place is reasonable; the two are not combined.",
   "caveat": "In this illustration she responds well to propranolol, so the pressure falls; individual responses vary. Fetal growth is monitored.",
   "notes": "Baveno VIII, written for vascular liver disease, says prophylaxis in pregnancy follows the same principles as outside it, including propranolol, and " +
    "recommends a nonselective beta-blocker for CSPH whatever the varices, so she started propranolol at her first visit and remains on it throughout. " +
    "AASLD 2024 offers a beta-blocker or banding for medium and large varices, one treatment and not both, and prefers banding when red signs are present. Neither "
      + "is established as better in pregnancy, so either is reasonable, and the choice is made at the EGD. Propranolol is titrated to a resting heart rate of 55 to "
      + "60 beats/min, as outside pregnancy; on the fixed dose in " +
    "this illustration her heart rate stays above that target. Fetal growth is monitored by ultrasound. Neither Baveno VIII nor AASLD 2024 lists neonatal " +
    "monitoring for bradycardia and hypoglycemia; it is standard practice after in utero beta-blocker exposure. A beta-blocker does not shrink varices " +
    "within days: its early effect is on the portal pressure, not on the varix. Sources: Baveno VIII 3.15, 8.18; AASLD 2024.",
   "ask": [
    "What is monitored in the fetus and neonate when the mother takes propranolol?",
    "Fetal growth before delivery and, in standard practice, neonatal heart rate and glucose after it."
   ]
  },
  {
   "id": "delivery",
   "params": {
    "gestation": 38
   },
   "cam": "varices",
   "labels": [
    "VAR"
   ],
   "data": "tiles",
   "tiles": [
    "hvpg",
    "ppg"
   ],
   "key": [
    "hvpg"
   ],
   "delta": "propranolol",
   "tool": {
    "kind": "criteria",
    "title": "At delivery",
    "ticks": false,
    "lead": "In the absence of obstetric contraindications.",
    "rule": "Baveno VIII 8.18, 8.19, written for vascular liver disease",
    "rows": [
     "**Propranolol** continues",
     "**Vaginal** delivery is preferred to **cesarean**",
     [
      "**Platelets** >20K",
      "plt",
      ">",
      20
     ]
    ]
   },
   "kicker": "Delivery and after",
   "site": "sin",
   "title": "Why is the second stage of labor shortened?",
   "line": "Repeated Valsalva in the second stage is thought to raise the risk of variceal bleeding, so the second stage is shortened. At 38 weeks her HVPG is {hvpg}.",
   "notes": "The second stage is usually shortened by assisted delivery with forceps or vacuum. The model does not show this risk: a sustained Valsalva lowers the " +
    "transmural variceal pressure here. The advice to prefer vaginal delivery to cesarean when there is no obstetric contraindication and the platelet count " +
    "is >20K is a weak Baveno VIII recommendation (8.19). AASLD 2021 says mode of delivery follows obstetric indications and advises an assisted second " +
    "stage. Baveno VIII continues propranolol. Both Baveno statements are written for vascular liver disease, and they are applied here to cirrhosis. Cesarean delivery transects abdominal wall " +
    "collaterals, which can bleed, so it is reserved for obstetric indications. If a varix bleeds, AASLD 2024 advises somatostatin or octreotide rather " +
    "than terlipressin, which stimulates uterine contraction, and reports band ligation in case series. EASL 2025 gives the platelet thresholds for " +
    "anesthesia: above 75K is safe for an epidural and above 50K for spinal anesthesia, so her platelets of about {plt} clear both. Sources: " +
    "Baveno VIII 8.18, 8.19; AASLD 2021.",
   "ask": [
    "Why is the second stage of labor shortened?",
    "Repeated Valsalva is thought to raise the risk of variceal bleeding."
   ]
  },
  {
   "id": "after",
   "params": {
    "gestation": 0
   },
   "cam": "fit",
   "labels": [
    "VAR",
    "CONF"
   ],
   "data": "tiles",
   "tiles": [
    "bv",
    "co",
    "hvpg"
   ],
   "key": [
    "bv",
    "hvpg"
   ],
   "delta": "weeks",
   "kicker": "Delivery and after",
   "site": "sin",
   "title": "Do the hemodynamics return to baseline after delivery?",
   "cite": "Baveno VIII 8.20",
   "line": "On propranolol the HVPG falls to {hvpg}, and blood volume falls back to {bv}. The Baveno VIII breastfeeding advice is written for vascular liver disease.",
   "notes": "Propranolol is continued, and Baveno VIII says nonselective beta-blockers are safe during breastfeeding. Hepatic decompensation can still occur in " +
    "the months after delivery, so she is followed closely and EGD is repeated. Postpartum flares of autoimmune hepatitis are common as the immune " +
    "tolerance of pregnancy ends, so her liver tests are checked every few weeks and immunosuppression is maintained. The model returns to baseline at " +
    "once; in patients it takes about {fact:interval.range-6-to-12-weeks}, and no Baveno VIII statement gives that figure. Sources: Baveno VIII 8.20.",
   "ask": [
    "Can a mother on propranolol breastfeed?",
    "Yes. Baveno VIII 8.20, written for vascular liver disease, says nonselective beta-blockers are safe during breastfeeding."
   ]
  },
  {
   "id": "summary",
   "visual": "table",
   "cols": [
    "hvpg",
    "ppg",
    "pvFlow",
    "co",
    "hr"
   ],
   "asc": false,
   "vs": "first",
   "rowHead": "Time",
   "of": [
    {
     "id": "before",
     "kicker": "Baseline",
     "title": "Before pregnancy"
    },
    {
     "id": "weeks",
     "title": "24 weeks, propranolol"
    },
    {
     "id": "delivery",
     "title": "38 weeks, propranolol"
    },
    {
     "id": "after",
     "title": "After delivery"
    }
   ],
   "kicker": "Summary",
   "title": "Pregnancy raises portal inflow against a fixed resistance",
   "line": "Blood volume and portal inflow rise through the second trimester and, untreated, the varices enlarge; in the illustrated course, propranolol started " +
    "at the first visit keeps her portal pressure lower.",
   "notes": "Cardiac output rises as well. A normal liver accommodates the extra flow; in cirrhosis it raises portal pressure. Screen in the second trimester, treat medium or large varices with propranolol or band ligation, not both, and shorten the second stage of labor.",
   "ask": [
    "Which two periods carry the highest risk of variceal bleeding?",
    "The second trimester and labor."
   ]
  }
 ]
};
export const DECK: CopiedDeck = expandFactsIn(DECK_DATA);
