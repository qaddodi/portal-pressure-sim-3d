// C-03 (3 Dec review, verified/03-camera.md): the chase camera is fitted to the room the cards leave (Q3, 3 Dec), and a room change alone (a card tucked, the phone turned, a dock glide) fits
// it again, with the catheter standing still. It was fitted only when the catheter moved, so a tuck left the chase on the old room's distance. The talk's scene link is run with the scene stubbed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useUi } from '../src/ui/ui-store.ts';
import { sceneApi } from '../src/scene/api.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';
import { cameraAsk } from '../src/ui/deck/camera-ask.ts';
import { viewAt, cathPlace } from '../src/ui/deck/presenter-machine.ts';
import { HVPG_DECK } from '../src/decks/hvpg.ts';
import { linkScene } from '../src/ui/deck/scene-link.ts';

test('C-03: a room change under a still catheter fits the chase to the new room, and a hinted dock glide fits it to the room it is going to', () => {
  const chases: { dist: number }[] = [];
  const api = sceneApi as unknown as Record<string, unknown>;
  const was = new Map<string, unknown>();
  for (const k of Object.keys(api)) if (typeof api[k] === 'function') { was.set(k, api[k]); api[k] = () => undefined; }
  api.setChase = (p: { dist: number } | null) => { if (p) chases.push({ dist: p.dist }); };
  api.roomIs = () => false;
  const stops = stopsOf(HVPG_DECK);
  const at = stops.findIndex((s, i) => s.kind === 'slide' && cameraAsk(viewAt(stops, { stop: i, beat: 0 }), cathPlace(stops, { stop: i, beat: 0 })).chase);
  assert.ok(at > 0, 'the HVPG talk has a slide the chase camera follows');
  const ui = useUi.getState();
  ui.openDeck(HVPG_DECK, at); ui.setStops(stops, at);
  const tall = { x: 0, y: 0, w: 402, h: 538 }, short = { x: 0, y: 0, w: 402, h: 200 };
  useUi.setState({ vp: { w: 402, h: 874 } as never, pos: { stop: at, beat: 0 }, boxes: { ...useUi.getState().boxes, free: tall, stop: at } });
  const off = linkScene();
  try {
    assert.ok(chases.length > 0, 'the chase is on');
    const before = chases[chases.length - 1]!.dist, n = chases.length;
    useUi.setState({ boxes: { ...useUi.getState().boxes, free: short } });
    assert.ok(chases.length > n, 'the room change alone fits the chase again');
    const after = chases[chases.length - 1]!.dist;
    assert.notEqual(after, before, `fitted to the shorter room (${before.toFixed(3)} -> ${after.toFixed(3)})`);
    const m = chases.length;
    useUi.getState().hintRoom(tall, 300);
    assert.ok(chases.length > m && Math.abs(chases[chases.length - 1]!.dist - before) < 1e-9, 'a dock glide fits it to the room it is going to');
  } finally {
    off(); useUi.getState().openDeck(null); useUi.getState().setStops([]);
    for (const [k, f] of was) api[k] = f;
  }
});
