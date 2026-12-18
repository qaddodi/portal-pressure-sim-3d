// Portal day 5 (4 Dec 2026, iPhone): with deep breathing the PV, WHVP and FHVP lines swung, but the numbers at their ends (17.7, 16.3, 5.5) and the caliper across the gap never moved.
// Root cause: beatFrame printed each line's number and set the caliper from the card's readings (the slide's pinned means, or the live shown means: averaged over a whole breath), never from
// the line itself. Now each line's number and the caliper read the line at "now" (traceEnd: the line's own end), on every card size; the HVPG stays the measured mean.
// Portal day 7: holding "Hold to strain" raised the figure while the tiles stood at 17.7 and 113/72: the cards read only the slide's pinned state. While the strain plays the model away from
// the slide's state (pin.ts setSlideLive), every reading that went through the pin reads the live model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SampleFeed, CHANNELS } from '../src/ui/tests/feed.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { beatFrame, traceEnd } from '../src/ui/tests/slide/beat-frame.ts';
import { fmt } from '../src/ui/charts/fmt.ts';
import { setSlidePin, setSlideLive, slideFp, pinnedAt, pinnedStiff } from '../src/ui/tests/slide/pin.ts';
import { readFrame } from '../src/ui/tests/slide/reads.ts';
import type { Shape, TextShape } from '../src/ui/charts/scene.ts';

// a deep-breathing patient: every pressure swings ±2.5 mmHg on a 4 s breath, with a beat's ripple on top (whose mean over a beat is 0)
const MEAN: Record<string, number> = { whvp: 16.3, RHV: 5.5, CONF: 17.7, hvpg: 10.8 };
const breath = (t: number) => 2.5 * Math.sin((2 * Math.PI * t) / 4);
function recorded(secs: number): SampleFeed {
  const f = new SampleFeed(), o: Record<string, number[]> = { t: [] };
  for (const k of CHANNELS) o[k] = [];
  for (let i = 0; i < secs * 100; i++) {
    const t = i / 100, ph = (t / (60 / 82)) % 1, b = 0.4 * Math.sin(2 * Math.PI * ph);
    o.t!.push(t); o.ph!.push(ph);
    for (const k of CHANNELS) if (k !== 'ph') o[k]!.push(k in MEAN ? MEAN[k]! + (k === 'hvpg' ? 0 : breath(t) + b) : 0);
  }
  f.adopt({ jump: false, samples: o } as never);
  return f;
}
const asRec = (f: SampleFeed) => ({ t: f.t, ch: f.ch, binT: f.binT, bin: f.bin, beats: f.beat.times, days: f.days, calm: (k: string) => f.calmOf(k) });
const NOW = { whvp: 16.3, fhvp: 5.5, pv: 17.7, hr: 82, hvpg: 10.8 };
const pal = paletteOf('dark');
const rec = asRec(recorded(40));
const at = (head: number, w: number, h: number, headed: boolean) => beatFrame({ rec: rec as never, head, now: NOW, before: null, ekg: true, noPv: false, headed }, { w, h, pal }).frame.shapes;
const txt = (sh: readonly Shape[], key: string) => (sh.find((s) => s.k === 'text' && s.key === key) as TextShape | undefined)?.s;
const lineY = (sh: readonly Shape[], key: string) => { const l = sh.find((s) => s.k === 'line' && 'key' in s && s.key === key) as { y1: number } | undefined; return l?.y1; };
// (heads a quarter breath apart: 33 s is the breath's top, 35 s its foot)
const TOP = 33.0, FOOT = 35.0;

// iPhone 18 Pro and Pro Max cards, an iPad card, a Mac card (the narrow layout prints at the lines' ends, the wide one in a column)
for (const [w, h, name] of [[356, 250, 'iPhone 402'], [392, 250, 'iPhone 440'], [470, 250, 'iPad'], [620, 280, 'Mac']] as const) {
  for (const headed of [true, false]) {
    test(`${name} (w ${w}, ${headed ? 'slide' : 'unheaded'}): each line's number and the caliper follow the line through a breath; the HVPG stays the measured one`, () => {
      const a = at(TOP, w, h, headed), b = at(FOOT, w, h, headed);
      const keys = a.some((s) => 'key' in s && s.key === 'ev-PV') ? ['ev-PV', 'ev-WHVP', 'ev-FHVP'] : ['v-PV', 'v-WHVP', 'v-FHVP'];
      for (const [k, ch] of [[keys[0]!, 'CONF'], [keys[1]!, 'whvp'], [keys[2]!, 'RHV']] as const) {
        const ta = txt(a, k), tb = txt(b, k);
        assert.ok(ta && tb, `${k} drawn`);
        assert.equal(ta, fmt(traceEnd(rec as never, ch, TOP), 1), `${k} is the line's own value at the breath's top`);
        assert.equal(tb, fmt(traceEnd(rec as never, ch, FOOT), 1), `${k} is the line's own value at the breath's foot`);
        assert.ok(Number(ta) - Number(tb) > 3, `${k} swings with the breath (${ta} → ${tb})`);
      }
      // the caliper moves with the lines: its ends stand lower on screen at the breath's foot
      assert.ok(lineY(b, 'cal-a')! - lineY(a, 'cal-a')! > 10 && lineY(b, 'cal-b')! - lineY(a, 'cal-b')! > 10, 'the caliper follows the lines');
      // the HVPG, wherever it is printed, is the measured mean, the same at both heads
      const hv = (sh: readonly Shape[]) => sh.filter((s): s is TextShape => s.k === 'text' && /10\.8|HVPG \d/.test(s.s)).map((s) => s.s);
      assert.deepEqual(hv(a), hv(b));
      if (!headed) assert.ok(hv(a).some((s) => /10\.8/.test(s)), 'the unheaded card names the measured HVPG');
    });
  }
}

test('traceEnd is where the drawn line ends: its last tenth of a second up to "now", so the number and caliper never lag the line', () => {
  for (const head of [30.1, 30.3, 30.5, 33]) {
    const want = 16.3 + breath(head) + 0.4 * Math.sin(2 * Math.PI * ((head / (60 / 82)) % 1));
    assert.ok(Math.abs(traceEnd(rec as never, 'whvp', head) - want) < 0.35, `${head}: ${traceEnd(rec as never, 'whvp', head)} vs ${want}`);
  }
  assert.ok(Number.isNaN(traceEnd({ t: [], ch: {}, beats: [] } as never, 'whvp', 1)));
});

test('while a strain plays the model away from the slide (setSlideLive, slide-live.ts), every reading through the pin reads the live model, and the slide\'s own numbers come back after', () => {
  const fp = { pv: 17.7, whvp: 16.3, fhvp: 5.5, hvpg: 10.8, lsm: 22, at: { P: [17.7, 5.5], Q: [1, 1] } };
  const frame = { P: [25, 9], Pf: [24.4, 8.8], Q: [1, 1], Qf: [1, 1], metrics: { pv: 24.4 } };
  setSlidePin(fp);
  assert.equal(readFrame(frame)!.P[0], 17.7);
  assert.equal(pinnedStiff('liver'), 22);
  setSlideLive('day/strain');
  assert.equal(slideFp(), null);
  assert.equal(pinnedAt(), null);
  assert.equal(pinnedStiff('liver'), null);
  assert.equal(readFrame(frame)!.P[0], 24.4, 'the live shown pressure');
  setSlideLive(null);
  assert.equal(readFrame(frame)!.P[0], 17.7);
  setSlidePin(null);
});

test('the Valsalva slide names the portal vein on the figure, so its pressure is seen rising with the strain (Portal day 7: "nothing labels on figure")', async () => {
  const { loadAgDeck } = await import('../src/decks/ag/index.ts');
  const { figurePlan } = await import('../src/ui/deck/figure-plan.ts');
  const s = (await loadAgDeck('day' as never)).slides.find((x) => x.id === 'strain')!;
  assert.ok(figurePlan(s as never).labels.includes('CONF'));
});

// Every slide of every talk (Mohammad, 4 Dec: "every fix ... root and fix it everywhere on every slide"): every beat-by-beat slide (all drawn by beatFrame, tested above at every size)
// and every strain slide (all through strain-live.ts, tested above) is listed, and each strain slide names its key readings on the figure.
test('every talk: each beat-by-beat slide and each strain slide goes through the one fixed path, and each strain slide names its key readings on the figure', async () => {
  const { ALL_TALKS } = await import('./core-walk.ts');
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const { copiedSlideOf } = await import('../src/scene/labels/deck-link.ts');
  const { figurePlan } = await import('../src/ui/deck/figure-plan.ts');
  const { TERM_STATIONS } = await import('../src/scene/labels/stations.ts');
  const beats: string[] = [], strains: string[] = [];
  for (const id of ALL_TALKS) {
    const d = await loadBuiltin(id);
    assert.ok(d, id);
    for (const s of d!.slides) {
      const c = copiedSlideOf(id, s) as { tool?: { kind?: string; range?: string }; key?: string[] } | undefined;
      if (c?.tool?.kind === 'trace' && c.tool.range === 'beats') beats.push(`${id}/${s.id}`);
      if (s.controls?.strain) {
        strains.push(`${id}/${s.id}`);
        const labels = c ? figurePlan(c as never).labels : [];
        for (const k of c?.key ?? []) for (const st of TERM_STATIONS[k] ?? []) assert.ok(labels.includes(st), `${id}/${s.id}: the key reading ${k} is named on the figure (${st})`);
      }
    }
  }
  assert.ok(beats.length > 0 && strains.length > 0, `beats ${beats.length}, strains ${strains.length}`);
});

// Design lead ruling A7 (14 Dec, day p4): on paper the card keyed one breath's line ends (19.6, 18.1, 7.9) under words that cite the means, and printed no HVPG (its header is the screen's).
// On paper the key and the caliper read the slide's settled readings, every pressure whole, and the HVPG stands once, on the card.
for (const [w, h, name] of [[356, 250, 'narrow'], [620, 280, 'wide']] as const) {
  test(`on paper (${name}): the key and the caliper are the slide's settled readings, whole, the same at any breath; the HVPG printed once`, () => {
    const paper = (head: number) => beatFrame({ rec: rec as never, head, now: NOW, before: null, ekg: true, noPv: false, headed: false, paper: true }, { w, h, pal }).frame.shapes;
    const a = paper(TOP), b = paper(FOOT);
    const keys = a.some((s) => 'key' in s && s.key === 'ev-PV') ? ['ev-PV', 'ev-WHVP', 'ev-FHVP'] : ['v-PV', 'v-WHVP', 'v-FHVP'];
    for (const [k, v] of [[keys[0]!, NOW.pv], [keys[1]!, NOW.whvp], [keys[2]!, NOW.fhvp]] as const) {
      // (the free pressure is the printed wedge less the printed HVPG where that is only the last digit's rounding: 15 Dec, H3)
      const low = Math.round(NOW.whvp) - Math.round(NOW.hvpg), want = k.endsWith('FHVP') && Math.abs(low - v) <= 1.001 ? low : Math.round(v);
      assert.equal(txt(a, k), String(want), `${k} is the settled reading, whole`);
      assert.equal(txt(b, k), txt(a, k), `${k} does not swing with a breath`);
    }
    assert.equal(lineY(a, 'cal-a'), lineY(b, 'cal-a'), 'the caliper stands still');
    const hv = a.filter((s): s is TextShape => s.k === 'text' && (/^HVPG \d/.test(s.s) || s.key === 'big-mmHg'));
    assert.equal(hv.length, 1, `the HVPG once: ${hv.map((s) => s.s).join(' | ')}`);
    assert.match(hv[0]!.s, /(^|\s)11$/, 'whole, as every gradient on paper');
    assert.ok(!a.some((s) => s.k === 'text' && /\d\.\d/.test(s.s)), 'no pressure with a decimal on the printed card');
  });
}
