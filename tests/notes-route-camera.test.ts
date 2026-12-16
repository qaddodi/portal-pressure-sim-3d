// The notes take stills: no figure is shot by the chase camera, so every catheter step is framed by what it shows (14 Dec, the critic's HVPG Fig. 1: the route step is the whole way in;
// 16 Dec, HVPG Figs. 2, 3, 5: a tip step is the tip's close-up, fitted to the tile, not the chase's phone distance over a tile of empty liver). The app keeps its chase.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraAsk, notesCamera } from '../src/ui/deck/camera-ask.ts';
import { tipCloseShot, closeUpOf } from '../src/ui/deck/cath-shot.ts';
import type { View } from '../src/ui/deck/presenter-machine.ts';
import { CATHS } from '../src/decks/schema.ts';

const body = { words: 'slide', scene: null, shot: 'route', slide: { id: 'route' } } as unknown as View;
// (every state a catheter can stand in on a slide)
const STATES = CATHS;

test('the app chases the tip at every catheter step', () => {
  notesCamera.still = false;
  for (const at of STATES) assert.equal(cameraAsk(body, at).chase, true, at);
});

test('the notes never chase: the route is the slide\'s own shot, every tip step its close-up framed by its subject', () => {
  notesCamera.still = true;
  try {
    for (const at of STATES) {
      const a = cameraAsk(body, at);
      assert.equal(a.chase, false, `${at}: the chase camera ran in a notes still`);
      const close = closeUpOf(at);
      if (!close) { assert.equal(a.shot, 'route', at); continue; }
      const want = tipCloseShot(close);
      assert.ok(want, `${at}: no close-up shot`);
      assert.deepEqual(a.shot, want, `${at}: not framed by the tip's own close-up`);
      // (a shot the room solver fits by its half extents, as every other close-up is: not a whole-figure frame, so the notes' air applies, notes-frame.ts airRoom)
      const s = a.shot as { half: [number, number]; fill?: number };
      assert.ok(s.half[0] > 0 && s.half[1] > 0 && !s.fill, at);
    }
  } finally { notesCamera.still = false; }
});
