// The daily picture check's list (src/debug/daily-states.ts): 60 named pictures, ten scenes on three sizes in Light and Dark, each name once and each preset a real patient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAILY_STATES, DAILY_SCENES, DAILY_DEVICES, dailyId } from '../src/debug/daily-states.ts';
import { UI } from '../src/ui/strings.generated.ts';

test('sixty pictures, each name once', () => {
  assert.equal(DAILY_SCENES.length, 10);
  assert.equal(DAILY_STATES.length, 60);
  assert.equal(new Set(DAILY_STATES.map((s) => s.id)).size, 60);
  assert.equal(dailyId('menu', 'dark', 'iphone'), 'menu.dark.iphone');
});

test("the owner's three sizes", () => {
  assert.deepEqual(DAILY_DEVICES.map((d) => [d.id, d.w, d.h]), [['iphone', 390, 844], ['ipad', 820, 1180], ['mac', 1440, 900]]);
});

test('every scene stands on a real patient', () => {
  const ids = new Set<string>(UI.presets.map((p) => p.id));
  for (const s of DAILY_SCENES) assert.ok(ids.has(s.preset), `${s.id}: no patient ${s.preset}`);
});
