// The stay clock the Chart's x axis reads: seconds since the patient began, in days. The engine owns it (`frame.clockS`, hales-engine `Engine.clockS`): bedside
// seconds plus 86400 per disease day. These tests run the pinned engine's own host and read the clock the page reads, so a pin that stops posting it fails here.
import test from 'node:test';
import assert from 'node:assert/strict';
import { staySecondsOf, stayDaysOf } from '../src/ui/record/stay.ts';
import { createCore } from '../src/engine/hales/host/worker-core.js';
import type { EngineFrame } from '../src/engine/hales/host/protocol.d.ts';

test('a frame with clockS is read as it is, in seconds and in days', () => {
  assert.equal(staySecondsOf({ clockS: 90061.5, day: 1, t: 12, gen: 3 }), 90061.5);
  assert.equal(stayDaysOf({ clockS: 172800 }), 2);
  assert.equal(stayDaysOf({ clockS: 1 }), 1 / 86400);
});

test('a frame without clockS reads by the clock\'s own definition, with no memory: the same frame always reads the same', () => {
  assert.equal(staySecondsOf({ day: 3, t: 12.5 }), 3 * 86400 + 12.5);
  assert.equal(staySecondsOf({ day: 3, t: 12.5, gen: 9 }), 3 * 86400 + 12.5);
  assert.equal(staySecondsOf({ t: 4 }), 4);
  assert.equal(staySecondsOf({ clockS: NaN, day: 1, t: 2 }), 86400 + 2);
  // (a read of another frame in between changes nothing)
  const f = { day: 2, t: 7 };
  const a = staySecondsOf(f);
  staySecondsOf({ day: 9, t: 1, gen: 4 });
  assert.equal(staySecondsOf(f), a);
});

async function frames(drive: (send: (m: Record<string, unknown>) => Promise<void>) => Promise<void>): Promise<EngineFrame[]> {
  const out: Array<{ type: string }> = [];
  const core = createCore((m: never) => out.push(m));
  const send = async (m: Record<string, unknown>) => { await core.handle(m as never); };
  await send({ type: 'init' });
  await send({ type: 'run', running: false });
  await drive(send);
  core.dispose();
  return out.filter((m) => m.type === 'frame') as unknown as EngineFrame[];
}

test('the engine host posts the stay clock on every frame: bedside seconds plus 86400 a disease day, and a new patient starts at 0', async () => {
  const got = await frames(async (send) => {
    await send({ type: 'preset', id: 'cirr-comp', reqId: 1 });
    await send({ type: 'advance', days: 3 });
    await send({ type: 'preset', id: 'healthy', reqId: 2 });
  });
  assert.ok(got.length > 0);
  for (const f of got) {
    assert.equal(typeof f.clockS, 'number', 'a frame carries clockS');
    assert.ok(Number.isFinite(f.clockS));
    assert.ok(Math.abs(staySecondsOf(f) - (f.t + f.day * 86400)) < 1e-6, 'whole days and bedside seconds make the clock');
  }
  const jumped = got.find((f) => f.day === 3);
  assert.ok(jumped, 'a frame after 3 days');
  assert.ok(Math.abs(jumped.clockS - (jumped.t + 3 * 86400)) < 1e-6, 'a jump of 3 days is 3 x 86400 on top of the bedside seconds');
  assert.equal(got[got.length - 1].clockS, got[got.length - 1].t, 'a new patient (the last frame, day 0) starts again at its bedside seconds');
  assert.equal(got[got.length - 1].day, 0);
});
