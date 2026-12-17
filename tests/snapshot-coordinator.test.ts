// The snapshot coordinator (src/debug/snapshot/coordinator.ts) driven by a fake Host: every phase is a promise the test resolves by hand, the deadline is a timer the test fires by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCoordinator, DEFAULT_LIMITS, type Host, type Keys, type Req } from '../src/debug/snapshot/coordinator.ts';
import { SnapshotError, type SlideTarget, type Target, type Ticket } from '../src/debug/snapshot/types.ts';

const T: Target = { id: 'a', preset: 'healthy', view: 'anatomic', look: 'light', orbitDeg: 0, panel: 'none', chevrons: false };
const flush = () => new Promise<void>((ok) => setImmediate(ok));
const defer = <V>() => { let ok!: (v: V) => void; const promise = new Promise<V>((r) => { ok = r; }); return { promise, ok }; };

function fakeHost() {
  const log: string[] = [], reqs: Req[] = [], waiting = new Map<string, (v: never) => void>(), timers: { ms: number; fn: () => void; off: boolean }[] = [];
  const h = { drawn: 5, clock: 0, keys: { renderKey: 'r', modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } as Keys };
  const step = <V>(name: string) => (_t: Target, r: Req): Promise<V> => { log.push(name); reqs.push(r); const d = defer<V>(); waiting.set(name, d.ok as (v: never) => void); return d.promise; };
  const host: Host = {
    now: () => ++h.clock,
    after: (ms, fn) => { const t = { ms, fn, off: false }; timers.push(t); return () => { t.off = true; }; },
    reset: step<void>('reset'), model: step<void>('model'), ui: step<void>('ui'), settle: step<string>('settle'), commit: step<void>('commit'),
    quiet: (r) => step<boolean>('quiet')(T, r),
    draws: () => h.drawn, keys: () => ({ ...h.keys }),
    facts: () => ({ build: 'x', canvasW: 1, canvasH: 1, cssW: 1, cssH: 1, dpr: 1, lite: false, blur: false, look: 'light', view: 'anatomic', preset: 'healthy' }),
  };
  /** Waits for the coordinator to enter a phase, then lets it finish with `v`. */
  const done = async (name: string, v?: unknown) => { for (let i = 0; i < 20 && !waiting.has(name); i++) await flush(); const f = waiting.get(name); assert.ok(f, `${name} never started`); waiting.delete(name); f(v as never); await flush(); };
  const fire = () => { const t = [...timers].reverse().find((x) => !x.off); assert.ok(t, 'no deadline is running'); t.fn(); };
  return { host, h, log, reqs, timers, done, fire };
}
type Fake = ReturnType<typeof fakeHost>;
/** One whole prepare, every phase finishing at once and the figure quiet after the first commit. */
async function take(f: Fake, co: ReturnType<typeof createCoordinator>): Promise<Ticket> {
  const p = co.prepare(T);
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  return p;
}

test('a prepare walks reset, model, ui, settle, commit (then one quiet look) in order and hands back a ticket', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const t = await take(f, co);
  assert.deepEqual(f.log, ['reset', 'model', 'ui', 'settle', 'commit', 'quiet']);
  assert.deepEqual(co.PHASES, ['reset', 'model', 'ui', 'settle', 'commit']);
  assert.deepEqual(Object.keys(co.stats().phases), ['reset', 'model', 'ui', 'settle', 'commit', 'quiet']);   // (the quiet wait is timed on its own, under the commit's deadline)
  assert.equal(t.id, 'a'); assert.equal(t.draw, 5); assert.equal(t.modelKey, 'm'); assert.equal(t.actualView, 'anatomic');
  assert.equal(co.busy, true);
  assert.deepEqual(co.verify(t), { valid: true, reasons: [] });
});

test('a second prepare while one is held is refused as busy and counted; release frees the page', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const t = await take(f, co);
  await assert.rejects(co.prepare({ ...T, id: 'b' }), (e: SnapshotError) => e.code === 'busy' && e.phase === 'busy');
  await assert.rejects(co.prepare({ ...T, id: 'b' }), { code: 'busy' });
  assert.equal(co.stats().busyRejects, 2);
  co.release(t);
  assert.equal(co.busy, false);
  const f2 = await take(f, co);
  assert.equal(f2.revision, t.revision + 1);
});

test('verify is valid while draws and keys stand, and names what changed otherwise', async () => {
  const cases: [string, (f: Fake) => void, RegExp][] = [
    ['draws', (f) => { f.h.drawn++; }, /drew 1 more time/],
    ['modelKey', (f) => { f.h.keys.modelKey = 'm2'; }, /model moved/],
    ['renderKey', (f) => { f.h.keys.renderKey = 'r2'; }, /camera, size or look/],
    ['layoutKey', (f) => { f.h.keys.layoutKey = 'l2'; }, /cards or the window/],
    ['view', (f) => { f.h.keys.actualView = 'circuit'; }, /view changed/],
    ['patient', (f) => { f.h.keys.actualPreset = 'csph'; }, /patient changed/],
  ];
  for (const [name, change, why] of cases) {
    const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
    change(f);
    const v = co.verify(t);
    assert.equal(v.valid, false, name);
    assert.match(v.reasons.join(' | '), why, name);
  }
});

test('verify with no ticket held is invalid, after a release too', async () => {
  const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
  co.release(t);
  assert.deepEqual(co.verify(t), { valid: false, reasons: ['no ticket is held'] });
  assert.equal(createCoordinator(fakeHost().host).verify(t).valid, false);
});

test('a phase that never resolves times out by name, a late answer changes nothing and the page is free', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const p = assert.rejects(co.prepare(T), (e: SnapshotError) => e.code === 'timeout' && e.phase === 'ui');
  await f.done('reset'); await f.done('model');
  for (let i = 0; i < 5 && f.log.length < 3; i++) await flush();
  assert.equal(f.timers.at(-1)!.ms, DEFAULT_LIMITS.phaseMs.ui);
  const old = f.reqs[2];
  assert.equal(old.live(), true);
  f.fire();
  await p;
  assert.equal(old.live(), false);
  await f.done('ui');                                  // the old step answers late
  assert.deepEqual(f.log, ['reset', 'model', 'ui'], 'nothing after the ui phase ran');
  assert.equal(co.busy, false);
  assert.ok(f.timers.slice(0, 2).every((t) => t.off), 'finished phases cancelled their deadlines');
  const t = await take(f, co);                         // and a new request works
  assert.equal(t.revision, 2);
});

test('settle that names something still moving is not-still', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const p = assert.rejects(co.prepare(T), (e: SnapshotError) => e.code === 'not-still' && e.phase === 'settle' && /label fade/.test(e.message));
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', 'a label fade');
  await p;
  assert.equal(co.busy, false);
});

test('a figure that keeps drawing for every pass is not-converged', async () => {
  const f = fakeHost(), co = createCoordinator(f.host, { ...DEFAULT_LIMITS, passes: 2 });
  const p = assert.rejects(co.prepare(T), { code: 'not-converged' });
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  for (let i = 0; i < 2; i++) { await f.done('settle', ''); await f.done('commit'); await f.done('quiet', true); }
  await p;
  assert.equal(co.busy, false);
  assert.equal(f.log.filter((n) => n === 'settle').length, 2);
});

test('a figure that draws once more and then rests converges on the second pass', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const p = co.prepare(T);
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', true);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  const t = await p;
  assert.deepEqual(f.log.slice(3), ['settle', 'commit', 'quiet', 'settle', 'commit', 'quiet']);
  assert.equal(t.id, 'a');
});

test('the page showing another view or another patient is refused by name and lets go', async () => {
  for (const [key, value, code] of [['actualView', 'circuit', 'wrong-view'], ['actualPreset', 'csph', 'wrong-patient']] as const) {
    const f = fakeHost(), co = createCoordinator(f.host);
    f.h.keys[key] = value as never;
    const p = assert.rejects(co.prepare(T), { code });
    for (const n of ['reset', 'model', 'ui']) await f.done(n);
    await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
    await p;
    assert.equal(co.busy, false, code);
  }
});

test('cleanups put on a request run on release and on failure, and one that throws does not keep the page held', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  let ran = 0;
  const p = co.prepare(T);
  await f.done('reset');
  f.reqs[0].onEnd(() => { ran++; }); f.reqs[0].onEnd(() => { throw new Error('boom'); }); f.reqs[0].onEnd(() => { ran++; });
  for (const n of ['model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  const t = await p;
  assert.equal(ran, 0, 'held: nothing cleaned yet');
  co.release(t);
  assert.equal(ran, 2); assert.equal(co.busy, false);

  const g = fakeHost(), co2 = createCoordinator(g.host);
  let again = 0;
  const q = assert.rejects(co2.prepare(T), { code: 'not-still' });
  await g.done('reset'); g.reqs[0].onEnd(() => { again++; throw new Error('boom'); });
  await g.done('model'); await g.done('ui'); await g.done('settle', 'moving');
  await q;
  assert.equal(again, 1); assert.equal(co2.busy, false);
});

const SL: SlideTarget = { kind: 'slide', id: 's', deck: 'hvpg', slide: 'wedge', beat: 'rest', hides: [], look: 'light', chevrons: false };

test('a slide target: accept runs before anything moves and a refusal is the named failure, with nothing run', async () => {
  const f = fakeHost();
  f.host.accept = async () => { f.log.push('accept'); throw new SnapshotError('unsupported-moving', 'target', 'a moving trace'); };
  const co = createCoordinator(f.host);
  await assert.rejects(co.prepare(SL), (e: SnapshotError) => e.code === 'unsupported-moving' && e.phase === 'target');
  assert.deepEqual(f.log, ['accept']);
  assert.equal(co.busy, false);
});

test('a slide target is not held to a view or a patient; finish adds its record to the ticket, and a finish that throws lets go', async () => {
  const f = fakeHost();
  f.h.keys = { ...f.h.keys, actualView: 'anatomic', actualPreset: 'somebody-else' };
  f.host.finish = async () => ({ deck: 'hvpg', slide: 'wedge', stop: 3, beat: 0, cards: '[teach] words' });
  const co = createCoordinator(f.host);
  const p = co.prepare(SL);
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  const t = await p;
  assert.deepEqual(t.slide, { deck: 'hvpg', slide: 'wedge', stop: 3, beat: 0, cards: '[teach] words' });
  co.release(t);
  f.host.finish = async () => { throw new SnapshotError('answer-visible', 'commit', 'the held-back words are on the screen'); };
  const p2 = assert.rejects(co.prepare({ ...SL, id: 's2' }), { code: 'answer-visible' });
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  await p2;
  assert.equal(co.busy, false);
});

test('a target may have a phase deadline of its own (the first Lobule of a page takes minutes)', async () => {
  const f = fakeHost();
  f.host.deadline = (_t, phase) => (phase === 'ui' ? 900000 : undefined);
  const co = createCoordinator(f.host);
  void co.prepare(SL).catch(() => undefined);
  await f.done('reset'); await f.done('model');
  for (let i = 0; i < 20 && !f.log.includes('ui'); i++) await flush();
  assert.equal(f.timers.filter((t) => !t.off).at(-1)?.ms, 900000);
});

test('the quiet wait is timed on its own and the settle and commit times add up over the passes', async () => {
  const f = fakeHost(), co = createCoordinator(f.host);
  const p = co.prepare(T);
  for (const n of ['reset', 'model', 'ui']) await f.done(n);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', true);
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  const t = await p;
  const ph = co.stats().phases;
  assert.ok(ph.quiet! > 0 && ph.settle! > ph.reset!, JSON.stringify(ph));
  co.release(t);
});

test('again goes on from the held ticket: the step runs, the passes follow, and a NEW ticket is made (the old one is no longer true)', async () => {
  const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
  f.log.length = 0;
  let pressed = 0;
  const p = co.again(t, async () => { pressed++; f.h.keys.layoutKey = 'l-after'; });
  await f.done('settle', ''); await f.done('commit'); await f.done('quiet', false);
  const t2 = await p;
  assert.equal(pressed, 1);
  assert.deepEqual(f.log, ['settle', 'commit', 'quiet'], 'the slide is not opened again: no reset, model or ui of the host');
  assert.equal(t2.revision, t.revision); assert.equal(t2.layoutKey, 'l-after');
  assert.equal(co.verify(t2).valid, true);
  assert.equal(co.verify(t).valid, false, 'the first ticket stands for a state the page has left');
  co.release(t2);
  assert.equal(co.busy, false);
});

test('again with no ticket held, or another request\'s ticket, is refused and holds nothing', async () => {
  const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
  co.release(t);
  await assert.rejects(co.again(t, async () => {}), { code: 'not-held' });
  await assert.rejects(co.act(t, async () => {}), { code: 'not-held' });
  assert.equal(co.busy, false);
});

test('a step that throws lets go of the page, like a prepare that failed', async () => {
  const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
  await assert.rejects(co.again(t, async () => { throw new SnapshotError('model-not-paused', 'model', 'running'); }), { code: 'model-not-paused' });
  assert.equal(co.busy, false);
  await assert.rejects(co.again(t, async () => {}), { code: 'not-held' });
});

test('act runs a step on the held page and makes no ticket: the page stays held until release', async () => {
  const f = fakeHost(), co = createCoordinator(f.host), t = await take(f, co);
  f.log.length = 0;
  let ran = false;
  await co.act(t, async (r) => { ran = r.live(); });
  assert.equal(ran, true); assert.deepEqual(f.log, []);
  assert.equal(co.busy, true);
  assert.equal(co.verify(t).valid, false, 'a state that was put back is not the one the ticket stood for');
  co.release(t);
  assert.equal(co.busy, false);
});

// A picture that drew while it was photographed names who asked for the frame (16 Dec: the Lobule's first visit was refused with no hint; it was the label layer laying its names out again for a late face)
test('a draw during the screenshot names the askers since the ticket, when the host can say', async () => {
  const f = fakeHost();
  let asked: [string, number][] = [['scene', 40], ['labels-tests', 2]];
  f.host.asked = () => asked;
  const co = createCoordinator(f.host);
  const t = await take(f, co);
  f.h.drawn++;
  asked = [['scene', 40], ['labels-tests', 2], ['labels-fonts', 1]];
  assert.deepEqual(co.verify(t), { valid: false, reasons: ['the figure drew 1 more time(s) while it was photographed (asked by: labels-fonts +1)'] });
  const g = fakeHost(), c2 = createCoordinator(g.host);   // (no host.asked: the reason is as it was)
  const t2 = await take(g, c2); g.h.drawn++;
  assert.deepEqual(c2.verify(t2), { valid: false, reasons: ['the figure drew 1 more time(s) while it was photographed'] });
});
