// A platelet count reads one way everywhere (4 Dec review T-19): "79 ×10³/µL", as the tile's unit and Baveno VIII's cut-off (≥150 ×10³/µL) print it, in the live words, the
// cards, the talks' typed words and the tutorial. The words said "79,000 per µL" beside a tile in ×10³/µL.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { plateletReading } from '../src/ui/charts/fmt.ts';
import { valueText } from '../src/ui/text/tokens.ts';
import { nb } from '../src/ui/text/glue.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|js|json)$/.test(n) ? [p] : []; });

test('the live reading is "N ×10³/µL", and the words never part it from its number or after its slash', () => {
  assert.equal(plateletReading(79.4), '79 ×10³/µL');
  assert.equal(valueText('plt', { plt: 88.2 }), '88 ×10³/µL');
  assert.equal(nb('platelets <150 ×10³/µL'), 'platelets <150 ×10³/⁠µL');
});

test('no typed "N,000/µL" is left in the app or the tutorial', () => {
  const hits = [...walk('src'), 'tutorial/content.json'].filter((f) => /\d,000\/⁠?µL/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(hits, []);
});
