// The trial card as a frame: the layout's rectangles, strokes and words, wearing the looks of the 2D chart table (chart-looks/trial.js).
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { look } from '../looks.ts';
import type { Frame, Shape } from '../scene.ts';
import { trialLayout, pressureLayout, trialWords, tallestTrialH, noTrialLayout, NO_TRIAL, TONE } from './model.ts';
import { type RestList, type TrialLayout, type Fit, type Trial, type TrialOpts, type TrialPressure } from './model.ts';

/** The HVPG scale with no trial under it (the Treatment slides' beta-blocker cards). */
export function pressureFrame(p: TrialPressure, c: ChartCtx): Frame {
  const L = pressureLayout(p, Math.max(160, c.w), c.type.sm, measure);
  return frameOf(L, c, `HVPG ${p.to == null ? 'not measured' : `${p.to.toFixed(1)} mmHg`}${p.from == null ? '' : `, from ${p.from.toFixed(1)}`}`);
}
export function trialFrame(t: Trial, fit: Fit | null, c: ChartCtx, opts: TrialOpts = {}): Frame {
  return frameOf(trialLayout(t, Math.max(160, c.w), c.type.sm, measure, fit, opts), c, trialWords(t, fit));
}

/** The trial card at the tallest any of `ids` can need at this width (the widget's Closest trial: it lands once at that height and never grows when another trial is closest). */
export function trialFrameAtTallest(t: Trial, fit: Fit | null, c: ChartCtx, ids: readonly string[], opts: TrialOpts = {}): Frame {
  const W = Math.max(160, c.w);
  return trialFrame(t, fit, c, { ...opts, minH: tallestTrialH(ids, W, c.type.sm, measure, { ...opts, rest: null }) });
}

/** The Closest trial card with no trial near: its words, at the height a trial's card takes there (the card never changes size). */
export function noTrialFrame(c: ChartCtx, ids: readonly string[], opts: TrialOpts = {}, rest: RestList | null = null): Frame {
  const W = Math.max(160, c.w);
  return frameOf(noTrialLayout(W, c.type.sm, measure, tallestTrialH(ids, W, c.type.sm, measure, { ...opts, rest: null }), rest), c, `${NO_TRIAL.head}. ${NO_TRIAL.body}`);
}

function frameOf(L: TrialLayout, c: ChartCtx, label: string): Frame {
  const W = Math.max(160, c.w);
  const H = { host: 'trial' };
  const lk = (key: string, params: Record<string, string> = {}) => look(c, H, key, {}, params);
  const shapes: Shape[] = [];
  for (const r of L.rects) {
    const l = lk(r.look, r.tone ? { tone: r.tone } : {});
    shapes.push({ k: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, r: r.r, fill: l.fill, pen: l.stroke ? { color: l.stroke, w: l.width ?? 1 } : undefined });
  }
  for (const p of L.paths) {
    const l = lk(p.look);
    shapes.push({ k: 'path', pts: p.pts, pen: { color: l.stroke!, w: l.width ?? 1, cap: l.cap, join: l.join } });
  }
  for (const s of L.texts) {
    const l = lk(s.look);
    shapes.push({ k: 'text', x: s.x, y: s.y, s: s.t, size: l.size!, weight: l.weight, color: l.fill!, anchor: s.anchor, ls: l.ls });
  }
  return { w: W, h: L.H, shapes, label };
}

export { TONE };
