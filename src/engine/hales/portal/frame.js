import { deepFreeze } from '../core/physiology.js';
// One belly-to-chest pressure frame (design: plans/pressure-frame/DESIGN.md, 6 Dec 2026; Mohammad, 12:29 UTC: "Just do it and in parallel"). Always on,
// with no off switch (Mohammad, 6 Dec 2026).
//  1. Absolute outside pressures (gauge): the belly is REST.abd + its rise, the chest REST.thor + its rise. Every tube law reads its transmural pressure
//     against the class's resting reference, so this step alone moves no number; it names the reference (engine.js outsideAbs).
//  2. One diaphragm: the hepatic and caudate veins' outlets ('dia') and the hiatus read one formula, diaExt (DIA.share of the belly's standing rise and
//     the rest of the calm chest's, engine.js), as the PPG's and HVPG's reference does (ivcAtHepaticVeins; test/chest-share.mjs).
//  3. The diaphragm: a vein or collateral that leaves the belly for the chest (engine.js crossE) is a Starling resistor against the belly's absolute
//     pressure at the hiatus, its collapse point REST.abd + pcrit above the hiatus's rise. The caval gap is no longer a resistance (CAVAL_GAP's lift stays on
//     the belly's targets, the suprahepatic cava rests at its own 3.5, and the step at the diaphragm is the waterfall's, so FHVP − RA emerges as
//     max(Pab − RA, resistive)). The cava and the hepatic veins' ostia pass through the caval foramen, whose tendon holds them open (engine.js tetherE);
//     the caudate veins open into the cava's wall below it and keep their own collapse law against the same collapse point. A collateral that crosses
//     remodels on its excess against the hiatus's pressure (engine.js collateralDrive, routeExcessCrossing).
//  4. The gut's and liver's arterioles read what the belly lifts the bed they drain into by (engine.js bellyLift: BELLY_LIFT through the frame's ostial
//     reference, ivcAtHepaticVeins), as Sagarad 1998's inflow holds. (A gain on the belly's whole rise over-opened them wherever the bed is lifted by less
//     than the belly: a loop of inflow, portal pressure and ascites; the Budd-Chiari patient carried 9.7 L against 7.7. Removed in the joint fit.)
export const FRAME = {
  /** resting outside pressures, mmHg absolute (supine): belly 5 (WSACS normal 5 to 7), pleural −4 (end-expiratory mean, model choice) */
  REST: { abd: 5, liv: 5, dia: 5, gas: 5, thor: -4, eso: -4, none: 0 },
  /** the collapse point of a diaphragm crossing above the belly's pressure (mmHg): −2.5, the caval foramen's tendon holding the cava open below the
   *  belly's pressure. At 0 the resting cava sat on its collapse point (IVCS 5.02 against 5), so a web below the ostia (less return up the cava) held the
   *  free hepatic pressure at the belly's while the wedge fell with the flow: HVPG 1.7 against 2.4 (test/sampling-sites.mjs). Kravetz 1997: the lower
   *  IVC sits about 2.5 below a tense belly (15.5 at 18). Joint fit, re-base variant B, 6 Dec 2026, with DIA.share 0.6 and THORAX.share 0.2. */
  pcrit: -2.5,
};

deepFreeze(FRAME);
