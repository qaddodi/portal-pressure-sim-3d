// Sites 9 (capture 127c8584), failing heart: "Right sinusoids 20.7  +13.4 vs healthy" while the healthy slide prints 6.9 for the same label: 20.7 − 6.9 = 13.8. A station prints its bottom bar's reading (the
// wedged pressure for the sinusoids), but its change was counted from the healthy NODE pressure (7.3). A label's change is its number less the healthy patient's number of the same kind, at every station
// that prints a bar reading, for every patient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { StationExtras, type ReadEnv } from '../src/scene/labels/readings.ts';
import { refStationP } from '../src/ui/action/read.ts';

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
