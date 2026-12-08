// The © line stays clear of every card the surface shell places (Mohammad, 8 Dec 2026, iPhone: the vessel card, taller with its cross-section, covered half the line). Root: Credit.tsx's OBSTACLES named only the cards that
// also carry .float-ui or .stage-blocker, and the action card, the treat card and the panels carry neither: they carry .sf-panel. Held for every component that wears it, and by a placement with the capture's numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { CORNERS, freeSpots, hit } from '../src/ui/shell/credit-spots.copied.js';

const root = new URL('..', import.meta.url).pathname;
const credit = readFileSync(join(root, 'src/ui/shell/Credit.tsx'), 'utf8');
const obstacles = /const OBSTACLES = '([^']*)'/.exec(credit)![1]!.split(',').map((x) => x.trim());
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test('every component that wears a card surface class is an obstacle of the credit: .sf-panel names the action card, the treat card and every panel', () => {
  assert.ok(obstacles.includes('.sf-panel'));
  const floating = walk(join(root, 'src/ui')).filter((f) => /\.tsx$/.test(f)).filter((f) => /className=\{?[`"'][^`"']*\bsf-panel\b/.test(readFileSync(f, 'utf8')) || /`sf-panel/.test(readFileSync(f, 'utf8')));
  assert.ok(floating.length >= 3, 'the action card, the treat card, the panel shell');
  for (const f of floating) {
    const src = readFileSync(f, 'utf8');
    assert.ok(obstacles.some((o) => o === '.sf-panel') && /sf-panel/.test(src), f);
  }
});

test('with the vessel card up on a phone, the line is placed clear of the card and the dock (capture 8 Dec: 402 x 874, fps counter on)', () => {
  const card = { l: 6, t: 255, r: 396, b: 668 }, dock = { l: 6, t: 700, r: 396, b: 800 };
  const w = 206, h = 17, fig = { l: 0, t: 47, r: 402, b: 874 - 34 - 29 };
  const spots = (freeSpots as (f: unknown, o: unknown[], w: number, h: number, o2: unknown) => Record<string, { x: number; y: number } | null>)(fig, [card, dock], w, h, { gap: 10, inset: 12 });
  for (const c of CORNERS) { const p = spots[c]; if (p) for (const ob of [card, dock]) assert.ok(!(hit as (a: unknown, b: unknown) => boolean)({ l: p.x, t: p.y, r: p.x + w, b: p.y + h }, ob), `${c} stands on a card or the dock`); }
});
