// An SVG path read as the steps a PDF draws (src/ui/deck/svg-path.ts, for Print notes' figures and charts drawn as shapes, notes-svg-pdf.ts): every command, relative or absolute, ends as an
// absolute move, line, cubic or close, and arcs and quadratics land where the path says. Run: node --test tests/svg-path.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pathSteps, type PathStep } from '../src/ui/deck/svg-path.ts';

const end = (s: PathStep[]): [number, number] => { const l = [...s].reverse().find((x) => x.k !== 'Z') as { x: number; y: number }; return [l.x, l.y]; };
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;

test('lines, relative and absolute, horizontal and vertical, and an implicit line after a move', () => {
  assert.deepEqual(pathSteps('M10 20 L30 40 h5 v-5 H0 V0 z'), [
    { k: 'M', x: 10, y: 20 }, { k: 'L', x: 30, y: 40 }, { k: 'L', x: 35, y: 40 }, { k: 'L', x: 35, y: 35 }, { k: 'L', x: 0, y: 35 }, { k: 'L', x: 0, y: 0 }, { k: 'Z' },
  ]);
  assert.deepEqual(pathSteps('m1 1 2 2 3 3'), [{ k: 'M', x: 1, y: 1 }, { k: 'L', x: 3, y: 3 }, { k: 'L', x: 6, y: 6 }], 'numbers after a move are lines, relative after m');
  assert.deepEqual(pathSteps('M1-2.5.5.5'), [{ k: 'M', x: 1, y: -2.5 }, { k: 'L', x: 0.5, y: 0.5 }], 'numbers run together as SVG writes them');
});

test('curves: a smooth cubic mirrors the last control, a quadratic is raised to a cubic', () => {
  const s = pathSteps('M0 0 C0 10 10 10 10 0 S20 -10 20 0')!;
  assert.deepEqual(s[2], { k: 'C', x1: 10, y1: -10, x2: 20, y2: -10, x: 20, y: 0 });
  const q = pathSteps('M0 0 Q 3 3 6 0')!;
  assert.deepEqual(q[1], { k: 'C', x1: 2, y1: 2, x2: 4, y2: 2, x: 6, y: 0 });
});

test('an arc ends where it says, cut in quarter turns, through the right side', () => {
  const half = pathSteps('M0 0 A10 10 0 0 1 20 0')!;
  assert.equal(half.length, 3, 'a half circle is two quarter-turn cubics');
  const [x, y] = end(half);
  assert.ok(near(x, 20) && near(y, 0));
  const mid = half[1] as { k: 'C'; x: number; y: number };
  assert.ok(near(mid.x, 10) && near(mid.y, -10), 'sweep 1 goes through the top (y down, as SVG)');
  const flat = pathSteps('M0 0 a0 5 0 0 1 10 0')!;
  assert.deepEqual(flat[1], { k: 'L', x: 10, y: 0 }, 'an arc with no radius is a line');
});

test('a path that cannot be read is null, never half drawn', () => {
  assert.equal(pathSteps('M0 0 L'), null);
  assert.equal(pathSteps('10 10'), null);
});
