// ?audit's capture on the snapshot method (src/ui/debug/audit/capture-fast-plan.ts): which pictures a request takes and what they are called, the loop that takes each through the host's
// prepare, the picture and the check after it, and the per-slide ms log in the zip. The page's side (capture-fast.ts) pulls the whole app and is not loaded here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planFast, runFast, dockItemOf, timingCsv, timingSummary, timingSummaryText, createCostMeter, COLUMNS, slideTargetOf, targetId, lapseStartOf, type FastApi, type FastDeck, type FastItem } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { checkAny, SAFE_ID } from '../src/debug/snapshot/targets.ts';
import { SnapshotError, type Ticket } from '../src/debug/snapshot/types.ts';

const folder = (id: string): string => `07-${id}`;
const decks: FastDeck[] = [{
  id: 'ascites', title: 'Ascites', stops: [
    { kind: 'title', title: 'title', beats: 1 },
    { kind: 'slide', slideId: 'tap', title: 'The first tap', beats: 3 },
    { kind: 'slide', slideId: 'balance', title: 'Balance: what drains?', beats: 1 },
    { kind: 'check', title: 'check', beats: 1 },
  ],
}];

test('with no pick every beat of every slide is taken, and so are the title and check stops (the walk took them)', () => {
  const items = planFast(decks, null, folder);
  assert.deepEqual(items.map((i) => [i.stop, i.beat, i.n]), [[0, 0, '1'], [1, 0, '2'], [1, 1, '2.2'], [1, 2, '2.3'], [2, 0, '3'], [3, 0, '4']]);
  assert.equal(items[1]!.base, '07-ascites/02-01-the-first-tap');
  assert.equal(items[3]!.base, '07-ascites/02-03-the-first-tap');
  assert.equal(items[4]!.base, '07-ascites/03-01-balance-what-drains');
  assert.deepEqual([items[0]!.edge, items[0]!.slideId, items[0]!.base, items[5]!.edge, items[5]!.base], ['title', 'title', '07-ascites/01-01-title', 'check', '07-ascites/04-01-check']);
  assert.equal(items[1]!.edge, undefined);
});

test('a title or check stop is asked for as an edge of the talk, passes the tool\'s own check, and is taken only when a pick names it', () => {
  const t = slideTargetOf(planFast(decks, null, folder)[0]!, 'light');
  assert.deepEqual([t.slide, t.beat, t.edge], ['title', 0, 'title']);
  assert.deepEqual(checkAny(t), t);
  assert.throws(() => checkAny({ ...t, slide: 'tap' }), /bad-edge|asked with slide/);
  assert.throws(() => checkAny({ ...t, edge: 'end' }), /edge is/);
  assert.deepEqual(planFast(decks, new Set(['ascites:1']), folder).map((i) => i.stop), [1]);
  assert.deepEqual(planFast(decks, new Set(['ascites:3']), folder).map((i) => [i.stop, i.edge]), [[3, 'check']]);
});

test('the phone\'s second view is the same slide and beat docked, with its own id and file name, and passes the tool\'s check', () => {
  const first = planFast(decks, null, folder)[1]!, second = dockItemOf(first, 'tucked');
  assert.deepEqual([second.dock, second.view, second.base, second.stop, second.beat], [true, 'tucked', '07-ascites/02-01-the-first-tap-tucked', first.stop, first.beat]);
  assert.match(second.id, SAFE_ID);
  assert.notEqual(second.id, first.id);
  const t = slideTargetOf(second, 'light');
  assert.equal(t.dock, true);
  assert.deepEqual(checkAny(t), t);
  assert.equal(slideTargetOf(first, 'light').dock, undefined, 'a first view is never docked');
  assert.throws(() => checkAny({ ...t, dock: 'yes' }), /dock is/);
  assert.ok(dockItemOf({ ...first, id: 'x'.repeat(63) }, 'instrument').id.length <= 63);
});

test('a picked slide is taken once, on its last beat (the end state a person is left on)', () => {
  const items = planFast(decks, new Set(['ascites:1', 'tips:2']), folder);
  assert.deepEqual(items.map((i) => [i.stop, i.beat, i.n, i.base]), [[1, 2, '2', '07-ascites/02-01-the-first-tap']]);
});

test('every target the plan makes passes the tool\'s own check, with ids that are plain names', () => {
  const items = planFast(decks, null, folder);
  for (const it of items) { assert.match(it.id, SAFE_ID); assert.deepEqual(checkAny(slideTargetOf(it, 'light')), slideTargetOf(it, 'light')); }
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  assert.match(targetId('A.B/C', 12, 3), SAFE_ID);
  assert.ok(targetId('x'.repeat(90), 1, 1).length <= 63);
});

/** A host of controlled answers: what each item's prepare does, what verify says, and every call it gets, in order. */
function fake(script: Record<string, Array<'ok' | SnapshotError | 'changed'>>) {
  const calls: string[] = [], held = new Set<string>();
  let clockMs = 0, draws = 0, rev = 0, current = '';
  const api: FastApi = {
    async prepare(t) {
      calls.push(`prepare ${t.id}`); clockMs += 100;
      const next = script[t.id]?.shift() ?? 'ok';
      if (next instanceof SnapshotError) throw next;
      draws++; current = t.id; held.add(t.id);
      return { id: t.id, revision: ++rev, draw: draws, renderKey: 'r', modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy', ...(next === 'changed' ? { slide: undefined } : {}) } as Ticket;
    },
    verify: (tk) => { calls.push(`verify ${tk.id}`); return script[`v-${tk.id}`]?.shift() === 'changed' ? { valid: false, reasons: ['the figure drew 1 more time(s) while it was photographed'] } : { valid: true, reasons: [] }; },
    release: (tk) => { calls.push(`release ${tk.id}`); held.delete(tk.id); },
    stats: () => ({ draws, phases: { reset: 1, model: 20, ui: 3, settle: 30, commit: 40, quiet: 5 }, revision: rev, busyRejects: 0 }),
    trace: () => ['0 ms  reset start', '12 ms  model end'],
  };
  return { api, calls, held, now: () => clockMs, tick: (n: number) => { clockMs += n; }, current: () => current };
}
/** The slides alone (the four tests below count them); the edges are the plan's own test. */
const items = (): FastItem[] => planFast(decks, null, folder).filter((i) => !i.edge);

test('each picture is prepared, drawn, checked, and the page is let go in that order', async () => {
  const f = fake({}), kept: string[] = [], said: string[] = [];
  const out = await runFast(items(), {
    api: f.api, look: 'light', now: f.now, stop: () => false, status: (s) => said.push(s), progress: () => {},
    shoot: async (it) => { f.tick(7); return { of: it.id }; }, taken: (it) => { kept.push(it.id); },
  });
  assert.equal(out.stopped, false);
  assert.deepEqual(out.rows.map((r) => r.status), ['taken', 'taken', 'taken', 'taken']);
  assert.deepEqual(f.calls.slice(0, 4), ['prepare s1b0-ascites', 'verify s1b0-ascites', 'release s1b0-ascites', 'prepare s1b1-ascites']);
  assert.equal(f.held.size, 0, 'no request is left holding the page');
  assert.equal(kept.length, 4);
  const r = out.rows[0]!;
  assert.deepEqual([r.prepareMs, r.drawMs, r.draws, r.tries], [100, 7, 1, 1]);
  assert.equal(r.phases.settle, 30);
  assert.match(said[0]!, /^1 of 4: Ascites 2 “The first tap”$/);
});

test('a slide that is no still is listed as skipped by its code, with no retake and no picture', async () => {
  const f = fake({ 's1b1-ascites': [new SnapshotError('unsupported-moving', 'target', 'a moving doppler trace')] }), kept: string[] = [];
  const out = await runFast(items(), { api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: (it) => { kept.push(it.id); } });
  const row = out.rows[1]!;
  assert.deepEqual([row.status, row.code, row.tries], ['skipped', 'unsupported-moving', 1]);
  assert.ok(!kept.includes('s1b1-ascites'));
  assert.equal(out.rows.filter((r) => r.status === 'taken').length, 3);
});

test('a picture the check refuses is taken again once; a second refusal is a failure that says why, and the page is let go each time', async () => {
  const f = fake({ 'v-s1b0-ascites': ['changed'], 'v-s2b0-ascites': ['changed', 'changed'] }), kept: string[] = [];
  const out = await runFast([items()[0]!, items()[3]!], { api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: (it) => { kept.push(it.id); } });
  assert.deepEqual(out.rows.map((r) => [r.status, r.tries]), [['taken', 2], ['failed', 2]]);
  assert.equal(out.rows[1]!.code, 'changed-while-drawn');
  assert.match(out.rows[1]!.note, /drew 1 more time/);
  assert.deepEqual(kept, ['s1b0-ascites']);
  assert.equal(f.calls.filter((c) => c.startsWith('release')).length, 4);
  assert.equal(f.held.size, 0);
});

test('a request that fails keeps the page\'s own log lines with the failure, and a draw that gives nothing is a failure too', async () => {
  const f = fake({ 's1b0-ascites': [new SnapshotError('timeout', 'settle', 'settle took longer than 30000 ms'), new SnapshotError('timeout', 'settle', 'settle took longer than 30000 ms')] });
  const out = await runFast([items()[0]!, items()[1]!], { api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async (it) => (it.beat === 0 ? {} : null), taken: () => {} });
  assert.equal(out.rows[0]!.status, 'failed');
  assert.match(out.rows[0]!.note, /settle took longer.*model end/);
  assert.deepEqual([out.rows[1]!.status, out.rows[1]!.code], ['failed', 'not-drawn']);
});

test('Stop ends the run between pictures and keeps the ones taken', async () => {
  const f = fake({});
  let n = 0;
  const out = await runFast(items(), { api: f.api, look: 'light', now: f.now, stop: () => n >= 2, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: () => { n++; } });
  assert.equal(out.stopped, true);
  assert.equal(out.rows.length, 2);
});

test('the log is one line a picture with the ms of each step, and the summary counts and times what was taken', async () => {
  const f = fake({ 's1b1-ascites': [new SnapshotError('perpetual-motion', 'settle', 'a ring that never rests, "pulsing"')] });
  const shot = { ms: { state: 4, draw: 30, readback: 9, read: 12, masks: 2, paint: 25, thumb: 1 } };
  const out = await runFast(items(), {
    api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {},
    shoot: async () => { f.tick(7); return shot; }, taken: (_it, _s, _t, row) => { row.shot.encode = 15; },
    shotMs: (s) => ({ ...s.ms }), meter: { begin: () => {}, end: () => ({ label_solve: 6, label_layer: 8, engine: 3, tween: 2, camera: 1, tags: 11, frames: 5 }) },
  });
  const csv = timingCsv(out.rows).trimEnd().split('\n');
  assert.equal(csv.length, 5);
  assert.equal(csv[0], COLUMNS.map((c) => c.name).join(','));
  for (const name of ['setup_ms', 'label_solve_ms', 'card_read_ms', 'gpu_draw_ms', 'readback_ms', 'encode_ms']) assert.ok(csv[0]!.split(',').includes(name), name);
  const at = (line: string, name: string): string => line.split(',')[COLUMNS.findIndex((c) => c.name === name)]!;
  assert.deepEqual(['total_ms', 'setup_ms', 'model_ms', 'label_solve_ms', 'card_read_ms', 'gpu_draw_ms', 'readback_ms', 'encode_ms', 'frames'].map((n) => at(csv[1]!, n)), ['107', '100', '20', '6', '12', '30', '9', '15', '5']);
  assert.match(csv[2]!, /skipped,perpetual-motion,.*"a ring that never rests, ""pulsing"""$/);
  const sum = timingSummary(out.rows);
  assert.deepEqual([sum.taken, sum.skipped, sum.failed, sum.medianMs, sum.meanPrepareMs, sum.meanDrawMs], [3, 1, 0, 107, 100, 7]);
});

test('the run summary lists the run\'s steps, every timed step\'s sum, mean, median, p90 and worst, and the slowest pictures with what each spent most on', async () => {
  const f = fake({});
  const out = await runFast(items(), { api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: () => {} });
  const text = timingSummaryText(out.rows, { read_talks_in: 120, start_host: 800.5 }, 5000);
  assert.match(text, /Pictures: 4 taken, 0 not taken .*, 0 failed\. Wall time 5000\.0 ms\./);
  assert.match(text, /read_talks_in +120\.0/);
  assert.match(text, /start_host +800\.5/);
  assert.match(text, /total_ms +400\.0 +100\.0 +100\.0 +100\.0 +100\.0/);
  assert.match(text, /Slowest pictures:\n( +100\.0 ms {2}07-ascites\/.*\n){4}/);
});

test('the cost meter sums the clock\'s frames between begin and end in real ms: page-time phases divided by the clock\'s speed, the labels\' own laps as they are', () => {
  let scale = 20;
  const m = createCostMeter(() => scale);
  m.frame(1, 0, 0, { tags: 40 }, new Map([['tags: LabelLayer', 20]]), []);   // (before begin: not counted)
  m.begin();
  m.frame(2, 0, 0, { engine: 20, tween: 40, camera: 0, render: 0, tags: 100 }, new Map([['tags: LabelLayer', 60], ['tags: LabelLayer solve', 3.2]]), []);
  m.frame(3, 0, 0, { engine: 0, tween: 0, camera: 20, render: 0, tags: 20 }, new Map([['tags: LabelLayer solve', 1.1]]), []);
  scale = 1;
  m.frame(4, 0, 0, { tags: 7 }, new Map(), []);
  assert.deepEqual(m.end(), { engine: 1, tween: 2, camera: 1, render: 0, tags: 13, label_layer: 3, label_solve: 4.3, frames: 3 });
  m.frame(5, 0, 0, { tags: 99 }, new Map(), []);
  assert.deepEqual(m.end(), {}, 'nothing is counted after end');
});

test('a picture\'s follow-ups (the second view) are taken right after it, each as an item of its own, and the progress total grows by them', async () => {
  const f = fake({}), order: string[] = [], totals: number[] = [];
  const out = await runFast(items().slice(0, 2), {
    api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: (_n, of) => { totals.push(of); },
    shoot: async () => ({}), taken: (it) => { order.push(it.id); },
    extra: (it) => (it.dock ? [] : [dockItemOf(it, 'tucked')]),
  });
  assert.deepEqual(order, ['s1b0-ascites', 's1b0-ascites-dock', 's1b1-ascites', 's1b1-ascites-dock']);
  assert.deepEqual(out.rows.map((r) => r.file), ['07-ascites/02-01-the-first-tap', '07-ascites/02-01-the-first-tap-tucked', '07-ascites/02-02-the-first-tap', '07-ascites/02-02-the-first-tap-tucked']);
  assert.deepEqual(totals, [3, 3, 4, 4]);
  assert.equal(f.held.size, 0);
  assert.deepEqual(f.calls.filter((c) => c.startsWith('prepare')), ['prepare s1b0-ascites', 'prepare s1b0-ascites-dock', 'prepare s1b1-ascites', 'prepare s1b1-ascites-dock']);
});

test('a picture that was not taken has no follow-ups, and a follow-up that fails is its own failed row', async () => {
  const f = fake({ 's1b0-ascites': [new SnapshotError('unsupported-moving', 'target', 'a moving trace')], 's1b1-ascites-dock': [new SnapshotError('timeout', 'settle', 'x'), new SnapshotError('timeout', 'settle', 'x')] });
  const asked: string[] = [];
  const out = await runFast(items().slice(0, 2), {
    api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: () => {},
    extra: (it) => { asked.push(it.id); return it.dock ? [] : [dockItemOf(it, 'tucked')]; },
  });
  assert.deepEqual(asked, ['s1b1-ascites']);
  assert.deepEqual(out.rows.map((r) => [r.id, r.status]), [['s1b0-ascites', 'skipped'], ['s1b1-ascites', 'taken'], ['s1b1-ascites-dock', 'failed']]);
});

test('a time-lapse slide is taken at day 0 and with the days done: its plain pictures are the end, one extra `-start` follows its first, and both pass the tool\'s check', () => {
  const lapse: FastDeck[] = [{ id: 'carvedilol', title: 'Carvedilol', stops: [{ kind: 'title', title: 'title', beats: 1 }, { kind: 'slide', slideId: 'rise', title: 'The rise', beats: 2, lapse: true }, { kind: 'slide', slideId: 'plain', title: 'Plain', beats: 1 }] }];
  const items = planFast(lapse, null, folder);
  assert.deepEqual(items.map((i) => i.lapse), [undefined, 'end', 'end', undefined]);
  assert.deepEqual(items.map((i) => !!lapseStartOf(i)), [false, true, false, false], 'one start a slide: after its first picture, never its second beat');
  const start = lapseStartOf(items[1]!)!;
  assert.equal(start.lapse, 'start');
  assert.equal(start.base, `${items[1]!.base}-start`);
  assert.notEqual(start.id, items[1]!.id);
  assert.ok(SAFE_ID.test(start.id));
  assert.equal(lapseStartOf(start), null, 'a start is not asked for a start');
  assert.equal(lapseStartOf(dockItemOf(items[1]!, 'tucked')), null);
  for (const it of [items[1]!, start, dockItemOf(start, 'tucked')]) { const t = slideTargetOf(it, 'light'); assert.deepEqual(checkAny(t), t); }
  assert.equal(slideTargetOf(items[1]!, 'light').lapse, 'end');
  assert.equal(slideTargetOf(items[3]!, 'light').lapse, undefined, 'a slide with no days has no rest to ask for');
  // (a picked slide: its last beat only, and both rests of it)
  const picked = planFast(lapse, new Set(['carvedilol:1']), folder);
  assert.deepEqual(picked.map((i) => [i.beat, i.lapse, !!lapseStartOf(i)]), [[1, 'end', true]]);
  assert.throws(() => checkAny({ ...slideTargetOf(items[1]!, 'light'), lapse: 'middle' }), /lapse is/);
});
