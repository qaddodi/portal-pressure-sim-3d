// THE pressure colour ramp: the one place its colours are written down (S1 "ramp v2", Mohammad, 22 Nov 2026: "take the new ones").
// Every reader takes it from here: the vessels (lenses/model.ts samplerFor), the legend bar and its swatches (legend.ts), the charts' pressure colours
// (charts/profile/pressure-colour.ts, tests/profile/model.ts), the ladder, the Lobule and the Sinusoid (samplerFor). `tests/pressure-ramp-source.test.ts` fails on a second reader of the ramp.
//
// These are the colours the figure DRAWS, authored in OKLCH with the lightness falling in a straight line with pressure, so the vessels wear them as they are (no saturation step, no caps:
// cel-ink.ts celTubeBase `raw`, cel-glsl.ts tubeRawK) and a legend swatch, a chart line and a vessel are the same colour. The look's own ramp stays in tokens.ts as the reference.
// Hues: ice blue, periwinkle, violet at the CSPH line, orchid, aubergine (Dusk). Measured per look in tests/pressure-ramp.test.ts: lightness strictly falls; two pressures 2.5 mmHg apart differ by 3.5 or more
// (OKLab x100) for normal, deutan and protan vision (Machado 2009, full strength); 9 against 13 mmHg by 7.5 or more; no stop within 10 of the artery red; the lit tone is 1.6:1 or more against the page.
import type { Ramp } from './tokens.ts';
import type { LookId } from '../palette.ts';
import type { LensId } from './model.ts';

/** Where the ramp ends, mmHg: at or above it a vessel wears the last colour and the legend says "or more" (audit F-6, 20 Dec 2026).
 *  The six approved Dusk stops up to 30 are untouched; the stop past it only deepens them. */
export const PRESSURE_TOP = 45;

/** Stops [colour, mmHg] per look: option A, "Dusk" (Mohammad, 23 Nov 2026: "Let's do A"; mocks in the project files, pressure-lens-mocks/). Ice blue, periwinkle, orchid, aubergine: a quiet pale-blue normal range, the turn to violet at the 10 mmHg line,
 *  orchid at 12 and a deep plum-wine end. Authored in OKLCH with lightness falling in a straight line, then fitted to the limits in tests/pressure-ramp.test.ts per look. Soft is its own (its ground is a darker tan, so the whole ramp sits deeper);
 *  Navy and Black take Dark's (their grounds are darker still). */
export const PRESSURE_RAMP: Readonly<Record<LookId, Ramp>> = (() => {
  const light: Ramp = [
    ['#98B9D1', 0], ['#73A0CE', 5], ['#647CEC', 10], ['#8852E3', 12],
    ['#920181', 20], ['#4F023B', 30], ['#290018', PRESSURE_TOP],
  ];
  const soft: Ramp = [
    ['#84A2B7', 0], ['#5E8AB7', 5], ['#5E75E0', 10], ['#7D44D6', 12],
    ['#850175', 20], ['#460030', 30], ['#220011', PRESSURE_TOP],
  ];
  const dark: Ramp = [
    ['#D5EDFE', 0], ['#B1D5F8', 5], ['#A6B7F6', 10], ['#BB94FF', 12],
    ['#D14B97', 20], ['#9C1472', 30], ['#7D0058', PRESSURE_TOP],
  ];
  return { light, soft, dark, navy: dark, black: dark };
})();

/** The stops as css text ("#92BDE2 0, #6FA7E6 5, ..."), the form the charts' token tables hold. */
export const pressureRampText = (look: LookId): string => PRESSURE_RAMP[look].map(([c, p]) => `${c} ${p}`).join(', ');

/** The ramp's 12 and 20 mmHg stops as flat colours (the HVPG against PPG plane's violet and wine zones): the same stops, never a second typed copy. */
export const pressureViolet = (look: LookId): string => PRESSURE_RAMP[look][3]![0];
export const pressureWine = (look: LookId): string => PRESSURE_RAMP[look][4]![0];

/** Lenses with colours authored as drawn: the vessels skip the saturation step and caps. Velocity joined with ramp F (velocity-ramp.ts, 22 Nov). Others keep the ramps and the transform. */
export const RAW_LENSES: ReadonlySet<LensId> = new Set<LensId>(['pressure', 'velocity']);
export const isRawLens = (lens: LensId): boolean => RAW_LENSES.has(lens);
