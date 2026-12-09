// When no place keeps the result stack's leaders off its text (a close-up room about 170 px high, capture 3c89c597, Carvedilol 5; his pick 9 Dec, "numbers with a key"), the stack draws no leader:
// the rows and the points carry the numbers 1 (free) and 2 (wedged). Where a clean place exists nothing changes. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CathShow, type CathIn } from '../src/scene/labels/cath-show.ts';
import { NUMBERS, numberRows } from '../src/scene/labels/cath.ts';

const measure = (t: string, size: number, weight: number, track = 0) => t.length * size * 0.56 * (weight >= 700 ? 1.05 : 1) + track * t.length;
const text = { f: '7.7', w: '18.9', h: '11.2', hv: 11.2 };
const mk = (over: Partial<CathIn>): CathIn => ({ vp: { w: 440, h: 736 }, cath: 'result', measure, band: { x0: 0, y0: 8, x1: 440, y1: 736 }, blockers: [], tip: [219, 215], ahead: [150, 246], got: 2, text, ...over });
const run = (s: CathShow) => { for (let t = 0; t < 2500; t += 16) s.step(16, false); return s.frame.sum; };

test('the numbers: the free reading is 1, the wedged 2, each row begins with its number', () => {
  const rows = numberRows([{ kicker: 'WHVP', value: '18.9', unit: 'mmHg', tone: 'wedge' }, { kicker: 'FHVP', value: '7.7', unit: 'mmHg', tone: 'free' }]);
  assert.deepEqual(rows.map((r) => r.kicker), [`${NUMBERS.w} WHVP`, `${NUMBERS.f} FHVP`]);
  assert.deepEqual([NUMBERS.f, NUMBERS.w], ['1', '2']);
});

test('a room with a clean place keeps its leaders and its plain rows', () => {
  const s = new CathShow(); s.solve(mk({})); const f = run(s);
  assert.ok(f);
  assert.equal(f!.numbered, false);
  assert.ok(f!.leaders.d.every((d) => d.length > 0));
  assert.ok(f!.rows.every((r) => !/^\d /.test(r.kicker)));
});

test('a room that holds no clean place draws no leader, numbers the rows, and puts a number beside each point', () => {
  // (a 185 px band between two cards, the points 30 px apart: no place for a 150 px stack keeps its leaders clear)
  const band = { x0: 0, y0: 215, x1: 440, y1: 400 };
  const s = new CathShow(); s.solve(mk({ band, blockers: [{ x0: 0, y0: 8, x1: 440, y1: 215 }, { x0: 0, y0: 400, x1: 440, y1: 736 }], tip: [219, 260], ahead: [200, 290] }));
  const f = run(s)!;
  assert.equal(f.numbered, true);
  assert.deepEqual(f.leaders.d, ['', '']);
  assert.deepEqual(f.rows.map((r) => r.kicker.slice(0, 2)), [`${NUMBERS.w} `, `${NUMBERS.f} `]);
  assert.ok(f.x >= band.x0 && f.x + f.geom.w <= band.x1, 'inside the band');
  // the points, in the box's own frame, are where the points stand on the screen
  assert.deepEqual(f.leaders.dots.map(([x, y]) => [Math.round(f.x + x), Math.round(f.y + y)]), [[200, 290], [219, 260]]);
});
