// One number per line on the Chart (3 Dec 2026 chart audit, rule 11): a line's reading is said the same in the column of line ends and in What to graph, with one name; after a stent
// the HVPG is not read as the day's; a moment the crosshair is pinned to outside the window drives nothing. Every baked course, node only, the frame the card draws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { patients, chartIn } from './chart-core-walk.ts';
import { bigFrame, type BigIn } from '../src/ui/bigtime/frame.ts';
import { MEASURE_OF, nameAt } from '../src/ui/bigtime/measures.ts';
import { PRESETS, SEC } from '../src/ui/bigtime/presets.ts';
import { liveReading } from '../src/ui/bigtime/view.ts';
import { readingsAt } from '../src/ui/bigtime/facts.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const ALL = PRESETS.find((p) => p.id === 'all')!;
const texts = (i: BigIn, w = 1100): TextShape[] => (bigFrame(i, ctxOf('light', w, 'desktop')).frame.shapes.filter((s) => s.k === 'text') as TextShape[]);
// the moment's readings: the bold words of a lane's title row that are a name and a number (owner, 3 Dec, S3: the title row reads the moment, the window's right edge when no crosshair is down)
const endWords = (ts: readonly TextShape[]) => ts.filter((t) => t.weight === 600 && /^[A-Za-z][\w -]* [\d−-]/.test(t.s) && !t.rot).map((t) => t.s);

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
      // (in the title row: beside the crosshair, or, where none fits there, beside the name)
      const read = ts.find((t) => t.weight === 600 && t.y === ts[k]!.y && (t.s.startsWith(`${MEASURE_OF[id]!.short} `) || (ts.indexOf(t) === k + 1 && /\d/.test(t.s))));
      assert.ok(read && /\d/.test(read.s), `${p.id}: ${MEASURE_OF[id]!.short} has its reading in its title row`);
      n++;
    }
  }
  assert.ok(n >= 2, `${n} titles read`);
});

test('#16: with nothing graphed the plot draws no event line or word, no words; #21: "N followed" is never in the accent', async () => {
  const { paletteOf } = await import('../src/ui/charts/palette.ts');
  const accent = JSON.stringify(paletteOf('light').tok('accent'));
  // (every course, on a Mac and a phone, where the count prints as "+N": the first eight courses never print the word, so checking only those checked nothing)
  let counts = 0;
  for (const p of await patients()) for (const t of [...texts(chartIn(p, ALL, null)), ...bigFrame(chartIn(p, ALL, null), ctxOf('light', 390, 'phone-portrait')).frame.shapes.filter((s) => s.k === 'text') as TextShape[]]) {
    if (!/followed$|^ ?\+\d+$/.test(t.s)) continue;
    counts++;
    assert.notEqual(JSON.stringify(t.color), accent, `${p.id}: "${t.s}" looks like a link`);
  }
  assert.ok(counts > 0, 'some course prints how many events followed');
  for (const p of (await patients()).slice(0, 8)) {
    const i = chartIn(p, ALL, null);
    const none = texts({ ...i, on: [] }).map((t) => t.s).filter((s) => !/^(Day|\d|0:)/.test(s));
    assert.ok(!none.some((s) => /Nothing graphed/.test(s)), `${p.id}: the card says it, not the plot`);
    for (const e of i.lines) assert.ok(!none.includes(e.label), `${p.id}: "${e.label}" still stands over an empty chart`);
  }
});

test('#10: a lane title never runs into the column of line ends, at a phone, an iPad and a Mac width', async () => {
  const { measure } = await import('../src/ui/charts/measure.ts');
  const box = (t: TextShape) => { const w = measure(t.s, t.size, t.weight ?? 500), x0 = t.anchor === 'end' ? t.x - w : t.anchor === 'middle' ? t.x - w / 2 : t.x; const y0 = t.baseline === 'middle' ? t.y - t.size / 2 : t.y - t.size * 0.8; return { x0, x1: x0 + w, y0, y1: y0 + t.size }; };
  let n = 0;
  for (const p of await patients()) for (const [w, dev] of [[343, 'phone-portrait'], [700, 'tablet-portrait'], [1100, 'desktop']] as const) {
    const i = chartIn(p, ALL, null), { frame, geo } = bigFrame({ ...i, cursor: i.full[1] }, ctxOf('light', w, dev));
    const ts = frame.shapes.filter((s) => s.k === 'text') as TextShape[];
    const ends = ts.filter((t) => t.baseline === 'middle' && !t.halo).map(box);
    const titles = ts.filter((t) => !t.rot && t.baseline !== 'middle' && geo.lanes.some((l) => Math.abs(t.y - (l.t + 14)) < 0.01)).map((t) => ({ t, b: box(t) }));
    for (const { t, b } of titles) for (const e of ends) {
      const hit = b.x0 < e.x1 - 0.5 && e.x0 < b.x1 - 0.5 && b.y0 < e.y1 - 0.5 && e.y0 < b.y1 - 0.5;
      assert.ok(!hit, `${p.id} at ${w}: title "${t.s}" runs into a line end`);
    }
    n += titles.length;
  }
  assert.ok(n > 50, `${n} titles`);
});

test('#12: a lane\'s scale numbers never touch the axis words under the last lane, at a phone, an iPad and a Mac', async () => {
  const { measure } = await import('../src/ui/charts/measure.ts');
  const { BASELINE_EM } = await import('../src/ui/charts/text-layer.ts');
  const box = (t: TextShape) => { const w = measure(t.s, t.size, t.weight ?? 500), x0 = t.anchor === 'end' ? t.x - w : t.anchor === 'middle' ? t.x - w / 2 : t.x; const y0 = t.baseline === 'middle' ? t.y - t.size / 2 : t.y - t.size * BASELINE_EM; return { x0, x1: x0 + w, y0, y1: y0 + t.size }; };
  let n = 0;
  for (const p of await patients()) for (const [w, dev] of [[343, 'phone-portrait'], [700, 'tablet-portrait'], [1100, 'desktop']] as const) {
    const { frame, geo } = bigFrame({ ...chartIn(p, ALL, null) }, ctxOf('light', w, dev)), ts = frame.shapes.filter((s) => s.k === 'text') as TextShape[];
    const scale = ts.filter((t) => t.anchor === 'end' && t.baseline === 'middle' && /^\d+$/.test(t.s)).map((t) => ({ t, b: box(t) }));
    const axis = ts.filter((t) => Math.abs(t.y - (geo.bottom + 19)) < 0.01).map(box);
    for (const { t, b } of scale) for (const a of axis) assert.ok(!(b.x0 < a.x1 && a.x0 < b.x1 && b.y0 < a.y1 - 0.5 && a.y0 < b.y1 - 0.5), `${p.id} at ${w}: "${t.s}" touches the axis words`);
    n += axis.length;
  }
  assert.ok(n > 30, `${n} axis words`);
});

test('#11: a lane\'s cut-off words never touch each other or its title, at every preset and size', async () => {
  const { BASELINE_EM } = await import('../src/ui/charts/text-layer.ts');
  let n = 0;
  for (const p of (await patients()).slice(0, 10)) for (const pre of PRESETS) for (const [w, dev, h] of [[343, 'phone-portrait', 300], [700, 'tablet-portrait', 420], [1100, 'desktop', 640]] as const) {
    const { frame, geo } = bigFrame({ ...chartIn(p, pre, null), h }, ctxOf('light', w, dev));
    const cuts = (frame.shapes.filter((s) => s.k === 'text') as TextShape[]).filter((t) => /^(Bleed risk|CSPH) /.test(t.s));
    for (const lane of geo.lanes) {
      const mine = cuts.filter((t) => t.y > lane.t && t.y < lane.t + lane.h + 1).map((t) => [t.y - t.size * BASELINE_EM, t.y - t.size * BASELINE_EM + t.size] as const);
      for (let i = 0; i < mine.length; i++) {
        assert.ok(mine[i]![0] >= lane.t + 14 - 2 - 1e-6 - 12, `${p.id} ${pre.word} ${w}: a cut-off word over the title`);
        for (let j = i + 1; j < mine.length; j++) assert.ok(mine[i]![1] <= mine[j]![0] + 1 || mine[j]![1] <= mine[i]![0] + 1, `${p.id} ${pre.word} at ${w}: two cut-off words touch`);
      }
      n += mine.length;
    }
  }
  assert.ok(n > 20, `${n} cut-off words`);
});

test('#15: What to graph\'s history line has one point a pixel column, so the bedside minutes in its last pixel are no hook', async () => {
  const { columnMeans } = await import('../src/ui/bigtime/record.ts');
  assert.deepEqual(columnMeans([0, 10, 50, 12, 99.9, 20, 100.1, 4, 100.2, 30]), [0, 10, 50, 12, 100.06666666666666, 18]);
  const out = columnMeans([0, 1, 1, 2, 2, 3]);
  assert.equal(out.length, 6, 'a point a column is kept as it is');
});

test('at the newest moment the line end and What to graph say the model\'s own number, the header\'s and the dock\'s (3 Dec: "HVPG 2.3" over a line ending "HVPG 2.4" on a new stay)', async () => {
  let n = 0;
  for (const p of await patients()) {
    const i0 = chartIn(p, ALL, null), at = i0.full[1], stent = i0.stentAt ?? i0.stentDay, visits = i0.rec!.visits();
    const seriesOf = (id: string) => (id === 'hvpg' ? i0.hvpg : i0.series[id]);
    // the model's readings at the head, set apart from what the record's last breath means, so the test sees which of the two is said
    const v: Record<string, number> = {};
    for (const id of [...i0.on, 'hvpg']) { const r = liveReading(i0.rec, visits, id, seriesOf(id), at, { hvpgTo: stent }); if (r != null) v[MEASURE_OF[id]!.key] = r + 0.37; }
    const now = { at, v }, ends = endWords(texts({ ...i0, now }));
    for (const id of [...i0.on, 'hvpg']) {
      const m = MEASURE_OF[id]!, want = v[m.key];
      if (want == null) continue;
      assert.equal(liveReading(i0.rec, visits, id, seriesOf(id), at, { hvpgTo: stent }, now), want, `${p.id} ${id}: What to graph says the model's number`);
      const name = nameAt(m, at, stent), word = `${name} ${(m.row ?? m.words)(want)}`;
      if (!ends.some((s) => s.startsWith(`${name} `))) continue;
      assert.ok(ends.includes(word), `${p.id}: the line end says "${word}" (${ends.join(' | ')})`);
      n++;
    }
    // a window that ends before the head is the record's, never the model's now
    const past = liveReading(i0.rec, visits, 'pv', i0.series.pv, at - 2, {}, now);
    assert.notEqual(past, v[MEASURE_OF.pv!.key], `${p.id}: a past moment is not read as now`);
  }
  assert.ok(n >= 20, `${n} line ends checked`);
  // the gradient a day's words say is the difference of the two readings at a tenth each, as the model's PPG and the dock: PV 11.95 and IVC 3.90 read PPG 8.0, never 8.1
  assert.match(readingsAt(0, { pv: { x: [0], y: [11.949999] }, ivc: { x: [0], y: [3.89639] } }), /PPG 8\.0/);
});
