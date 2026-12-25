// @ts-check

// What the files copied into ir/copied/ import from util.js, charts.js, trace-gl.js and store.js, in this app's terms. Hand-written; the copies name only what is here.
import { fmt as chartFmt } from '../../charts/fmt.ts';
import { TOKENS } from '../../charts/kit/theme-tokens.js';
import { PAPER_INK } from '../../charts/paper-ink.ts';
import { latest } from '../../../engine/store.ts';
import { readFrame } from '../slide/reads.ts';

/** v to d decimals with a true minus (util.js fmt). On paper every reading of the monitor is a pressure or a gradient in mmHg, and prints whole, rounded once from the model's value (his ruling,
 *  14 Dec 2026: "Round gradients whole too"; tokens.ts paperWholeKey): the tags, the gradient's word and the big number. */
export const fmt = (/** @type {number | null | undefined} */ v, d = 1) => chartFmt(v, paper ? 0 : d);
export const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, x));
let paper = false;
/** Runs `draw` with the monitor's tokens read as on paper (synchronous: the notes render the card to markup, and nothing else draws meanwhile). */
export const onPaper = /** @template R @param {() => R} draw */ (draw) => { const was = paper; paper = true; try { return draw(); } finally { paper = was; } };
/** Whether the monitor is being drawn for paper (inside onPaper). */
export const onPaperNow = () => paper;
/** A custom property's value: the bedside monitor's tokens are one look in every theme (theme-tokens.js mon-*), and the monitor reads only those; on paper, their light stand-ins. */
export const cssVar = (/** @type {string} */ name) => { const k = name.replace(/^--/, '');
  return /** @type {Record<string, string>} */ (TOKENS.light)[(paper && PAPER_INK[k]) || k] ?? '#000000'; };
/** A font as the monitor sets it: weight and size (charts.js FONT). ir/ctx-frame.ts reads the two numbers back. */
export const FONT = (w = 500, px = 11) => `${w} ${px}px Inter`;
/** The monitor is drawn on the drawer it is handed (ir/ctx-frame.ts), which stands in for the GPU's flat context: { ctx, w, h }. */
export const fitPen = /** @template G @param {unknown} cv @param {G} g @returns {G} */ (cv, g) => g;
/** The model's newest frame, as the store.get().frame. */
// (the SHOWN pressures, or the slide's own while one is pinned: tests/slide/reads.ts, the one place a measurement is read from)
export const store = { get: () => ({ frame: readFrame(latest.frame) }) };
