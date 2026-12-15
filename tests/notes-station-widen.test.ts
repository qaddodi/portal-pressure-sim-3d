// A lone central-vein picture in the printed notes is framed wide enough that the lobule's corners stand in the tile (15 Dec, "the lobule is cut off on the sides").
// A panel of a group of stations keeps its zoom (Fig. 1 teaches the step from portal tract to central vein), and the reader's own app never widens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraAsk, notesCamera, stationWidenFor, STATION_WIDEN } from '../src/ui/deck/camera-ask.ts';
import { lobuleShot } from '../src/scene/lobule/shots.ts';
import type { View } from '../src/ui/deck/presenter-machine.ts';

const viewOf = (cam: string): View => ({ words: 'slide', scene: { view: 'lobule', lobuleCam: cam }, shot: lobuleShot(cam as 'lobule:central'), slide: { id: 'x' } }) as unknown as View;
const halfOf = (a: ReturnType<typeof cameraAsk>): [number, number] => (a.shot as { half: [number, number] }).half;

test('a figure that stands alone, or shows one station twice, is widened; one that steps between stations is not', () => {
  assert.equal(stationWidenFor(null, [null]), STATION_WIDEN);
  assert.equal(stationWidenFor('Central vein', ['Central vein', 'Central vein']), STATION_WIDEN);
  // (Lobule Fig. 1: portal tract, sinusoid, central vein, whole lobule)
  const fig1 = ['Portal tract', 'Sinusoid', 'Central vein', 'Whole lobule'];
  for (const l of fig1) assert.equal(stationWidenFor(l, fig1), 1);
});

test('widened, the central-vein frame holds the hexagon corners; the app and a group panel keep the close-up', () => {
  const v = viewOf('lobule:central'), plain = halfOf(cameraAsk(v, null));
  notesCamera.stationWiden = 1;
  assert.deepEqual(halfOf(cameraAsk(v, null)), plain);
  notesCamera.stationWiden = STATION_WIDEN;
  try {
    const wide = halfOf(cameraAsk(v, null));
    assert.ok(Math.abs(wide[0] / plain[0] - STATION_WIDEN) < 1e-9 && Math.abs(wide[1] / plain[1] - STATION_WIDEN) < 1e-9);
    // (the hexagon's side corners stand at 1 R: the frame's half width, in lobule radii, is at least that)
    const unit = lobuleShot('lobule').half[0] / (1.12 / 0.96);   // (the whole-lobule shot is 1.12 R, over its 0.96 share, in these units)
    assert.ok(wide[0] / unit >= 1.0, `half width ${(wide[0] / unit).toFixed(2)} R holds the corners`);
    // (the portal tract's close-up keeps its zoom)
    // (the sinusoid station only reaches the central vein, so it takes the whole lobule's frame: the far corners stand in the tile too)
    assert.deepEqual(cameraAsk(viewOf('lobule:sinusoid'), null).shot, lobuleShot('lobule'));
    assert.deepEqual(halfOf(cameraAsk(viewOf('lobule:triad'), null)), lobuleShot('lobule:triad').half);
  } finally { notesCamera.stationWiden = 1; }
});

// (the notes' own asks, over every talk: the rule is read off the real figures, so a new talk follows it)
import { loadDeck } from '../src/ui/deck/deck-of.ts';
import { figureAsks, widenOf } from '../src/ui/deck/figures/blocks.ts';

test('Lobule Fig. 1 keeps its zoom at every panel; Where resistance Case 4 (the same station in two states) is widened', async () => {
  const lobule = figureAsks((await loadDeck('lobule'))!), fig1 = lobule.filter((a) => a.of === lobule[0]!.of);
  assert.ok(fig1.length >= 3, 'Fig. 1 has its panels');
  for (const a of fig1) assert.equal(widenOf(lobule, a), 1, `Fig. 1 panel ${a.block}`);
  const rw = figureAsks((await loadDeck('where-resistance'))!), c4 = rw.filter((a) => a.of === 'a4');
  assert.equal(c4.length, 2);
  for (const a of c4) assert.equal(widenOf(rw, a), STATION_WIDEN);
});
