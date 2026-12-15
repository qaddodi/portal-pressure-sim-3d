// Feathering (notes-feather.ts): a column's foot is shared out between its gaps, never more than the cap a gap takes, and only where a gap may grow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEATHER_MAX_MM, gapsOf, planFeather } from '../src/ui/deck/notes-feather.ts';

const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);

test('the whole foot is shared out by weight when no gap is full', () => {
  const out = planFeather(6, [2, 1, 1]);
  assert.ok(Math.abs(sum(out) - 6) < 1e-6);
  assert.ok(Math.abs(out[0]! - 3) < 1e-6 && Math.abs(out[1]! - 1.5) < 1e-6);
});

test('a gap never takes more than the cap, and what it cannot take goes to the others', () => {
  const out = planFeather(20, [1, 1, 1], 7);
  assert.ok(out.every((v) => v <= 7 + 1e-9));
  assert.ok(Math.abs(sum(out) - 20) < 1e-6);
  const capped = planFeather(40, [1, 3]);
  assert.ok(capped.every((v) => v <= FEATHER_MAX_MM + 1e-9));
  assert.ok(Math.abs(sum(capped) - 2 * FEATHER_MAX_MM) < 1e-6, 'all that the caps allow, no more');
});

test('no foot, or no gap, shares nothing', () => {
  assert.deepEqual(planFeather(0, [1, 1]), [0, 0]);
  assert.deepEqual(planFeather(5, []), []);
  assert.deepEqual(planFeather(5, [0, 0]), [0, 0]);
});

// (a stand-in element: a tag, a class and children is all gapsOf reads)
interface Fake { tagName: string; children: Fake[]; getAttribute(n: string): string | null }
const el = (tag: string, cls: string, ...children: Fake[]): Fake => ({ tagName: tag.toUpperCase(), children, getAttribute: (n) => (n === 'class' ? cls : null) });

test('gaps are the units of a column and the figures of a block top, never its title lines or a caption', () => {
  const col = el('div', 'col',
    el('section', 'slide open',
      el('div', 'top', el('h2', ''), el('div', 'line-say'), el('figure', 'pic', el('svg', ''), el('p', 'pic-cap'))),
      el('div', 'say'), el('div', 'ask')),
    el('section', 'slide', el('div', 'say')),
    el('p', 'colophon'));
  const got = gapsOf(col as unknown as HTMLElement).map((g) => `${(g.el as unknown as Fake).tagName.toLowerCase()}.${(g.el as unknown as Fake).getAttribute('class')}:${g.weight}`);
  assert.deepEqual(got, ['figure.pic:1.5', 'div.say:1', 'div.ask:1', 'section.slide:2']);
});
