// Study-only IV bolus. Time in hours, amounts in nmol, concentrations in nM.
// TERLIVAZ label §§11–12 (DailyMed 3a35b86c-f451-4fac-8499-43019e4da354):
// 1 mg acetate = 0.85 mg base; free MW 1227.38. Parent volume 6.3 L,
// CL 27.4 L/h, terminal t1/2 0.9 h. Lysine vasopressin (LVP) volume 1370 L,
// terminal t1/2 3 h. Distribution t1/2 8 min from Nilsson, PMID 2086166.
// Treat the reported parent volume as central and clearance as formation of
// one mole of LVP per mole cleared. This is a reduced model, not a clinical
// concentration predictor or repeat-dose model.
const alpha = Math.LN2 * 60 / 8, beta = Math.LN2 / 0.9, lambda = Math.LN2 / 3;
const volume = 6.3, clearance = 27.4, k = clearance / volume;
// For a biexponential parent, choose the fraction in the fast phase so
// the integral of central concentration is exactly dose / clearance.
const fast = (1 / beta - 1 / k) / (1 / beta - 1 / alpha);
function signal(mg, minutes) {
  const t = minutes / 60, dose = mg * 0.85e6 / 1227.38;
  const decay = rate => Math.exp(-rate * t);
  const mix = fn => fast * fn(alpha) + (1 - fast) * fn(beta);
  const parent = dose / volume * mix(decay);
  // Integrate formation from both parent phases with first-order LVP loss.
  const lvp = dose * k / 1370 * mix(rate => (decay(lambda) - decay(rate)) / (rate - lambda));
  // Competitive V1 response approximation using cellular functional EC50s
  // (50 and 0.29 nM) and 41% partial agonism (PMID 29302194, Table 4
  // and Results). Plasma and effect-site exposures are assumed proportional.
  const p = parent / 50, m = lvp / 0.29;
  return { parent, lvp, activity: (0.41 * p + m) / (1 + p + m) };
}
// Retain the engine's existing 1 mg, 30-minute reference response. No
// observed pressures, target bounds or cohort-specific multipliers enter.
const reference = signal(1, 30).activity;
export function terlipressinIV(mg, minutes) {
  if (![1, 2].includes(mg) || !Number.isFinite(minutes) || minutes < 0 || minutes > 240)
    throw new RangeError('Invalid terlipressin IV dose or time');
  const exposure = signal(mg, minutes);
  return { ...exposure, gain: exposure.activity / reference };
}
