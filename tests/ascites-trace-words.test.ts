// Mohammad, 4 Dec 2026: "why would it say no free fluid when it's 0.1L" (pick 2: keep 0.1 L, say Trace fluid). Across every volume from 0 to 2 L, wherever the
// litres print as 0.1 or more, no view's words say there is no fluid: the Ascites card, the Readouts tile and the deck tables. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { abView } from '../src/ui/tests/abdomen/model.ts';
import { TILES } from '../src/ui/tests/copied/dock-tiles.copied.js';
import { RATE } from '../src/ui/deck/from2d/table-marks.js';
import { ascitesGrade } from '../src/engine/hales/portal/metrics.js';

const frame = (ml: number) => ({ ascites: { volume: ml, ratePerDay: 0, grade: ascitesGrade(ml).grade, iap: 6, albumin: 1, totalProtein: 1, hepLymph: 1 } });
const tile = (TILES as { id: string; s: (v: number, m: unknown) => string }[]).find((t) => t.id === 'ascites')!;

test('words agree with the litres on the card, the tile and the tables', () => {
  for (let ml = 0; ml <= 2000; ml += 5) {
    const m = frame(ml), v = abView(m as never, { albumin: 3 } as never, null)!;
    const shown = Number(v.num);
    const card = v.grade, t = tile.s(ml / 1000, m), table = (RATE as unknown as Record<string, (v: number) => readonly [unknown, string]>).asc!(ml)[1];
    if (shown >= 0.1) {
      assert.notEqual(card, 'No free fluid', `${ml} mL prints ${v.num} L`);
      assert.notEqual(t, 'None', `tile at ${ml} mL`);
      assert.notEqual(table, 'None', `table at ${ml} mL`);
    } else {
      assert.equal(card, 'No free fluid', `${ml} mL prints ${v.num} L`);
      assert.equal(t, 'None');
      assert.equal(table, 'None');
    }
    if (m.ascites.grade === 0 && shown >= 0.1) { assert.equal(card, 'Trace fluid'); assert.equal(t, 'Trace'); }
  }
});
