// Eyes, 20 Nov (phone, Lobule): the strip's number boxes were 57.9 px wide against 2D's 39.9. Root cause: the tile reserved room for 3 digits and a decimal point at every strip
// (a literal `3ch + 0.26em`), where 2D's tile-el.js reserves two whole digits and the tile's own decimals: 62 has none.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { roomFor } from '../src/ui/shell/lobule-strip.ts';

test('a reading keeps room for two whole digits and its own decimals', () => {
  assert.equal(roomFor(1), 'round(up, calc(3ch + 0.26em), 1px)');
  assert.equal(roomFor(0), 'round(up, calc(2ch), 1px)');
  assert.ok(!/3ch \+ 0\.26em/.test(readFileSync('src/ui/shell/PlayBar.tsx', 'utf8')), 'no literal room left in a tile');
});

// Mohammad, 4 Dec 2026 (Mac, Lobule): "keeps jumping changing size of the entire timeline pill cuz it keeps going from 99 to 100". Root cause: every tile's room was two whole digits,
// and the lobule's flows print three (100 and up, and -21 when the portal inflow reverses); the Mac's pill is as wide as its content (app-10-thumb-dock.css `.vdock { width: max-content }`),
// so the third digit widened the tile and the whole pill. Each tile's room now holds its widest reading in tabular figures; the tile's width is the room, whatever it prints.
import { LOBULE_TILES } from '../src/ui/shell/lobule-strip.ts';

/** The reading's width in `ch` with tabular figures: a digit is 1ch, a hyphen-minus less (counted as a whole one here, the worst case). */
const chOf = (s: string) => s.length;
const roomCh = (decimals: number, whole: number) => whole + decimals;   // (roomFor's `ch`; the decimal point's 0.26em is outside the digits)
const shownWidth = (v: number, decimals: number, whole: number) => Math.max(chOf(v.toFixed(decimals).replace('.', '')), roomCh(decimals, whole));

test('the lobule tiles hold every reading the model prints in one width: the pill never grows as a flow goes 99 to 100', () => {
  for (const t of LOBULE_TILES) {
    assert.equal(roomFor(0, t.whole), `round(up, calc(${t.whole}ch), 1px)`);
    // every whole percent from far reversed (-99) to beyond the scale (999): the room is reached, never passed
    const widths = new Set<number>();
    for (let v = -99; v <= 999; v++) widths.add(shownWidth(v, 0, t.whole));
    assert.deepEqual([...widths], [roomCh(0, t.whole)], `${t.k}: one width across -99..999`);
    for (const end of [t.scale.lo, t.scale.hi]) assert.ok(chOf(end.toFixed(0)) <= t.whole, `${t.k}: room for its scale's end ${end}`);
  }
  // the pressures (one decimal, 0.0..99.9 mmHg) keep their two digits
  const p = new Set<number>(); for (let d = 0; d < 1000; d++) p.add(shownWidth(d / 10, 1, 2));
  assert.deepEqual([...p], [3]);
});

// The coordinator, 4 Dec 2026: "reversed" still let the pill grow. A tile whose words can change keeps the room of its longest words from the first frame (the words sit over a hidden copy, app-11-deck-visuals.css).
import { unitRoomOf, unitWordsOf } from '../src/ui/shell/lobule-strip.ts';
test('a lobule tile\'s words never outgrow the room it keeps from its first frame', () => {
  for (const t of LOBULE_TILES) {
    const words = new Set<string>([unitWordsOf(t, null)]);
    for (let v = -99; v <= 999; v++) words.add(unitWordsOf(t, v));
    const room = unitRoomOf(t);
    if (words.size === 1) { assert.equal(room, undefined, `${t.k}: one set of words, no room needed`); continue; }
    assert.ok(room, `${t.k}: its words change, so it keeps a room`);
    for (const w of words) assert.ok(room.startsWith(w) || w.length <= room.length, `${t.k}: "${w}" fits the room "${room}"`);
    assert.equal(room.length, Math.max(...[...words].map((w) => w.length)), `${t.k}: the room is its longest words`);
  }
});
