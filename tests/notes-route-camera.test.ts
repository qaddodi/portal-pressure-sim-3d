// The notes' figure of the catheter's route step is the whole way in, not the chase camera's close-up on the vein (14 Dec, the critic's HVPG Fig. 1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraAsk, notesCamera } from '../src/ui/deck/camera-ask.ts';
import type { View } from '../src/ui/deck/presenter-machine.ts';

const body = { words: 'slide', scene: null, shot: 'route', slide: { id: 'route' } } as unknown as View;

test('the app chases the tip on the route step; the notes frame the whole way in', () => {
  notesCamera.wholeRoute = false;
  assert.equal(cameraAsk(body, 'route').chase, true);
  notesCamera.wholeRoute = true;
  try {
    const a = cameraAsk(body, 'route');
    assert.equal(a.chase, false);
    assert.equal(a.shot, 'route');
    // (the steps that read at the tip keep their close-up chase)
    assert.equal(cameraAsk(body, 'wedge').chase, true);
  } finally { notesCamera.wholeRoute = false; }
});
