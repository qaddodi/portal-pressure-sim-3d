// Bug hunt 4 Dec, M10: under the Direction lens every vein that turns back is coloured reversed, but only the original eleven stations could be named for it, the collaterals never, and the Circuit's
// names carried no mark at all. Now every station on a vessel and every drawn route is named with the mark once its blood runs backwards, in the Anatomy and in the Circuit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REV_FLAG, flaggedStations } from '../src/scene/labels/free-set.ts';
import { ROUTE_STATIONS, STATIONS } from '../src/scene/labels/stations.ts';
import { LabelController, NO_STATE, type LabelDeps } from '../src/scene/labels/controller.ts';
import { NO_EXTRAS } from '../src/scene/labels/readings.ts';
import { stationRuns } from '../src/scene/labels/type.ts';
import { buildCaptions, type CapCtx } from '../src/scene/circuit/captions.ts';
import { CIRCUIT_D, CIRCUIT_NODES, LANE_CAPTIONS } from '../src/scene/circuit/data.ts';
import { courseOf } from '../src/scene/circuit/paths.ts';

test('every Anatomy station on a vessel is flagged, with its mark, when its blood runs backwards', () => {
  const veins = STATIONS.filter((s) => s.kind !== 'organ' && s.vessel);
  for (const s of veins) assert.ok(REV_FLAG.includes(s.id), s.id);
  const out = flaggedStations({ hasVar: false, hasGv: false, ra: null, reversed: () => true, stenosed: [] });
  for (const s of veins) assert.ok(out.includes(s.id), `${s.id} is named once it reverses`);
});

const ctlAt = (level: 'key' | 'all' | 'none', back: (edge: string) => boolean) => {
  const deps = {
    now: () => 0, project: () => ({ x: 100, y: 100 }), cameraMoving: () => false, free: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }), view: () => ({ x0: 0, y0: 0, x1: 800, y1: 600 }),
    vp: () => ({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } }), reversed: back, words: () => null, blockers: () => [], measure: (t: string, size: number) => t.length * size * 0.56,
    pressure: () => 5, reading: () => null, cathere: () => 0, drawn: () => true, level: () => level, extras: () => NO_EXTRAS,
  } as unknown as LabelDeps;
  const c = new LabelController(deps);
  c.setState({ ...NO_STATE, presenting: false, organNames: false });
  return c;
};

test('a drawn route whose blood turns back is named at every level, with the mark, and is not left out for room; one that runs forward waits for the All level', () => {
  const back = ROUTE_STATIONS[0]!;
  for (const level of ['key', 'all'] as const) {
    const ms = ctlAt(level, (e) => e === back.vessel).active();
    const m = ms.find((x) => x.id === back.id);
    assert.ok(m, `${level}: ${back.id} is named`);
    assert.equal(m!.rev, true, `${level}: with the mark`);
    assert.ok(!m!.optional, `${level}: never left out for room`);
    if (level === 'key') for (const s of ROUTE_STATIONS.slice(1)) assert.ok(!ms.some((x) => x.id === s.id), `${s.id} runs forward: not at the Key level`);
  }
  assert.ok(!ctlAt('none', () => true).active().some((m) => m.id.startsWith('route:')), 'the None level names none');
});

const fakeCtx = (over: Partial<CapCtx> = {}): CapCtx => ({
  proj: (x, y) => [x * 0.7, y * 0.7], upright: false, vp: { w: 1200, h: 800 }, measure: (t, size) => t.length * size * 0.55,
  stationOn: () => true, laneDrawn: (id) => id in LANE_CAPTIONS, view: { x0: 0, y0: 0, x1: 1000, y1: 600 }, liverOpen: false, zoomed: false, compact: false,
  laneCourse: (id) => (CIRCUIT_D[id] ? courseOf(CIRCUIT_D[id]!) : null), station: (id) => CIRCUIT_NODES[id]?.at ?? null,
  res: {}, scale: 0.7, resWidth: () => 5, resLane: (k) => courseOf(CIRCUIT_D[k === 'rGut' ? 'A_SMA' : 'C1b']!), must: new Set(), ...over,
});

test('the Circuit: a station on a reversed vein and a reversed lane carry the mark, and their boxes are laid out with it; the rest do not', () => {
  const plain = buildCaptions(fakeCtx());
  const back = buildCaptions(fakeCtx({ reversed: (id) => id === 'SV', laneReversed: (id) => id === 'C6' }));
  const sv = back.meta.get('SV'), lane = back.meta.get('lane:C6');
  assert.equal(sv?.rev, true, 'the splenic vein carries the mark');
  assert.equal(lane?.rev, true, 'the lane carries the mark');
  const w = (b: typeof plain, id: string) => b.items.find((i) => i.id === id)!.forms[0]!.w;
  assert.ok(w(back, 'SV') > w(plain, 'SV'), 'the station\'s box holds the mark');
  assert.ok(w(back, 'lane:C6') > w(plain, 'lane:C6'), 'the lane caption\'s box holds the mark');
  for (const [id, m] of back.meta) if (id !== 'SV' && id !== 'lane:C6') assert.ok(!m.rev, `${id}: no mark`);
  assert.ok(stationRuns('Splenic vein', true, true).some((r) => r.kind === 'rev'));
});
