import test from 'node:test';
import assert from 'node:assert/strict';
import { clotSide, hashSeed } from '../src/scene/disease/kit/clot-shape.js';
import { clotPhases, clotPiece, clotShapeAt, CLOT_WALL_FLIPPED } from '../src/scene/disease/clot-field.ts';

test('the portal trunk clot lies on the wall opposite the original pick; every other vein keeps it', () => {
  assert.deepEqual([...CLOT_WALL_FLIPPED], ['PV_TRUNK']);
  assert.equal(clotPhases('PV_TRUNK').side, -clotSide(hashSeed('PV_TRUNK')));
  for (const id of ['RHV_IVC', 'MHV_IVC', 'LHV_IVC', 'SV', 'seed-3']) assert.equal(clotPhases(id).side, clotSide(hashSeed(id)), id);
});

test('flipping the wall changes only the sign of the uniform: lumps and size are the same', () => {
  const p = clotPhases('PV_TRUNK'), u = clotPiece(0.3, 0.7, 1, 0, 1, p.side * 0.66, 'PV_TRUNK');
  assert.equal(Math.sign(u.sv), p.side);
  assert.equal(Math.abs(u.sv), 0.66);
  const { h, c } = clotShapeAt(0.66, 0.5, 'PV_TRUNK');
  assert.ok(Math.abs(c) + h <= 1 + 1e-9);
});
