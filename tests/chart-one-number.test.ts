// One number per line on the Chart (3 Dec 2026 chart audit, rule 11): a line's reading is said the same in the column of line ends and in What to graph, with one name; after a stent
// the HVPG is not read as the day's; a moment the crosshair is pinned to outside the window drives nothing. Every baked course, node only, the frame the card draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patients, chartIn } from './chart-core-walk.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { MEASURE_OF, nameAt } from '../src/ui/bigtime/measures.ts';
import { PRESETS, SEC } from '../src/ui/bigtime/presets.ts';
import { liveReading } from '../src/ui/bigtime/view.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const ALL = PRESETS.find((p) => p.id === 'all')!;
const texts = (i: BigIn, w = 1100): TextShape[] => (bigFrame(i, ctxOf('light', w, 'desktop')).frame.shapes.filter((s) => s.k === 'text') as TextShape[]);
// the column of line ends: the words set on their middle, without a halo (frame.ts "each line's reading at its end")
const endWords = (ts: readonly TextShape[]) => ts.filter((t) => t.baseline === 'middle' && !t.halo).map((t) => t.s);

test('#8 #19 #20: each line end says what What to graph says, by the same name; after a stent no HVPG and the gradient is the PSG', async () => {
  let n = 0, stented = 0;
  for (const p of await patients()) {
    const i = chartIn(p, ALL, null), at = i.full[1], stent = i.stentAt ?? i.stentDay, visits = i.rec!.visits();
    const want = new Map<string, string>();
    for (const id of [...i.on, 'hvpg']) {
      const m = MEASURE_OF[id]!, v = liveReading(i.rec, visits, id, id === 'hvpg' ? i.hvpg : i.series[id], at, { hvpgTo: stent });
      if (v != null) want.set(nameAt(m, at, stent), `${nameAt(m, at, stent)} ${(m.row ?? m.words)(v)}`);
    }
    for (const s of endWords(texts(i))) {
      const name = [...want.keys()].sort((a, b) => b.length - a.length).find((k) => s.startsWith(`${k} `));
      if (stent != null && stent <= at) {
        assert.ok(!s.startsWith('HVPG '), `${p.id}: "${s}" read after the stent`);
        assert.ok(!s.startsWith('PPG '), `${p.id}: "${s}" is the PSG after the stent`);
      }
      if (!name) continue;
      assert.equal(s, want.get(name), `${p.id}: the line end and What to graph`);
      n++;
    }
    if (stent != null && stent <= at) { stented++; assert.ok(!want.has('HVPG'), `${p.id}: What to graph reads no HVPG after the stent`); }
  }
  assert.ok(n >= 20 && stented >= 1, `${n} line ends checked, ${stented} courses with a stent`);
});

test('#7: a moment pinned outside the window drives nothing: the frame is the one with no crosshair', async () => {
  const ten = PRESETS.find((p) => p.id === '10s')!;
  for (const p of (await patients()).slice(0, 6)) {
    const i = chartIn(p, ten, null), outside = i.full[0] + (i.win[0] - i.full[0]) / 2;
    assert.ok(outside < i.win[0]);
    assert.deepEqual(texts({ ...i, cursor: outside }).map((t) => t.s), texts({ ...i, cursor: null }).map((t) => t.s), `${p.id}: Day ${outside.toFixed(1)} outside the last ten seconds`);
  }
});

test('#9: where a pressure\'s line is drawn, the crosshair reads it in its lane title (past its day series, up to the bedside record)', async () => {
  let n = 0;
  for (const p of await patients()) {
    const i0 = chartIn(p, ALL, null);
    for (const id of ['wedge', 'hv']) {
      // (the moment: between the day series' last point and the bedside record at the live edge, where the drawn line goes on: the stent's courses)
      const s = i0.series[id];
      if (!i0.on.includes(id) || !s || s.x[s.x.length - 1]! > i0.full[1] - 2) continue;
      const cur = (s.x[s.x.length - 1]! + i0.full[1]) / 2, ts = texts({ ...i0, cursor: cur });
      const k = ts.findIndex((t) => t.s === `${MEASURE_OF[id]!.short} `);
      if (k < 0) continue;
      const next = ts[k + 1];
      assert.ok(next && next.weight === 600 && next.y === ts[k]!.y && /\d/.test(next.s), `${p.id}: ${MEASURE_OF[id]!.short} has its reading beside its name`);
      n++;
    }
  }
  assert.ok(n >= 2, `${n} titles read`);
});
