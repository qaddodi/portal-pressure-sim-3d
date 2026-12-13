// The request's laps (src/debug/snapshot/host-lib.ts lap): the parts of the model and settle phases, real ms by name, summed when a step runs twice, cleared with the phases, handed out with the
// stats, and a column each in the timing log (capture-fast-plan.ts LAP_COLUMNS), so a run says where the model phase's time went.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './fr-fake-dom.ts';

const root = installFakeDom();
Object.assign(document, { getElementById: () => null, head: root, body: root });
const { lap, lapsNow, lapsClear } = await import('../src/debug/snapshot/laps.ts');
const { clock } = await import('../src/clock/frame.ts');
const { phasesOf, timingCsv, COLUMNS, LAP_COLUMNS } = await import('../src/ui/debug/audit/capture-fast-plan.ts');
import type { FastRow } from '../src/ui/debug/audit/capture-fast-plan.ts';

test('a lap adds to its name, chains from the time it returns, and is cleared with the request', () => {
  lapsClear();
  const t0 = clock.nowReal(), t1 = lap('model.pin', t0);
  assert.ok(t1 >= t0);
  lap('model.pin', t1); lap('model.still', t1);
  const l = lapsNow();
  assert.deepEqual(Object.keys(l).sort(), ['model.pin', 'model.still']);
  assert.ok(l['model.pin']! >= 0);
  lapsClear();
  assert.deepEqual(lapsNow(), {});
});

test('the phases and the laps are one record, and the timing log has a column for each lap, empty when the request never ran it', () => {
  const stats = { draws: 1, revision: 1, busyRejects: 0, phases: { reset: 1, model: 20, ui: 3 }, laps: { 'model.pin': 7.5, 'model.still': 9 } };
  const ph = phasesOf(stats);
  assert.deepEqual(ph, { reset: 1, model: 20, ui: 3, 'model.pin': 7.5, 'model.still': 9 });
  assert.deepEqual(phasesOf({ ...stats, laps: undefined }), stats.phases);
  const row = {
    file: 'f', deck: 'd', stop: 0, beat: 0, id: 'x', status: 'taken', code: '', note: '', prepareMs: 30, drawMs: 5, verifyMs: 1, totalMs: 40, draws: 1, phases: ph, tries: 1, frames: {}, shot: {}, log: [],
  } as FastRow;
  const csv = timingCsv([row]).trimEnd().split('\n'), head = csv[0]!.split(','), line = csv[1]!.split(',');
  for (const n of LAP_COLUMNS) assert.ok(head.includes(`${n.replace('.', '_')}_ms`), `${n} has a column`);
  const at = (name: string): string => line[COLUMNS.findIndex((c) => c.name === name)]!;
  assert.equal(at('model_pin_ms'), '7.5');
  assert.equal(at('model_still_ms'), '9');
  assert.equal(at('model_walk_ms'), '');
});
