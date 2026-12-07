// Switch and Restart can be taken back, end to end (review F-25): the engine's own core runs on this thread (as tests/pause-ease.test.ts does), a patient is opened, History is made
// by a jump and a change, then another patient is opened, and Undo puts the first session back: the model's moment, the settings, History, the change list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bootEngine } from '../src/engine/boot.ts';
import { patient, useEngine } from '../src/engine/store.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { WorkerLike } from '../src/engine/client.ts';
import { loadPatient, restartPatient } from '../src/ui/patients/index.ts';
import { switchKeep } from '../src/ui/patients/keep.ts';
import { timeline, jumpAhead, startTimeline } from '../src/ui/timeline/index.ts';
import { useTimeline } from '../src/ui/timeline/store.ts';
import { useShell } from '../src/ui/shell/store.ts';
import { updateParams, historyNow } from '../src/ui/action/params.ts';
import { runFeature } from '../src/ui/shell/features.ts';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const until = async (ok: () => boolean, what: string, ms = 8000) => { const t0 = Date.now(); while (!ok()) { if (Date.now() - t0 > ms) assert.fail(`waited for ${what}`); await wait(20); } };

test('a patient switch is undone: the first session comes back with its History, its change list and its moment', async () => {
  const w: WorkerLike = {
    onmessage: null, onerror: null,
    postMessage(msg) { setTimeout(() => { void core.handle(msg as never); }, 0); },
    terminate() { core.dispose(); },
  };
  const core = createCore((m: unknown) => { setTimeout(() => w.onmessage?.({ data: m as never }), 0); });
  const stop = startTimeline();
  try {
    await bootEngine(w, 'healthy');
    assert.equal(await loadPatient('healthy', { as: 'quiet' }), true);
    await until(() => timeline.entries()[0]?.snap !== undefined, 'the start entry\'s moment');
    // a pristine session: switching away keeps nothing and says nothing
    assert.equal(await loadPatient('cirr-decomp-tips'), true);
    assert.equal(switchKeep.has(), false, 'nothing of the learner\'s was in the first session');
    assert.equal(useShell.getState().toast, null);

    // the learner's work on this patient: a change and a jump
    assert.equal(updateParams({ albumin: 2.1 }, { label: 'Albumin 2.1' }), true);
    timeline.noteChange('Albumin 2.1');
    await wait(900);
    jumpAhead(7);
    await until(() => timeline.count() >= 2 && timeline.entries().every((e) => e.snap || e.kind === 'event'), 'History\'s moments');
    const before = {
      preset: useEngine.getState().presetId, albumin: (patient.params as { albumin: number }).albumin,
      labels: timeline.entries().map((e) => e.label), changes: historyNow().length,
    };
    assert.ok(before.labels.length >= 3);
    assert.equal(before.preset, 'cirr-decomp-tips');
    // (The serum albumin is a live level, not a dial: set to 2.1, it answers the belly that forms over the week by a hair (the liver's synthesis
    // answers the shortfall, engine albumin.js). It reads 2.1, and what comes back is the level the session held at the switch.)
    assert.equal(before.albumin.toFixed(1), '2.1');

    // another patient: the session is kept, with the note and its Undo. (What comes back is the History as it stood at the switch: the model runs on meanwhile and may add
    // an event of its own after the moments above, as this patient with an albumin of 2.1 does (Hyperdynamic circulation, Ascites forming), so it is read at the switch.)
    before.labels = timeline.entries().map((e) => e.label);
    before.albumin = (patient.params as { albumin: number }).albumin;
    assert.equal(await loadPatient('healthy'), true);
    assert.equal(useEngine.getState().presetId, 'healthy');
    assert.equal(timeline.count(), 0, 'the new patient starts a new History');
    assert.ok(switchKeep.has());
    const toast = useShell.getState().toast;
    assert.match(toast?.text ?? '', /^Switched to .+\. Your last patient is kept\.$/);
    assert.equal(toast?.action?.label, 'Undo');
    assert.equal(useTimeline.getState().canUndo, true, 'the play bar\'s Undo is on');

    // the Undo key (History has nothing older, so it reaches the kept session)
    runFeature('undo', 'Undo');
    await until(() => useEngine.getState().presetId === 'cirr-decomp-tips', 'the first patient back');
    await until(() => timeline.entries().length === before.labels.length, 'History back');
    assert.deepEqual(timeline.entries().map((e) => e.label), before.labels);
    assert.ok(Math.abs((patient.params as { albumin: number }).albumin - before.albumin) < 0.005, 'the albumin is the level held at the switch');
    assert.equal(historyNow().length, before.changes, 'Treat\'s and Undo\'s change list is back');
    assert.equal(useShell.getState().patientId, 'cirr-decomp-tips');
    assert.match(useShell.getState().toast?.text ?? '', /^Back to /);
    assert.equal(switchKeep.has(), false);
    assert.equal(useTimeline.getState().canUndo, true, 'and History\'s own Undo is there again');

    // Restart: the same
    await wait(1000);
    const atRestart = timeline.entries().map((e) => e.label);
    assert.equal(await restartPatient(), true);
    assert.equal(timeline.count(), 0);
    assert.match(useShell.getState().toast?.text ?? '', /^Restarted: .+\. Your changes are kept\.$/);
    assert.equal(useShell.getState().toast?.action?.label, 'Undo');
    useShell.getState().toast?.action?.run();
    await until(() => timeline.entries().length === atRestart.length, 'History back after Restart');
    assert.deepEqual(timeline.entries().map((e) => e.label).slice(0, atRestart.length), atRestart);
    assert.equal((patient.params as { albumin: number }).albumin.toFixed(1), '2.1', 'Restart\'s Undo brings the changed patient back');
  } finally { stop(); w.terminate?.(); }
});
