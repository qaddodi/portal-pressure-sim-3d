// @ts-check

// The constructors a chart's look entry is written with (docs/chart-looks-in-code-plan.md §1). They only make plain data: no logic, no
// reads. chart-looks/resolve.js turns the data into numbers and colours for one context.

/** @import { Val } from './types.d.ts' */

/** A theme token, by its CSS name without the dashes: tok('text'). */
export const tok = (/** @type {string} */ name) => ({ k: /** @type {const} */ ('tok'), n: name });
/** A colour the builder gives one piece (data-p-<name> holds a token name): param('rx'). With ink: for a WORD, the token's `-ink` form when the look has one (tr-wedge → tr-wedge-ink: a trace colour is 3:1, a word needs 4.5:1), else the token itself. */
export const param = (/** @type {string} */ name, ink = false) => ({ k: /** @type {const} */ ('param'), n: name, ink });
/** CSS color-mix(in <space>, a pct%, b [pctB%]): space is 'srgb' or 'oklab'; a and b are colour values (tok, param, mix or a CSS string). */
/** @type {(space: string, a: Val, pct: number | undefined, b: Val, pctB?: number) => { k: 'mix', space: string, a: Val, pct?: number, b: Val, pctB?: number }} */
export const mix = (space, a, pct, b, pctB) => ({ k: 'mix', space, a, pct, b, pctB });
/** A length in px. */
export const px = (/** @type {number} */ n) => ({ k: /** @type {const} */ ('px'), n });
/** k times the chart host's base type size (HOSTS in index.js), not an ancestor's. */
export const em = (/** @type {number} */ k) => ({ k: /** @type {const} */ ('em'), n: k });
/** x times the chart's own letter scale (--svk today). x is a number or a length. */
export const svk = (/** @type {Val} */ x) => ({ k: /** @type {const} */ ('svk'), x });
/** k times one of the card's type sizes: cap, lab, body, val, sm, chCap, fs12, fs14 (card-scale.js). */
const scaleOf = (/** @type {string} */ name) => (m = 1) => ({ k: /** @type {const} */ ('scale'), name, m });
export const cap = scaleOf('cap'), lab = scaleOf('lab'), body = scaleOf('body'), val = scaleOf('val'), sm = scaleOf('sm'), chCap = scaleOf('chCap');
export const fs12 = scaleOf('fs12'), fs14 = scaleOf('fs14');
export const max = (/** @type {Val[]} */ ...a) => ({ k: /** @type {const} */ ('fn'), f: /** @type {const} */ ('max'), a });
export const clamp = (/** @type {Val} */ lo, /** @type {Val} */ v, /** @type {Val} */ hi) => ({ k: /** @type {const} */ ('fn'), f: /** @type {const} */ ('clamp'), a: [lo, v, hi] });
/** A transition the picture runs itself: kind 'flip' | 'small' | 'surface' (the durations of ease.js) or a number of ms (a pace of the piece's own), curve a CSS easing (default: arrive), delay in ms. */
/** @type {(kind: 'flip' | 'small' | 'surface' | number, curve?: string, delay?: number) => Extract<import('./types.d.ts').Node, { k: 'ease' }>} */
export const ease = (kind, curve, delay = 0) => ({ k: 'ease', kind, curve, delay });
/** k times the piece's own font size, as CSS letter-spacing: 0.02em says (own(0.02)); em() is the chart host's size instead. */
export const own = (/** @type {number} */ k) => ({ k: /** @type {const} */ ('own'), n: k });
