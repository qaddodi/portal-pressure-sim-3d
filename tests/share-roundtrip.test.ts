// Every state a share link should carry survives encode -> decode in a clean state (no storage, no stores), and the lists that name the figure's state cannot drift from their owners:
// a new Show switch, lobule unit or Figure field that the link does not carry fails here (the 8 Dec bug: "Detailed neighbours" and the lobule unit were dropped, the lens left out
// at its default, and the hand's pan, in canvas px, was read on another screen as if it were the same size).
import test from 'node:test';
import assert from 'node:assert/strict';
import { shareUrl, readShare, type ShareNow } from '../src/ui/shell/share.ts';
import { FIGURE_FLAGS, UNIT_IDS } from '../src/ui/debug/packet/state.ts';
import { BLOOD_SWITCHES, LAYER_SWITCHES } from '../src/ui/shell/figure-switch.ts';
import { UNIT_IDS as SCENE_UNITS } from '../src/scene/lobule/geometry.ts';
import { FIGURE_DEFAULTS } from '../src/ui/shell/store.ts';
import { defaultParams } from '../src/engine/hales/portal/scenario.js';
import { UI } from '../src/ui/strings.generated.ts';

const IDS = UI.presets.map((p) => p.id);
const hash = (n: ShareNow) => new URL(shareUrl(n, 'https://example.org/preview/')).hash;

test('the link names every figure switch and every lobule unit the app has', () => {
  assert.deepEqual([...FIGURE_FLAGS].sort(), [...BLOOD_SWITCHES, ...LAYER_SWITCHES].sort());
  assert.deepEqual([...UNIT_IDS], [...SCENE_UNITS]);
});

test('every Figure field of the shell is either a link field or listed here as one the link does not carry', () => {
  const carried = new Set<string>([...FIGURE_FLAGS, 'unit', 'labelLevel']);
  for (const k of Object.keys(FIGURE_DEFAULTS)) assert.ok(carried.has(k), `Figure.${k} is not in the share link`);
});

test('each switch on, each unit, the default lens and the screen it was made on come back from a clean read', () => {
  for (const flag of FIGURE_FLAGS) for (const on of [true, false]) {
    const figure = Object.fromEntries(FIGURE_FLAGS.map((f) => [f, f === flag ? on : !on]));
    const s = readShare(hash({ preset: 'csph', params: defaultParams(), view: 'lobule', sel: null, cam: null, deck: null, fig: { lens: 'pressure', labels: 'all', figure } }), IDS)!;
    assert.deepEqual(s.fig!.figure, figure, flag);
    assert.equal(s.fig!.lens, 'pressure'); assert.equal(s.fig!.labels, 'all'); assert.equal(s.view, 'lobule');
  }
  for (const unit of SCENE_UNITS) assert.equal(readShare(hash({ preset: 'csph', params: defaultParams(), view: 'lobule', sel: null, cam: null, deck: null, fig: { unit } }), IDS)!.fig!.unit, unit);
  const s = readShare(hash({ preset: 'csph', params: defaultParams(), view: 'anatomic', sel: null, cam: { orbit: 3, k: 2, x: 120, y: -40 }, deck: null, vp: { w: 1440, h: 900 } }), IDS)!;
  assert.deepEqual(s.camFrom, { w: 1440, h: 900 });
  assert.deepEqual(s.cam, { orbit: 3, k: 2, x: 120, y: -40 });
});
