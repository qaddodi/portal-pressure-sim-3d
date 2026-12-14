// The study card as a frame: the layout's words in the trial card's looks (chart-looks/trial.js, host 'trial').
import type { ChartCtx } from '../Chart.tsx';
import { measure } from '../measure.ts';
import { look } from '../looks.ts';
import type { Frame, Shape } from '../scene.ts';
import { studyWords, type Study } from '../../../decks/study.ts';
import { studyLayout } from './model.ts';
import { studyPaperLayout } from './paper.ts';

export function studyFrame(s: Study, c: ChartCtx): Frame {
  // (on paper the paper's facts are a table, its numbers beside their words)
  const W = Math.max(160, c.w), L = c.paper ? studyPaperLayout(s, W, c.type.sm, measure) : studyLayout(s, W, c.type.sm, measure);
  const shapes: Shape[] = L.rects.map((r) => ({ k: 'rect', x: r.x, y: r.y, w: r.w, h: r.h, r: r.r, fill: look(c, { host: 'trial' }, r.look, {}, {}).fill }));
  for (const t of L.texts) {
    const l = look(c, { host: 'trial' }, t.look, {}, {});
    shapes.push({ k: 'text', x: t.x, y: t.y, s: t.t, size: l.size!, weight: l.weight, color: l.fill!, anchor: t.anchor, ls: l.ls });
  }
  return { w: W, h: L.H, shapes, label: studyWords(s) };
}
