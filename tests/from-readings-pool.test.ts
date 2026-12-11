// From readings' live fit runs a round's patients on a pool of runner workers (11 Dec 2026, the fit redesign). The page decides what to run (inverse-remote.copied.js)
// and each runner (inverse-worker.copied.js) runs the patient it is handed. Here the runners are fake workers that answer through the real runner's runJob (the
// real engine) on a timer, so the whole loop runs in node: a refinement ends with done, every runner's rows reach the table, a new request mid-round drops the
// stale replies' progress without losing their rows, and the hepatic artery's beat is asked for only when an artery velocity was entered.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createInverseRemote, poolSize } from '../src/ui/readings/copied/inverse-remote.copied.js';
import { runJob } from '../src/ui/readings/copied/inverse-worker.copied.js';
import { LIBRARY } from '../src/engine/hales/portal/inverse-library.js';
import { pointsOf } from '../src/engine/hales/portal/inverse.js';

// (createInverseRemote makes runners only where the page has workers.)
const g = globalThis as { Worker?: unknown };
g.Worker ??= class {};

interface Run { t: string; seq: number; key: string; f: string; p: Record<string, number>; artery: boolean }
interface Reply { t: string; seq: number; key: string; artery: boolean; row?: unknown[] }
interface Fake { id: number; onmessage: ((e: { data: Reply }) => void) | null; onerror: unknown; onmessageerror: unknown; postMessage(m: Run): void; terminate(): void }

/** A pool of fake runners; `runs` logs every patient handed out and `rows` every row answered, with the runner that ran it. */
function fakes() {
  const runs: (Run & { by: number })[] = [], rows: (Reply & { by: number })[] = [];
  let n = 0;
  const make = (): Fake => {
    const id = n++;
    const w: Fake = {
      id, onmessage: null, onerror: null, onmessageerror: null,
      postMessage(m) {
        runs.push({ ...m, by: id });
        setImmediate(() => { const r = runJob(m) as Reply; if (r.t === 'row') rows.push({ ...r, by: id }); w.onmessage?.({ data: r }); });
      },
      terminate() { w.onmessage = null; },
    };
    return w;
  };
  return { make, runs, rows };
}

type Remote = ReturnType<typeof createInverseRemote>;
const until = (remote: Remote, ok: (r: Remote) => boolean) => new Promise<void>((resolve) => {
  const off = remote.on(() => { if (ok(remote)) { off(); resolve(); } });
});

// Two pressures that point to a pre-sinusoidal block: no ascites, so each patient is a fraction of a second.
const CASE = { pv: 22, whvp: 9 };

test('the pool size leaves a core and stays between one and four', () => {
  assert.deepEqual([undefined, 1, 2, 3, 4, 8, 16].map((c) => poolSize(c)), [1, 1, 1, 2, 3, 4, 4]);
});

test('a refinement over three runners ends with done, every runner works, and every row reaches the table', async () => {
  const f = fakes(), remote = createInverseRemote(f.make, { size: 3 });
  const lib = remote.held();
  // (a paired library row is two patients: the one before the TIPS and the one after at each stent size)
  assert.equal(lib, pointsOf(LIBRARY).length);
  const done = until(remote, (r) => r.status() === 'done');
  remote.set(CASE);
  assert.equal(remote.status(), 'refining');
  await done;
  assert.ok(f.rows.length > 3, `the fit ran patients (${f.rows.length})`);
  assert.deepEqual([...new Set(f.rows.map((r) => r.by))].sort(), [0, 1, 2], 'each of the three runners ran patients');
  assert.equal(remote.held(), lib + new Set(f.rows.map((r) => r.key)).size, 'every row a runner answered is in the table');
  assert.ok(f.runs.every((r) => r.artery === false), 'no artery velocity entered: no run asks for the beat');
  assert.ok(f.rows.every((r) => r.row![2] && (r.row![2] as unknown[]).length > 0));
  remote.dispose();
});

test('a new request mid-round: the old one\'s waiting patients are dropped, its running ones keep their rows, and only the new one moves the progress', async () => {
  const f = fakes(), remote = createInverseRemote(f.make, { size: 2 });
  const lib = remote.held();
  const rounds: number[] = [];
  remote.set(CASE);
  // (Wait for the first row, so the old request is mid-round with patients still waiting.)
  await new Promise<void>((resolve) => { const t = setInterval(() => { if (f.rows.length) { clearInterval(t); resolve(); } }, 1); });
  const oldSeq = f.runs[0].seq, handed = f.runs.filter((r) => r.seq === oldSeq).length;
  const done = until(remote, (r) => r.status() === 'done');
  remote.on(() => rounds.push(remote.progress().round));
  remote.set({ whvp: 14, fhvp: 6 });
  await done;
  assert.equal(f.runs.filter((r) => r.seq === oldSeq).length, handed, 'no patient of the old request is handed out after the new one');
  assert.ok(f.rows.some((r) => r.seq === oldSeq), 'the old request\'s running patients answered');
  assert.equal(remote.held(), lib + new Set(f.rows.map((r) => r.key)).size, 'the stale replies\' rows are in the table too');
  for (let i = 1; i < rounds.length; i++) assert.ok(rounds[i] >= rounds[i - 1], `the progress never steps back (${rounds.join()})`);
  remote.dispose();
});

test('the artery beat is asked for only with an artery velocity, and a ranking with one never scores a patient run without it', async () => {
  const f = fakes(), remote = createInverseRemote(f.make, { size: 2 });
  let done = until(remote, (r) => r.status() === 'done');
  remote.set(CASE);
  await done;
  assert.ok(f.runs.length && f.runs.every((r) => !r.artery));
  const before = f.runs.length, withHa = { ...CASE, haPsv: 80 };
  for (const fam of remote.peek(withHa).families) assert.ok(fam.best.pred.haPsv != null, `${fam.id} is scored with an artery velocity it has`);
  // (One round is enough to see what is asked for: the refinement is ended once it has run some.)
  done = until(remote, (r) => r.progress().round >= 1 || r.status() === 'done');
  remote.set(withHa);
  await done;
  const after = f.runs.slice(before);
  assert.ok(after.length > 0 && after.every((r) => r.artery), 'every run for a request with an artery velocity asks for the beat');
  assert.ok(f.rows.slice(-1)[0].artery);
  const bareKeys = new Set(f.runs.slice(0, before).map((r) => r.key));
  assert.ok(after.some((r) => bareKeys.has(r.key)), 'a patient run without the beat is run again with it, not kept with no artery velocity');
  remote.dispose();
});

test('no worker: the library ranking, as before', () => {
  const remote = createInverseRemote(null);
  assert.equal(remote.status(), 'library');
  remote.set(CASE);
  assert.equal(remote.status(), 'library');
});
