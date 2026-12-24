import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, DEPTH_DEFAULTS, DEPTH_KEYS, FIGURE_SETTINGS_VERSION as V, parseSettings } from '../src/state/settings.ts';
import { DEPTH_ROWS } from '../src/ui/settings/depth-rows.ts';
import { sceneSource } from './helpers/scene-source.ts';

test('the Figure depth switches: on by default, except Free tilt ', () => {
  assert.deepEqual([...DEPTH_KEYS], ['organDepth', 'tilt', 'dof', 'fluidSurface', 'deviceShadow']);
  assert.deepEqual(DEPTH_DEFAULTS, { organDepth: true, tilt: true, dof: true, fluidSurface: true, deviceShadow: true });
  for (const k of DEPTH_KEYS) assert.equal(DEFAULTS[k], DEPTH_DEFAULTS[k]);
});

test('a stored value that is not a switch is the default; a stored switch is kept', () => {
  assert.equal(parseSettings(`{"figureV":${V},"tilt":"no"}`).tilt, true);
  assert.equal(parseSettings(`{"figureV":${V},"tilt":false}`).tilt, false);
});

test('every switch has a row in Settings, in order, with words', () => {
  assert.deepEqual(DEPTH_ROWS.map((r) => r.key), [...DEPTH_KEYS]);
  for (const r of DEPTH_ROWS) assert.ok(r.label.length > 3 && r.hint.length > 10);
});

test('the organs are always the see-through wash: there is no Organ fill setting, and a saved one is dropped (figure settings version 3)', () => {
  assert.ok(!('organFill' in DEFAULTS));
  assert.ok(V >= 3, 'the figure settings version moved on, so an older save (with organFill) reads as the defaults');
  const s = parseSettings(`{"look":"dark","lookChosen":true,"organFill":"solid","tilt":false,"smoothJoins":false,"figureV":2}`);
  assert.ok(!('organFill' in s));
  assert.equal(s.tilt, true); assert.equal(s.look, 'dark', 'the rest of the saved settings are kept');
});

test('the lobule and the sinusoid are always 3D: no switch, no row, and a saved one is dropped (Mohammad, 20 Nov 2026: "remove the toggle for 3D or not 3D; everything 3D")', async () => {
  assert.ok(!('micro3d' in DEFAULTS));
  assert.ok(!DEPTH_ROWS.some((r) => (r.key as string) === 'micro3d'));
  assert.ok(!('micro3d' in parseSettings(`{"micro3d":false,"figureV":${V}}`)));
  const { readFileSync } = await import('node:fs');
  const scene = sceneSource();
  assert.match(scene, /readonly micro3d = true;/);
  assert.doesNotMatch(scene, /useSettings\.getState\(\)\.micro3d/);
});

test('smooth vessel joins are always on: no switch, no row, a saved "off" is dropped, and the scene no longer reads a setting for it (Mohammad, 21 Nov 2026: "turning it off things look like shit")', async () => {
  assert.ok(!('smoothJoins' in DEFAULTS));
  assert.ok(!DEPTH_ROWS.some((r) => (r.key as string) === 'smoothJoins'));
  const kept = parseSettings(`{"figureV":${V},"smoothJoins":false,"tilt":false}`);
  assert.ok(!('smoothJoins' in kept), 'a saved "off" is not read back');
  assert.equal(kept.tilt, false, 'the other switches are kept');
  const { readFileSync } = await import('node:fs');
  const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
  for (const [p, text] of [['scene', sceneSource()], ['../src/scene/micro3d/lobule3d.ts', src('../src/scene/micro3d/lobule3d.ts')]]) assert.doesNotMatch(text, /\.smoothJoins\b/, p);
  assert.match(sceneSource(), /setSmoothJoins\(true\);/);
  const { useSettings } = await import('../src/state/settings.ts');
  assert.ok(!('smoothJoins' in useSettings.getState()));
  assert.ok(!(await import('node:fs')).readFileSync(new URL('../src/state/settings.ts', import.meta.url), 'utf8').includes('smoothJoins: s.smoothJoins'), 'and it is not written back on the next save');
});

test('a save from before Blood streaks were removed still loads, and the old keys are dropped', () => {
  const old = parseSettings(`{"figureV":${V},"particles":true,"particlesV":2,"tilt":false}`);
  assert.equal(old.tilt, false, 'the other switches are kept');
  assert.ok(!('particles' in old) && !('particlesV' in old), 'the removed keys are not carried');
});

test('Gentle tilt on a device that asks for its motion (owner, 28 Nov): off until the person turns it on, kept once chosen, and a save from before has not chosen', () => {
  assert.equal(DEFAULTS.tiltMotion, false);
  assert.equal(parseSettings(null).tiltMotion, false);
  assert.equal(parseSettings(`{"figureV":${V},"tilt":true}`).tiltMotion, false, 'an older save with Gentle tilt on never chose the motion');
  assert.equal(parseSettings(`{"figureV":${V},"tilt":true,"tiltMotion":true}`).tiltMotion, true);
  assert.equal(parseSettings('{"tiltMotion":"yes"}').tiltMotion, false);
  assert.equal(DEPTH_DEFAULTS.tilt, true, 'the laptop pointer\'s lean and devices that do not ask keep their default');
});

test("what is set for this visit only is never saved by a later change, and a 1x left that way is put back (a ?perf Bench left his phone soft, 24 Dec)", async () => {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); }, removeItem: (k: string) => { mem.delete(k); } };
  const { useSettings } = await import('../src/state/settings.ts');
  const st = () => useSettings.getState(), raw = () => [...mem.values()][0]!, saved = () => parseSettings(raw());
  st().setUnsaved({ figureDetail: 0 });
  st().setLook('dark');
  assert.equal(saved().figureDetail, 1, 'a change made during a Bench keeps the saved detail');
  assert.equal(saved().look, 'dark');
  assert.equal(st().figureDetail, 0, 'the visit still has what was set for it');
  st().set('figureDetail', 0);
  assert.equal(saved().figureDetail, 0, 'the same switch chosen by the person is saved, and kept');
  assert.equal(parseSettings('{"figureDetail":0,"sharpMoving":true}').figureDetail, 1, 'an older save as a Bench left it');
  assert.equal(parseSettings('{"figureDetail":0,"sharpMoving":false}').figureDetail, 0, 'the Basic preset is left as it is');
});
