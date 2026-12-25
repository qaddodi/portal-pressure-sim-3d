import { deepFreeze } from '../core/physiology.js';
import { CAVAL_GAP } from './topology.js';
// The liver's and the gut's lymph: how fast it forms, the tissue pressure it meets and what the lymphatics can carry (engine.js starling,
// slowProcesses). One copy, read by the engine and by the fluid card's forces (tool-fluid.js), so the two cannot drift apart.

// Lymph (16 Nov 2026, Mohammad: the liver's lymph must rise with the sinusoidal pressure, level off at the lymphatics' capacity, and never
// fall below its healthy rate; ascites is what is made beyond that capacity). In cirrhosis hepatic and thoracic duct lymph flow rise many
// times over (the duct from about 1 L/day to 8–20 L/day, and it dilates): ascites forms when the sinusoids and the splanchnic capillaries
// make lymph faster than the lymphatics return it. Rates are mL/min (× 1440 for a day).
// - Formation, per bed, by Starling: the liver's hepBase (its healthy rate) plus kfHep for each mmHg of net filtration pressure beyond the
//   healthy liver's offset (`hepOffset`), so it rises with the sinusoidal pressure without limit and never falls below hepBase; the gut's
//   likewise from its capillary pressure (kfSpl, beyond its basal lymph, PROT.gutBase).
// - The back-pressure the filtrate meets is the liver tissue's (`tissueP`), which the belly's pressure presses on. The liver's interstitium is a
//   compartment of its own: the filtrate enters it from the sinusoids and leaves by the hilar lymphatics (to the thoracic duct, in the chest)
//   and through the capsule into the belly, so it takes only part of a rise in the belly's pressure, and the liver's leak is affected little
//   by it (Levitt 2012, BMC Gastroenterol 12:26: "PA should have only a small to negligible effect" on it). So the tissue's pressure leaves out
//   `iapShare` of the rise, up to `iapGap` mmHg (reached at 15 mmHg, tense ascites), and takes the whole of any rise beyond that. Up to tense
//   ascites the belly's pressure is then a part brake on the liver's lymph and what limits the volume is mainly the peritoneum's take-back,
//   which rises with the belly's pressure (Levitt 2012: homeostasis "when the rising ascitic pressure increases the rate of peritoneal lymph";
//   engine.js PERIT); past it the brake is whole, so more ascites, a higher pressure and more lymph can never feed on each other (the ascites
//   cannot run away). The hepatic veins' outlets, which follow the belly only once it closes them (engine.js DIA), do not lift the sinusoids
//   enough below that to stand in for it: with the whole rise on the tissue (iapShare 0, 5 Dec 2026, F-11) the liver's lymph was braked one
//   for one from the first litre and an untreated decompensated patient stopped at 4.3 L at 120 days (4.5 L and a belly pressure of 10.4 mmHg at 240), where untreated,
//   sodium-retaining cirrhosis fills on to tense ascites (8 to 15 L drained at large-volume taps, Gines 1987; 15 to 25 mmHg before a tap).
//   iapShare is FITTED to that (0.6: 7.0 L and 14.4 mmHg at 120 days, where it levels off; albumin 1.8 g/dL, 7.8 L and 16.1 mmHg, tense) and
//   kfHep with it to the decompensated preset's volume on diuretics (3.15 L, on the caval gap's offsets), which also leaves the compensated and CSPH patients dry
//   (F-11's 1.15 gave CSPH 0.07 L before the caval gap, and the app's compensated HCV course 0.61 L). The gut is not the liver: its wall lies in the ascites and its filtrate meets the belly's whole pressure
//   (gutTissueP). The hepatic veins' share of the belly (engine.js DIA, 0.75 from the caval gap) is not the lever: at 0.9 the tense free hepatic pressure
//   nears Ruiz-del-Arbol 1997 (14.5 mmHg), but at high volumes the gut's inflow then falls and the HVPG with it, against the no-fall rule
//   (test/ascites-hvpg-rule.mjs), so it waits on that gap (tap-map-fall). The sinusoid nodes' outside pressure ('liv', the belly's whole) and
//   their interstitium's (tissueP, part of it) differ on purpose: the first sets the tethered sinusoids' width, which the belly barely changes,
//   the second the filtrate's back-pressure. Thread "Raise the untreated ascites plateau", 5 and 6 Dec 2026; test/ascites-untreated.mjs.
// - Capacity (slow.lymphCap): `base` in a healthy adult (about 9.6 L/day, several times what a healthy liver and gut make: the lymphatics'
//   reserve); it remodels toward chronic demand (the duct and the hilar lymphatics dilate) by `adaptFrac` of the demand beyond it, over
//   two to three weeks (`adapt` per day), and levels off at `max` (about 14 L/day). What the lymphatics carry is the lymph made up to that
//   capacity; the rest is ascites.
// (hepOffset and splOffset follow the IVC-to-atrium gap: the healthy sinusoids and gut capillaries rest CAVAL_GAP higher (topology.js), and the offsets are the healthy
// liver's and gut's, so the lymph made at each disease stage is unchanged by it: without them a CSPH liver formed ascites, 5 Dec 2026. The gap is a resistance, so it
// lifts a hyperdynamic cirrhotic liver's sinusoids about 0.4 more than a healthy one's; the liver's offset takes that too, FITTED to the presets' ascites as they were
// before the gap (CSPH 0.07 → 0.01 L, decompensated 3.13 → 3.14 L), the way the lymph's constants were fitted first. That fit was made with kfHep 1.15 and iapShare 0;
// the +0.4 was kept as it was through the refit to 0.775 and 0.6 (6 Dec 2026), and it no longer is what keeps CSPH dry: at 0.775 it is worth about 0.3 mL/min.)
// (Refit, 6 Dec 2026, kidney thread lane 1: with the peritoneum's take-back held under Shear's ceiling (engine.js PERIT.ceil) and the liver's tissue at the
// belly's whole pressure (tissueP), all of the layer's constants fitted together (spikes/ascites/fit-layer.mjs; rows in spikes/ascites/RESULTS.md: Witte 1981's
// liver and gut lymph, Henriksen 1983's ascitic albumin, the untreated plateau, the refill after a tap, Orloff's Budd-Chiari, the compensated presets dry):
// base 5 to 3.83, kfCap 0 to 0.3 (a capillarized wall conducts less water: the decompensated liver's lymph 5.9 to 3.35 mL/min, Witte 2.8 +/- 0.59 SE);
// kfHep, kfSpl, max and adaptFrac were retained. See validation/parameters.json for the
// revised capacity fit after coupling the renal and ascites steps under the pressure frame. base 6 to 6.7 and adaptFrac 0.55 to 0.78 with the take-back's refit, 24 Dec 2026.)
export const LYMPH = { hepBase: 0.5, hepOffset: 0.75 + CAVAL_GAP + 0.4, splOffset: CAVAL_GAP, kfHep: 0.775, kfSpl: 0.25, base: 6.7, max: 10, adapt: 0.06, adaptFrac: 0.78, kfCap: 0.3 };
/** The tissue pressure the liver's sinusoidal filtrate meets (mmHg) at a belly pressure `iap` (5 at rest): the belly's own, whole (6 Dec 2026, kidney thread,
 *  lane 1, on the pressure-frame thread's finding). The liver lies in the belly and its interstitium, under Glisson's capsule, is at the belly's pressure;
 *  the sinusoids rise with the belly by about half (their outside pressure is the belly's, their outlets lift only once they collapse), so a filling belly
 *  brakes the liver's lymph by about half a mmHg of push per mmHg. The partial share it replaced (iapShare 0.6, up to iapGap 6 mmHg) was fitted against a
 *  peritoneal take-back two to four times Shear's measured ceiling (PERIT.ceil); with the ceiling, that share let the posthepatic bellies run away. */
export const tissueP = (iap) => iap ?? 5;
/** The tissue pressure the gut's capillary filtrate meets (mmHg): the belly's own. The bowel wall lies in the ascites, its interstitium against the
 *  peritoneal fluid (Levitt 2012: the intestine's filtration is near zero at steady state, PI ≈ PA), so the liver's partial share (tissueP)
 *  is not the gut's. (Until 6 Dec 2026 the gut read tissueP: with iapShare 0.5 its lymph rose as the belly filled, a small runaway; independent review.) */
export const gutTissueP = (iap) => iap ?? 5;
/** The oncotic pull across the sinusoid wall (mmHg) at serum albumin `alb` (g/dL) and wall reflection coefficient `sigH`. */
export const sinusoidPull = (alb, sigH) => { const pic = 25 * (alb / 4); return sigH * (pic - pic * (1 - sigH) * 0.9); };
/** The liver's lymph (mL/min) for a push `out` (mmHg: the mid-sinusoidal pressure less the tissue's) against a pull `pull`. */
// `shut` (0 to 1, engine.js starling: the cirrhosis less any pores opened again) is how capillarized the sinusoid wall is. A capillarized wall
// (basement membrane, lost fenestrae) conducts less water per mmHg (kfCap: the share of kfHep lost at full capillarization), as it holds back
// more protein (sigH); an open, congested sinusoid (heart, Budd-Chiari, SOS) keeps the healthy liver's conductance.
export const kfHepOf = (shut = 0, L = LYMPH) => L.kfHep * (1 - L.kfCap * Math.min(1, Math.max(0, shut)));
export const hepLymphOf = (out, pull, shut = 0, L = LYMPH) => L.hepBase + kfHepOf(shut, L) * Math.max(0, out - pull - L.hepOffset);
/** The push back out of a liver lymph rate: the inverse of hepLymphOf (null at its floor, where the lymph does not tell the push). */
export const pushOfHepLymph = (hep, pull, shut = 0, L = LYMPH) => (hep > L.hepBase + 1e-9 ? (hep - L.hepBase) / kfHepOf(shut, L) + pull + L.hepOffset : null);

// Constant tables, frozen all the way down (core/physiology.js deepFreeze; test/frozen-constants.mjs).
for (const t of [LYMPH]) deepFreeze(t);
