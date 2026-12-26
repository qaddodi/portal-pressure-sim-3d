// Every lens of the menu, walked across every view, on a real patient (owner, 26 Nov: "some of the lenses aren't working in lobule, like origin lens, first pass, etc. check which ones
// aren't working and fix"). Root causes pinned here: the 3D lobule coloured its vessels by inkAt alone, so Blood origin and First pass drew a plain grey (the lanes, inkLanes, were never
// drawn after the flat lobule went, 20 Nov); and it redrew its colours by a hand-kept list of inputs that missed the flows, the reversals, P4 and the reference, so Flow, Velocity, Direction,
// Drop and Change could stay on an old patient's colours. Now one rule colours every vertex (inkAcross) and the colours themselves decide a redraw (inkSignature). Node only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { frameFor } from './b3-frames.ts';
import { UI } from '../src/ui/strings.generated.ts';
import { type LensId, computeLens } from '../src/scene/lenses/model.ts';
import { LENS_VIEWS, lensesFor, shownLens } from '../src/scene/lenses/in-view.ts';
import { legendFor } from '../src/scene/lenses/legend.ts';
import { hexToRgb01, toOklab, type Rgb } from '../src/scene/lenses/oklab.ts';
import { type InkContext, type Seg, clearing, inkAcross, inkAt, inkSignature, laneColours, laneShares, pickStream, streamsOf } from '../src/scene/lobule/ink.ts';
import { lobuleModel, type LobuleModel } from '../src/scene/lobule/model.ts';
import { sinusoidCellSources, sinusoidLumen } from '../src/scene/sinusoid/lens.ts';

const MENU = UI.lenses.map((l) => l.id as LensId);
const STREAMS = new Set<LensId>(['origin', 'firstpass']);
const h = await frameFor('healthy');
const c = await frameFor('cirr-decomp');
const real = (f: typeof h): LobuleModel => lobuleModel({ P: f.frame.Pf ?? f.frame.P, Q: f.frame.Qf ?? f.frame.Q, metrics: f.frame.metrics } as never, h.healthy as never);
const ctxOf = (m: LobuleModel, lens: LensId, o: Partial<InkContext> = {}): InkContext => ({ lens: shownLens('lobule', lens), look: 'light', model: m, ref: Float32Array.from(h.healthy.P), fibSin: 0, ...o });
const key = (x: Rgb) => x.map((v) => Math.round(v * 255)).join(',');
// (the streams melt into each other, docs/approved/origin-blend.md: a colour "is there" when some place across the vessel is within `d` of it in OKLab)
const near = (set: Set<string>, k: string, d: number): boolean => {
  const o = (s: string) => toOklab(s.split(',').map((v) => Number(v) / 255) as Rgb), t = o(k);
  return [...set].some((c) => { const x = o(c); return Math.hypot(x[0] - t[0], x[1] - t[1], x[2] - t[2]) < d; });
};
const ACROSS = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
const SEGS: Seg[] = ['in', 'sin', 'cv'];

test('every menu lens is offered in every view', () => {
  for (const v of LENS_VIEWS) assert.deepEqual(lensesFor(v, MENU), MENU, v);
});

test('Anatomy and Circuit: every menu lens colours the veins of a real patient', () => {
  for (const lens of MENU) {
    const d = computeLens(lens, c.frame as never, 'light', { healthy: h.healthy, ref: Float32Array.from(h.healthy.P) });
    assert.notEqual(d.mode, 0, `${lens} colours the vessels`);
  }
});

test('Lobule: every menu lens colours the vessels; the stream lenses lay their sources side by side across each vessel, in the key\'s colours', () => {
  const m = real(h);
  for (const lens of MENU) {
    const ctx = ctxOf(m, lens);
    for (const seg of SEGS) {
      const across = new Set(ACROSS.map((a) => key(inkAcross(ctx, seg, 0.5, a, [0, 0, 0]))));
      if (STREAMS.has(lens)) {
        const allowed = new Set(streamsOf(lens as 'origin', laneShares(ctx, seg, 0.5, []), { cols: [], w: [] }).cols.map(key));
        // (the streams melt into each other now, docs/approved/origin-blend.md: not every colour across is a source's, but the widest stream's own colour stands at the middle of its lane)
        const st = streamsOf(lens as 'origin', laneShares(ctx, seg, 0.5, []), { cols: [], w: [] });
        let wide = 0; for (let i = 1; i < st.w.length; i++) if (st.w[i]! > st.w[wide]!) wide = i;
        if (st.w[wide]! >= 0.5) {
          const before = st.w.slice(0, wide).reduce((x, y) => x + y, 0), tot = st.w.reduce((x, y) => x + y, 0), mid = (before + st.w[wide]! / 2) / tot * 2 - 1;
          // (a neighbour's soft edge reaches the middle by one part in 255 when the widest lane is only about half the width)
          assert.ok(near(new Set([key(pickStream(st, mid, [0, 0, 0]))]), key(st.cols[wide]!), 0.01), `${lens} ${seg}: the widest stream is itself at the middle of its lane`);
        }
        assert.ok(allowed.size >= 2 || across.size >= 1);
        // (Blood origin: every bed carries several sources; First pass: the sinusoids, halfway through clearing, carry raw and clear side by side, the inlet only raw)
        if (lens === 'origin' || seg === 'sin') assert.ok(across.size >= 2, `${lens} ${seg}: more than one stream across the vessel (was one grey)`);
        const grey = key(inkAt(ctx, seg, 0.5, [0, 0, 0]));
        assert.ok(!across.has(grey) || allowed.has(grey), `${lens} ${seg}: not the plain grey`);
      } else {
        assert.equal(across.size, 1, `${lens} ${seg}: one colour across`);
        assert.equal([...across][0], key(inkAt(ctx, seg, 0.5, [0, 0, 0])), `${lens} ${seg}: inkAt's colour`);
      }
    }
  }
  // the key under each stream lens has a dot for each colour the vessels show
  for (const lens of ['origin', 'firstpass'] as const) {
    const dots = new Set(legendFor(lens, 'light').dots!.map((d) => key(hexToRgb01(d.colour))));
    assert.ok(dots.size >= 4, lens);
  }
});

test('Lobule: whatever a lens reads changes, its colours are redrawn (the signature is the colours), and nothing it does not read redraws them', () => {
  const m = real(h);
  const differs = (lens: LensId, a: Partial<LobuleModel>, o: Partial<InkContext> = {}) => inkSignature(ctxOf(m, lens)) !== inkSignature(ctxOf({ ...m, ...a } as LobuleModel, lens, o));
  assert.ok(differs('flow', { Qs: { ...m.Qs, sin: m.Qs.sin * 3 } }), 'Flow follows the flows');
  assert.ok(differs('velocity', { Qs: { ...m.Qs, sin: m.Qs.sin * 3 } }), 'Velocity follows the flows');
  assert.ok(differs('direction', { rev: { ...m.rev, sin: !m.rev.sin } }), 'Direction follows a reversal');
  assert.ok(differs('drop', { P4: m.P4 - 6 }), 'Drop follows the hepatic vein\'s pressure');
  assert.ok(differs('delta', {}, { ref: Float32Array.from(h.healthy.P, (p) => p - 4) }), 'Change follows the reference\'s values');
  const cm = real(c);
  assert.ok(differs('origin', { lanes: cm.lanes }), 'Blood origin follows the shares');
  assert.ok(!differs('pressure', { Qs: { ...m.Qs, sin: m.Qs.sin * 3 } }), 'Pressure does not redraw for a flow');
});

test('Sinusoid: every menu lens paints the lumen or, for the streams, the red cells', () => {
  for (const f of [h, c]) {
    const m = real(f);
    for (const lens of MENU) {
      const ctx = ctxOf(m, 'pressure');
      const lum = sinusoidLumen(ctx, lens, [0, 0, 0]), cells = sinusoidCellSources(ctx, lens);
      assert.ok(lum.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), lens);
      if (STREAMS.has(lens)) assert.ok(cells && cells.cum.at(-1) === 1, `${lens}: the cells carry the sources`);
      else assert.equal(cells, null, `${lens}: the cells keep their red`);
    }
  }
});

test('the 3D lobule colours every vertex by the one rule and redraws by the colours, not a hand-kept key', () => {
  // (since 10 Dec the vertices are coloured by one kernel, lobule/ink-fill.ts, in the ink worker or on the page; the page works out the table it reads)
  const src = readFileSync(new URL('../src/scene/micro3d/lobule3d.ts', import.meta.url), 'utf8') + readFileSync(new URL('../src/scene/lobule/ink-fill.ts', import.meta.url), 'utf8');
  assert.match(src, /const key = inkSignature\(ctx\), keyChanged = key !== this\.inkKey;/);
  // (inkAcross's own pick from the streams it works out, kept once per place along the vessel: ink.ts pickStream)
  assert.match(src, /streamsOf\(ctx\.lens as 'origin' \| 'firstpass', sh, [\s\S]*pickStream\(st\[seg \* \(INK_N \+ 1\) \+ j\]!, across, out\);/);
  assert.match(src, /ac = lut\.lanes \? p\.ac : null/, 'the streams are laid by each vertex\'s place across');
  assert.match(src, /for \(const sk of p\.skins\)/, 'a junction blends each arm\'s streams');
  assert.doesNotMatch(src, /m\.P1\.toFixed\(1\)/, 'the hand-kept key is gone');
});

test('First pass: the gut blood is one stream that turns smoothly from raw at the portal venule to clear at the central vein, the hepatic artery\'s blood beside it all the way', () => {
  const m = real(h), ctx = ctxOf(m, 'firstpass'), cols = laneColours('firstpass');
  const ha = key(cols[3]!), raw = key(cols[0]!), clear = key(cols[1]!);
  // the gut stream's cleared share along the sinusoid (w 1 the portal end, 0 the central vein) only grows toward the vein, and its colour is clearing() of it
  let last = -1;
  for (let i = 0; i <= 10; i++) {
    const w = 1 - i / 10, f = laneShares(ctx, 'sin', w, []), k = f[1]! / (f[0]! + f[1]!);
    assert.ok(k >= last - 1e-9, `cleared share grows toward the vein (${k} at w ${w})`); last = k;
    const st = streamsOf('firstpass', f, { cols: [], w: [] });
    assert.equal(key(st.cols[0]!), key(clearing(k)));
    const across = new Set(ACROSS.map((a) => key(inkAcross(ctx, 'sin', w, a, [0, 0, 0]))));
    assert.ok(near(across, ha, 0.12), `the hepatic artery's blood runs beside it at w ${w}`);
    assert.ok(near(across, key(clearing(k)), 0.06), `one gut stream at w ${w}, never a raw lane beside a clear one`);
    if (k > 0.02 && k < 0.98) assert.ok(!across.has(raw) && !across.has(clear), `halfway it is between the two, not either (w ${w})`);
  }
  const pv = new Set(ACROSS.map((a) => key(inkAcross(ctx, 'pv', 0, a, [0, 0, 0])))), cv = new Set(ACROSS.map((a) => key(inkAcross(ctx, 'cv', 1, a, [0, 0, 0]))));
  assert.ok(near(pv, raw, 0.03) && !near(pv, ha, 0.1), 'the portal venule: raw gut blood, no arterial yet');
  assert.ok(near(cv, clear, 0.06) && near(cv, ha, 0.12), 'the central vein: cleared gut blood mixed with the arterial');
});

test('the big vessels take the stream lenses too: the portal venule portal, the arteriole the hepatic artery\'s, the central vein mixed', () => {
  const m = real(h), ctx = ctxOf(m, 'origin'), cols = laneColours('origin');
  const pv = new Set(ACROSS.map((a) => key(inkAcross(ctx, 'pv', 0, a, [0, 0, 0])))), cv = new Set(ACROSS.map((a) => key(inkAcross(ctx, 'cv', 1, a, [0, 0, 0]))));
  assert.ok(pv.size >= 2 && !near(pv, key(cols[3]!), 0.1), 'the portal venule: the portal sources side by side');
  assert.ok(cv.size >= 3 && near(cv, key(cols[3]!), 0.12), 'the central vein: every source mixed, the arterial among them');
  assert.equal(key(inkAt(ctx, 'art', 0.5, [0, 0, 0])), key(cols[3]!), 'an arteriole under Blood origin is the hepatic artery\'s blood');
  assert.notEqual(key(inkAt(ctxOf(m, 'pressure'), 'art', 0.5, [0, 0, 0])), key(cols[3]!), 'under the other lenses it keeps the artery\'s tone');
});
