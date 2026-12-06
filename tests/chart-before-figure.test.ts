// iPhone ?perf at e405279b, the endoscope's card over the body: "render: painter endo-scope gpu" was 15 ms of a typical 23 ms frame, and up to 75 ms; the beat card paid the same, 21 ms,
// in the frames it drew first. A chart is drawn on the shared chart context and handed to its canvas as a bitmap (ui/charts/gl.ts transferToImageBitmap), and that hand-over waits until
// the GPU has done everything queued before it. The charts drew right after the 3D figure (order 5 against 0), so whichever chart drew first waited for the figure's whole frame on
// the GPU. They now draw before it (RENDER_ORDER), and ?perf names the hand-over apart from the calls.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClock, RENDER_ORDER } from '../src/clock/frame.ts';

test('in a frame\'s render phase the charts are drawn before the 3D figure', () => {
  assert.ok(RENDER_ORDER.charts < RENDER_ORDER.figure);
  let t = 0; const q: ((x: number) => void)[] = [];
  const c = createClock({ raf: (cb) => q.push(cb), cancel: () => undefined, now: () => t });
  const ran: string[] = [];
  // (registered in the order a page makes them: the figure's bridge first, a chart's painter after it)
  c.on('render', () => ran.push('figure'), RENDER_ORDER.figure, { name: 'r3f' });
  c.on('render', () => ran.push('chart'), RENDER_ORDER.charts, { name: 'painter' });
  c.invalidate('x'); q.shift()!(t);
  assert.deepEqual(ran, ['chart', 'figure']);
});

// iPhone ?perf at e1326940: each chart handed its own picture over (one wait for the GPU each, forty for the time line's sparklines). The painters only ask now, and every chart
// asked for is drawn and handed over together after them, once, still before the figure (ui/charts/gl.ts flushCharts; tests/charts-gl.test.ts pins the hand-over itself).
test('the frame\'s one chart hand-over runs after every painter and before the 3D figure', () => {
  assert.ok(RENDER_ORDER.charts < RENDER_ORDER.chartsHandOver && RENDER_ORDER.chartsHandOver < RENDER_ORDER.figure);
  let t = 0; const q: ((x: number) => void)[] = [];
  const c = createClock({ raf: (cb) => q.push(cb), cancel: () => undefined, now: () => t });
  const ran: string[] = [];
  c.on('render', () => ran.push('figure'), RENDER_ORDER.figure, { name: 'r3f' });
  c.on('render', () => ran.push('hand over'), RENDER_ORDER.chartsHandOver, { name: 'charts' });
  c.on('render', () => ran.push('chart a'), RENDER_ORDER.charts, { name: 'painter' });
  c.on('render', () => ran.push('chart b'), RENDER_ORDER.charts, { name: 'painter' });
  c.invalidate('x'); q.shift()!(t);
  assert.deepEqual(ran, ['chart a', 'chart b', 'hand over', 'figure']);
});
