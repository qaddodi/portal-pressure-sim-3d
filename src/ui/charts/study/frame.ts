// The study card as a frame: the layout's words in the trial card's looks (chart-looks/trial.js, host 'trial').
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { look } from '../looks.ts';
import type { Frame, Shape } from '../scene.ts';
import { studyWords, type Study } from '../../../decks/study.ts';
import { studyLayout } from './model.ts';

export function studyFrame(s: Study, c: ChartCtx): Frame {
  const W = Math.max(160, c.w), L = studyLayout(s, W, c.type.sm, measure);
  const shapes: Shape[] = L.texts.map((t) => {
    const l = look(c, { host: 'trial' }, t.look, {}, {});
    return { k: 'text', x: t.x, y: t.y, s: t.t, size: l.size!, weight: l.weight, color: l.fill!, anchor: t.anchor, ls: l.ls };
  });
  return { w: W, h: L.H, shapes, label: studyWords(s) };
}
