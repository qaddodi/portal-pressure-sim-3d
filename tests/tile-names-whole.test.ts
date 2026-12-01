// BRTO slide 7 (1 Dec, "Glitch"): the readout read "FUNDAL None  VARIX None  PPG 19.3": two readings (the gastric varix and the esophageal varix) wore one-word names that read as one
// reading split in two. Root: the tiles' short names (`n`) were written one at a time, never held against each other. Held here for EVERY reading and every slide that shows two of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TILE } from '../src/ui/charts/tiles.generated.ts';
import { TILE as TILE2D } from '../src/ui/deck/from2d/table-marks.js';
import { TILE as TILE_COPY } from '../src/ui/tests/copied/table-marks.copied.js';

type T = { t: string; n?: string };
const name = (v: T) => v.n ?? v.t;

test('every varix reading has its own short name: no two share one', () => {
  const seen = new Map<string, string>();
  for (const [k, v] of Object.entries(TILE as Record<string, T>)) {
    if (!/varix/i.test(v.t)) continue;
    const n = name(v).toLowerCase();
    assert.ok(!seen.has(n), `${k} and ${seen.get(n)} are both called "${name(v)}"`);
    seen.set(n, k);
  }
});

test('a varix reading says which varix: the gastric one "Fundal varix", the esophageal one "Esoph. varix"', () => {
  assert.equal(name((TILE as Record<string, T>).gv!), 'Fundal varix');
  assert.equal(name((TILE as Record<string, T>).varix!), 'Esoph. varix');
});

test('no reading is named by a single word of another reading on the same slide (the "Fundal" + "Varix" split)', () => {
  const names = Object.entries(TILE as Record<string, T>).map(([k, v]) => [k, name(v).toLowerCase()] as const);
  for (const [k, n] of names) {
    if (/\s/.test(n)) continue;
    for (const [k2, n2] of names) if (k !== k2 && n2.split(/[\s.]+/).includes(n) && /\bvarix\b/.test(n2)) assert.fail(`"${n}" (${k}) is a word of "${n2}" (${k2}): two readings read as one split`);
  }
});

test('the three copies of the tile table agree on the names', () => {
  for (const k of Object.keys(TILE)) {
    if (!(TILE2D as Record<string, T>)[k] || !(TILE_COPY as Record<string, T>)[k]) continue;
    assert.equal(name((TILE as Record<string, T>)[k]!), name((TILE2D as Record<string, T>)[k]!), `${k}: charts copy vs deck copy`);
    assert.equal(name((TILE2D as Record<string, T>)[k]!), name((TILE_COPY as Record<string, T>)[k]!), `${k}: deck copy vs tests copy`);
  }
});
