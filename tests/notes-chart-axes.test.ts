// One quantity, one axis (design lead, 15 Dec 2026, K5): two-lesions Figs 4, 8, 10 and 12 drew the pressures on 5-30, 0-40 and 7.5-15 mmHg by turns,
// so a reader could not compare the HVPG across the four. Every flowtime chart of the talk holds its mmHg lines to the one scale.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TWO_LESIONS } from '../src/decks/rw/copied/two-lesions.ts';

const MMHG = ['pv', 'ppg', 'hvpg', 'sin'];

test('every two-lesions time chart draws its pressures on the same scale', () => {
  const seen: string[] = [];
  for (const s of TWO_LESIONS.slides) {
    const tool = (s as { tool?: { kind?: string; lines?: string[]; view?: { scales?: Record<string, number[]> } } }).tool;
    if (tool?.kind !== 'flowtime') continue;
    for (const k of (tool.lines ?? []).filter((l) => MMHG.includes(l))) {
      const sc: number[] | undefined = tool.view?.scales?.[k];
      assert.ok(sc, `${s.id}: the ${k} line has no fixed scale`);
      seen.push(sc.join(','));
    }
  }
  assert.ok(seen.length >= 6, `${seen.length} pressure lines found`);
  assert.equal(new Set(seen).size, 1, `the pressure scales differ: ${[...new Set(seen)].join(' | ')}`);
});
