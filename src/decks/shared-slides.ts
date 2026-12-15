// Talk slides written once and shared (card 17, Mohammad's pick A, 3 Dec: "repeated talk slides written once and shared, no wording change").
// Each holds the fields its talks say alike, word for word; each talk spreads it into its slide and keeps its own id, kicker, notes and vignette, so no talk's words change.
// A change here changes every talk that reads it: tests/shared-slides.test.ts names them. Fields are the words first, then the model's in A to Z order.
import type { CopiedSlide } from './hp/types.ts';

/** hvpg eus-ladder, ncph eus-ladder */
export const EUS_LADDER: Partial<CopiedSlide> = {
 "title": "What does the EUS-PPG span that the HVPG misses?",
 "line": "The HVPG is {hvpg:0}. The EUS-PPG starts in the portal vein, upstream of the resistance, and reads {eus:0}, close to the PPG of {ppg:0}.",
 "notes": "In this patient, the EUS-guided gradient (EUS-PPG) is the pressure in the left portal vein minus the pressure in the left hepatic vein. The HVPG is " +
 "the wedged minus the free hepatic venous pressure, so it spans the sinusoids only. " +
          "The left portal vein measurement captures a pressure rise upstream of the sinusoids that the wedged measurement can miss; the portal pressure " +
          "gradient (PPG), by contrast, runs on to the IVC. " +
          "The comparison illustrates the physiology and does not establish a preferred diagnostic test: Baveno VIII lists the EUS-guided gradient in PSVD and " +
          "NCPF as a research question, so it is not a standard test. " +
          "Sources: Baveno VIII RA8.18, RA8.24.",
 "ask": [
  "The HVPG is {hvpg} and the EUS-PPG {eus} in the same patient. Where does the resistance lie?",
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

