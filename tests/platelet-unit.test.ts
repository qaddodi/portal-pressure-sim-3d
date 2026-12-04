// A platelet count reads "53K" everywhere (Mohammad, 4 Dec: "just say 53K or something", over "53 ×10³/µL"): the live words, the cards and tiles, the talks' typed
// words, facts, figures, the lecture export and the tutorial. A unit standing alone (an axis, a legend) reads "K/µL". One formatter: charts/fmt.ts plateletReading.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { plateletReading, reading, unitAfter } from '../src/ui/charts/fmt.ts';
import { valueText, VALUE_PENDING } from '../src/ui/text/tokens.ts';
import { reserveOf } from '../src/ui/cards/roll-reserve.ts';
import { TILE } from '../src/ui/charts/tiles.generated.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|js|mjs|json|css|html|md)$/.test(n) ? [p] : []; });
// every source the app, its decks, the lecture export and the tutorial print from (the vendored engine included: its chips print on the readings screen)
const SOURCES = [...walk('src'), ...walk('scripts'), 'tutorial/content.json', 'index.html'];

test('the live reading is "NK", in the words, the tile and the card alike', () => {
  assert.equal(plateletReading(53.4), '53K');
  assert.equal(plateletReading(149.6), '150K');
  assert.equal(valueText('plt', { plt: 88.2 }), '88K');
  assert.equal(reading('plt', { plt: 88.2 }), '88K');
  assert.equal(TILE.plt!.u, 'K');
  assert.equal(unitAfter('K'), 'K');
  assert.equal(unitAfter('mmHg'), ' mmHg');
  assert.equal(reserveOf(VALUE_PENDING, 'plt'), '000K');
  assert.equal(reserveOf('53K', 'plt'), '000K');
});

test('no "×10³" or "×10⁹" count is left anywhere the app prints from', () => {
  const ten = /×\s?10[³⁹]|x\s?10\^[39]|\\u00d7\s?10/;
  const hits = SOURCES.filter((f) => ten.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});

test('no typed "N,000/µL" or "N ×10…" count either: a typed platelet count is "NK"', () => {
  const hits = SOURCES.filter((f) => /\d,000\s?(?:\/|per )⁠?µL/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
