// The trial card as a frame: the layout's rectangles, strokes and words, wearing the looks of the original chart table (chart-looks/trial.js).
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { look } from '../looks.ts';
import { paperSize } from '../paper-ink.ts';
import { paperOnce } from '../../text/tokens.ts';
import type { Frame, Shape } from '../scene.ts';
import { trialLayout, pressureLayout, trialWords, TONE } from './model.ts';
import { trialPaperLayout, paperWords } from './paper.ts';
import { pairLayout, pairWords, type PairOpts } from './pair.ts';
import { type TrialLayout, type Fit, type Trial, type TrialOpts, type TrialPressure } from './model.ts';

/** The HVPG scale with no trial under it (the Treatment slides' beta-blocker cards). */
export function pressureFrame(p: TrialPressure, c: ChartCtx): Frame {
  const L = pressureLayout(p, Math.max(160, c.w), c.type.sm, measure, false, !!c.paper);
  const said = (v: number): string => paperOnce(v, !!c.paper, v.toFixed(1));
  return frameOf(L, c, `HVPG ${p.to == null ? 'not measured' : `${said(p.to)} mmHg`}${p.from == null ? '' : `, from ${said(p.from)}`}`);
}
export function trialFrame(t: Trial, fit: Fit | null, c: ChartCtx, opts: TrialOpts = {}): Frame {
  // (on paper the card is a textbook table: no giant shares, no bars, no line about a slide's patient)
  if (c.paper) return frameOf(trialPaperLayout(t, Math.max(160, c.w), c.type.sm, measure), c, paperWords(t));
  return frameOf(trialLayout(t, Math.max(160, c.w), c.type.sm, measure, fit, opts), c, trialWords(t, fit));
}

/** Two trials side by side in the same rows (tool kind 'trialpair'). */
export function pairFrame(a: Trial, b: Trial, c: ChartCtx, opts: PairOpts = {}): Frame {
  return frameOf(pairLayout(a, b, Math.max(160, c.w), c.type.sm, measure, opts), c, pairWords(a, b, opts));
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
    shapes.push({ k: 'text', x: s.x, y: s.y, s: s.t, size: paperSize(l.size!, c.paper), weight: l.weight, color: l.fill!, anchor: s.anchor, ls: l.ls });
  }
  return { w: W, h: L.H, shapes, label };
}

export { TONE };
