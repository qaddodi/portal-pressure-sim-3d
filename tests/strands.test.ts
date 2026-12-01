// The collagen strand by strand (strands.ts, Mohammad's pick of 30 Nov 2026, "richer B"): the shader's twins of the painter's numbers, and the
// staging he asked for ("doesn't bridge between portal tracts early %"): no portal-portal bridge before F3.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEPTA_G0, STRAND_T_MAX, hexReach, septaG } from '../src/scene/lobule/strands.ts';
import { LOBULE_PLATE_FS } from '../src/scene/lobule/plate.ts';

test('the plate shader reads the strands with the painter\'s own numbers', () => {
  assert.ok(LOBULE_PLATE_FS.includes(`/ ${STRAND_T_MAX.toFixed(2)}`), 'arrival times divided by STRAND_T_MAX');
  assert.ok(LOBULE_PLATE_FS.includes(`${SEPTA_G0.toFixed(2)} + ${(1 - SEPTA_G0).toFixed(2)} * uP.x`), 'septa growth mapped to G as septaG');
  assert.equal(septaG(0), 0);
  assert.equal(septaG(1), 1);
});

test('portal-portal septa reach out but do not bridge before about 55%', () => {
  for (let G = 0; G <= 0.55; G += 0.01) assert.ok(2 * hexReach(G) < 1, `bridged at ${G.toFixed(2)}`);
  assert.ok(2 * hexReach(0.8) >= 1, 'bridged by F3');
  assert.ok(hexReach(0.4) > 0.2, 'septa reach out at F2');
});
