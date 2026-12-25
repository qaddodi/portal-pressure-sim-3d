// @ts-check
export const BLEED_STEADY = 0.5;
export const bleedPulse = (/** @type {number} */ _t, /** @type {number | undefined} */ _hr) => BLEED_STEADY;
export const poolFill = (/** @type {number} */ total) => Math.min(1, Math.max(0.12, Math.sqrt(Math.max(0, total || 0) / 1500)));
