// The Advanced "− 500 mL" row at the blood loss floor (his pick A, 10 Dec 2026; docs/approved/blood-loss-floor.md): the row's line says the litres left, Start goes quiet at the floor,
// and a press never asks for more than the engine can still take, so History words what was taken. The floor itself lives in the engine (blood.room), never here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bloodRowKey, bloodRowLine, bloodRowOf, hemorrhageAsk } from '../src/ui/settings/blood-row.ts';
import { ADV_ACTS } from '../src/ui/settings/advanced.ts';
import { actionLabel } from '../src/ui/action/send.ts';
import type { EngineFrame } from '../src/engine/index.ts';

const frame = (volume: number, room: number) => ({ metrics: { blood: { volume, room } } }) as unknown as EngineFrame;

test('before the engine has spoken the row reads as it always did', () => {
  assert.equal(bloodRowOf(null), null);
  assert.equal(bloodRowKey(null), '');
  assert.equal(bloodRowLine('hemorrhage', ''), 'hemorrhage');
  assert.equal(hemorrhageAsk(500, null), 500);
  assert.equal(bloodRowKey({ metrics: {} } as unknown as EngineFrame), '');
});

test('with room to bleed: the line says the litres left and a press takes 500', () => {
  const f = frame(3640, 640);
  assert.equal(bloodRowKey(f), '3.6|1');
  assert.equal(bloodRowLine('hemorrhage', bloodRowKey(f)), 'hemorrhage · 3.6 L of blood left');
  assert.equal(hemorrhageAsk(500, f), 500);
});

test('the last press takes only what is left above the floor, and History says so', () => {
  const f = frame(3100, 100.7);
  assert.equal(hemorrhageAsk(500, f), 100);
  const act = ADV_ACTS.find((a) => a.action.kind === 'hemorrhage')!;
  assert.equal(actionLabel({ ...act.action, mL: hemorrhageAsk(500, f) } as typeof act.action), 'Hemorrhage 100 mL');
});

test('at the floor the line says the least kept and a press asks for nothing', () => {
  const f = frame(3000, 0);
  assert.equal(bloodRowKey(f), '3.0|0');
  assert.equal(bloodRowLine('hemorrhage', bloodRowKey(f)), 'hemorrhage · 3.0 L left, the least kept');
  assert.equal(hemorrhageAsk(500, f), 0);
  // under a whole millilitre of room counts as the floor (Start is off)
  assert.equal(bloodRowKey(frame(3000.4, 0.4)), '3.0|0');
});
