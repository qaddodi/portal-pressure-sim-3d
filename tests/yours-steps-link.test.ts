// A patient fitted from more than one encounter reopens as itself from a link (11 Dec 2026, his reviewer's acceptance test): the link carries the recipe, the family's settings and the steps (volume kept,
// a TIPS put on), in the one #s= form; a fresh session reads it through the real share reader, loads it on the real Hales worker core, replays the steps once, and shows the readings the sender had.
// Opening again never adds the volume twice; an old link and a patient whose HVPG cannot be measured open as they did. The page's own pieces (the stores) are not here: the worker, the
// reader, loadShared, the steps and the engine's records are the real ones; the deps are the page's, written against the core.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import { computeMetrics } from '../src/engine/hales/portal/metrics.js';
import { yoursRecord } from '../src/engine/hales/portal/yours.js';
import { shareUrl, readShare, loadShared, SHARE_WORDS, type ShareDeps, type ShareNow } from '../src/ui/shell/share.ts';
import { replaySteps, type StepsIo } from '../src/ui/patients/steps.ts';
import { encodeShare } from '../src/ui/deck/from2d/share-link.js';
import { UI } from '../src/ui/strings.generated.ts';

const BASE = 'https://example.org/app/', IDS = UI.presets.map((p) => p.id);
// his patient (11 Dec, ruled right heart failure, no constriction): the fit thread's recipe, pre-TIPS portal 29 / RA 14, then a 6 mm stent and 500 mL kept: portal 30 / RA 23
const FAM = 'sinus+rhf', FP = { sinus: 0.8, rhf: 0.4, contr: 0.3, vol: 600 };
const STEPS = [{ k: 'set', d: { 'tips.on': true, 'tips.d': 6 } }, { k: 'retain', ml: 500 }];
type Rec = { id: string; f: string; p: Record<string, number>; steps?: unknown[] };

/** One device: a worker core, the device's own saved patients, and the page's deps written against the core. */
async function device() {
  const core = createCore(() => {}), saved: Rec[] = [], said: string[] = [];
  await core.handle({ type: 'init' }); await core.handle({ type: 'run', running: false });
  const eng = () => core.engine() as { params: Record<string, unknown>; bloodVolume(): number };
  const io: StepsIo = {
    retain: (ml) => { void core.handle({ type: 'action', action: { kind: 'retain', mL: ml } }); void core.handle({ type: 'setParams', params: eng().params, settle: true }); },
    set: (patch) => { void core.handle({ type: 'setParams', params: deepMerge(eng().params, patch), settle: true }); },
  };
  const deps: ShareDeps = {
    adoptYours: async (y) => { const r = yoursRecord(y.f, y.p, {}, 0, y.steps ?? null) as Rec | null; if (!r) return null; if (!saved.some((x) => x.id === r.id)) saved.unshift(r); await core.handle({ type: 'yours', list: saved }); return r.id; },
    loadPatient: async (id) => { await core.handle({ type: 'preset', id }); const rec = saved.find((x) => x.id === id); if (rec?.steps) replaySteps(rec.steps as never, io); return true; },
    currentParams: () => structuredClone(eng().params), setParams: (p) => { void core.handle({ type: 'setParams', params: p, settle: true }); },
    view: () => 'anatomic', goToView: () => {}, select: () => {}, setCamera: () => {}, say: (t) => { said.push(t); },
  };
  const read = () => { const m = computeMetrics(core.engine()) as { pv: number; ra: number; whvp: number; hvpg: number }; return { pv: m.pv, ra: m.ra, whvp: m.whvp, hvpg: m.hvpg, vol: eng().bloodVolume() }; };
  return { core, saved, said, deps, read, eng, io };
}
const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
function deepMerge(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
  const out = structuredClone(a);
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? deepMerge(out[k] as Record<string, unknown>, v) : structuredClone(v);
  return out;
}

async function sender(f: string, p: Record<string, number>, steps: unknown[]) {
  const d = await device(), rec = yoursRecord(f, p, { pvVel: 40 }, 0, steps) as Rec;   // (readings stay on the sender's device)
  d.saved.push(rec); await d.core.handle({ type: 'yours', list: d.saved }); await d.core.handle({ type: 'preset', id: rec.id });
  replaySteps((rec.steps ?? []) as never, d.io);
  await d.core.handle({ type: 'setParams', params: d.eng().params, settle: true });
  const now: ShareNow = { preset: rec.id, params: JSON.parse(JSON.stringify(d.eng().params)), view: 'circuit', sel: null, cam: null, deck: null, yours: { f, p: rec.p, steps: rec.steps } };
  return { d, rec, url: shareUrl(now, BASE) };
}

test('a fitted patient with steps: the link opens as the same patient in a fresh session, free play, the readings the sender had', async () => {
  const s = await sender(FAM, FP, STEPS), sent = s.d.read();
  assert.ok(Math.abs(sent.pv - 30) < 1.5 && Math.abs(sent.ra - 23) < 1.5, `the sender stands where the steps put it (portal ${sent.pv.toFixed(1)}, RA ${sent.ra.toFixed(1)}; the paired readings are 30 and 23)`);
  assert.ok(!s.url.includes('pvVel') && !/readings/.test(decodeURIComponent(escape(atob(s.url.split('#s=')[1]!.replace(/-/g, '+').replace(/_/g, '/'))))), 'no readings in the link');
  const r = readShare(new URL(s.url).hash, IDS)!;
  assert.equal(r.preset, s.rec.id); assert.equal(r.fromYours, undefined); assert.equal(r.view, 'circuit'); assert.deepEqual(r.yours?.steps, s.rec.steps);
  const fresh = await device();   // another device: it holds no such patient
  assert.equal(fresh.saved.length, 0);
  await loadShared(r, fresh.deps);
  const got = fresh.read();
  for (const k of ['pv', 'ra', 'whvp', 'hvpg'] as const) assert.ok(Math.abs(got[k] - sent[k]) < 0.1, `${k}: sender ${sent[k].toFixed(2)}, fresh ${got[k].toFixed(2)}`);
  console.log(`sender portal ${sent.pv.toFixed(2)} RA ${sent.ra.toFixed(2)}; fresh portal ${got.pv.toFixed(2)} RA ${got.ra.toFixed(2)}`);
  assert.ok(Math.abs(got.vol - sent.vol) < 1, 'the same circulating volume');
  assert.equal(fresh.saved.length, 1); assert.equal(fresh.saved[0]!.id, s.rec.id); assert.ok(!fresh.said.includes(SHARE_WORDS.fromYours));
  // opening it again: the patient is loaded afresh, the steps replay once, the volume does not accumulate
  await loadShared(r, fresh.deps); await loadShared(r, fresh.deps);
  const again = fresh.read();
  assert.ok(Math.abs(again.vol - got.vol) < 0.5, `volume after three opens ${again.vol.toFixed(1)} against ${got.vol.toFixed(1)}`);
  for (const k of ['pv', 'ra'] as const) assert.ok(Math.abs(again[k] - got[k]) < 0.05, `${k} after three opens`);
  // the fitted state is not the family's alone: without the steps the same link settles elsewhere
  const plain = await sender(FAM, FP, []);
  assert.ok(Math.abs(plain.d.read().ra - sent.ra) > 2, 'the steps matter');
});

test('a patient whose hepatic veins are blocked (HVPG not measurable) opens the same way, through the same path', async () => {
  const s = await sender('bcs', { bcs: 0.7 }, [{ k: 'retain', ml: 200 }]);
  const sent = s.d.read(), fresh = await device();
  await loadShared(readShare(new URL(s.url).hash, IDS)!, fresh.deps);
  const got = fresh.read();
  for (const k of ['pv', 'ra', 'whvp'] as const) assert.ok(Math.abs(got[k] - sent[k]) < 0.1, `${k}: sender ${sent[k].toFixed(2)}, fresh ${got[k].toFixed(2)}`);
});

test('an older link opens as it did: a preset link, and a Yours link without a recipe says it cannot name the patient', async () => {
  const old = readShare(`#s=${encodeShare({ v: 1, preset: 'csph', params: { cirrhosis: 0.5 }, view: 'anatomic' })}`, IDS)!;
  const d = await device(); await loadShared(old, d.deps);
  assert.ok(Math.abs((d.eng().params.cirrhosis as number) - 0.5) < 1e-9);
  const noRecipe = readShare(`#s=${encodeShare({ v: 1, preset: 'yours-abc123', params: { cirrhosis: 0.3 } })}`, IDS)!;
  assert.equal(noRecipe.fromYours, true); assert.equal(noRecipe.yours, undefined);
  // a recipe with a step the model cannot replay is refused whole: its settings open on the healthy patient, with the line that says so
  const bad = readShare(`#s=${encodeShare({ v: 1, preset: 'yours-abc123', params: { cirrhosis: 0.3 }, y: { v: 1, f: 'sinus', p: { sinus: 0.6 }, steps: [{ k: 'retain', ml: 99999 }] } })}`, IDS)!;
  assert.equal(bad.fromYours, true); assert.equal(bad.yours, undefined);
});
