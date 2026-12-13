import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { lobuleModel, type HealthyRef } from '../src/scene/lobule/model.ts';
import { nextPlateOf, nextPlate, onNextPlate, setNextPlate, type NextPlate } from '../src/scene/lobule/next-plate.ts';
import { plateKey, tissuePlate } from '../src/scene/lobule/plate.ts';
import { StainAhead, aheadBase, aheadKey } from '../src/scene/lobule/stain-ahead.ts';
import { noteAhead, resetStainTiming, stainTimingLines } from '../src/scene/lobule/stain-timing.ts';
import { nextLobuleHint } from '../src/decks/hp/next-lobule.ts';

// The next slide's Lobule plate, painted ahead (Mohammad, 13 Dec 2026; scene/lobule/next-plate.ts). The picture is only of use if it is the plate the slide asks for when it lands, so the hint
// is worked out from what a slide's saved state keeps (its parameters and the fingerprint's central vein pressure) and must name the same plate as the live frame's model does.

interface Out { type: string; [k: string]: unknown }
async function state(id: string) {
  const out: Out[] = [];
  const core = createCore((m: Out) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  await core.handle({ type: 'healthyProfile', reqId: 2 });
  await core.handle({ type: 'sequence', steps: [{ preset: id }], reqId: 3 });
  await core.handle({ type: 'preset', id, reqId: 1 });
  core.dispose();
  const frame = out.filter((m) => m.type === 'frame').at(-1) as unknown as { P: Float32Array; Q: Float32Array; Pf?: Float32Array; Qf?: Float32Array; metrics: unknown };
  const step = out.find((m) => m.type === 'seqStep') as unknown as { params: unknown; fp: { cv: number } };
  const h = out.find((m) => m.type === 'healthy') as unknown as { P: Float32Array; Q: Float32Array; metrics: { ascites: { hepLymph: number } } };
  const healthy: HealthyRef = { P: h.P, Q: h.Q, hepLymph: h.metrics.ascites.hepLymph };
  return { frame, step, healthy };
}
const NONE = { zones: false, trichrome: false, reticulin: false, hne: false };

test('a slide\'s saved state names the same plate as the live frame\'s model, for patients with congestion, fibrosis and none', async () => {
  for (const id of ['healthy', 'cirr-decomp', 'rhf']) {
    const { frame, step, healthy } = await state(id);
    const m = lobuleModel({ P: frame.Pf ?? frame.P, Q: frame.Qf ?? frame.Q, metrics: frame.metrics }, healthy, step.params);
    const live = tissuePlate({ congU: m.congU, septU: m.septU, fibSin: m.fibSin, act: m.act, fibPre: m.fibPre, fibPost: m.fibPost });
    const hint = nextPlateOf(step.params, step.fp.cv, NONE, healthy)!;
    assert.ok(hint, id);
    for (const k of Object.keys(live) as (keyof typeof live)[]) assert.ok(Math.abs(hint.s[k] - live[k]) < 1e-3, `${id} ${k}: ${hint.s[k]} against ${live[k]}`);
    assert.equal(plateKey(hint.s, 'light'), plateKey(live, 'light'), `${id}: ${JSON.stringify(hint.s)} against ${JSON.stringify(live)}`);
  }
});

test('the hint carries the slide\'s zones and its stain; a state not in yet gives none', () => {
  const h = nextPlateOf({ cirrhosis: 0.6 }, 4, { zones: true, trichrome: false, reticulin: true, hne: false }, null)!;
  assert.equal(h.zones, true); assert.equal(h.stain, 'reticulin');
  assert.equal(nextPlateOf(null, 4, NONE), null); assert.equal(nextPlateOf({}, undefined, NONE), null); assert.equal(nextPlateOf({}, Number.NaN, NONE), null);
  assert.equal(nextPlateOf({}, 4, NONE)!.stain, null);
});

test('saying the same thing twice tells nobody; saying something else does, and null clears', () => {
  let n = 0;
  const off = onNextPlate(() => { n++; });
  const a: NextPlate = { s: { congU: 0.1, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 }, zones: false, stain: null };
  setNextPlate(null); assert.equal(n, 0);
  setNextPlate(a); assert.equal(n, 1); assert.equal(nextPlate(), a);
  setNextPlate({ ...a, s: { ...a.s } }); assert.equal(n, 1, 'an equal hint is no news');
  setNextPlate({ ...a, stain: 'hne' }); assert.equal(n, 2);
  setNextPlate(null); assert.equal(n, 3); assert.equal(nextPlate(), null);
  off(); setNextPlate(a); assert.equal(n, 3, 'stopped'); setNextPlate(null);
});

test('a state kept for the next slide survives the one shown, and a Gross picture has its own key', () => {
  const store = new StainAhead<{ close(): void }>();
  const bmp = () => { const b = { closed: 0, close() { b.closed++; } }; return b; };
  const A = aheadBase('look|1,2,3,4,5,6', false), B = aheadBase('look|9,2,3,4,5,6', false), C = aheadBase('look|9,9,9,9,9,9', false);
  const next = { key: aheadKey(B, false, null, 'trichrome'), stain: null, bmp: bmp(), strands: null, ms: 1 };
  const old = { key: aheadKey(C, false, 'hne', 'hne'), stain: 'hne' as const, bmp: bmp(), strands: bmp(), ms: 1 };
  store.put(next); store.put(old);
  assert.notEqual(aheadKey(B, false, null, 'trichrome'), aheadKey(B, false, 'trichrome', 'trichrome'));
  assert.equal(store.dropStale(A, B), 1, 'the state neither shown nor next is closed'); assert.equal(old.bmp.closed, 1); assert.equal(next.bmp.closed, 0);
  assert.equal(store.take(next.key), next);
});

test('?perf names the plate painted for the next slide, Gross or stained', () => {
  resetStainTiming();
  noteAhead(null, 640, false, true); noteAhead('trichrome', 900, true, true); noteAhead('hne', 300, true);
  const text = stainTimingLines().join('\n');
  assert.match(text, /Gross \(next slide\): 640 tissue only/); assert.match(text, /Trichrome \(next slide\): 900 with strands/); assert.match(text, /H&E: 300 with strands/);
  resetStainTiming();
});

test('only a Lobule slide that lands on its own state is said ahead', () => {
  const view = (v: string) => ({ kind: 'slide' as const, slide: { scene: { view: v } } as never, beats: 1 });
  const stops = [{ kind: 'title' as const }, view('lobule'), view('lobule'), view('body')] as never;
  const params = { cirrhosis: 0.5 }, res = () => ({ params, fp: { cv: 6 } }), healthy = { P: new Float32Array(200), Q: new Float32Array(200) } as HealthyRef;
  const slides = [{}, {}, {}] as never, plain = [{ id: 'a' }, { id: 'b' }, { id: 'c' }] as never;
  // (stop 1 is slide 0, stop 2 is slide 1: from slide 0 the next is slide 1, a Lobule slide)
  assert.ok(nextLobuleHint(stops, 1, slides, plain, res, healthy), 'a Lobule slide after this one');
  assert.equal(nextLobuleHint(stops, 2, slides, plain, res, healthy), null, 'the next is the body');
  assert.equal(nextLobuleHint(stops, 3, slides, plain, res, healthy), null, 'the last slide has none');
  assert.equal(nextLobuleHint(stops, 1, slides, [{ id: 'a' }, { id: 'b', lapse: {} }, { id: 'c' }] as never, res, healthy), null, 'a time-lapse plays from another state');
  assert.equal(nextLobuleHint(stops, 1, slides, [{ id: 'a' }, { id: 'b', procedure: 'tips' }, { id: 'c' }] as never, res, healthy), null, 'a procedure opens on the state before');
  assert.equal(nextLobuleHint(stops, 1, slides, plain, () => undefined, healthy), null, 'its state is not in yet');
  assert.equal(nextLobuleHint(stops, 1, slides, plain, res, null), null, 'no healthy reference, no congestion to read');
  const zoned = nextLobuleHint(stops, 1, slides, [{ id: 'a' }, { id: 'b', layers: ['zones', 'trichrome'] }, { id: 'c' }] as never, res, healthy)!;
  assert.equal(zoned.zones, true); assert.equal(zoned.stain, 'trichrome');
});
