// One key model (lens key study, 2 Dec 2026; Mohammad picked one set of words): a slide's lens key says the free play legend's words, numbers and colours
// (scene/lenses/legend.ts legendFor), in every look, wherever it stands (beside the slide pill, in the data card's first row). Root cause it pins: the slide key read the
// the original's copied table, so it said other words than free play, carried no numbers, and called Velocity's relative colour cm/s.
// And the key never gives up a word to fit: its size on every screen counts its name (unless a button carries it) and its unit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keyModel, KEY_LENSES, keyNameShown } from '../src/scene/labels/key.ts';
import { keySizeOf, keyRoom, keyLines } from '../src/scene/labels/key-dock.ts';
import { legendFor } from '../src/scene/lenses/legend.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { interWidth } from '../src/scene/labels/inter-width.ts';
import { SCREENS } from './key-dock-helpers.ts';

test('every lens, every look: the key says the free play legend\'s name, unit, end numbers and swatch words', () => {
  for (const look of LOOK_IDS) for (const lens of KEY_LENSES) {
    const k = keyModel(lens, look)!, g = legendFor(lens as never, look);
    // (First pass keeps "not ammonia" in its name on a slide: Mohammad, 2 Dec)
    assert.equal(k.name, lens === 'firstpass' ? 'First pass, not ammonia' : g.name, `${lens} ${look}: name`);
    if (g.bar) {
      const nums = g.bar.nums;
      assert.equal(k.scale!.lo, nums[0]!.text, `${lens} ${look}: low end`);
      assert.equal(k.scale!.hi, nums.at(-1)!.text, `${lens} ${look}: high end`);
      const mid = nums.find((n) => n.at === 50 && !n.optional)?.text;
      assert.equal(k.scale!.mid, mid, `${lens} ${look}: middle word`);
      // (Congestion counts from a reference: its unit is the title's, "mmHg above healthy"; every other ramp's is its caption's)
      assert.equal(k.unit, (lens === 'heat' ? g.title! : (g.caption ?? g.title!))[1], `${lens} ${look}: the legend's unit`);
    } else {
      assert.deepEqual(k.swatches!.map((s) => s.label), g.dots!.map((d) => d.name), `${lens} ${look}: swatch words`);
      assert.deepEqual(k.swatches!.map((s) => s.colour.toUpperCase()), g.dots!.map((d) => d.colour.toUpperCase()), `${lens} ${look}: swatch colours`);
    }
  }
});

test('the words Mohammad approved on 2 Dec stand on the key', () => {
  const k = (l: string) => keyModel(l, 'light')!;
  assert.deepEqual([k('velocity').unit, k('velocity').scale!.lo, k('velocity').scale!.mid, k('velocity').scale!.hi], ['vs normal', 'Slow', 'Normal', 'Fast']);
  assert.deepEqual(k('direction').swatches!.map((s) => s.label), ['Physiological', 'Reversed']);
  assert.equal(k('firstpass').name, 'First pass, not ammonia');
  assert.deepEqual(k('origin').swatches!.map((s) => s.label), ['SMV', 'IMV', 'SV', 'Systemic', 'HA']);
  assert.equal(k('heat').unit, 'mmHg above healthy');
});

test('the key never gives up its name or unit to fit: its size on every screen holds both, and a phone\'s row grows a line instead', () => {
  for (const [name, vp] of Object.entries(SCREENS)) for (const lens of KEY_LENSES) {
    const m = keyModel(lens, 'light')!, size = keySizeOf(m, vp, true), room = keyRoom(vp);
    const head = interWidth(m.name, 12, 600);
    if (room == null) assert.ok(size.w >= head, `${name} ${lens}: wide enough for its name`);
    else {
      const lines = keyLines(m, vp, true, room), bare = keyLines({ ...m, unit: null }, vp, false, room);
      assert.ok(lines >= bare, `${name} ${lens}: the name and unit take their lines`);
    }
    // (a button that carries the lens's name takes the name off the key, never the unit)
    assert.equal(keyNameShown(m.name, [m.name.toLowerCase()]), false);
  }
});
