// @ts-check

// The one pressure monitor (Mohammad, 13 Nov 2026: "why do we have multiple monitors with multiple ways to measure. standardize"; "this specifically",
// the HVPG catheter tracing). Every measurement in the app draws on this monitor, the same way: the HVPG procedure pane (Measure › HVPG), the HVPG
// talk's catheter tracing card and the measurement card of a procedure slide (the HVPG, the EUS-PPG, the PPG by IR and the PPG through a TIPS). A
// dark bedside screen, both themes: the header names what the tip reads and gives ONE big number, the live reading; under it the trace, swept as the
// procedure's clock runs, with its beat and breath, a marker dropping onto the trace where each reading is taken, each reading's level (a faded dashed line from the end of its trace to the right axis) and name at the
// right once taken, a very faint dashed curve between two readings taken apart in time, and the gradient as a bracket between the two with its pill in its cut-off colour.
//
// What differs between measurements is only their script (the procedure's clock, what the tip reads when, its colours and words): a script is
// { heads, win: [t0, t1], lv(t, v), damp(t), segs, status(t, v, st, out), drops, levels, result, ticks, target?, notes, ymax(v) }, every time
// on the script's own clock (ms). The trace is recorded, never worked out again (trace-tape.js: Mohammad, 17 Nov 2026, "what's already been traced is
// actually changing"): each sample is written once as the clock passes it, the level lv with the patient's beat and breath on it (hvpg-clock.js
// traceWave, the pulse softened by damp), and every frame draws the samples as they were written. The HVPG catheter's script is hvpg-proc.js's; the procedure scripts are tool-reading.js's.
// Drawn by the GPU through trace-gl.js's flat context (fitPen), every word, line and fill; with no GPU, on the canvas as before.

/** @import { IrScript, IrValues, MonState, MonStatus, MonCtx, MonPen, IrResult } from '../ir-types.d.ts' */
import { fmt, clamp, cssVar, onPaperNow } from '../ir-shims.js';
import { FONT } from '../ir-shims.js';
import { ease, k01 } from '../../kit/hvpg-clock.js';
import { fitPen } from '../ir-shims.js';
import { traceRoom, TRACE_MIN } from '../../kit/trace-room.js';
import { dropK, inkSeg } from './trace-callouts.js';
import { createTape, tapeAdvance, tapeClear, tapeAt, tapeIndex, tapeT } from '../../kit/trace-tape.js';
/** @import { Tape } from '../../kit/trace-types.d.ts' */

// The monitor's colours, dark in both themes (theme-tokens.js --mon-*; a reading's are the dark looks' trace colours, theme-tokens.js DARK_TRACE).
export const MON_TOKENS = { bg: '--mon-bg', grid: '--mon-grid', line: '--mon-line', text: '--mon-text', bright: '--mon-bright',
  free: '--mon-free', wedge: '--mon-wedge', pv: '--mon-pv', ivc: '--mon-ivc', ok: '--mon-ok', caution: '--mon-caution', danger: '--mon-alarm' };
const COLOURS = Object.defineProperties({}, Object.fromEntries(Object.entries(MON_TOKENS).map(([k, n]) => [k, { get: () => cssVar(n) }])));
export const C = /** @type {{ [K in keyof typeof MON_TOKENS]: string }} */ (COLOURS);
// The HVPG catheter's words on the monitor: its header, longest form first, and its notes before the tip is in, while it waits for the hepatic vein and while it
// probes a thrombosed ostium. One table for Measure › HVPG (hvpg-proc.js) and the procedure slide's card (tool-reading.js): unification audit, finding 1.
export const HVPG_TEXT = {
  heads: ['CATHETER TIP PRESSURE · RIGHT HEPATIC VEIN · mmHg', 'CATHETER TIP PRESSURE · mmHg', 'CATHETER TIP · mmHg'],
  notes: {
    idle: ['The tracing starts once the tip is in the hepatic vein.', 'Starts once the tip is in the hepatic vein.', 'Starts in the hepatic vein.'],
    wait: ['Waiting for the hepatic vein.'],
    probe: ['Probing the ostium: the vein cannot be cannulated.', 'The vein cannot be cannulated.'],
  },
};
/** A gradient card's title, one rule for every card this monitor draws (unification audit, finding 1): the HVPG's reads "HVPG, catheter tracing", every other
 *  measurement "Pressure tracing". id: the script's id (tool-reading.js SCRIPT_IDS: 'hvpg', 'eus', 'ppg', 'tips'); the HVPG catheter's card (tool-hvpg.js) is 'hvpg'. */
export const monitorTitle = (/** @type {string | undefined} */ id) => (id === 'hvpg' ? 'HVPG, catheter tracing' : 'Pressure tracing');
/** A rating's colour key (pressure-cuts.js hvpgSev / ppgSev: ok, caution, danger). */
export const SEV_C = /** @type {const} */ ({ ok: 'ok', caution: 'caution', danger: 'danger' });

// A number's text, rebuilt only when the number is not the one it was built from (a cell is { v, s }).
export const cell = () => ({ v: /** @type {number | undefined} */ (undefined), s: '' });
export function fm1(/** @type {{ v: number | undefined, s: string }} */ c, /** @type {number} */ v) {
  if (!Object.is(c.v, v)) { c.v = v; c.s = fmt(v, 1); }   // alloc-rare: only when the number differs from the one its text was built from
  return c.s;
}
/** The first of the lines whose width fits, else the last (the shortest form). */
export function fitLine(/** @type {MonCtx} */ ctx, /** @type {string[]} */ list, /** @type {number} */ room) {
  let q = list[0];
  for (let i = 0; i < list.length; i++) { q = list[i]; if (i === list.length - 1 || ctx.measureText(q).width <= room) break; }
  return q;
}
const tickText = /** @type {string[]} */ ([]);   // (an axis number's text, by the number: made the first time it is drawn)
const tick = (/** @type {number} */ p) => tickText[p] ?? (tickText[p] = String(p));   // alloc-rare: only the first time that number is drawn
export function rrect(/** @type {MonCtx} */ ctx, /** @type {number} */ x, /** @type {number} */ y,
  /** @type {number} */ w, /** @type {number} */ h2, /** @type {number} */ r) {
  // (The same rounded outline as the arcs below, as one rounded box: the GPU draws it with a smooth edge.)
  if (ctx.onGPU === true && ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h2, r); return; }
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h2, r); ctx.arcTo(x + w, y + h2, x, y + h2, r);
  ctx.arcTo(x, y + h2, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// What monitorNote keeps for each note it has drawn: its words wrapped for one width and font, so a frame measures once and wraps never.
const noteWrap = /** @type {Map<string, { maxW: number, probe: number, tw: number, lines: string[] }>} */ (new Map());   // text → { maxW, probe, tw, lines }
const NOTE_BOX = { x: 0, y: 0, w: 0, h: 0, lines: /** @type {string[] | null} */ (null) };
let FS = 13;   // the monitor's word size this frame (traceRoom's fs: 13 on a small monitor, up to 17 on a wide one)
let PW = 0, PX = 9;   // the width of the widest reading tag at the right axis this frame, and its side padding (monOn sets them)
/** A note on the monitor, centred between x0 and x1 about cy, wrapped at word breaks to that width (the current font, 16 px
 *  lines), on a patch of the monitor's own background 8 px wider and 4 px taller than the words each side. Returns its box (a kept
 *  object, valid until the next note). The wrap is redone only when the width, or the width the font gives the whole text, changes. */
export function monitorNote(/** @type {MonCtx} */ ctx, /** @type {string} */ text, /** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ cy) {
  const pad = 8, padY = 4, lh = FS + 4, maxW = Math.max(40, x1 - x0 - 2 * pad);
  let e = noteWrap.get(text);
  if (!e) noteWrap.set(text, e = { maxW: -1, probe: -1, tw: 0, lines: [] });   // alloc-rare: only the first time this note's words are drawn
  const probe = ctx.measureText(text).width;
  if (e.maxW !== maxW || e.probe !== probe) {
    e.maxW = maxW; e.probe = probe;
    const measure = (/** @type {string} */ q) => ctx.measureText(q).width;   // alloc-rare: only when the note's width or font changed (the wrap is kept in e)
    const lines = wrapWords(text, maxW, measure, e.lines);
    let widest = -Infinity;
    for (let i = 0; i < lines.length; i++) widest = Math.max(widest, measure(lines[i]));
    e.tw = Math.min(maxW, widest);
  }
  const lines = e.lines;
  const tw = e.tw;
  const bw = tw + 2 * pad, bh = lines.length * lh + 2 * padY, bx = (x0 + x1) / 2 - bw / 2, by = cy - bh / 2;
  ctx.fillStyle = C.bg; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = C.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], (x0 + x1) / 2, by + padY + lh * (i + 0.5));
  ctx.textBaseline = 'alphabetic';
  NOTE_BOX.x = bx; NOTE_BOX.y = by; NOTE_BOX.w = bw; NOTE_BOX.h = bh; NOTE_BOX.lines = lines;
  return NOTE_BOX;
}
/** Words into lines no wider than maxW (measure: a line's width); a single word longer than that keeps a line to itself.
 *  out: the list to fill (emptied first) and return; without one, a new list. */
export function wrapWords(/** @type {string} */ text, /** @type {number} */ maxW, /** @type {(line: string) => number} */ measure,
  out = /** @type {string[]} */ ([])) {   // alloc-rare: the default list only for a caller with none; monitorNote hands its own
  out.length = 0;
  let cur = '';
  // alloc-rare: wrapping runs only when monitorNote sees a new text, width or font (its wrap is kept)
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = cur ? cur + ' ' + word : word;   // alloc-rare: the same, a changed note
    if (cur && measure(next) > maxW) { out.push(cur); cur = word; } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}

const TAPES = new WeakMap();   // (each monitor canvas's recorded trace: trace-tape.js)
let TP = /** @type {Tape} */ (/** @type {unknown} */ (null));   // (the tape of the monitor being drawn)
// The axes of the frame being drawn (set by monOn; the draw is synchronous and does not call itself).
let axTop = 0, axBot = 0, axMax = 15, axL = 0, axR = 0, axT0 = 0, axT1 = 1;
const Y = (/** @type {number} */ p) => axBot - (clamp(p, 0, axMax) / axMax) * (axBot - axTop);
const X = (/** @type {number} */ tt) => axL + k01(tt, axT0, axT1) * (axR - axL);
const ST = /** @type {MonStatus} */ ({ label: '', num: '', col: 'text' });   // (what a script's status writes: kept, written in place)
const PREV = /** @type {MonStatus} */ ({ label: '', num: '', col: 'text' });   // (what the status read just before the result arrived, while that fades out)
const RESULT_FADE_MS = 450;   // (the result tag's own fade: the headline eases into the result over the same time)

/** Draw script S's monitor on canvas cv (g: the GPU drawer, trace-gl.js, or null). st: { ph: 'idle' (no tip yet: its note), 'enter' (on its way:
 *  its note), 'abort' (the vein will not take it), 'run' (the trace); t: ms on the script's clock; v: the readings the script reads; running: the
 *  procedure still sweeping; wave: the model's beat and breath the recorded trace follows (hvpg-clock.js syncWave), null: the script's own clock's; blocked, probing }. */
export function drawMonitor(/** @type {object} */ cv, /** @type {MonPen | null} */ g, /** @type {IrScript} */ S, /** @type {MonState} */ st) {
  // (The tape is written whether or not the monitor has room to draw it: a trace recorded while its card was too small is there when it grows.)
  let tp = TAPES.get(cv);
  if (!tp) TAPES.set(cv, tp = createTape());   // alloc-rare: once per monitor canvas
  if (st.ph === 'run' && !st.v?.unavailable) tapeAdvance(tp, S, Math.min(st.t, S.win[1]), /** @type {IrValues} */ (st.v), st.wave); else tapeClear(tp);
  TP = tp;
  const p = /** @type {MonPen} */ (fitPen(cv, g));
  try { monOn(p, S, /** @type {MonState & { v: IrValues }} */ (st)); } finally { p.ctx.end?.(); }
}

function monOn(/** @type {MonPen} */ { ctx, w, h: hh }, /** @type {IrScript} */ S, /** @type {MonState & { v: IrValues }} */ st) {
  if (w < 80 || hh < 60) return;
  const { ph, t, v } = st;
  ctx.clearRect(0, 0, w, hh);
  rrect(ctx, 0, 0, w, hh, 12); ctx.fillStyle = C.bg; ctx.fill();
  const x = 12, y = 10, W = w - 24, H = hh - 18, AX = monitorAxisX(ctx, w);   // (AX: the y axis, where the header's words start too: Mohammad's pick, 4 Dec 2026)
  const narrow = W < 300, tags = W >= 200;   // (narrow: the words give way; tags: room for each reading's tag at the right end of its line)
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  // (Every word on the monitor at 13 px or more; the header takes the longest form that clears the big reading. Mohammad, 13 Nov 2026: "the fonts are way too small for the size of the monitor".)
  const { big, fs, k: HK } = traceRoom(W, H, 10); FS = fs;
  if (v?.unavailable && S.unavailable) {
    ctx.font = FONT(600, FS);
    monitorNote(ctx, S.unavailable, 0, w, hh / 2);
    return;
  }
  // (The header keeps the width it had before its words moved to the axis: it stands above the big number, never beside it, so it may run as far past the number's left as it did; it still ends
  // well inside the monitor, as AX - x is under the number's width.)
  ctx.font = FONT(700, big); const room = W - ctx.measureText('88.8').width - 12;
  if (ph === 'abort') {
    ctx.fillStyle = C.text; ctx.font = FONT(600, FS);
    ctx.fillText(fitLine(ctx, S.heads, room), AX, y + 15 * HK);
    const [title, line, sub] = /** @type {string[]} */ (S.abort);
    ctx.font = FONT(600, FS); ctx.fillStyle = C.danger; ctx.fillText('Aborted', AX, y + 34 * HK);
    ctx.textAlign = 'center'; ctx.font = FONT(600, FS); ctx.fillText(narrow ? title : line, w / 2, hh / 2 + 8);
    ctx.fillStyle = C.text; ctx.font = FONT(500, FS); ctx.fillText(sub, w / 2, hh / 2 + 28);
    return;
  }
  ST.label = ''; ST.num = ''; ST.col = 'text';
  if (ph === 'idle') ST.label = 'Ready';
  else if (ph === 'enter') ST.label = S.enterWord || 'Catheter advancing';
  else S.status(t, v, st, ST);
  // (The result never snaps in: for RESULT_FADE_MS after the script's result time the reading that stood before it fades out as the result fades in, the header words gliding with it.)
  const rs = S.result, fadeK = ph === 'run' && rs && t >= rs.at && t < rs.at + RESULT_FADE_MS ? ease(k01(t, rs.at, rs.at + RESULT_FADE_MS)) : 1;
  PREV.label = ''; PREV.num = ''; PREV.col = 'text';
  if (fadeK < 1) S.status(/** @type {IrResult} */ (rs).at - 1, v, st, PREV);
  const fading = fadeK < 1 && (PREV.label !== ST.label || PREV.num !== ST.num);
  // (The two words never stand on each other, nor on the axis words beside them (Mohammad, 4 Dec 2026, the EUS-PPG slide: "EUS-PPG" over "NEEDLE PRESSURE"): the word that was
  // fades out over the first half, the word that is fades in over the second, and the axis words glide while the wider of the two is out of their way, in the first half when the
  // new word is wider, in the second when it is narrower. The number keeps its crossfade over the whole time.)
  const raw = fading ? k01(t, /** @type {IrResult} */ (rs).at,
    /** @type {IrResult} */ (rs).at + RESULT_FADE_MS) : 1, kOut = ease(k01(raw, 0, 0.5)), kIn = ease(k01(raw, 0.5, 1));
  const col = C[ST.col] || C.text;
  // (The words for the axis on the same row as what the tip reads when they fit, else under it; drawn in the order the card has always had: axis words, what the tip reads, the number.)
  ctx.font = FONT(700, FS + 2);
  const lwNow = ST.label ? ctx.measureText(ST.label).width + 14 : 0, lwWas = fading && PREV.label ? ctx.measureText(PREV.label).width + 14 : 0;
  const lw = fading ? lwWas + (lwNow - lwWas) * (lwNow >= lwWas ? kOut : kIn) : lwNow, room1 = room - lw;
  ctx.font = FONT(600, FS); ctx.fillStyle = C.text;
  const head1 = fitLine(ctx, S.heads, room1), sameRow = ctx.measureText(head1).width <= room1;
  if (sameRow) ctx.fillText(head1, AX + lw, y + 15 * HK);
  else ctx.fillText(fitLine(ctx, S.heads, room), AX, y + 34 * HK);
  if (fading) {
    const colWas = C[PREV.col] || C.text;
    ctx.globalAlpha = 1 - kOut;
    ctx.font = FONT(700, FS + 2); ctx.fillStyle = PREV.col === 'text' ? C.bright : colWas; if (kOut < 1) ctx.fillText(PREV.label, AX, y + 15 * HK);
    ctx.globalAlpha = 1 - fadeK;
    if (PREV.num) { ctx.font = FONT(700, big); ctx.fillStyle = PREV.col === 'text' ? C.bright : colWas; ctx.textAlign = 'right'; ctx.fillText(PREV.num, x + W, y + 14 + big); ctx.textAlign = 'left'; }
    ctx.globalAlpha = kIn;
  }
  ctx.font = FONT(700, FS + 2); ctx.fillStyle = ST.col === 'text' ? C.bright : col; if (!fading || kIn > 0) ctx.fillText(ST.label, AX, y + 15 * HK);
  if (fading) ctx.globalAlpha = fadeK;
  // (A reading stands once in a card, rec 76, 1 Dec 2026: the gradient's tag stands on the trace, nearest the picture, so the header gives its number to that tag and keeps the word.)
  const gTag = rs && t >= rs.show && Number.isFinite(v[rs.lo]) && Number.isFinite(v[rs.hi]) && Number.isFinite(v[rs.key]) ? fmt(v[rs.key], 1) : null;
  if (ST.num && ST.num !== gTag) { ctx.font = FONT(700, big); ctx.fillStyle = ST.col === 'text' ? C.bright : col; ctx.textAlign = 'right'; ctx.fillText(ST.num, x + W, y + 14 + big); ctx.textAlign = 'left'; }
  ctx.globalAlpha = 1;
  // (The trace takes the monitor's whole width, its axis numbers inside it and each reading's tag at the right end of its dashed line: Mohammad, 13 Nov 2026, option C.)
  const { top, bot } = traceRoom(W, H, y), L = x, R = x + W;
  // (A script's closing words, in the corner of the plot where its tags stand: a wedge that is not isolated reports no HVPG, and says so there once the tracing has failed to hold.)
  if (S.foot && ph === 'run' && t >= S.foot[0] && bot - top >= TRACE_MIN) {
    ctx.globalAlpha = ease(k01(t, S.foot[0], S.foot[0] + RESULT_FADE_MS)); ctx.font = FONT(700, FS); ctx.fillStyle = C.danger; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(S.foot[1], x + W, top + FS + 2); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  // (on paper the monitor is a figure, never a screen waiting on a catheter: before the tip is in it says where
  // the tracing starts, not "Waiting for the portal vein.")
  const note = st.probing ? S.notes.probe : ph === 'idle' || st.paper ? S.notes.idle : S.notes.wait;
  if (bot - top < TRACE_MIN) {
    // (Too short for the tracing, a phone held sideways: its note alone, in the longest form that fits, so the box is never
    // blank under "Ready". Sweep batch 03, shot 03.)
    if (ph !== 'idle' && ph !== 'enter') return;
    ctx.font = FONT(500, FS);
    const ty = Math.min(hh - 12, Math.max(y + 54, (y + 40 + hh) / 2));
    monitorNote(ctx, fitLine(ctx, note, W - 16), x + 8, x + W - 8, ty - 4);
    return;
  }
  const ymax = S.ymax(v);
  // (Room kept at the right of the sweep's end for the last level's dashes: a trace that runs to the window's end would leave none, and its level line would vanish.)
  const L0 = S.levels[0], L1 = S.levels[1];
  ctx.font = FONT(700, FS); PX = Math.round(FS * 0.7);
  PW = !tags ? 0 : Math.ceil(Math.max(L0 ? ctx.measureText(L0[3]).width : 0, L1 ? ctx.measureText(L1[3]).width : 0) + FS * 0.4 + ctx.measureText('88.8').width + 2 * PX);
  // (The tags stand over the right end of their lines, so the sweep ends left of them: 26 px clear for the difference's bracket.)
  // (The y axis: one edge, 4 px past the widest axis number's ink, where every gridline begins and the time runs from, so the trace, its levels, the target and every mark
  // stand right of it and never run through the numbers (Mohammad, 4 Dec 2026: "those monitor data card text and graphs should respect its left y axis").)
  ctx.font = FONT(500, FS);
  const reserve = !tags ? Math.min(STUB_PX + 6, 0.25 * (R - AX)) : Math.min(PW + 26, 0.34 * (R - AX)), tEnd = S.win[1];
  // (the sweep starts SWEEP_AIR right of the axis: the head's dot, 2.6 px round, never crosses it)
  axTop = top; axBot = bot; axMax = ymax; axL = AX + SWEEP_AIR; axR = R; axT0 = S.win[0]; axT1 = tEnd + (tEnd - S.win[0]) * reserve / Math.max(1, R - axL - reserve);
  ctx.lineWidth = 1; ctx.fillStyle = C.text; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  for (let p = 0; p <= ymax; p += 5) {
    // (A number stands centred on its line and the line begins at the axis, after the numbers, so 20 reads as 20: it stood above its line, between two. Owner W19, 27 Nov.)
    const yy = Math.round(Y(p)), said = p % 10 === 0 || ymax <= 20;
    ctx.fillStyle = p ? C.grid : C.line; ctx.fillRect(AX, yy, R - AX, 1);   // (boxes, not stroked lines: see inkSeg)
    if (said) { ctx.fillStyle = C.text; ctx.textBaseline = 'middle'; ctx.fillText(tick(p), L + 3, yy + 0.5); ctx.textBaseline = 'alphabetic'; }
  }
  ctx.textBaseline = 'middle';
  if (ph === 'idle' || ph === 'enter') {
    // (Wrapped inside the grid, 8 px clear of the axis numbers and the monitor's right edge, on a solid patch of the monitor
    // so no gridline runs through it: sweep 2 review items 14 and 15.)
    ctx.font = FONT(500, FS);
    // (Its left edge is 8 px right of the widest axis number's ink, not of the axis: the numbers stand at L + 3 and a "10" is 16 px wide, so the words once started under it, F48.)
    monitorNote(ctx, note[0], L + 3 + Math.ceil(ctx.measureText(tick(ymax)).width) + 8, Math.min(R, x + W) - 8, (top + bot) / 2);
    return;
  }
  // A target the gradient is read against (after a TIPS: <12 mmHg), a dashed line under the trace.
  if (S.target) {
    const ty = Math.round(Y(S.target)), dash = 6, gap = 5;
    ctx.fillStyle = C.caution; ctx.globalAlpha = 0.7;
    for (let xx = AX; xx < R; xx += dash + gap) ctx.fillRect(xx, ty, Math.min(dash, R - xx), 1);
    ctx.globalAlpha = 1;
    if (!narrow) { ctx.font = FONT(600, FS); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = C.caution; ctx.fillText(/** @type {string} */ (S.targetWord), L + Math.round(FS * 2.6), ty - 4); }   // (at the left, past the axis numbers: the right end is the readings' tags)
  }
  // The trace, swept up to now, each stretch in the colour of what the tip reads there.
  const tNow = Math.min(t, tEnd);
  for (let i = 0; i < S.segs.length; i++) { const sg = S.segs[i]; seg(ctx, sg[0], sg[1], C[sg[2]], tNow); }
  if (t < tEnd && t > axT0 && TP.n > 0) { const p = /** @type {Float32Array} */ (TP.p)[TP.n - 1]; if (Number.isFinite(p)) {
    ctx.fillStyle = C.bright; ctx.beginPath(); ctx.arc(X(tapeT(TP, TP.n - 1)), Y(p), 2.6, 0, Math.PI * 2); ctx.fill(); } }
  // (Each level's name and number in a tag at the right end of its line; two tags kept apart so they never touch.)
  const on0 = !!L0 && t >= L0[0], on1 = !!L1 && t >= L1[0];
  if (on0 || on1) {
    const a = on0 ? v[L0[1]] : NaN, b = on1 ? v[L1[1]] : NaN;
    const both = on0 && on1, lo = both ? (a <= b ? 0 : 1) : on0 ? 0 : 1;   // (the lower level's label goes below, the upper's above)
    const yA = Y(a), yB = Y(b), SEP = Math.max(28 * HK, FS * 2), sep = both ? Math.max(0, SEP - Math.abs(yA - yB)) / 2 : 0;
    const yLo = Math.min((lo === 0 ? yA : yB) + sep, hh - 16), yHi = Math.min((lo === 0 ? yB : yA) - sep, yLo - SEP);
    // (Each level's line is faded and dashed, from the end of its own trace to the right axis where its label stands, not a solid rule across the whole screen: Mohammad, 13 Nov 2026.)
    const sa = on0 ? stubAt(S, L0, tNow) : 0, sb = on1 ? stubAt(S, L1, tNow) : 0;
    if (on0 && on1) joinLevels(ctx, S, L0, L1, tNow);
    if (on0) level(ctx, a, C[L0[2]], L0[3], both ? (lo === 0 ? yLo : yHi) : Math.min(yA, hh - 16), !tags, R, cLv0, sa);
    if (on1) level(ctx, b, C[L1[2]], L1[3], both ? (lo === 1 ? yLo : yHi) : Math.min(yB, hh - 16), !tags, R, cLv1, sb);
  }
  const res = S.result;
  if (res && t >= res.show) {
    const lo = v[res.lo], hi = v[res.hi], g = v[res.key];
    if (Number.isFinite(lo) && Number.isFinite(hi) && Number.isFinite(g)) {
      const a = ease(k01(t, res.at - 400, res.at + 200)), xa = !tags ? R - 0.1 * (R - L) : R - PW - 14, y1 = Y(lo), y2 = Y(lo + (hi - lo) * a), col2 = C[SEV_C[res.sev(g)]];
      ctx.strokeStyle = col2; ctx.fillStyle = col2; ctx.lineWidth = 1.6;
      ctx.fillRect(xa - 0.8, Math.min(y1, y2), 1.6, Math.abs(y2 - y1));
      if (Math.abs(y1 - y2) > 10) { const d = hi >= lo ? 1 : -1; arrowHead(ctx, xa, y1, d); arrowHead(ctx, xa, y2, -d); }
      if (a > 0.6) {
        ctx.save(); ctx.globalAlpha = ease(k01(t, res.at, res.at + 450));
        if (!Object.is(cRes.v, g) || cRes.w !== res.word) { cRes.v = g; cRes.w = res.word; cRes.s = `${res.word} ${fmt(g, 1)}`; }   // alloc-rare: only when the gradient differs from the one this text was built from
        const txt = cRes.s; ctx.font = FONT(700, FS);
        const tw = ctx.measureText(txt).width + 12, lx = xa - tw - 6, ly = (y1 + y2) / 2;
        ctx.fillStyle = C.bg; rrect(ctx, lx, ly - FS * 0.75, tw, FS * 1.5, FS * 0.75); ctx.fill(); ctx.strokeStyle = col2; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = col2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, lx + 6, ly + 0.5);
        ctx.restore();
      }
    }
  }
  // (A marker drops onto the trace where each reading is taken, at the moment the figure's callout prints it: they stand on the trace itself, so they move with it.)
  for (let i = 0; i < S.drops.length; i++) {
    const [at, , key, ck] = S.drops[i];
    if (t < at || !Number.isFinite(v[key])) continue;
    const p = tapeAt(TP, at);
    if (!Number.isFinite(p)) continue;
    const yp = Y(p), k = dropK(t - at);
    // (A dot only: each reading's name and number stand in its tag at the right end of its line, so the trace is not lettered twice.)
    ctx.globalAlpha = k; ctx.fillStyle = C[ck]; ctx.beginPath(); ctx.arc(X(at), yp, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = C.bg; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // (A step's tick and its words come with the step, not before: the balloon's "balloon up", Mohammad, 12 Nov 2026.)
  let nTaken = 0;
  for (let i = 0; i < S.ticks.length; i++) {
    const [at, word] = S.ticks[i];
    if (t < at) continue;
    // (on paper the needle's two stations are named on the tracing's own levels, PV and HV, so the stage direction under the axis is left off, audit 14 Dec)
    if (S.id === 'eus' && onPaperNow()) continue;
    ctx.fillStyle = C.text; ctx.font = FONT(500, FS); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(word, X(at), bot + FS + 3);
    ctx.fillStyle = C.line; ctx.fillRect(X(at) - 0.5, bot, 1, 4);
    const half = ctx.measureText(word).width / 2 + 6;
    if (nTaken < TAKEN.length) { TAKEN[nTaken++] = X(at) - half; TAKEN[nTaken++] = X(at) + half; }
  }
  // The time axis (a script with secs: true): a mark every two seconds from the start of the window, a number where it clears a step's words and the previous number.
  if (S.secs) {
    ctx.font = FONT(500, FS); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    let lastRight = -Infinity;
    // (a narrow plot, a printed page's: the marks stay every two seconds, a number only at every fourth, so no two numbers stand a word's width apart)
    const every = R - AX < 420 ? 4 : 2;
    // (The run is a shortened view: a stable wedge is held about 45 to 60 s at the bedside, this tracing about 2.4 s, so the axis says so at its right end, in the longest form the
    // free room takes, and the numbers keep clear of it. Mohammad, 16 Dec 2026.)
    const gap = axR - 4;
    let lo = -Infinity; for (let k = 1; k < nTaken; k += 2) lo = Math.max(lo, TAKEN[k]);
    for (const note of SHORT_AXIS) {
      const w = ctx.measureText(note).width;
      if (gap - w >= Math.max(AX, lo + 6)) {
        ctx.fillStyle = C.text; ctx.textAlign = 'right'; ctx.fillText(note, gap, bot + FS + 3); ctx.textAlign = 'center';
        if (nTaken < TAKEN.length) { TAKEN[nTaken++] = gap - w - 6; TAKEN[nTaken++] = gap + 2; }
        break;
      }
    }
    for (let sec = 0; axT0 + sec * 1000 <= tNow; sec += 2) {
      const xs = X(axT0 + sec * 1000), word = `${sec} s`, hw = ctx.measureText(word).width / 2 + 4;
      ctx.fillStyle = C.line; ctx.fillRect(Math.round(xs) - 0.5, bot, 1, 4);
      let free = sec % every === 0 && xs - hw > lastRight;
      for (let k = 0; k < nTaken && free; k += 2) if (xs + hw > TAKEN[k] && xs - hw < TAKEN[k + 1]) free = false;
      if (free && xs - hw >= AX && xs + hw <= R) { ctx.fillStyle = C.text; ctx.fillText(word, xs, bot + FS + 3); lastRight = xs + hw; }
    }
  }
}
/** The monitor's y axis for a monitor w px wide: x of the edge every gridline begins at and the header's words start at, 4 px past the widest two-figure axis number's ink at the
 *  monitor's word size (the numbers stand at 15 px). Not the numbers of this frame's scale: the edge stays put as the scale changes, and the card's own header (Monitor.tsx) stands on it.
 *  ctx: any context that measures (it leaves the font set to the axis numbers'). */
export function monitorAxisX(/** @type {MonCtx} */ ctx, /** @type {number} */ w) {
  const fs = traceRoom(w - 24, 100, 10).fs;
  ctx.font = FONT(500, fs);
  let wide = 0;
  for (let i = 0; i < AXIS_WIDEST.length; i++) wide = Math.max(wide, Math.ceil(ctx.measureText(AXIS_WIDEST[i]).width));
  return 12 + 3 + wide + 4;
}
const AXIS_WIDEST = ['10', '15', '20', '25', '30', '35', '40', '45', '50'];
const SWEEP_AIR = 3;
/** The words the time axis carries to say its run is not at real speed, longest first (the HVPG tracing: hvpg-script.js, secs). */
export const SHORT_AXIS = ['time shortened', 'shortened'];
const TAKEN = new Float64Array(16);   // (the x-extents of the step words drawn on the time axis this frame: [from, to] pairs)
const cLv0 = cell(), cLv1 = cell(), cRes = { v: /** @type {number | undefined} */ (undefined), w: '', s: '' };

// The trace from a to b (ms on the script's clock), as recorded (the tape: trace-tape.js), as far as tNow; a stretch where the script reads nothing
// (NaN: the needle out, another way in) is left blank. (Drawn with the axes monOn set: Y, X.) Where the samples are closer than half a pixel they are
// taken in fixed runs counted from the tape's start, each drawn as its lowest and highest point in the order they came, so no beat's peak is lost
// and the same samples always make the same line.
const TRACE_W = 1.6;
function seg(/** @type {MonCtx} */ ctx, /** @type {number} */ a, /** @type {number} */ b, /** @type {string} */ colr, /** @type {number} */ tNow) {
  if (tNow <= a || TP.n === 0) return;
  const tp = TP, k0 = Math.max(0, Math.floor((a - tp.t0) / tp.dt + 1e-9)), kEnd = Math.min(tp.n - 1, Math.floor((Math.min(b, tNow) - tp.t0) / tp.dt + 1e-9));
  if (kEnd < k0) return;
  const pxPer = ((axR - axL) * tp.dt) / Math.max(1, axT1 - axT0), run = Math.max(1, Math.floor(0.5 / Math.max(1e-6, pxPer)));
  // (Laid as small round boxes along the trace, not one stroked line: a stroke is drawn through the GPU's coverage target and the tracing came
  // up with no line on a phone while its dot, words and axes drew. A box draws wherever the dot does.)
  ctx.fillStyle = colr; ctx.beginPath();
  PEN.ctx = ctx; PEN.have = false;
  if (run === 1) { for (let k = k0; k <= kEnd; k++) put(k); }
  else {
    for (let r0 = Math.floor(k0 / run) * run; r0 <= kEnd; r0 += run) {
      const a0 = Math.max(k0, r0), a1 = Math.min(kEnd, r0 + run - 1);
      let lo = -1, hi = -1, gap = false;
      for (let k = a0; k <= a1; k++) {
        const p = /** @type {Float32Array} */ (tp.p)[k];
        if (!Number.isFinite(p)) { gap = true; continue; }
        if (lo < 0 || p < /** @type {Float32Array} */ (tp.p)[lo]) lo = k;
        if (hi < 0 || p > /** @type {Float32Array} */ (tp.p)[hi]) hi = k;
      }
      if (gap) PEN.have = false;
      if (lo < 0) continue;
      if (lo === hi) put(lo); else if (lo < hi) { put(lo); put(hi); } else { put(hi); put(lo); }
    }
    put(kEnd);   // (the trace ends exactly at its last sample)
  }
  ctx.fill();
  PEN.ctx = null;
}
const PEN = { ctx: /** @type {MonCtx | null} */ (null), x: 0, y: 0, have: false };   // (where seg's line has got to: kept, written in place)
/** One recorded sample k onto seg's line (a blank one breaks it). */
function put(/** @type {number} */ k) {
  const p = /** @type {Float32Array} */ (TP.p)[k];
  if (!Number.isFinite(p)) { PEN.have = false; return; }
  const X1 = X(tapeT(TP, k)), Y1 = Y(p);
  if (PEN.have) inkSeg(/** @type {MonCtx} */ (PEN.ctx), PEN.x, PEN.y, X1, Y1, TRACE_W);
  else inkSeg(/** @type {MonCtx} */ (PEN.ctx), X1, Y1, X1, Y1, TRACE_W);
  PEN.x = X1; PEN.y = Y1; PEN.have = true;
}
// A level: its dashed, faded line from the end of its trace to the right axis and, when there is room, its name and number at the right (c: the number's text cell; x0: where the dashes start).
const STUB_PX = 40, DASH = 5, DASH_GAP = 4;   // (STUB_PX: the room kept after a trace's end and the first level's share of the gap; the dashes)
function level(/** @type {MonCtx} */ ctx, /** @type {number} */ p, /** @type {string} */ colr, /** @type {string} */ txt, /** @type {number} */ ly,
  /** @type {boolean} */ narrow, /** @type {number} */ R, /** @type {{ v: number | undefined, s: string }} */ c, /** @type {number} */ x0) {
  const x1 = R, dy = Math.round(Y(p));   // (to the right axis, where its name stands: Mohammad, 13 Nov 2026)
  if (x1 - x0 > 3) {
    ctx.save(); ctx.fillStyle = colr; ctx.globalAlpha = 0.5;
    // (The dashes keep their places counted back from the right axis, not from x0: x0 follows the sweep's head while its trace runs, and dashes counted from it would march along
    // with the head. Fixed, they are only uncovered as the head passes. Boxes, not a stroked dash: see seg.)
    const P = DASH + DASH_GAP;
    for (let xx = x1 - Math.ceil((x1 - x0) / P) * P - DASH_GAP; xx < x1; xx += P) { const a = Math.max(xx, x0), b = Math.min(xx + DASH, x1); if (b > a) ctx.fillRect(a, dy, b - a, 1); }
    ctx.restore();
  }
  if (!narrow) {
    // (The reading's tag: its name and number on the monitor's ground, tinted in its colour, ending at the right axis.)
    ctx.font = FONT(700, FS); const nm = ctx.measureText(txt).width, num = fm1(c, p), tw = nm + FS * 0.4 + ctx.measureText(num).width;
    const bw = Math.round(tw + 2 * PX), bh = Math.round(FS * 1.7), bx = R - bw, by = ly - bh / 2;
    rrect(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = C.bg; ctx.fill();
    ctx.save(); ctx.globalAlpha = 0.2; rrect(ctx, bx, by, bw, bh, bh / 2); ctx.fillStyle = colr; ctx.fill(); ctx.restore();
    ctx.fillStyle = colr; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, bx + PX, ly + 0.5); ctx.fillText(num, bx + PX + nm + FS * 0.4, ly + 0.5);
    ctx.textBaseline = 'alphabetic';
  }
}
/** The segment (index in S.segs) drawn in a level's colour: the trace that reading was taken on; -1 if none. */
function segOfLevel(/** @type {IrScript} */ S, /** @type {IrScript['levels'][number]} */ lv) {
  for (let i = 0; i < S.segs.length; i++) if (S.segs[i][2] === lv[2]) return i;
  return -1;
}
/** Where a level's dashes start: just past the end of the trace it was read on (the sweep's head while that trace still runs). */
function stubAt(/** @type {IrScript} */ S, /** @type {IrScript['levels'][number]} */ lv, /** @type {number} */ tNow) {
  const i = segOfLevel(S, lv);
  return Math.max(axL, X(Math.min(i < 0 ? lv[0] : S.segs[i][1], tNow))) + 3;
}
/** Two readings taken apart in time (the needle out between them: a gap between their traces): one faint, solid, smooth curve from the last point of the first trace to the
 *  first point of the second, laid down as the sweep crosses the gap. Smoothstep, so it leaves and arrives level, with no corner, and it starts and ends exactly on the
 *  traces' own ends so nothing is left between them (Mohammad, 13 Nov 2026: "the line that bridges the gap is glitched"). A visual aid only. */
function joinLevels(/** @type {MonCtx} */ ctx, /** @type {IrScript} */ S, /** @type {IrScript['levels'][number]} */ L0,
  /** @type {IrScript['levels'][number]} */ L1, /** @type {number} */ tNow) {
  const i = segOfLevel(S, L0), j = segOfLevel(S, L1);
  if (i < 0 || j < 0 || i === j) return;
  const e1 = S.segs[i][1], s2 = S.segs[j][0];
  if (s2 - e1 < 60 || tNow <= e1) return;   // (traces that run on into each other need none)
  // (from the first trace's last recorded sample to the second's first: exactly the traces' own ends)
  const k1 = tapeIndex(TP, e1 - 0.001), k2 = tapeIndex(TP, s2, true);
  if (k1 < 0 || k2 < 0) return;
  const p1 = /** @type {Float32Array} */ (TP.p)[k1], p2 = /** @type {Float32Array} */ (TP.p)[k2];
  if (!Number.isFinite(p1) || !Number.isFinite(p2)) return;
  const xa = X(tapeT(TP, k1)), xb = X(tapeT(TP, k2)), ya = Y(p1), yb = Y(p2), xe = Math.min(X(tNow), xb);
  if (xb - xa < 4 || xe <= xa) return;
  ctx.save(); ctx.fillStyle = C.text; ctx.globalAlpha = 0.45; ctx.beginPath();
  let px = xa, py = ya;
  for (let xx = xa + 1.5; ; xx += 1.5) {
    const xc = Math.min(xx, xe), u = (xc - xa) / (xb - xa), y = ya + (yb - ya) * u * u * (3 - 2 * u);
    inkSeg(ctx, px, py, xc, y, 1.6);
    px = xc; py = y;
    if (xc >= xe) break;
  }
  ctx.fill(); ctx.restore();
}
// One end of the difference's bracket: a small arrowhead at yy, pointing d (1 down the page's way, -1 the other).
function arrowHead(/** @type {MonCtx} */ ctx, /** @type {number} */ xa, /** @type {number} */ yy, /** @type {number} */ d) {
  ctx.beginPath(); ctx.moveTo(xa, yy); ctx.lineTo(xa - 4, yy - 6 * d); ctx.lineTo(xa + 4, yy - 6 * d); ctx.closePath(); ctx.fill();
}
