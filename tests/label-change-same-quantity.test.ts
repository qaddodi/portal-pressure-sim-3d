// Sites 9 (capture 127c8584), failing heart: "Right sinusoids 20.7  +13.4 vs healthy" while the healthy slide prints 6.9 for the same label: 20.7 − 6.9 = 13.8. A station prints its bottom bar's reading (the
// wedged pressure for the sinusoids), but its change was counted from the healthy NODE pressure (7.3). A label's change is its number less the healthy patient's number of the same kind, at every station
// that prints a bar reading, for every patient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { StationExtras, type ReadEnv } from '../src/scene/labels/readings.ts';
import { refStationP } from '../src/ui/action/read.ts';
import { EarlierReads, setEarlierFp, EARLIER_ON, EARLIER_OFF } from '../src/scene/labels/earlier.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { comparedStations } from '../src/ui/deck/compared.ts';

test('every bar station: the change is its printed number less the healthy printed number', async () => {
  let healthy: { P: number[]; Q: number[]; metrics: Record<string, unknown> & { vitals?: { ra?: number } } } | null = null;
  const core = createCore((m: { type: string }) => { if (m.type === 'healthy') healthy = m as never; });
  core.handle({ type: 'run', running: false });
  await core.handle({ type: 'healthyProfile', reqId: 1 });
  core.dispose();
  const h = healthy!;
  const bar: Record<string, number> = {};
  for (const k of ['pv', 'whvp', 'fhvp', 'ivc', 'ra']) { const v = k === 'ra' ? h.metrics.vitals?.ra ?? h.metrics.ra : h.metrics[k]; if (typeof v === 'number') bar[k] = v; }
  const ref = { P: h.P, Q: h.Q, bar };
  const frame = { P: h.P, Q: h.Q, D: [] as number[] };
  const env = (o: Partial<ReadEnv>): ReadEnv => ({ f: frame, healthy: { Q: h.Q }, refP: h.P, lens: 'pressure', cmp: false, presenting: true, selected: false, lit: true, veinShown: () => true, params: {}, refStation: (id: string) => refStationP(ref, id), ...o } as ReadEnv);
  const ids = { CONF: 'pv', SIN_R: 'whvp', RHV: 'fhvp', IVCS: 'ivc', RA: 'ra' } as const;
  for (const [id, k] of Object.entries(ids)) {
    const healthyNumber = bar[k]!;
    assert.equal(refStationP(ref, id), healthyNumber, `${id}: the healthy number is the bar's`);
    for (const up of [6.4, 13.1, 20.7]) {
      const P = healthyNumber + up;
      const got = new StationExtras().read(id, P, env({})).delta;
      const num = Number(got.replace('−', '-').match(/[+-][\d.]+/)![0]);
      assert.ok(Math.abs(num - Math.round(up * 10) / 10) < 0.051, `${id}: printed ${P.toFixed(1)}, healthy ${healthyNumber.toFixed(1)}, change ${got}`);
    }
  }
  // (a pinned moment, a slide's or the arrival state is not the healthy patient: the node pressures count, as before)
  assert.equal(new StationExtras().read('SIN_R', 20.7, env({ refStation: null })).delta.startsWith('+'), true);
});

test('a comparing slide prints the earlier slide\'s number at the vessel: the card\'s own, while the two differ, and nowhere a change is printed already', () => {
  const at = { P: [], Q: [], D: [] }, before = { pv: 25.5, whvp: 24.9, fhvp: 8.3, ivc: 7.1, ra: 5.2, at } as never;
  const env = (o: Partial<ReadEnv> = {}): ReadEnv => ({ f: { P: [], Q: [], D: [] }, healthy: null, refP: null, lens: 'pressure', cmp: false, presenting: true, selected: false, lit: true, veinShown: () => true, params: {}, ...o }) as never;
  const now = (P: number) => ({ ...NO_EXTRAS, number: null, lens: 'pressure' }) as never, reads = new EarlierReads();
  const read = (id: string, P: number, o?: Partial<ReadEnv>) => reads.read(id, P, now(P), env(o));
  try {
    setEarlierFp(before);
    assert.deepEqual([read('CONF', 22.8), read('SIN_R', 22.4), read('RHV', 9.2)], ['25.5', '24.9', '8.3'], 'the numbers the card counts from');
    assert.equal(read('IVCS', 7.1), '', 'a pressure that did not move prints one number');
    // (a pressure breathing about its old value: in at EARLIER_ON, out only below EARLIER_OFF)
    assert.equal(read('RA', 5.2 + EARLIER_ON - 0.05), '');
    assert.equal(read('RA', 5.2 + EARLIER_ON + 0.05), '5.2');
    assert.equal(read('RA', 5.2 + (EARLIER_ON + EARLIER_OFF) / 2), '5.2', 'it stays between the two');
    assert.equal(read('RA', 5.2 + EARLIER_OFF - 0.05), '');
    assert.equal(read('CONF', 22.8, { presenting: false }), '', 'none in free play');
    assert.equal(read('CONF', 22.8, { cmp: true }), '', 'none in Compare');
    assert.equal(reads.read('CONF', 22.8, { ...NO_EXTRAS, number: '−2.7', lens: 'delta' } as never, env()), '', 'none where the label prints the change');
  } finally { setEarlierFp(null); }
  assert.equal(read('CONF', 22.8), '', 'none on a slide that compares with nothing');
  // (which vessels: the portal vein always, both ends of the gradient the slide is about)
  const slide = (o: object) => ({ id: 'x', delta: 'base', key: [], ...o }) as never;
  assert.deepEqual(comparedStations(slide({ key: ['hvpg'] }), 3), ['CONF', 'SIN_R', 'RHV']);
  assert.deepEqual(comparedStations(slide({ key: ['ppg'], lens: 'velocity' }), 3), ['CONF']);
  assert.deepEqual(comparedStations(slide({ lens: 'since' }), 3), []);
  assert.deepEqual(comparedStations(slide({ delta: undefined }), 0), []);
});
