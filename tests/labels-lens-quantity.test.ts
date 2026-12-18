// Mohammad, 4 Dec (bug hunt M4, his pick "The drop the key names"): under the Pressure drop key every station printed its absolute pressure, and under Congestion too, though both keys say mmHg
// of another quantity (the pressure lost along a vessel; the pressure above healthy). M5: the Lobule and the Sinusoid printed a pressure under Oxygen and Flow. One rule now, judged here for every lens
// in every view that prints a station's number (the Anatomy, the Circuit, the Lobule, the Sinusoid): the number a label prints is of the quantity the key in force names, in the key's unit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { EDGES, NODES } from '../src/engine/hales/portal/topology.js';
import { LENS_IDS } from '../src/scene/lenses/model.ts';
import { shownLens } from '../src/scene/lenses/in-view.ts';
import { KEY_UNIT } from '../src/scene/labels/unit-rule.ts';
import { CHAMBERS, StationExtras, dropVessel, readingLensOf, type ReadEnv } from '../src/scene/labels/readings.ts';
import { STATIONS } from '../src/scene/labels/stations.ts';
import { MICRO_UNIT, microLensOf, microNumber } from '../src/scene/lobule/lens-reading.ts';
import { readingText } from '../src/scene/lobule/captions.ts';
import { readings } from '../src/scene/sinusoid/captions.ts';

/** What each key counts, and the unit it names (unit-rule.ts KEY_UNIT; velocity's key says "vs normal", so its labels say cm/s). */
const QUANTITY: Record<string, { q: string; unit: string }> = {
  pressure: { q: 'pressure', unit: 'mmHg' }, delta: { q: 'delta', unit: 'mmHg' }, since: { q: 'delta', unit: 'mmHg' },   // (UI review 4 Dec, B-02: the signed change)
  drop: { q: 'drop', unit: 'mmHg' }, heat: { q: 'heat', unit: 'mmHg' }, flow: { q: 'flow', unit: 'L/min' }, oxygen: { q: 'oxygen', unit: '%' }, velocity: { q: 'velocity', unit: 'cm/s' },
};
const NI = new Map((NODES as { id: string }[]).map((n, i) => [n.id, i]));
const edges = EDGES as { id: string; from: string; to: string }[];

const healthy = await (async () => {
  let h: { P: number[]; Q: number[] } | null = null;
  const core = createCore((m: { type: string }) => { if (m.type === 'healthy') h = m as never; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'healthyProfile', reqId: 1 });
  core.dispose();
  return h!;
})();

test('the lens table: every lens with a key in a unit gives the labels a reading of that quantity, in that unit', () => {
  for (const lens of LENS_IDS) {
    const want = QUANTITY[lens];
    if (!want) { assert.equal(readingLensOf(lens), 'pressure', `${lens}: a key with no quantity of its own leaves the pressure`); continue; }
    assert.equal(readingLensOf(lens), want.q, `${lens}: the Anatomy's labels print the ${want.q}`);
    if (KEY_UNIT[lens]) assert.ok(want.unit.startsWith(KEY_UNIT[lens]!), `${lens}: the key names ${KEY_UNIT[lens]}, the labels' quantity is in ${want.unit}`);
    const ml = microLensOf(shownLens('lobule', lens));
    assert.equal(ml, want.q, `${lens}: the Lobule's and the Sinusoid's names print the ${want.q}`);
    // (velocity's key says "vs normal", no unit: the micro views print the speed against normal, "84% of normal"; the Anatomy prints the Doppler's cm/s)
    if (want.q !== 'velocity') assert.ok(MICRO_UNIT[ml].startsWith(want.unit), `${lens}: in ${want.unit}`);
    else assert.equal(MICRO_UNIT[ml], '% of normal');
  }
});

test('the Anatomy: under every lens each station prints the quantity its key names (the drop along its vessel, its pressure above healthy, its flow, its saturation, its pressure)', () => {
  const sick = { P: healthy.P.map((p) => p + 6), Q: healthy.Q, D: [] as number[] };   // (every pressure 6 above healthy: Congestion reads 6.0 everywhere, the drops are unchanged)
  const env = (lens: string): ReadEnv => ({ f: sick, healthy: { Q: healthy.Q }, refP: healthy.P, lens, cmp: false, presenting: true, selected: false, lit: false, veinShown: () => true, params: {} });
  let n = 0;
  for (const st of STATIONS) {
    if (!st.node || st.id === 'HA' || !NI.has(st.node)) continue;
    const i = NI.get(st.node)!, P = sick.P[i]!;
    for (const lens of LENS_IDS) {
      const ex = new StationExtras().read(st.node, P, env(lens));
      const want = QUANTITY[lens]?.q ?? 'pressure';
      assert.equal(ex.lens, want, `${st.id} under ${lens}`);
      n++;
      if (lens === 'drop' && CHAMBERS.has(st.node)) {
        // (a heart chamber is a pool, not a vessel: no drop of its own, never the IVC's; owner's audit 14 Dec 2026, "Right atrium 11.9 mmHg drop")
        assert.equal(dropVessel(st.node, sick.Q, () => true), -1, `${st.id}: a chamber has no vessel`);
        assert.equal(ex.number, '—', `${st.id}: a chamber prints no drop`);
        assert.equal(ex.unit, '', `${st.id}: and no unit for one`);
      } else if (lens === 'drop') {
        const k = dropVessel(st.node, sick.Q, () => true), e = edges[k]!;
        const d = Math.abs(sick.P[NI.get(e.from)!]! - sick.P[NI.get(e.to)!]!);
        assert.equal(ex.number, d.toFixed(1), `${st.id}: the drop along ${e.id}`);
        assert.notEqual(ex.number, P.toFixed(1), `${st.id}: not its pressure`);
      }
      if (lens === 'heat') assert.equal(ex.number, '6.0', `${st.id}: 6 above healthy`);
      if (lens === 'delta' || lens === 'since') assert.equal(ex.number, '+6.0', `${st.id}: the change, signed`);
      if (want === 'pressure') assert.equal(ex.number, null, `${st.id} under ${lens}: its own pressure stands`);
      if (want !== 'pressure' && want !== 'velocity') assert.ok(ex.number != null && ex.number !== '', `${st.id} under ${lens}: a number of its own`);
    }
  }
  assert.ok(n > 150, `${n} station × lens readings judged`);
  assert.ok(CHAMBERS.has('RA') && STATIONS.some((st) => st.node === 'RA'), 'the right atrium is a chamber station, judged above');
});

test('the Anatomy: a station named for a vessel prints the drop along that vessel; a healthy patient reads no congestion', () => {
  const env = (lens: string): ReadEnv => ({ f: { P: healthy.P, Q: healthy.Q, D: [] }, healthy: { Q: healthy.Q }, refP: healthy.P, lens, cmp: false, presenting: false, selected: true, lit: false, veinShown: () => true, params: {} });
  const pv = edges.find((e) => e.id === 'PV_TRUNK')!;
  const conf = new StationExtras().read('CONF', healthy.P[NI.get('CONF')!]!, { ...env('drop'), key: 'drop' });
  assert.equal(conf.number, Math.abs(healthy.P[NI.get(pv.from)!]! - healthy.P[NI.get(pv.to)!]!).toFixed(1));
  // (13 Dec, his pick on HVPG 13: a drop is not the vessel's pressure, so the label names it under the key too; tests/lens-unit-says-quantity.test.ts)
  assert.equal(conf.unit, 'mmHg drop', 'a selected label under the Pressure drop key still says it is a drop');
  assert.equal(new StationExtras().read('CONF', healthy.P[NI.get('CONF')!]!, { ...env('heat'), key: null }).number, '0.0');
});

test('the Lobule and the Sinusoid: under every lens the three stations print the quantity the key names', () => {
  const M = { P1: 15.2, P2: 13.9, P3: 6.1, P4: 5.0, oxy: [0.82, 0.74, 0.58] as [number, number, number], Qs: { pre: 14, sin: 14, post: 16 }, Q0: { pre: 20, sin: 14, post: 10 }, lymph: 0.6, lyProt: 0.8 };
  const ref = new Array(NODES.length).fill(0) as number[];
  ref[NI.get('RPV')!] = 7; ref[NI.get('SIN_R')!] = 6; ref[NI.get('CV_R')!] = 6.5;
  const want = {
    pressure: ['15.2', '13.9', '6.1'], drop: ['1.3', '7.8', '1.1'], heat: ['8.2', '7.9', '0.0'], delta: ['+8.2', '+7.9', '−0.4'], oxygen: ['82', '74', '58'], flow: ['0.8', '0.8', '1.0'], velocity: ['70', '100', '160'],
  } as const;
  for (const lens of LENS_IDS) {
    const ml = microLensOf(shownLens('lobule', lens));
    const w = want[ml];
    (['P1', 'P2', 'P3'] as const).forEach((at, k) => {
      assert.equal(microNumber(at, ml, M, ref), w[k], `${lens}: ${at}`);
      assert.equal(readingText(at, M, false, false, false, ml, ref), w[k], `${lens}: the Lobule's ${at}`);
    });
    const s = readings(M, 0.5, false, microLensOf(shownLens('sinusoid', lens)), ref);
    assert.deepEqual([s.inValue, s.sin, s.outValue], [...w], `${lens}: the Sinusoid's three readings`);
  }
  assert.equal(readingText('P2', M, false, true, true, 'oxygen', null), '74% O₂', 'a saturation says its unit as the zones write theirs');
  // (a drop or an excess says what it is where the label says a unit: the card beside it may quote the pressure itself, Two lesions 8.2: 37.3 mmHg in the words, 27.8 above healthy on the figure; 13 Dec critique H1)
  assert.equal(readingText('P2', M, false, true, true, 'drop', null), '7.8 mmHg drop');
  assert.equal(readingText('P1', M, false, true, true, 'heat', ref), '8.2 mmHg above healthy');
  assert.equal(readingText('P1', M, false, true, true, 'pressure', null), '15.2 mmHg');
  assert.equal(readingText('P1', M, false, true, true, 'velocity', null), '70% of normal', 'a speed under the "vs normal" key says what it is against');
});

test('every view that prints a station number reads the lens through the one rule', () => {
  const src = (f: string) => readFileSync(f, 'utf8');
  assert.ok(src('src/scene/lobule/LobuleCaptions.tsx').includes('pUnit(), lensNow(), refNow())'));
  assert.ok(src('src/scene/sinusoid/SinusoidCaptions.tsx').includes('isPortrait, pUnit(), lensNow(), refNow(), cel.sinus.inletWords)'));
  assert.match(src('src/scene/circuit/CircuitCaptions.tsx'), /dropAt\(/);
  assert.match(src('src/scene/circuit/CircuitCaptions.tsx'), /heatAt\(/);
});
