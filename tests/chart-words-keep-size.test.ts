// Chart words keep their size under the card's fit (owner, 16 Dec: text never shrinks). Under a card fit (`zoom`, a ladder cell's `--lad-k`) a chart is built at the screen's width
// and shown scaled back by 1 / fit (src/ui/charts/fit-frame.ts, ChartPainter.setFit), so a word's size on the screen, `size x fit`, is the size it was built at, 12 px and up, in every chart family.
// Judged on every family's specimens (registry.ts), three widths, fits 1, 0.75 and 0.5, and the guideline path chart's every path.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { backScale, buildFitted, builtCtx, builtScale, FIT_BELOW } from '../src/ui/charts/fit-frame.ts';
import { fitHeight, scaleFrame, type Frame, type TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const words = (f: Frame) => f.shapes.filter((s): s is TextShape => s.k === 'text');

test('every chart family: under a card fit every word is 12 px or more ON THE SCREEN (size x fit)', () => {
  let n = 0, least = 0;
  const kinds = new Set<string>();
  for (const c of CHARTS) for (const s of c.specimens) for (const w of [300, 420, 640]) for (const fit of [1, 0.75, 0.5]) {
    const cx = { ...ctxOf('light', w), fit }, built = s.build(builtCtx(cx));
    // (a family keeps a least width of its own, 160 to 280 px: a box narrower than that gets the least layout scaled to it, so its words are only as small as that needs: not judged here, counted)
    if (built.w > builtCtx(cx).w + 0.5) { least++; continue; }
    const f = buildFitted(s.build, cx);
    for (const t of words(f)) { n++; kinds.add(c.kind); assert.ok(t.size * fit >= 11.99, `${c.kind}/${s.id} at ${w}, fit ${fit}: "${t.s}" is ${(t.size * fit).toFixed(2)} px on the screen`); }
  }
  assert.ok(n > 2000, `${n} words judged`);
  assert.ok(least < 200, `${least} builds were a family's least width`);
  for (const c of CHARTS) if (c.specimens.length) assert.ok(kinds.has(c.kind) || !c.specimens.some((s) => words(s.build(ctxOf('light', 420))).length), `${c.kind} has words and none were judged`);
});

test('a frame wider than the box (a family\'s least width) is scaled to the box, never cut at its edge', () => {
  for (const [fit, w, bw] of [[0.5, 300, 150], [0.5, 420, 210], [0.75, 300, 225]] as const) {
    for (const k of CHARTS) for (const s of k.specimens) {
      const f = buildFitted(s.build, { ...ctxOf('light', w), fit });
      assert.ok(f.w <= w + 0.5, `${k.kind}/${s.id} at ${w}, fit ${fit}: ${f.w.toFixed(0)} px in a box ${w} (built ${bw})`);
    }
  }
  assert.equal(backScale(0.5, 150, 100), 2);
  assert.equal(backScale(0.5, 150, 300), 1);
});

test('a chart under a fit is built at the screen\'s width and fills the box it was given', () => {
  for (const fit of [0.75, 0.5]) {
    const c = { ...ctxOf('light', 400), fit };
    assert.equal(builtCtx(c).w, 400 * fit, 'the family sees the screen\'s width');
    assert.equal(builtCtx(c).fit, fit, 'and the fit, for the lengths the card gives');
    for (const k of CHARTS) for (const s of k.specimens) {
      const f = buildFitted(s.build, c), g = s.build(builtCtx(c));
      if (g.w > builtCtx(c).w + 0.5) continue;   // (a least width: scaled to the box, the test below)
      assert.ok(Math.abs(f.w - g.w / fit) < 1e-6, `${k.kind}/${s.id}: the frame is scaled back by 1 / fit`);
      assert.ok(Math.abs(f.h - g.h / fit) < 1e-6, `${k.kind}/${s.id}: the height too`);
    }
  }
});

test('no fit, or a fit of nearly 1, changes nothing', () => {
  for (const fit of [undefined, 1, 0.995]) {
    const c = { ...ctxOf('light', 400), fit };
    assert.equal(builtScale(fit), 1);
    assert.equal(builtCtx(c), c);
    for (const k of CHARTS) for (const s of k.specimens) assert.deepEqual(buildFitted(s.build, c), s.build(c));
  }
  assert.ok(FIT_BELOW < 1);
});

test('a length the card gives is times the fit; scaleFrame scales what the chart wants as well as its height', () => {
  assert.equal(fitHeight(100, { fit: 0.5 }), 50);
  assert.equal(fitHeight(100, { fit: 1 }), 100);
  assert.equal(fitHeight(100, {}), 100);
  const f = scaleFrame({ w: 100, h: 50, want: 80, label: '', shapes: [] }, 2);
  assert.deepEqual([f.w, f.h, f.want], [200, 100, 160]);
});
