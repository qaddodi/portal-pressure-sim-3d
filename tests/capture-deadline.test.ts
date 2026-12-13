// One deadline for each picture, a prepare step before each talk's pictures, and pictures that were taken only after a timeout counted apart (13 Dec, his iPhone capture of f485b9bd: Landmark trials 14
// took 54.8 s, 6.5 s on the card's numbers then three stacked waits of 15 s, and the report called it a clean picture).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDeadline, dependencyOf, progressOf, deadlineCaps, type DepFacts } from '../src/debug/snapshot/deadline.ts';
import { WAIT_CAPS } from '../src/debug/snapshot/readiness.ts';
import { prepareDeck, prepareLine, prepareDoubt, type PrepareDeps, type PrepJob } from '../src/debug/snapshot/prepare-deck.ts';
import { planFast, runFast, perfOf, perfLines, timingCsv, timingSummaryText, SLOW_WAIT_MS, type FastApi, type FastDeck, type FastRow, type Wait } from '../src/ui/debug/audit/capture-fast-plan.ts';
import { SnapshotError, type Ticket } from '../src/debug/snapshot/types.ts';

const facts = (statesIn: number, baked = false): DepFacts => ({ deck: 'landmark-trials', slides: 20, statesIn, baked, charts: ['data: A course over the days'] });

test('the waits of one picture draw on one allowance: three stacked checks of 15 s are 15 s, and the dependency is named', () => {
  const dl = createDeadline('s14', deadlineCaps(WAIT_CAPS));
  const dep = dependencyOf('a chart on a card is still working out the patient on screen', facts(4));
  assert.match(dep, /^a chart's numbers \(data: A course over the days\), behind the deck's states/);
  // (the model step's check waits 9 s, the settle step's another 9 s, the retake's another 9 s)
  dl.charge('data', dep, 9000, progressOf(facts(4)));
  assert.equal(dl.left('data'), 6000);
  assert.equal(dl.expired('data'), false);
  dl.charge('data', dep, 9000, progressOf(facts(6)));
  assert.equal(dl.left('data'), 0, 'the second check found only what the first left');
  assert.equal(dl.expired('data'), true);
  assert.equal(dl.spent(), 18000);
  assert.equal(dl.unfinished(), dep);
  const said = dl.report();
  assert.match(said, /ran out after 18\.0 s/);
  assert.match(said, /still waiting on a chart's numbers/);
  assert.match(said, /6 of 20 states of landmark-trials worked out; this build holds no baked numbers/);
  assert.equal(dl.waits().length, 1, 'one dependency is one line however far its work got');
});

test('each kind keeps its own cap, and the data cap is the whole allowance of the picture', () => {
  const dl = createDeadline('p', deadlineCaps(WAIT_CAPS));
  dl.charge('camera', "the camera's move", 3900);
  assert.equal(dl.left('camera'), 100);
  dl.charge('other', 'fonts are loading', 2900);
  assert.equal(dl.left('other'), 100);
  assert.equal(dl.left('data'), WAIT_CAPS.data - 6800, 'every kind spends the same allowance');
  dl.charge('data', 'a card\'s number', 8200);
  assert.equal(dl.expired('data'), true);
  assert.equal(dl.expired('camera'), true, 'with the allowance gone no kind has anything left');
});

test('a wait that ended because what it waited on came leaves nothing unfinished', () => {
  const dl = createDeadline('p', deadlineCaps(WAIT_CAPS));
  dl.charge('data', "a card's number", 300);
  assert.equal(dl.unfinished(), "a card's number");
  dl.came();
  assert.equal(dl.unfinished(), '');
});

test('the dependency is named in words that say what to do about it', () => {
  assert.equal(dependencyOf('the Doppler is acquiring [0 samples]', null), 'the Doppler is acquiring [0 samples]');
  assert.equal(dependencyOf('a "Preparing…" cue is up (the lobule, a pane or a dive is still being made)', null), 'a "Preparing…" cue (the lobule, a pane or a dive is being made)');
  assert.match(dependencyOf('a reading on a card is still "…" (its number has not arrived)', facts(3)), /^a card's number, behind the deck's states/);
  assert.equal(dependencyOf('a reading on a card is still "…" (its number has not arrived)', facts(20)), "a card's number");
  assert.match(progressOf(facts(20)), /its states are in/);
});

// ---- the loop

const decks: FastDeck[] = [{ id: 'trials', title: 'Trials', stops: [{ kind: 'slide', slideId: 'a', title: 'A', beats: 1 }, { kind: 'slide', slideId: 'b', title: 'B', beats: 1 }] }];
const folder = (id: string): string => `07-${id}`;
function fake(script: Record<string, Array<'ok' | SnapshotError>>, waitsOf: Record<string, Wait[]> = {}) {
  const calls: string[] = [];
  let clockMs = 0, draws = 0, rev = 0, now = '';
  const api: FastApi = {
    async prepare(t) {
      calls.push(`prepare ${t.id}`); clockMs += 100; now = t.id;
      const next = script[t.id]?.shift() ?? 'ok';
      if (next instanceof SnapshotError) throw next;
      draws++;
      return { id: t.id, revision: ++rev, draw: draws, renderKey: 'r', modelKey: 'm', layoutKey: 'l', actualView: 'anatomic', actualPreset: 'healthy' } as Ticket;
    },
    verify: () => ({ valid: true, reasons: [] }), release: () => {},
    stats: () => ({ draws, phases: {}, revision: rev, busyRejects: 0 }), trace: () => ['0 ms  reset start'],
    beginPicture: (id) => { calls.push(`begin ${id}`); }, endPicture: () => { calls.push('end'); },
    waits: () => waitsOf[now] ?? [],
  };
  return { api, calls, tick: (n: number) => { clockMs += n; }, nowMs: () => clockMs };
}
const run = (f: ReturnType<typeof fake>) => runFast(planFast(decks, null, folder), { api: f.api, look: 'light', now: f.nowMs, stop: () => false, status: () => {}, progress: () => {}, shoot: async () => ({}), taken: () => {} });

test('a picture whose deadline ran out is failed once with the dependency named, and is not taken again', async () => {
  const dead = new SnapshotError('deadline', 'settle', "the deadline of this picture ran out after 15.0 s of waiting: still waiting on a chart's numbers (14.0 s on it)");
  const f = fake({ 's0b0-trials': [dead, dead] });
  const out = await run(f);
  assert.equal(f.calls.filter((c) => c === 'prepare s0b0-trials').length, 1, 'no retake waits on the same thing with nothing to wait with');
  const row = out.rows[0]!;
  assert.deepEqual([row.status, row.code, row.tries], ['failed', 'deadline', 1]);
  assert.match(row.note, /still waiting on a chart's numbers/);
  assert.equal(out.rows[1]!.status, 'taken', 'the next picture has its own deadline');
});

test('every picture begins and ends its own deadline, and its retakes share it', async () => {
  const f = fake({ 's0b0-trials': [new SnapshotError('not-still', 'settle', 'the page was still moving: fonts are loading')] });
  await run(f);
  assert.deepEqual(f.calls, ['begin s0b0-trials', 'prepare s0b0-trials', 'prepare s0b0-trials', 'end', 'begin s1b0-trials', 'prepare s1b0-trials', 'end']);
});

test('a picture taken only after a failed try is a performance failure, not a clean one', async () => {
  const w: Wait = { dep: "a chart's numbers (data: A course), behind the deck's states", kind: 'data', ms: 14000, detail: '6 of 20 states of trials worked out' };
  const f = fake({ 's0b0-trials': [new SnapshotError('not-still', 'settle', 'the page was still moving: a chart')] }, { 's0b0-trials': [w] });
  const out = await run(f);
  const a = out.rows[0]!, b = out.rows[1]!;
  assert.equal(a.status, 'taken');
  assert.equal(a.perf?.kind, 'retake');
  assert.equal(a.perf?.tries, 2);
  assert.ok(a.perf!.ms > 0);
  assert.match(a.perf!.dep, /a chart's numbers/);
  assert.equal(b.perf, undefined, 'a clean picture carries none');
  const lines = perfLines(out.rows).join('\n');
  assert.match(lines, /Performance failures: 1 picture was taken, but only after a retake/);
  assert.match(lines, /taken on try 2/);
  assert.match(lines, /Where the waiting went/);
  assert.match(timingCsv(out.rows).split('\n')[0]!, /waited_ms,perf,waited_on,note/);
  assert.match(timingSummaryText(out.rows, {}, 1000), /Performance failures: 1 picture was taken/);
});

test('a picture that waited a second or more on one dependency is a performance failure even with no retake, and a short wait is not', () => {
  const slow: Wait = { dep: 'the figure\'s patient', kind: 'data', ms: SLOW_WAIT_MS, detail: '' }, quick: Wait = { dep: 'the camera\'s move', kind: 'camera', ms: 120, detail: '' };
  assert.equal(perfOf(true, 1, 0, '', [quick]), undefined);
  const p = perfOf(true, 1, 0, '', [quick, slow]);
  assert.equal(p?.kind, 'wait');
  assert.match(p!.why, /waited 1000 ms on the figure's patient/);
  assert.equal(perfOf(false, 2, 5000, 'x', [slow]), undefined, 'a picture that was not taken is a failure, not a performance failure');
  // (what is only named, not counted, is never the reason)
  assert.equal(perfOf(true, 1, 0, '', [{ dep: 'the talk\'s first card (not counted)', kind: 'other', ms: 9000, detail: '' }]), undefined);
});

test('a run with no slow picture says so', () => {
  const none: FastRow[] = [];
  assert.match(perfLines(none)[0]!, /^Performance failures: none/);
});

// ---- the prepare step

function page(opts: { baked?: boolean; slides?: number; chain?: number; jobs?: PrepJob[]; load?: boolean } = {}) {
  let statesIn = opts.baked ? (opts.slides ?? 3) : 0, t = 0;
  const log: string[] = [];
  const timers: Array<{ at: number; fn: () => void; live: boolean }> = [];
  const deps: PrepareDeps = {
    now: () => t, stop: () => false,
    after: (ms, fn) => { const x = { at: t + ms, fn, live: true }; timers.push(x); return () => { x.live = false; }; },
    load: async () => opts.load ?? true,
    progress: () => ({ slides: opts.slides ?? 3, statesIn }),
    baked: () => !!opts.baked,
    ensureStates: () => { log.push('ensureStates'); return opts.baked ? Promise.resolve() : new Promise<void>((ok) => { setTimeout(() => { statesIn = opts.slides ?? 3; t += opts.chain ?? 2000; ok(); }, 5); }); },
    failed: () => '',
    jobs: () => { log.push('jobs'); return opts.jobs ?? []; },
  };
  return { deps, log, advance: (ms: number) => { t += ms; for (const x of timers) if (x.live && x.at <= t) { x.live = false; x.fn(); } } };
}
const job = (kind: PrepJob['kind'], name: string, ms: number, seen?: string[]): PrepJob => ({ kind, name, run: () => { seen?.push(name); return new Promise((ok) => { setTimeout(ok, ms); }); } });

test('the talk\'s states come first, then its charts, and the report says where they came from and what they cost', async () => {
  const seen: string[] = [], p = page({ slides: 3, chain: 2000, jobs: [job('curve', 'c1', 5, seen), job('menu', 'm1', 5, seen), { kind: 'ladders', name: 'l1', run: () => null }] });
  const r = await prepareDeck('trials', p.deps);
  assert.deepEqual(p.log, ['ensureStates', 'jobs'], 'the charts are asked for only once the states are in');
  assert.deepEqual([r.statesIn, r.slides, r.baked, r.jobs, r.waited, r.failed], [3, 3, false, 3, 2, 0]);
  assert.equal(r.statesMs, 2000);
  assert.deepEqual(seen.sort(), ['c1', 'm1']);
  assert.match(prepareLine(r), /3 of 3 states in 2\.0 s \(NOT baked in this build: worked out on this device\), 3 chart jobs \(2 worked out now, 1 already in, 0 failed\)/);
  assert.match(prepareDoubt(r), /trials is not baked in this build, so its numbers were worked out on this device \(2\.0 s for its states\)/);
});

test('a baked talk is ready the moment it is asked for, and says so', async () => {
  const p = page({ baked: true, slides: 5 });
  const r = await prepareDeck('trials', p.deps);
  assert.deepEqual([r.baked, r.statesIn, r.statesProblem], [true, 5, '']);
  assert.match(prepareLine(r), /5 of 5 states in 0\.0 s \(baked in this build\)/);
  assert.equal(prepareDoubt(r), '');
});

test('the same talk prepared again starts nothing again: what is kept answers null, and a failed chart job does not stop the rest', async () => {
  const seen: string[] = [];
  const kept: PrepJob[] = [{ kind: 'curve', name: 'c1', run: () => null }, { kind: 'curve', name: 'c2', run: () => { throw new Error('x'); } }, job('menu', 'm1', 1, seen)];
  const r = await prepareDeck('trials', page({ baked: true, jobs: kept }).deps);
  assert.deepEqual([r.waited, r.failed, seen], [1, 1, ['m1']]);
});

test('work that does not finish in its allowance is named, and the pictures begin with what is in', async () => {
  const p = page({ baked: true, jobs: [{ kind: 'course', name: 'slow', run: () => new Promise(() => {}) }] });
  const done = prepareDeck('trials', p.deps, { statesMs: 1000, chartsMs: 5000, concurrency: 2 });
  await new Promise((ok) => setTimeout(ok, 10));
  p.advance(5001);
  const r = await done;
  assert.deepEqual(r.unfinished, ['course slow']);
  assert.match(prepareLine(r), /not finished: course slow/);
  assert.match(prepareDoubt(r), /1 chart job\(s\) were not finished/);
});

test('a talk that is not a ported one has nothing to prepare', async () => {
  const r = await prepareDeck('x', page({ load: false }).deps);
  assert.match(prepareLine(r), /nothing to prepare/);
});
