// The hemoglobin's refill clock in one place: after a bleed (or a unit on top of a full circulation) plasma moves in from the tissues, or back out,
// until the volume is the patient's own again, so the reading eases toward the settled one (engine.js hbSettled) with this time constant.
// Read by the engine's plasma refill (RED.refillTau) and by the app's Hb-over-hours plot on the vitals monitor. No imports, so the worker loads it too.
/** Seconds: one time constant of transcapillary refill (about 90 % back by a day). */
export const REFILL_TAU_S = 10 * 3600;
/** The hemoglobin `hours` from now, easing from `now` toward `settled` (g/dL), with no more bleeding and no more given. */
export const hbAfter = (now, settled, hours) => settled + (now - settled) * Math.exp(-(hours * 3600) / REFILL_TAU_S);
