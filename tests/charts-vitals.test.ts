// The vitals monitor (vitals-monitor.js): its frame is a pure function of the cells, the strip and the rails; the numbers are vital-read's (the hold, the cut-offs, the bedside pressure),
// and a slide's tool.show / hold / rail pick what is drawn. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VITALS_DEFAULT, vitalsShown, vitalsFrame, vitalsLayout, vitalCells, metricsOfFp, printed, railAt, RAIL_LO, RAIL_HI, vitalsLabel, type Cell } from '../src/ui/charts/vitals/model.ts';
import { vitalsEntry } from '../src/ui/charts/vitals/entry.ts';
import { CHARTS, chartScore } from '../src/ui/charts/registry.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { MAP_BETA_CUT, SBP_BETA_CUT } from '../src/engine/hales/portal/kidney-cuts.js';
import type { TextShape, RectShape } from '../src/ui/charts/scene.ts';
import { measure } from '../src/ui/charts/measure.ts';
const measureText = (s: TextShape) => measure(s.s, s.size, s.weight ?? 500);

const FP = { map: 88, sbp: 118, dbp: 72, hr: 78, co: 6.2, ra: 5, hb: 12.4, hbTo: 12.4 };
const cellsOf = (ids: string[], fp: Record<string, unknown> = FP, now = 0, running = true) => vitalCells(metricsOfFp(fp), ids, new Map() as never, running, now);
const words = (f: ReturnType<typeof vitalsFrame>) => f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
const BEAT = { x: Array.from({ length: 200 }, (_, i) => i * 0.03), v: Array.from({ length: 200 }, (_, i) => (i % 28 === 0 ? 1 : 0.02)), x1: 6 };

test('a slide asks for up to three of hr, map, co, hb, in its order; the default is hr, map, hb', () => {
  assert.deepEqual(vitalsShown(null), VITALS_DEFAULT);
  assert.deepEqual(vitalsShown({ show: ['map', 'hr'] }), ['map', 'hr']);
  assert.deepEqual(vitalsShown({ show: ['hr', 'hr', 'co', 'hb', 'map'] }), ['hr', 'co', 'hb'], 'duplicates dropped, three at most');
  assert.deepEqual(vitalsShown({ show: ['ra', 'x'] }), VITALS_DEFAULT, 'a vital the monitor does not know is not shown');
});

test('the numbers are the slide\'s own state, the pressure is written as at the bedside, a reading past its cut-off is flagged', () => {
  const c = cellsOf(['hr', 'map', 'hb']);
  assert.deepEqual(c.map((x) => x.v), [78, 88, 12.4]);
  assert.equal(printed(c[1]!).main, '118/72');
  assert.equal(printed(c[1]!).mean, '(87)', 'the mean is the bedside sum of the two numbers as printed (72 + 46 / 3), not the model\'s own 88: charts/mean.ts');
  assert.equal(printed(c[0]!).main, '78');
  assert.equal(printed(c[2]!).main, '12.4');
  assert.ok(c.every((x) => !x.bad));
  const bad = cellsOf(['hr', 'map', 'hb'], { ...FP, hr: 120, map: 60, sbp: 84, dbp: 48, hb: 6.4 }, 0, false);
  assert.deepEqual(bad.map((x) => x.bad), [true, true, true], 'tachycardia over 110, a mean under 65, a hemoglobin under 7');
  assert.equal(printed({ ...c[0]!, v: NaN }).main, '—');
  assert.ok(/Blood pressure 118\/72 \(87\) mmHg/.test(vitalsLabel(c)));
});

test('a sitting patient does not flicker: the alarm is held 1.5 s while the model runs', () => {
  const xs = new Map() as never;
  const at = (map: number, now: number) => vitalCells(metricsOfFp({ ...FP, map, sbp: 118 }), ['map'], xs, true, now)[0]!.bad;
  assert.equal(at(88, 0), false);
  assert.equal(at(60, 100), false, 'the flag waits');
  assert.equal(at(60, 1700), true, 'and comes after 1.5 s');
  assert.equal(at(66, 1800), true, 'clears only a little inside the cut-off (hysteresis 2)');
  assert.equal(at(70, 1900), true, 'held again before it clears');
  assert.equal(at(70, 3500), false);
});

test('the frame: the strip over the numbers, in the monitor\'s black, in every look and width, words at least 12 px', () => {
  eachLook((look) => {
    for (const w of [300, 360, 420, 640]) {
      for (const spec of [
        { ids: ['hr', 'map', 'hb'], hold: false, rail: null },
        { ids: ['map', 'hr'], hold: true, rail: null },
        { ids: ['hr', 'map', 'hb'], hold: false, rail: 'hb' as const },
        { ids: ['hr', 'map', 'co'], hold: false, rail: null },
      ]) {
        const cells = cellsOf(spec.ids);
        const f = vitalsFrame({ ...spec, cells, strip: BEAT, toHb: 11 }, w, paletteOf(look));
        judge(f, look, { onCard: false });
        assert.equal(f.w, w);
        assert.ok(f.shapes.some((s) => s.k === 'path'), 'the strip is drawn');
        assert.deepEqual(words(f).filter((x) => ['HR', 'BP', 'CO', 'Hb'].includes(x)), cells.map((c) => c.k));
      }
    }
  });
});

test('the numbers stand in a box of the widest they can be: a reading changing does not move its unit or its name', () => {
  const pal = paletteOf('light');
  const place = (hr: number) => { const f = vitalsFrame({ ids: ['hr'], cells: cellsOf(['hr'], { ...FP, hr }), strip: null }, 360, pal); const t = f.shapes.filter((s): s is TextShape => s.k === 'text'); return { name: t.find((x) => x.s === 'HR')!.x, unit: t.find((x) => x.s === '/min')!.x, num: t.find((x) => x.s === String(hr))!.x }; };
  const a = place(99), b = place(100);
  assert.equal(a.name, b.name); assert.equal(a.unit, b.unit);
  assert.ok(a.num > b.num, 'a longer number grows to the left, its right edge fixed');
});

test('an alarm is red digits and a red unit on the dark screen, with no filled box behind them (owner, 27 Nov, L5)', () => {
  const pal = paletteOf('light'), cells = cellsOf(['hr'], { ...FP, hr: 130 }, 0, false);
  const f = vitalsFrame({ ids: ['hr'], cells, strip: null }, 360, pal);
  assert.ok(!f.shapes.some((s) => s.k === 'rect' && /^box-/.test(s.key ?? '')), 'no alarm box');
  const text = (key: string) => f.shapes.find((s): s is TextShape => s.k === 'text' && s.key === key)!;
  assert.deepEqual(text('v-hr').color, pal.tok('mon-alarm'));
  assert.deepEqual(text('u-hr').color, pal.tok('mon-alarm'));
  assert.deepEqual(text('k-hr').color, pal.tok('mon-alarm'));
});

// (L5, owner 27 Nov: the general rule, over every monitor any deck puts up: each slide's own vitals and rail options, every vital past its cut-off at once, every look and width)
test('no monitor in any deck paints a filled box behind a reading: an alarm is ink on the dark screen', async () => {
  const { AG_IDS, loadAgDeck } = await import('../src/decks/ag/index.ts');
  const { HP_IDS, loadHpDeck } = await import('../src/decks/hp/index.ts');
  const { RW_IDS } = await import('../src/decks/rw/kit/index.ts');
  const { loadSource } = await import('../src/decks/source.ts');
  type Sl = { id: string; tool?: Record<string, unknown> };
  const decks: { id: string; slides: Sl[] }[] = [];
  for (const id of AG_IDS) decks.push({ id, slides: (await loadAgDeck(id)).slides as Sl[] });
  for (const id of HP_IDS) decks.push({ id, slides: (await loadHpDeck(id)).slides as Sl[] });
  for (const id of RW_IDS) decks.push({ id, slides: (await loadSource(id)).slides as Sl[] });
  const monitors = decks.flatMap((d) => d.slides.filter((s) => s.tool?.kind === 'vitals').map((s) => ({ at: `${d.id}/${s.id}`, tool: s.tool! })));
  assert.ok(monitors.length >= 3, `vitals slides (${monitors.length})`);
  const bad = { ...FP, hr: 130, map: 55, sbp: 80, dbp: 40, co: 3, hb: 6 };
  for (const m of monitors) {
    const ids = vitalsShown(m.tool as { show?: unknown });
    eachLook((look) => {
      for (const w of [300, 360, 420, 640]) {
        const cells = cellsOf(ids, bad, 0, false).map((c) => ({ ...c, bad: true }));
        const f = vitalsFrame({ ids, cells, hold: m.tool.hold === true, rail: m.tool.rail === 'hb' ? 'hb' : null, toHb: 5, strip: BEAT }, w, paletteOf(look));
        const texts = f.shapes.filter((s): s is TextShape => s.k === 'text' && /^(v|m|u)-/.test(s.key ?? ''));
        assert.ok(texts.length >= ids.length * 2, `${m.at}: readings and units are drawn`);
        const rects = f.shapes.filter((s): s is RectShape => s.k === 'rect' && s.key !== 'monitor');
        for (const t of texts) {
          assert.deepEqual(t.color, paletteOf(look).tok('mon-alarm'), `${m.at}: ${t.key} is in the alarm ink`);
          for (const r of rects) {
            const clear = r.x >= t.x + 60 || r.x + r.w <= t.x || r.y >= t.y + 6 || r.y + r.h <= t.y - t.size;
            assert.ok(clear || r.h <= 2 || r.w <= 2, `${m.at} ${look} ${w}: the ${r.key} rect sits behind ${t.key}`);
          }
        }
      }
    });
  }
});

test('the hold rail: a scale from 40 to 150 mmHg with Baveno VIII 4.6\'s two lines, the mean at 65 and the systolic at 90, and the pressure as a bar and a dot', () => {
  assert.equal(MAP_BETA_CUT, 65); assert.equal(SBP_BETA_CUT, 90);
  assert.equal(railAt(RAIL_LO), 0); assert.equal(railAt(RAIL_HI), 1);
  const pal = paletteOf('dark'), cells = cellsOf(['map', 'hr']);
  const f = vitalsFrame({ ids: ['map', 'hr'], cells, hold: true, strip: null }, 420, pal);
  const lines = ['cut-map', 'cut-sbp', 'rail-bar', 'rail-dot'].map((k) => f.shapes.find((s) => (s as RectShape).key === k) as RectShape | undefined);
  assert.ok(lines.every(Boolean), 'both hold lines, the bar and the dot');
  assert.ok(lines[0]!.x < lines[1]!.x, 'the mean\'s cut-off lies below the systolic\'s');
  assert.ok(words(f).includes('MAP <65') && words(f).includes('Sys <90'));
  const plain = vitalsFrame({ ids: ['map', 'hr'], cells, strip: null }, 420, pal);
  assert.ok(f.h > plain.h, 'the rail takes its own room under the numbers');
  assert.ok(!words(plain).includes('MAP <65'));
});

// Owner, 4 Dec 2026 (his pick 1a, docs/approved/vitals-hb.md): the Hb line he could not read ("I don't understand the meaning of the line") is now a plot of the Hb over the next 48 hours.
test('the hemoglobin plot: where the EKG was, from the reading now (numbered) along the engine\'s refill curve to where it settles (numbered), over the 7 to 8 target, the card as tall as before', () => {
  const pal = paletteOf('light');
  const f = vitalsFrame({ ids: ['hr', 'map', 'hb'], cells: cellsOf(['hr', 'map', 'hb'], { ...FP, hb: 10.8226 }, 0, false), rail: 'hb', toHb: 8.2665, strip: BEAT }, 340, pal);
  const ws = words(f);
  assert.ok(ws.includes('Hb over the next 48 hours') && !ws.includes('EKG'), 'the plot takes the strip\'s place');
  assert.ok(!f.shapes.some((s) => (s as { key?: string }).key === 'ekg-line'), 'no EKG trace');
  for (const w of ['10.8', '8.3', 'Target 7 to 8', 'Now', '24 h', '48 h']) assert.ok(ws.includes(w), w);
  for (const gone of ['Above target', 'In target', 'Below 7', '7', '8']) assert.ok(!ws.includes(gone), `the old rail word "${gone}" is gone`);
  assert.ok(!f.shapes.some((s) => ['heading', 'heading-hole', 'rail-dot', 'rail'].includes((s as { key?: string }).key ?? '')), 'no ring, dot or track');
  assert.equal(f.h, vitalsLayout(340, cellsOf(['hr', 'map', 'hb']), true).h, 'as tall as the card was with the rail (215 px on iPhone 18 Pro)');
  assert.equal(f.h, 215);
  const curve = f.shapes.find((s) => s.k === 'path' && s.key === 'hb-curve') as { pts: readonly number[] };
  const ys = curve.pts.filter((_, i) => i % 2);
  assert.ok(ys.every((y, i) => i === 0 || y >= ys[i - 1]! - 1e-9), 'the curve only falls (down the screen) from 10.8 toward 8.3');
  const sd = vitalsFrame({ ids: ['hb'], cells: cellsOf(['hb'], { ...FP, hb: 8 }, 0, false), rail: 'hb', toHb: 8, strip: null }, 360, pal);
  assert.ok(words(sd).filter((x) => x === '8.0').length === 3, 'settled already: a flat line, both ends 8.0 (and the big number)');
  assert.match(f.label, /Hemoglobin over the next 48 hours: 10\.8 now, 8\.3 once settled; target 7 to 8 g\/dL/);
  const hold = vitalsFrame({ ids: ['map', 'hb'], cells: cellsOf(['map', 'hb']), hold: true, rail: 'hb', strip: BEAT }, 420, pal);
  assert.ok(words(hold).includes('MAP <65') && !words(hold).includes('Hb over the next 48 hours') && words(hold).includes('EKG'), 'the hold rail wins where a slide sets both');
});

// The rule across every Hb-plot monitor any deck puts up, every look and width, and Hb readings from very low to high: words never overlap, nothing leaves the box,
// the two ends print the card's own numbers (the big Hb and the slide's settled Hb: one source), and the card is the rail's height.
test('every Hb plot in every deck: its words never overlap, it stays in its box, its ends are the card\'s own numbers', async () => {
  const { RW_IDS } = await import('../src/decks/rw/kit/index.ts');
  const { NW_IDS } = await import('../src/decks/nw/raw.ts');
  const { loadSource } = await import('../src/decks/source.ts');
  type Sl = { id: string; tool?: Record<string, unknown> };
  const plots: { at: string; tool: Record<string, unknown> }[] = [];
  for (const id of [...RW_IDS, ...NW_IDS]) for (const s of (await loadSource(id)).slides as Sl[]) if (s.tool?.kind === 'vitals' && s.tool.rail === 'hb') plots.push({ at: `${id}/${s.id}`, tool: s.tool });
  assert.ok(plots.length >= 1, 'Bleed in 72 hours has them');
  const pairs = [[10.8226, 8.2665], [13.5, 13.5], [6.4, 5.2], [7.5, 7.4], [12, 7.1], [9, 11.2], [4.8, 4.1]];
  for (const p of plots) {
    const ids = vitalsShown(p.tool as { show?: unknown });
    eachLook((look) => {
      for (const w of [340, 378, 440, 484, 640]) for (const [hb, to] of pairs) {
        const cells = cellsOf(ids, { ...FP, hb }, 0, false);
        const f = vitalsFrame({ ids, cells, rail: 'hb', toHb: to, strip: BEAT }, w, paletteOf(look));
        judge(f, look, { onCard: false });
        assert.equal(f.h, vitalsLayout(w, cells, true).h, `${p.at} ${w}: the rail's height`);
        const t = f.shapes.filter((s): s is TextShape => s.k === 'text');
        const box = (s: TextShape) => ({ x0: s.x, x1: s.x + measureText(s), y0: s.y - s.size * 0.75, y1: s.y + s.size * 0.22 });
        for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
          const a = box(t[i]!), b = box(t[j]!);
          const hit = a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5;
          assert.ok(!hit, `${p.at} ${look} ${w} Hb ${hb}→${to}: "${t[i]!.s}" overlaps "${t[j]!.s}"`);
        }
        const key = (k: string) => t.find((s) => s.key === k)!.s;
        assert.equal(key('hb-start'), printed(cells.find((c) => c.id === 'hb')!).main, 'the start is the big number');
        assert.equal(key('hb-end'), to.toFixed(1), 'the end is the slide\'s settled Hb');
      }
    });
  }
});

test('the layout: three numbers fit the width at one size, a phone gets a shorter strip, the card is never taller than the strip, the numbers and the rail', () => {
  for (const w of [300, 360, 420, 640]) {
    const L = vitalsLayout(w, cellsOf(['hr', 'map', 'co']), false);
    assert.ok(L.big >= 14 && L.big <= 46);
    assert.ok(L.cols.every((x, i) => i === 0 || x > L.cols[i - 1]!));
    assert.ok(L.h <= 14 + 110 + 12 + 18 + 46 + 14, `the card is at most 214 px: ${L.h}`);
  }
  assert.ok(vitalsLayout(300, cellsOf(['hr']), false).eh < vitalsLayout(420, cellsOf(['hr']), false).eh);
});

test('registered and done: the gallery has its specimens and the plan\'s tool kind is a chart', () => {
  assert.ok(CHARTS.some((c) => c.kind === 'vitals' && c.status === 'done'));
  assert.ok(chartScore().done >= 1);
  eachLook((look) => { for (const sp of vitalsEntry.specimens) judge(sp.build(ctxOf(look, 360)), look, { onCard: false }); });
});

// Albumin 10 (23 Nov multi-size review): a healthy pressure (MAP 90) was printed in the arterial-line red on the monitor while the sentence beside it set the same 127/72 (90) in green. Red is the alarm alone.
test('a pressure inside its cut-off is not drawn in red; past it, the alarm ink is', () => {
  const pal = paletteOf('dark' as never), ok = pal.tok('mon-ok');
  const calm = vitalsFrame({ ids: ['hr', 'map', 'hb'], cells: cellsOf(['hr', 'map', 'hb'], { ...FP, map: 90, sbp: 127, dbp: 72 }), strip: null }, 360, pal);
  const v = calm.shapes.find((s) => s.k === 'text' && s.key === 'v-map') as TextShape;
  assert.deepEqual(v.color, ok, 'in the monitor\'s ok ink');
  assert.notDeepEqual(v.color, pal.tok('mon-art'));
  assert.notDeepEqual(v.color, pal.tok('mon-alarm'));
});

test('the alarm arrow follows each vital\'s own definition: ▼ where a low value is the bad one, ▲ where a high one is, for every vital the card knows', async () => {
  const { VITALS } = await import('../src/ui/tests/kit/vital-read.js');
  const { alarmArrow } = await import('../src/ui/charts/vitals/model.ts');
  const pal = paletteOf('light' as never);
  for (const def of VITALS as { id: string; k: string; low?: boolean }[]) {
    const want = def.low ? '▼' : '▲';
    assert.equal(alarmArrow(def.id), want, `${def.id} alarms ${def.low ? 'low' : 'high'}`);
    const cell: Cell = { id: def.id, k: def.k, title: def.k, u: '', d: 0, v: 1, s: NaN, dia: NaN, bad: true };
    const f = vitalsFrame({ cells: [cell], hold: false, rail: null, strip: null } as never, 360, pal);
    assert.equal(words(f).find((t) => t.startsWith(def.k)), `${def.k} ${want}`, `${def.id} label`);
  }
  assert.equal(alarmArrow('co'), '▲', 'a high cardiac output is an up arrow');
});

// The flowsheet (owner, 25 Dec: "the data card with vitals suck"; docs/approved/vitals-flowsheet.md).
test('the bleed talk\'s flowsheet: a column a step of each patient, every number printed once and never over another, nothing moving as it fills', async () => {
  const { loadSource } = await import('../src/decks/source.ts');
  const { flowsheetFrame } = await import('../src/ui/charts/vitals/flowsheet.ts');
  type Sl = { id: string; sameAs?: string; tool?: { kind?: string; course?: [string, string][]; pressures?: boolean; later?: boolean; target?: boolean } };
  const slides = (await loadSource('variceal-bleed')).slides as Sl[];
  const cards = slides.filter((x) => x.tool?.course);
  assert.deepEqual(cards.map((x) => x.id), ['before', 'tear', 'minutes', 'blood', 'band', 'controlled', 'rebleed', 'failure', 'bridge']);
  assert.deepEqual(cards.filter((x) => x.tool!.pressures).map((x) => x.id), ['before', 'band'], 'the pressure slides show pressures, the bleeding ones vital signs');
  assert.ok(!slides.find((x) => x.id === 'tear')!.tool!.later, 'the 48 h value waits until the talk has asked about the hemoglobin');
  const fpAt = (n: number) => ({ hr: 82 + n * 4, sbp: 119 - n * 9, dbp: 68 - n * 3, map: 85 - n * 5, hb: 9.2, hbTo: 7.8, pv: 25.1 - n, whvp: 24.4 - n, fhvp: 6.7, hvpg: 17.7 - n });
  for (const sl of cards) {
    const course = sl.tool!.course!, ids = slides.map((x) => x.id);
    assert.ok(course.every(([id]) => ids.includes(id)), `${sl.id}: every column is a slide of the talk`);
    const now = course.reduce((best, [id], n) => (ids.indexOf(id) <= ids.indexOf(sl.id) ? n : best), 0);
    // (a slide that shows another's state keeps that slide's column: "How much blood" stands on the one unit, his card of 25 Dec)
    assert.equal(course[now]![0], sl.sameAs ?? sl.id, `${sl.id}: the newest column is its own`);
    const moments = course.map(([, name], n) => ({ name, fp: fpAt(n) }));
    eachLook((look) => {
      for (const w of [340, 378, 418, 484, 640]) {
        const spec = { moments, now, pressures: !!sl.tool!.pressures, later: !!sl.tool!.later, target: !!sl.tool!.target };
        const f = flowsheetFrame(spec, ctxOf(look, w));
        judge(f, look, { onCard: false });
        const t = f.shapes.filter((x): x is TextShape => x.k === 'text');
        const box = (x: TextShape) => {
          const wide = measureText(x), x0 = x.anchor === 'middle' ? x.x - wide / 2 : x.x;
          return { x0, x1: x0 + wide, y0: x.y - x.size * 0.75, y1: x.y + x.size * 0.22 };
        };
        for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
          const a = box(t[i]!), b = box(t[j]!);
          const hit = a.x0 < b.x1 - 0.5 && b.x0 < a.x1 - 0.5 && a.y0 < b.y1 - 0.5 && b.y0 < a.y1 - 0.5;
          assert.ok(!hit, `${sl.id} ${w}: "${t[i]!.s}" overlaps "${t[j]!.s}"`);
        }
        const early = flowsheetFrame({ ...spec, now: 0 }, ctxOf(look, w));
        const x = (fr: typeof f) => (fr.shapes.find((q) => q.k === 'text' && q.key === 'head-0') as TextShape).x;
        assert.equal(early.h, f.h, `${sl.id}: the card keeps its height as columns fill`);
        assert.equal(x(early), x(f), `${sl.id}: a column never moves`);
        assert.equal(t.some((q) => q.key === 'hb-later'), !!sl.tool!.later);
        // pressures: the wedged and free numbers with their gradient at each step reached, and no blood pressure (his "instead of BP", 26 Dec)
        if (!sl.tool!.pressures) continue;
        const said = (key: string) => (f.shapes.find((q) => q.k === 'text' && q.key === key) as TextShape | undefined)?.s;
        assert.equal(said(`hvpg-${now}`), (moments[now]!.fp.whvp - moments[now]!.fp.fhvp).toFixed(1), `${sl.id}: HVPG is the printed wedged less the printed free`);
        assert.ok(said(`whvp-${now}`) && said(`fhvp-${now}`) && said(`pv-${now}`) && said(`hr-${now}`), `${sl.id} ${w}: the newest column is whole`);
        assert.ok(!t.some((q) => q.key?.startsWith('bp-') || q.key?.startsWith('hb-') || q.key === 'name-BP'), `${sl.id}: no blood pressure or hemoglobin here`);
      }
    });
  }
});

test('the first patient gets one unit of red cells, and it leaves his hemoglobin inside the target the same slide teaches', async () => {
  // (his card of 25 Dec 2026, "One unit only": two units ended above the 7 to 8 g/dL that "How much blood" teaches)
  const { loadSource } = await import('../src/decks/source.ts');
  const { chainResults } = await import('./chain-results.ts');
  const { fact } = await import('../src/clinical/facts.ts');
  const deck = await loadSource('variceal-bleed');
  const slides = deck.slides as never as { id: string; action?: unknown; tool?: { course?: [string, string][] } }[];
  const at = (id: string) => slides.findIndex((x) => x.id === id);
  const units = (a: unknown) => [a].flat().filter((x) => (x as { fluid?: string } | undefined)?.fluid === 'prbc').length;
  const first = slides.slice(0, at('controlled'));
  assert.equal(first.reduce((n, x) => n + units(x.action), 0), 1, 'one unit in the first patient\'s course');
  assert.deepEqual(slides[at('blood')]!.tool!.course!.map(([, name]) => name).filter((n) => /unit/.test(n)), ['1 unit']);
  const res = await chainResults(slides as never, at('blood'));
  const [lo, hi] = fact('hb.transfuse.target').value as readonly [number, number];
  const after = Number(res[at('blood')]?.fp?.hbTo);
  assert.ok(after >= lo && after < hi + 0.05, `his hemoglobin settles at ${after.toFixed(2)} g/dL, inside ${lo} to ${hi}`);
  assert.equal(after, Number(res[at('oct')]?.fp?.hbTo), '"How much blood" shows the state after the one unit');
});

test('on paper the flowsheet fills the height it is asked for, and each patient prints the fullest chart once', async () => {
  const { flowsheetFrame, flowLabel } = await import('../src/ui/charts/vitals/flowsheet.ts');
  const { supersededCharts } = await import('../src/ui/deck/handout.ts');
  const at = (hr: number, hb: number) => ({ hr, sbp: 100, dbp: 60, map: 73, hb, hbTo: hb - 1 });
  const moments = [{ name: 'Before', fp: at(82, 9.2) }, { name: 'Rupture', fp: at(89, 9.2) }, { name: '1 unit', fp: at(93, 8.9) }];
  const paper = { ...ctxOf('light', 340), paper: true, paperH: 420 };
  const f = flowsheetFrame({ moments, now: 2, later: true }, paper);
  const low = Math.max(...f.shapes.map((s) => ('cy' in s ? s.cy : s.k === 'text' ? s.y : 0)));
  assert.equal(f.h, 420);
  assert.ok(low > 420 - 45, `the last strip stands near the foot, not at ${low}`);
  const svg = (now: number) => `<svg aria-label="${flowLabel({ moments, now, later: true })}" data-now="${now}"></svg>`;
  const charts = [svg(0), svg(1), svg(2)];
  assert.deepEqual([...supersededCharts(charts)], charts.slice(0, 2), 'a projection that differs from step to step does not keep an earlier chart');
});

test('pressure columns: beside a stent the PSG stands alone, a shut hepatic vein gives no number, and no HVPG is said for either', async () => {
  const { flowsheetFrame, flowLabel } = await import('../src/ui/charts/vitals/flowsheet.ts');
  const open = { hr: 82, pv: 25, whvp: 24.4, fhvp: 6.7, hvpg: 17.7, ppg: 19 };
  const moments = [{ name: 'Before', fp: open }, { name: 'TIPS', fp: { ...open, pv: 15, ppg: 9.3, stentFlow: 1.1 } }, { name: 'Shut', fp: { ...open, hvpgValid: 0 } }];
  const spec = { moments, now: 2, pressures: true };
  const by = new Map(flowsheetFrame(spec, ctxOf('light', 340)).shapes.map((s) => [(s as { key?: string }).key, (s as TextShape).s]));
  assert.deepEqual([by.get('hvpg-0'), by.get('whvp-0'), by.get('hvpg-1'), by.get('psg-1'), by.get('hvpg-2')], ['17.7', '24.4', '9.3', 'PSG', '—']);
  for (const k of ['whvp-1', 'fhvp-1', 'whvp-2', 'fhvp-2']) assert.ok(!by.has(k), k);
  assert.match(flowLabel(spec), /TIPS, portosystemic gradient 9\.3,.*Shut, HVPG not measurable,/);
  const stented = flowsheetFrame({ moments: [moments[1]!], now: 0, pressures: true }, ctxOf('light', 340));
  const words = stented.shapes.flatMap((s) => (s.k === 'text' ? [s.s] : []));
  assert.ok(words.includes('PSG') && !words.some((w) => /HVPG|WHVP|FHVP/.test(w)), words.join(' '));
});
