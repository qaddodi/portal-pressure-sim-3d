// Two inflows 5 to 6 (1 Dec 2026, Mohammad, iPhone): the long-term grid card's bottom edge grew 30 pt between two slides that share the instrument, and its footer ("Fig. 5 ... Baveno VIII") stood clipped on the first.
// Root cause: the room a data card leaves its instrument (tool-room.ts) follows the words beside it (plan.maxH.data = column less the words' height), and the guideline chart's own height jumps by a whole step
// (loose rows to tight rows) where that room crosses a threshold, so a line more or less of words, or a header that wrapped once a font was in, changed the same card's height after it landed.
// The room a kept card is handed only gets smaller (latchRoom), so its picture only ever tightens inside the box it has. Node only; every algorithm, every phone width.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { latchRoom } from '../src/ui/talk/room-latch.ts';
import { pathLayout } from '../src/ui/charts/path/model.ts';

test('the latch never hands a kept card a larger room, resets on a new screen, and ignores "no room yet"', () => {
  let s = latchRoom(null, '393x852', 0);
  assert.equal(s, null);
  s = latchRoom(s, '393x852', 341);
  assert.equal(s?.room, 341);
  s = latchRoom(s, '393x852', 0);
  assert.equal(s?.room, 341, 'a measure with no room keeps it');
  s = latchRoom(s, '393x852', 319);
  assert.equal(s?.room, 319);
  s = latchRoom(s, '393x852', 400);
  assert.equal(s?.room, 319, 'a later, larger room is not followed');
  s = latchRoom(s, '820x1180', 500);
  assert.equal(s?.room, 500, 'a new screen is judged afresh');
});

test('every guideline path card at every phone width: through any wobble of the room the latched picture is never taller than the first', () => {
  const OFS = ['first-visit', 'bleed', 'gastric', 'ascites', 'stopcarv', 'holdcarv', 'secprop', 'psvdscope', 'pvtocc', 'pvtdur', 'psvdscore', 'recomp', 'pvtgrid', 'ladder'];
  const patients: Record<string, unknown> = { pvtgrid: { r: 'no', c: 'maj' } };
  let flips = 0;
  for (const of of OFS) for (const W of [300, 330, 345, 360, 380, 420]) {
    const wobble = [0, 341, 319, 360, 330, 420, 300, 450, 340, 500];   // what a slide change and a font arriving do to the room
    let key: { k: string; room: number } | null = null, firstH = 0, rawMax = 0, rawMin = Infinity, maxH = 0;
    for (const r of wobble) {
      key = latchRoom(key, 'v', r);
      const H = pathLayout(of, patients[of] ?? null, W, { phone: true, room: key?.room } as never).H;
      if (!firstH && key) firstH = H;
      if (key) maxH = Math.max(maxH, H);
      if (r) { const raw = pathLayout(of, patients[of] ?? null, W, { phone: true, room: r } as never).H; rawMax = Math.max(rawMax, raw); rawMin = Math.min(rawMin, raw); }
    }
    assert.ok(maxH <= firstH, `${of} @${W}: latched picture grew ${firstH} -> ${maxH}`);
    if (rawMax > rawMin) flips++;
  }
  assert.ok(flips > 0, 'the unlatched room does change the picture\'s height (the cause is real)');
});

test('the room hook latches through latchRoom', () => {
  const src = readFileSync(new URL('../src/ui/talk/tool-room.ts', import.meta.url), 'utf8');
  assert.match(src, /latch\.current = latchRoom\(latch\.current, vk, roomOfBox\(box, cap\)\)/);
});
