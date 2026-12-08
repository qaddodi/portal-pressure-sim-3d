// Mohammad, 8 Dec 2026, Lobule 2: "arrows and numbers and labels should look easier to read here". One rule for every Lobule slide, look and screen: the Lobule's names are heavier and wear a wider halo,
// its readings are larger, and the box each caption is laid out in is the size the stylesheet draws (one source in labels/type.ts), so a larger word never outgrows its box.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOBULE_HALO_K, LOBULE_K, LOBULE_NAME_WEIGHT, LS, ZONE_NUM_K, fontPx, haloPx, lobuleRun, lobuleTypeVars, nameRun, stationRuns, typeVars, valueRun } from '../src/scene/labels/type.ts';
import { ZONE_ARROW } from '../src/scene/lobule/captions.ts';

const SCREENS = [[1440, 900], [1024, 768], [390, 844], [440, 956], [402, 874], [1180, 820]] as const;

test('every screen: the Lobule stylesheet sizes are the layout sizes (names heavier, readings and units larger, halo wider, nothing else moved)', () => {
  for (const [w, h] of SCREENS) {
    const vp = { w, h }, plain = typeVars(vp), lobule = lobuleTypeVars(vp);
    assert.equal(lobule['--lb-w-name'], String(LOBULE_NAME_WEIGHT));
    assert.ok(LOBULE_NAME_WEIGHT > LS.NAME.weight, 'names are heavier than the figure\'s');
    assert.equal(parseFloat(lobule['--lb-f-name']!), parseFloat(plain['--lb-f-name']!), `${w}x${h}: the name keeps its size`);
    for (const k of ['--lb-f-val', '--lb-f-unit']) assert.ok(Math.abs(parseFloat(lobule[k]!) - parseFloat(plain[k]!) * LOBULE_K) < 0.02, `${w}x${h}: ${k}`);
    assert.ok(Math.abs(parseFloat(lobule['--lb-halo-w']!) - haloPx() * LOBULE_HALO_K) < 0.02);
    // the layout reads the same numbers
    const val = lobuleRun(valueRun('00.0')), name = lobuleRun(nameRun('Sinusoids'));
    assert.ok(Math.abs(fontPx(val.size, vp) * (val.k ?? 1) - parseFloat(lobule['--lb-f-val']!)) < 0.02, `${w}x${h}: the reading's box is its drawn size`);
    assert.equal(name.weight, LOBULE_NAME_WEIGHT);
    assert.equal(stationRuns('x', true, false).length, 2);
    for (const k of Object.keys(plain)) if (!['--lb-f-val', '--lb-f-unit', '--lb-w-name', '--lb-halo-w'].includes(k)) assert.equal(lobule[k], plain[k], `${k} unchanged`);
  }
});

test('the zone numbers and arrows are larger than the step numbers and the old marks (head 11 x 12, shaft 3.4 px)', () => {
  assert.ok(ZONE_NUM_K > 1.75);
  assert.ok(ZONE_ARROW.head >= 16 && ZONE_ARROW.halfHead * 2 >= 17 && ZONE_ARROW.shaft >= 4.6);
});
