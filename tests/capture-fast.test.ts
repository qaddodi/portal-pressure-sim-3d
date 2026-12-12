// ?audit's capture on the snapshot method (src/ui/debug/audit/capture-fast-plan.ts): which pictures a request takes and what they are called, the loop that takes each through the host's
// prepare, the picture and the check after it, and the per-slide ms log in the zip. The page's side (capture-fast.ts) pulls the whole app and is not loaded here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planFast, runFast, timingCsv, timingSummary, slideTargetOf, targetId, type FastApi, type FastDeck, type FastItem } from '../src/ui/debug/audit/capture-fast-plan.ts';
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

test('with no pick every beat of every slide is taken, and the title and check stops are not', () => {
  const items = planFast(decks, null, folder);
  assert.deepEqual(items.map((i) => [i.stop, i.beat, i.n]), [[1, 0, '2'], [1, 1, '2.2'], [1, 2, '2.3'], [2, 0, '3']]);
  assert.equal(items[0]!.base, '07-ascites/02-01-the-first-tap');
  assert.equal(items[2]!.base, '07-ascites/02-03-the-first-tap');
  assert.equal(items[3]!.base, '07-ascites/03-01-balance-what-drains');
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
const items = (): FastItem[] => planFast(decks, null, folder);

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

test('the log is one line a picture with the ms of each part, and the summary counts and times what was taken', async () => {
  const f = fake({ 's1b1-ascites': [new SnapshotError('perpetual-motion', 'settle', 'a ring that never rests, "pulsing"')] });
  const out = await runFast(items(), { api: f.api, look: 'light', now: f.now, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => { f.tick(7); return {}; }, taken: () => {} });
  const csv = timingCsv(out.rows).trimEnd().split('\n');
  assert.equal(csv.length, 5);
  assert.equal(csv[0], 'file,deck,stop,beat,status,code,total_ms,prepare_ms,draw_ms,verify_ms,reset_ms,model_ms,ui_ms,settle_ms,commit_ms,quiet_ms,figure_draws,tries,note');
  assert.match(csv[1]!, /^07-ascites\/02-01-the-first-tap,ascites,1,0,taken,,107,100,7,0,1,20,3,30,40,5,1,1,$/);
  assert.match(csv[2]!, /skipped,perpetual-motion,.*"a ring that never rests, ""pulsing"""$/);
  const sum = timingSummary(out.rows);
  assert.deepEqual([sum.taken, sum.skipped, sum.failed, sum.medianMs, sum.meanPrepareMs, sum.meanDrawMs], [3, 1, 0, 107, 100, 7]);
});
