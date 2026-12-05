// Words that change together under one fade travel through useSwapped as one key (surface/use-swapped.ts swapKey / swapParts). Found in the 5 Dec capture: the Readouts' PPG word read
// "0 or more" because the row marked "not measured" with a leading "1" and stripped it, eating the "1" of "10 or more". The rule for every caller: a part comes back whole, whatever it starts with.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { swapKey, swapParts } from '../src/ui/surface/use-swapped.ts';

test('every part comes back whole: a word that starts with a digit, an empty mark, a word with spaces', () => {
  for (const parts of [['', '10 or more'], ['unmeasured', 'Not measured'], ['danger', '12 or more'], ['ok', ''], ['1', '1']]) assert.deepEqual(swapParts(swapKey(...parts)), parts);
});

test('no caller of useSwapped packs its parts by hand: each uses swapKey, so no flag can be read off a word', () => {
  const files: string[] = [];
  const walk = (d: string): void => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (/\.tsx?$/.test(p)) files.push(p); } };
  walk(new URL('../src', import.meta.url).pathname);
  const byHand = files.filter((f) => /useSwapped\(\s*`/.test(readFileSync(f, 'utf8')) || /\.replace\(\/\^1\//.test(readFileSync(f, 'utf8')));
  assert.deepEqual(byHand, []);
});
