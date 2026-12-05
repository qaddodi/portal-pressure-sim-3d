// The pathway grid's words never leave their place (root-cause audit, 5 Dec 2026): "Permanent," ran past its column at 280 px, and the old check only
// caught a word leaving the whole picture, so the same overrun at 300 to 330 px (a word over its neighbour's column) went unseen. The rule, for every
// grid, every patient and every width a card gives it, 280 (an iPhone SE on its side) to 760, small and (from CARD_WIDE_MIN) wide:
// each word lies inside the box it is written in. The grid reflows (it turns a quarter, path-cards drawGrid) instead of shrinking
// the type or breaking a word.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, drawCard, CARD_HELPERS, CARD_WIDE_MIN } from '../src/ui/charts/path/model.ts';
import { patientsOf } from '../src/ui/charts/path/path-cards.generated.js';

type Op = { k: string; face: string; x: number; text: string; box?: [number, number, number, number] };
const H = CARD_HELPERS as unknown as { ROLE: Record<string, { size: number; weight: number }>; textWidth: (t: string, o: { size: number; weight: number }) => number };
const grids = Object.entries(PATHS as Record<string, { kind: string; algo: object }>).filter(([, s]) => s.kind === 'grid').map(([id, s]) => [id, s.algo] as const);

test('every grid word lies inside its own place, at every width, small and wide, for every patient', () => {
  assert.ok(grids.length >= 1, 'the pathway grid is here');
  const over: string[] = [];
  for (const [id, spec] of grids) for (let W = 280; W <= 760; W += 10) for (const compact of W >= CARD_WIDE_MIN ? [true, false] : [true]) {
    for (const p of patientsOf(spec)) {
      for (const o of (drawCard(spec, W, compact, p, CARD_HELPERS) as { ops: Op[] }).ops) {
        if (o.k !== 't' || !o.box) continue;
        const w = H.textWidth(o.text, H.ROLE[o.face]!), out = Math.max(o.box[0] - o.x, o.x + w - o.box[1]);
        if (out > 0.5) over.push(`${id} ${W}${compact ? ' small' : ''}: "${o.text}" is ${out.toFixed(1)} px past its place`);
      }
    }
  }
  assert.deepEqual([...new Set(over.map((s) => s.replace(/ is [\d.]+ px/, '')))].slice(0, 12), []);
});

test('at 280 px the grid turns rather than shrink its type: the reversible-factor question runs across', () => {
  const spec = (PATHS as Record<string, { algo: object }>).pvtgrid!.algo;
  const ops = (drawCard(spec, 280, true, { r: 'no', c: 'min' }, CARD_HELPERS) as { ops: Op[] }).ops.filter((o) => o.k === 't');
  const head = ops.find((o) => o.text === 'Reversible'), perm = ops.find((o) => o.text === 'Permanent,');
  assert.ok(head && perm && perm.x < head.x, 'the permanent-factor answers are the rows, the reversible-factor ones the columns');
  const wide = (drawCard(spec, 700, false, { r: 'no', c: 'min' }, CARD_HELPERS) as { ops: Op[] }).ops.filter((o) => o.k === 't');
  assert.ok(wide.findIndex((o) => /^No permanent/.test(o.text)) < wide.findIndex((o) => /^Reversible/.test(o.text)), 'a wide card keeps the figure\'s own layout');
});
