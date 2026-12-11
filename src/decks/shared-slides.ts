// Talk slides written once and shared (card 17, Mohammad's pick A, 3 Dec: "repeated talk slides written once and shared, no wording change").
// Each holds the fields its talks say alike, word for word; each talk spreads it into its slide and keeps its own id, kicker, notes and vignette, so no talk's words change.
// A change here changes every talk that reads it: tests/shared-slides.test.ts names them. Fields are the words first, then the model's in A to Z order.
import type { CopiedSlide } from './hp/types.ts';

/** hvpg eus-ladder, ncph eus-ladder */
export const EUS_LADDER: Partial<CopiedSlide> = {
 "title": "What does the EUS-PPG span that the HVPG misses?",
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

