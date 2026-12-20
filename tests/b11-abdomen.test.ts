import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { EngineFrame } from '../src/engine/hales/host/protocol.d.ts';
import { rateText, abView, dialFrame, riseTxt, RATE_ARROW, albuminText, albuminTip, albuminLine } from '../src/ui/tests/abdomen/model.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { iapReading } from '../src/ui/tests/kit/abdomen-slice.js';
import { paletteOf } from '../src/ui/charts/palette.ts';

async function frameFor(preset: string): Promise<{ frame: EngineFrame & { params: unknown } }> {
  const out: Array<{ type: string } & Record<string, unknown>> = [];
  const core = createCore((m: never) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'preset', id: preset, reqId: 1 });
  core.dispose();
  const frames = out.filter((m) => m.type === 'frame');
  const loaded = out.find((m) => m.type === 'presetLoaded') as unknown as { params: unknown };
  return { frame: { ...(frames[frames.length - 1] as unknown as EngineFrame), params: loaded.params } };
}

const words = (f: { shapes: readonly { k: string; s?: string }[] }) => f.shapes.filter((s) => s.k === 'text').map((s) => s.s);

test('a decompensated patient has ascites to tap: the litres, its grade, SAAG as serum − fluid albumin, the pressure band', async () => {
  const { frame } = await frameFor('cirr-decomp');
  const v = abView(frame.metrics, frame.params, 300)!;
  assert.ok(v.tapped && v.fluid, 'there is fluid');
  assert.equal(v.grade, 'Ascites'); assert.ok(!/Grade/.test(v.grade + v.gradeTip), 'a gauge gives the volume, never a clinical grade');
  assert.match(v.trend, /mL a day · (steady|building up|resolving)$/);
  const [saag, prot, alb] = [v.saag, v.protein, v.albumin];
  assert.ok(+saag >= 1.1, `SAAG ${saag} g/dL is portal`);
  assert.ok(+prot < 3 && +alb < 2);
  assert.match(v.tipSaag!, /^SAAG \d\.\d − \d\.\d = \d\.\d g\/dL\. SAAG ≥1\.1 g\/dL indicates portal hypertension\.$/);
  assert.equal(v.rate, '300 mL/day'); assert.equal(v.rateDir, 'up');
  assert.ok(v.fill > 0.15 && v.fill <= 0.85, `the belly fills to ${v.fill}`);
});

test('a healthy patient has no fluid: dashes in the tiles, the empty belly, the Drain button off', async () => {
  const { frame } = await frameFor('healthy');
  const v = abView(frame.metrics, frame.params, null)!;
  assert.equal(v.tapped, false); assert.equal(v.fill, 0);
  assert.deepEqual([v.saag, v.protein, v.albumin], ['—', '—', '—']);
  assert.equal(v.tipSaag, null); assert.equal(v.rate, '');
  assert.equal(v.iapSev, 'ok');
  assert.equal(abView(null, null, null), null);
});

test('the belly is its own element, its fluid written whole; the pressure is one figure row with its rating word only when it is high', async () => {
  const { frame } = await frameFor('cirr-decomp');
  const v = abView(frame.metrics, frame.params, 300)!;
  // instruments.js riseTxt: the fluid risen by whole percents
  assert.equal(riseTxt(0), '0px 100%'); assert.equal(riseTxt(0.85), '0px 15%'); assert.equal(riseTxt(v.fill), `0px ${100 - Math.round(v.fill * 100)}%`);
  assert.deepEqual(RATE_ARROW, { up: '▲', down: '▼', steady: '' });
  assert.equal(v.iapNum, `${v.iapV} mmHg`);
  assert.equal(v.iapRate, v.iapSev === 'ok' ? '' : v.iapSev === 'caution' ? 'High' : 'Very high');
});

test('albumin: optional up to 5 L, advised above it unless given, 8 g a litre', () => {
  assert.equal(albuminText(5, false), 'Optional'); assert.equal(albuminText(6, false), 'Advised'); assert.equal(albuminText(6, true), '48 g');
  assert.match(albuminTip(7, true), /^For >5 L, give albumin \(56 g, 8 g per liter/);
  // the Albumin settings row's small line: the grams when it is on, and what the rule says for these litres
  assert.equal(albuminLine(5, true), '40 g · optional for ≤5 L'); assert.equal(albuminLine(6, true), '48 g · advised for >5 L');
  assert.equal(albuminLine(5, false), 'Optional for ≤5 L'); assert.equal(albuminLine(6, false), 'Advised for >5 L');
});

test('the balance is a plain "N mL/day" once there is fluid, and nothing while the pool is under 0.5 L (C15)', () => {
  assert.equal(rateText(2100, 1.2), '2,100 mL/day');
  assert.equal(rateText(-300, 1.2), '300 mL/day');
  assert.equal(rateText(0, 1.2), 'Steady');
  assert.equal(rateText(2100, 0.2), '');
  assert.equal(rateText(null, 1.2), '');
});

test('the dial is a frame (the knob and arcs, in every look): back beside the belly on Mohammad\'s ruling of 3 Dec 2026', async () => {
  const { frame } = await frameFor('cirr-decomp');
  const v = abView(frame.metrics, frame.params, 300)!;
  for (const look of ['light', 'soft', 'dark', 'navy', 'black'] as const) {
    const pal = paletteOf(look);
    const d = dialFrame(v.iap, v.iap, 95, 160, pal);
    assert.ok(words(d).includes(v.iapV) && words(d).includes('IAP') && words(d).includes('mmHg'));
    assert.ok(d.shapes.some((s) => (s as { key?: string }).key === 'band-ok'));
  }
  const high = dialFrame(24, 24, 60, 128, paletteOf('light'));
  assert.ok(high.shapes.some((s) => (s as { key?: string }).key === 'live-danger'), 'above 20 the red arc is lit');
  assert.ok(!dialFrame(5, 5, 60, 128, paletteOf('light')).shapes.some((s) => (s as { key?: string }).key === 'live-caution'));
});

test('pressure bands follow raw IAP across both cutoffs, with matching dial ink, words and accessible name', () => {
  const pal = paletteOf('light');
  for (let i = 0; i <= 3500; i++) {
    const iap = i / 100, { n, position } = iapReading(iap);
    const expected = iap < 12 ? 'Normal' : iap < 20 ? 'High' : 'Very high';
    const sev = iap < 12 ? 'ok' : iap < 20 ? 'caution' : 'danger';
    const v = abView({ ascites: { volume: 2000, iap, grade: 1, albumin: 1, totalProtein: 2, ratePerDay: 0 } }, { albumin: 3 }, null)!;
    const frame = dialFrame(iap, position, 110, 185, pal);
    assert.deepEqual([v.iapSev, v.iapWord, v.iapV], [sev, expected, n]);
    if (n.startsWith('<')) {
      assert.ok(iap < +n.slice(1) && +n.slice(1) - iap <= 0.051);
    } else {
      assert.ok(Math.abs(+n - iap) <= 0.5);
      assert.equal(+n < 12, iap < 12);
      assert.equal(+n < 20, iap < 20);
    }
    for (const mark of frame.shapes) {
      if (mark.k === 'circle') assert.deepEqual(mark.pen?.color, pal.tok(sev));
      if (mark.k === 'text' && mark.key === 'word') assert.equal(mark.s, expected);
      if (mark.k !== 'text' || mark.key !== 'n') continue;
      assert.equal(mark.s, n);
      const width = measure(n, mark.size, mark.weight) + (mark.ls ?? 0) * mark.size * n.length;
      assert.ok(mark.x + width / 2 <= frame.w, `${n} fits inside the dial`);
    }
    assert.equal(frame.label, `Intra-abdominal pressure ${n.replace('<', 'less than ')} mmHg, ${expected.toLowerCase()}`);
  }
});

// The dial's readout never overlaps itself (iPhone, 21 Nov: "19 mmHg is overlapping"): the unit stood at a fixed place while its size grows when the dial is drawn small, so it rode up into the digits.
test('the dial\'s number, unit, word, key and the 12 and 20 marks keep clear of each other at every size and reading', () => {
  type T = { k: string; s: string; x: number; y: number; size: number; key?: string };
  for (const w of [50, 56, 60, 66, 70, 76, 90, 110]) for (const iap of [3, 11.6, 11.99, 12, 19, 19.8, 19.99, 20, 24, 30]) {
    const f = dialFrame(iap, iap, w, Math.round((w * 128) / 76), paletteOf('light'));
    const ts = f.shapes.filter((s) => s.k === 'text') as unknown as T[];
    const box = (t: T) => { const hw = 0.5 * t.s.length * 0.58 * t.size, hh = 0.36 * t.size; return { l: t.x - hw, r: t.x + hw, t: t.y - hh, b: t.y + hh, n: t.key! }; };
    const bs = ts.map(box);
    for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i]!, b = bs[j]!;
      assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `w ${w}, IAP ${iap}: ${a.n} overlaps ${b.n}`);
    }
    const n = bs.find((b) => b.n === 'n')!, u = bs.find((b) => b.n === 'unit')!;
    assert.ok(u.t - n.b >= 1.5, `w ${w}: a clear gap under the digits (${(u.t - n.b).toFixed(1)} px)`);
  }
});

test('a slide\'s paracentesis says the litres removed and the albumin: 6 to 8 g per liter over 5 L, optional under it', async () => {
  const { tapWords } = await import('../src/ui/tests/abdomen/model.ts');
  assert.deepEqual(tapWords(0), { removed: '0.0 L removed', dose: 'Albumin optional under 5 L' });
  assert.equal(tapWords(5).dose, 'Albumin optional under 5 L');
  assert.deepEqual(tapWords(5.9), { removed: '5.9 L removed', dose: 'Albumin 35 to 47 g (6 to 8 g per liter)' });
  assert.equal(tapWords(6).dose, 'Albumin 36 to 48 g (6 to 8 g per liter)');
});
