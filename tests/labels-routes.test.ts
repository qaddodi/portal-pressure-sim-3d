// Every collateral route and surgical shunt the Anatomy draws is named at the All level, by the one table the Circuit's lanes read (4 Dec bug hunt M2: the Anatomy drew 12 routes and named none).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTE_STATIONS } from '../src/scene/labels/stations.ts';
import { LANE_CAPTIONS } from '../src/scene/circuit/data.ts';
import { MAPPED } from '../src/scene/vessels/network.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { STREAM_STATIONS, streamWord, streamsOf, streamStations, type Stream } from '../src/scene/labels/streams.ts';
import { newLensData } from '../src/scene/lenses/model.ts';

test('every drawn collateral route and shunt has its Circuit name (stents and the two variceal stations aside)', () => {
  const own = new Set(['C1a', 'C2', 'TIPS', 'DIPS']);
  const routes = MAPPED.filter((v) => (v.kind === 'collateral' || v.kind === 'shunt') && !own.has(v.id) && v.id in LANE_CAPTIONS);
  assert.ok(routes.length >= 12, `${routes.length}`);
  for (const v of routes) {
    const s = ROUTE_STATIONS.find((x) => x.vessel === v.id);
    assert.ok(s, v.id);
    assert.equal(s!.name, LANE_CAPTIONS[v.id]);
  }
});

const ctlAt = (level: 'key' | 'all') => {
  const deps = {
    now: () => 0, project: () => ({ x: 100, y: 100 }), cameraMoving: () => false, free: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }), view: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }),
    vp: () => ({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }), reversed: () => false, words: () => null, blockers: () => [], measure: (t: string, size: number) => t.length * size * 0.56,
    pressure: () => 5, reading: () => null, cathere: () => 0, drawn: () => true, level: () => level, extras: () => NO_EXTRAS,
  } as unknown as LabelDeps;
  const c = new LabelController(deps);
  c.setState({ ...NO_STATE, presenting: false, organNames: false });
  return c;
};

test('the All level lists every drawn route by name; the Key level none', () => {
  const all = new Set(ctlAt('all').active().map((m) => m.id)), key = new Set(ctlAt('key').active().map((m) => m.id));
  for (const s of ROUTE_STATIONS) { assert.ok(all.has(s.id), s.id); assert.ok(!key.has(s.id), s.id); }
});

test('a First pass slide names the blood its lens draws in each vessel, once a place, and never a vessel the slide names itself (Mohammad, 23 Dec)', () => {
  const d = newLensData(); d.lens = 'firstpass'; d.grad[3] = 1;
  const says = (raw: number, clear: number, ha: number, was: Stream[] = []) => { d.lanes.set([raw, raw + clear, raw + clear, raw + clear + ha]); return streamWord(streamsOf(d, 0, was)); };
  assert.equal(says(0.8, 0.1, 0.1), 'Raw', 'behind an open TIPS the hepatic vein carries raw blood');
  assert.equal(says(0, 0.5, 0.5), 'Clear, arterial'); assert.equal(says(0, 0.1, 0.9), 'Arterial', 'a vein is never called the hepatic artery'); assert.equal(says(0, 0, 0), 'Systemic');
  assert.equal(says(0, 0.78, 0.22), 'Clear'); assert.equal(says(0, 0.78, 0.22, ['clear', 'arterial']), 'Clear, arterial', 'a name is kept to a fifth');
  d.lens = 'pressure'; assert.deepEqual(streamsOf(d, 0), []);
  assert.equal(streamWord(['raw', 'arterial'], 'raw'), null, 'a collateral of mixed blood has no name');
  const of = (e: string): Stream[] => (/^(SMV|SV|V_INT|V_SPL|C)/.test(e) ? ['raw'] : /HV/.test(e) ? ['clear'] : ['systemic']);
  const say = (named: string[], shut: string[] = []) => streamStations((id) => named.includes(id), (e) => !shut.includes(e), of).map((s) => `${s.id.slice(7)} ${s.name}`);
  assert.deepEqual(say([]), ['SMV Raw', 'C1a Raw', 'C3 Raw', 'RHV Clear', 'HA Hepatic artery', 'IVCI Systemic']);
  assert.deepEqual(say(['SMV', 'RHV', 'HA'], ['C1a', 'C3']), ['SV Raw', 'MHV Clear', 'IVCI Systemic']);
  assert.ok(STREAM_STATIONS.every((s) => s.node === null), 'a stream name carries no number');
});

test('the streams are named on a slide in the First pass lens only', () => {
  const c = ctlAt('key');
  (c as unknown as { deps: LabelDeps }).deps.streams = (e) => (/IVC/.test(e) ? ['systemic'] : ['raw']);
  const ids = (s: object) => { c.setState({ ...NO_STATE, ...s }); return c.active().filter((m) => m.id.startsWith('stream:')).length; };
  assert.equal(ids({ presenting: true }), 0); assert.equal(ids({ presenting: false, streams: true }), 0);
  assert.equal(ids({ presenting: true, streams: true }), 6); assert.equal(ids({ presenting: true, streams: true, panel: true }), 0);
});
