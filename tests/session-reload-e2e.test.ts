// A reload puts the session back, end to end (review F-25, REL-11): the real keeper writes the record while the engine's own core runs on this thread, the page is "reloaded" (a
// fresh patient, a fresh History), and what the record holds is put back through the app's own path. The talk's place rides in the same record.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import { patient, useEngine } from '../src/engine/store.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { WorkerLike } from '../src/engine/client.ts';
import { loadPatient } from '../src/ui/patients/index.ts';
import { timeline, jumpAhead, startTimeline } from '../src/ui/timeline/index.ts';
import { useShell } from '../src/ui/shell/store.ts';
import { updateParams } from '../src/ui/action/params.ts';
import { startSessionKeep, writeSession, savedForThisLoad, restoreFree } from '../src/ui/patients/session-wire.ts';
import { SESSION_KEY, decodeSession } from '../src/ui/patients/session-store.ts';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const until = async (ok: () => boolean, what: string, ms = 8000) => { const t0 = Date.now(); while (!ok()) { if (Date.now() - t0 > ms) assert.fail(`waited for ${what}`); await wait(20); } };

test('the session is written, the page is reloaded, and the patient, the settings and History come back', async () => {
  const mem = new Map<string, string>();
  const g = globalThis as unknown as Record<string, unknown>;
  const had = { sessionStorage: g.sessionStorage, document: g.document, addEventListener: g.addEventListener, removeEventListener: g.removeEventListener };
  g.sessionStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
  g.document = { addEventListener() {}, removeEventListener() {}, visibilityState: 'visible' };
  g.addEventListener = () => {}; g.removeEventListener = () => {};
  const w: WorkerLike = {
    onmessage: null, onerror: null,
    postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  const stopTimeline = startTimeline();
  let stopKeep: (() => void) | undefined;
  try {
    await bootEngine(w, 'healthy');
    assert.equal(await loadPatient('cirr-decomp-tips', { as: 'quiet' }), true);
    await until(() => timeline.entries()[0]?.snap !== undefined, 'the start entry\'s moment');
    stopKeep = startSessionKeep();
    updateParams({ albumin: 2.1 }, { label: 'Albumin 2.1' });
    timeline.noteChange('Albumin 2.1');
    await wait(900);
    jumpAhead(7);
    await until(() => timeline.count() >= 2 && timeline.entries().every((e) => e.snap || e.kind === 'event'), 'History\'s moments');
    const labels = timeline.entries().map((e) => e.label);
    const day = (await import('../src/engine/index.ts')).latest.frame?.day ?? 0;
    // (The serum albumin is a live level, not a dial: set to 2.1, it answers the belly that forms over the week by a hair (the liver's synthesis
    // answers the shortfall, engine albumin.js), so what comes back is the level the session held when it was written, and it still reads 2.1.)
    const albAtSave = (patient.params as { albumin: number }).albumin;
    assert.equal(albAtSave.toFixed(1), '2.1');

    await writeSession();
    const rec = decodeSession(mem.get(SESSION_KEY) ?? null)!;
    assert.equal(rec.free?.presetId, 'cirr-decomp-tips');
    assert.equal(rec.talk, null, 'no talk is on');
    assert.deepEqual(rec.free?.timeline.entries.map((e) => e.label), labels);

    // the page is reloaded: a fresh patient, a fresh History (the keeper of the old page is gone)
    stopKeep(); stopKeep = undefined;
    assert.equal(await loadPatient('healthy', { as: 'quiet' }), true);
    assert.equal(timeline.count(), 0);
    assert.equal((patient.params as { albumin: number }).albumin !== 2.1, true);

    const back = savedForThisLoad();
    assert.ok(back?.free, 'a reload brings the session back (the browser does not say the type here, so the tab\'s own record is used)');
    restoreFree(back!.free!);
    await until(() => timeline.entries().length === labels.length, 'History back');
    assert.deepEqual(timeline.entries().map((e) => e.label), labels);
    assert.equal(useEngine.getState().presetId, 'cirr-decomp-tips');
    assert.equal(useShell.getState().patientId, 'cirr-decomp-tips');
    assert.ok(Math.abs((patient.params as { albumin: number }).albumin - albAtSave) < 0.005, 'the albumin is the level the session held');
    assert.match(useShell.getState().toast?.text ?? '', /^Back where you left off: /);
    await wait(300);
    assert.ok(((await import('../src/engine/index.ts')).latest.frame?.day ?? 0) >= day, 'the clock is where it was');

    // an untouched page is not restored: a record of a pristine start gives nothing back
    mem.clear();
    await loadPatient('healthy', { as: 'quiet' });
    await until(() => timeline.entries()[0]?.snap !== undefined, 'the start entry\'s moment');
    stopKeep = startSessionKeep();
    await writeSession();
    assert.equal(savedForThisLoad(), null);
  } finally {
    stopKeep?.(); stopTimeline(); w.terminate?.();
    for (const [k, v] of Object.entries(had)) { if (v === undefined) delete g[k]; else g[k] = v; }
  }
});
