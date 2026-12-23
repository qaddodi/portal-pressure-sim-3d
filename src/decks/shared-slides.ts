// Talk slides written once and shared (card 17, Mohammad's pick A, 3 Dec: "repeated talk slides written once and shared, no wording change").
// Each holds the fields its talks say alike, word for word; each talk spreads it into its slide and keeps its own id, kicker, notes and vignette, so no talk's words change.
// A change here changes every talk that reads it: tests/shared-slides.test.ts names them. Fields are the words first, then the model's in A to Z order.
import type { CopiedSlide } from './hp/types.ts';

/** hyperdynamic forward, carvedilol forward */
export const FORWARD: Partial<CopiedSlide> = {
 "title": "What keeps the portal pressure up?",
 "line": "Dilated splanchnic arteries increase inflow into the [portal vein](pv) and keep its pressure at {pv}. Splanchnic vasoconstriction lowers it, as nonselective beta-blockers do.",
 "ask": [
  "Two factors determine the portal pressure. Name them.",
  "The resistance to portal flow (the liver and the collaterals) and the portal inflow from the splanchnic arteries."
 ],
 "site": "sin",
 "cam": "portal",
 "terms": ["pv"],
 "data": "tiles",
 "tiles": ["hr", "map"],
 "key": ["spl", "pv"],
 "whatIf": { "label": "Splanchnic arteriolar tone", "param": "splanchnicTone", "min": 0.6, "max": 1.6, "step": 0.05, "ends": ["Dilated", "Constricted"] },
};

/** treatment carv-sin, carvedilol carv-sin */
export const CARV_SIN: Partial<CopiedSlide> = {
 "title": "Carvedilol and propranolol in the sinusoid",
 "line": "Carvedilol’s α1 blockade may also relax sinusoidal stellate cells, so the HVPG falls further. A response is {fact:nsbb.response}.",
 "ask": [
  "Why does carvedilol lower the HVPG more than propranolol in cirrhosis?",
  "Unlike propranolol, it lowers sinusoidal resistance, which is most of the resistance in cirrhosis."
 ],
 "site": "sin",
 "lens": "flow",
 "cam": "lobule:sinusoid",
 "terms": { "sinusoids": "lobule:sinusoid" },
 "tool": { "kind": "trial", "pressure": true },
 "data": "tiles",
 "tiles": [],
 "key": ["hvpgFall"],
 "compare": [
  {
   "label": "Propranolol",
   "params": { "drugs": { "propranolol": true, "carvedilol": false } },
   "line": "Propranolol has no α1 blockade, so the HVPG falls less. A response is {fact:nsbb.response}."
  },
  { "label": "Carvedilol", "own": true, "params": { "drugs": { "propranolol": false, "carvedilol": true } } }
 ],
};

/** The stent card and its view: tips-complete reduce, tips-doppler tube and waist. */
export const STENT_CARD: Partial<CopiedSlide> = {
 "cam": { "on": ["RHV_IVC", "TIPS"] },
 "mark": { "edges": ["TIPS"], "label": "Covered stent", "kind": "treat" },
 "tool": { "kind": "stent", "vessel": "TIPS", "show": ["lumen", "loss"], "to": "ppg" },
 "data": "tiles",
};
