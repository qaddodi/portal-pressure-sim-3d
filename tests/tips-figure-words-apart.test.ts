// The vessel card's two bracket words (the waist's and the end stenosis's) share one row and never touch (4 Dec 2026: "Waist 5.5 mm × 3.0 cm" ran into "5.0 mm" at 340 px).
// One check for every width the figure is drawn at (card and Tests), both looks, both sites, a spread of waists and stenoses: no two words of the bracket row overlap, none leaves the box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipsFigureFrame, CARD_ROWS } from '../src/ui/tests/ir/tips-figure.ts';
import { stentState } from '../src/ui/charts/stent/model.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { ctxOf } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const base = { ppg: 8.5, ivc: 3.7, tipsFlow: 1.4, tipsDp: 7.4, tipsG0: 126, tipsG1: 188, tipsG2: 150, tipsTract: 1.1, tipsWall: 0.9, tipsEnds: 1, tipsJet: 2.6, tipsLumen: 8, tipsVel: 301, tipsD: 8, tipsLen: 8, tipsWaistLen: 3, tipsTrans: 1, tipsRed: 0, tipsStn: 0, tipsStnSite: 'distal' };

test('the waist word and the stenosis word never touch, at any width, size, site or length', () => {
  let seen = 0, both = 0;
  for (const look of ['black', 'light'] as const) for (let w = 200; w <= 760; w += 8) for (const card of [true, false]) for (const d of [6, 8, 10]) for (const red of [0.2, 0.5, 0.8]) for (const stn of [0.2, 0.6, 0.9]) for (const site of ['proximal', 'distal']) for (const wl of [1, 3, 6]) {
    const st = stentState({ ...base, tipsD: d, tipsLumen: d, tipsRed: red, tipsStn: stn, tipsStnSite: site, tipsWaistLen: wl }, 'TIPS', null);
    const f = tipsFigureFrame(st, ctxOf(look, w), card ? { lens: 'velocity', labels: true, card: true } : { lens: 'pressure', labels: true, chart: false });
    const ws = f.shapes.filter((s): s is TextShape => s.k === 'text' && Math.abs(s.y - (card ? CARD_ROWS.labY : f.shapes.find((q) => q.k === 'text' && (q as TextShape).s.startsWith('Waist'))?.['y' as never] ?? -1)) < 0.01 && (s.alpha ?? 1) > 0.5 && /mm/.test(s.s));
    const at = `${look} ${w}${card ? ' card' : ''} d${d} red${red} stn${stn} ${site} wl${wl}`;
    for (const t of ws) {
      const hw = measure(t.s, t.size, t.weight ?? 500) / 2;
      assert.ok(t.x - hw >= -0.5 && t.x + hw <= f.w + 0.5, `${at}: "${t.s}" leaves the box`);
    }
    if (ws.length === 2) {
      both++;
      const [a, b] = ws.sort((p, q) => p.x - q.x) as [TextShape, TextShape];
      const gap = (b.x - measure(b.s, b.size, b.weight ?? 500) / 2) - (a.x + measure(a.s, a.size, a.weight ?? 500) / 2);
      assert.ok(gap >= 6, `${at}: "${a.s}" and "${b.s}" are ${gap.toFixed(1)} px apart`);
    }
    seen++;
  }
  assert.ok(seen > 1000 && both > 500, `${seen} frames, ${both} with both words`);
});
