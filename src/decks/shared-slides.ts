// Talk slides written once and shared (card 17, Mohammad's pick A, 3 Dec: "repeated talk slides written once and shared, no wording change").
// Each holds the fields its talks say alike, word for word; each talk spreads it into its slide and keeps its own id, kicker, notes and vignette, so no talk's words change.
// A change here changes every talk that reads it: tests/shared-slides.test.ts names them. Fields are the words first, then the model's in A to Z order.
import type { CopiedSlide } from './hp/types.ts';

/** hvpg eus-ladder, ncph eus-ladder */
export const EUS_LADDER: Partial<CopiedSlide> = {
 "title": "The EUS-PPG spans the resistance that the HVPG misses",
 "line": "The HVPG is {hvpg:0}. The EUS-PPG starts in the portal vein, upstream of the resistance, and reads {eus:0}, close to the PPG of {ppg:0}.",
 "notes": "The same patient, with the three gradients side by side. The HVPG is the wedged minus the free hepatic venous pressure, so it spans the sinusoids only. " +
          "The EUS-PPG ends in the left hepatic vein, while the PPG runs on to the IVC. " +
          "Baveno VIII lists the EUS-guided gradient in PSVD and NCPF as a research question (RA8.18, RA8.24), so it is not a standard test.",
 "ask": [
  "The HVPG is 3 mmHg and the EUS-PPG 15 mmHg in the same patient. Where does the resistance lie?",
  "Between the left portal vein and the wedge, in the portal tracts. The EUS-PPG spans it and the HVPG does not."
 ],
 "site": "presin",
 "callout": {
  "at": "triad",
  "label": "Resistance"
 },
 "cam": "lobule:triad",
 "key": [
  "hvpg",
  "eus"
 ],
 "lens": "drop",
 "terms": [
  "lobule:triad"
 ],
 "tool": {
  "kind": "profile",
  "spans": [
   "hvpg",
   "eus",
   "ppg"
  ]
 }
};

/** tips-candidacy ascites, tips-complete ascites */
export const TIPS_ASCITES: Partial<CopiedSlide> = {
 "title": "Ascites back after every paracentesis calls for TIPS",
 "line": "Her ascites is {asc} with a PPG of {ppg}. Her liver, heart and kidneys pass the checks, so TIPS is considered, and discussed together with liver transplant.",
 "cite": "Baveno VIII 6.3, 6.4",
 "ask": [
  "What does Baveno VIII advise for recurrent ascites, and what is discussed with it?",
  "Consider TIPS, and discuss TIPS and liver transplant together (6.3, 6.4)."
 ],
 "caseQ": "Is she a candidate for TIPS?",
 "site": "sin",
 "cam": "fit",
 "data": "tiles",
 "key": [
  "asc"
 ],
 "params": {
  "diuretics": false,
  "albumin": 2.5
 },
 "preset": "cirr-decomp",
 "relax": 200,
 "tiles": [
  "asc",
  "ppg"
 ],
 "tool": {
  "kind": "trial",
  "id": "covered"
 }
};

/** tips-candidacy price, tips-complete price */
export const TIPS_PRICE: Partial<CopiedSlide> = {
 "title": "The stent reduces the ascites but bypasses the sinusoids",
 "line": "Two months on, the ascites is {asc} and the PSG {ppg}; {shunt} of the blood bypasses the liver, yet liver blood flow holds at {liver} of normal as the artery makes up the difference.",
 "ask": [
  "What does the liver lose when a TIPS clears ascites?",
  "Portal perfusion: much of the portal blood bypasses the liver, and the artery makes up the liver's blood flow."
 ],
 "site": "sin",
 "cam": "liver",
 "data": "tiles",
 "days": 60,
 "key": [
  "asc"
 ],
 "lapse": {
  "seconds": 8,
  "from": "Before the stent",
  "to": "Two months later"
 },
 "lens": "flow",
 "mark": {
  "edges": [
   "TIPS"
  ],
  "label": "Covered stent",
  "kind": "treat"
 },
 "params": {
  "tips": {
   "on": true,
   "d": 8
  }
 },
 "tiles": [
  "asc",
  "shunt",
  "liver",
  "ppg"
 ],
 "tool": {
  "kind": "flowtime",
  "clock": "days",
  "lines": [
   "asc",
   "liver"
  ],
  "keepTiles": true,
  "title": "Ascites and liver blood flow over two months"
 }
};

/** tips-candidacy reserve, tips-complete liver */
export const TIPS_RESERVE: Partial<CopiedSlide> = {
 "title": "Fibrosis decides how much liver blood flow a stent leaves",
 "line": "In this liver the stent leaves {liver} of normal liver blood flow and an HE risk of {he}. A less fibrotic liver keeps more flow, a more fibrotic one keeps less.",
 "ask": [
  "Why does the same stent leave less flow in a more fibrotic liver?",
  "The fibrotic liver offers more resistance, so more of the portal blood takes the stent and less is left for the sinusoids."
 ],
 "site": "sin",
 "cam": "liver",
 "compare": [
  {
   "label": "Less fibrosis",
   "short": "Less",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5,
    "cirrhosis": 0.7,
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 60,
   "title": "The same stent leaves more liver blood flow in a less fibrotic liver",
   "line": "In a less fibrotic liver the stent leaves {liver} of normal liver blood flow and an HE risk of {he}. A more fibrotic liver keeps less flow."
  },
  {
   "label": "This liver",
   "short": "This",
   "own": true
  },
  {
   "label": "More fibrosis",
   "short": "More",
   "preset": "cirr-decomp",
   "params": {
    "diuretics": false,
    "albumin": 2.5,
    "cirrhosis": 0.95,
    "tips": {
     "on": true,
     "d": 8
    }
   },
   "days": 60,
   "title": "The same stent leaves less liver blood flow in a more fibrotic liver",
   "line": "In a more fibrotic liver the stent leaves {liver} of normal liver blood flow and an HE risk of {he}. A less fibrotic liver keeps more flow."
  }
 ],
 "data": "tiles",
 "key": [
  "liver"
 ],
 "lens": "flow",
 "mark": {
  "edges": [
   "TIPS"
  ],
  "label": "Covered stent",
  "kind": "treat"
 },
 "tiles": [
  "liver",
  "he"
 ],
 "tool": {
  "kind": "curve",
  "param": "cirrhosis",
  "from": 0.6,
  "to": 1,
  "step": 0.05,
  "days": 60,
  "lines": [
   "liver",
   "he"
  ]
 }
};
