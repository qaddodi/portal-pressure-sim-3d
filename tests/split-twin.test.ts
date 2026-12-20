// The split orbit's second figure (src/scene/twin): regions, its own patient, and that leaving the slide lets everything go.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitRegions, confine } from '../src/scene/twin/region.ts';
import { Twin, healthyFrame, liveTwins } from '../src/scene/twin/twin.ts';
import { flowRate } from '../src/scene/flow-rate.ts';
import { heldBy } from '../src/scene/parts/sweep.ts';
import { organMapTargets } from '../src/scene/organ-veil/organ-map.ts';
import { ORGAN_VEIL_U } from '../src/scene/organ-veil/uniforms.ts';

test('the canvas is cut into two whole-pixel regions with no gap and no overlap', () => {
  for (const [w, at] of [[1000, 0.5], [1001, 0.37], [3, 0.5], [2, 0], [2, 1]] as const) {
    const { twin, main } = splitRegions(w, 600, at);
    assert.equal(twin.x, 0); assert.equal(twin.x + twin.w, main.x); assert.equal(main.x + main.w, w);
    assert.ok(twin.w >= 1 && main.w >= 1 && Number.isInteger(twin.w));
  }
});

test('confine sets and lifts a target scissor', () => {
  const t = { scissorTest: false, scissor: { v: [0, 0, 0, 0], set(...a: number[]) { this.v = a; } } };
  confine(t, { x: 1, y: 2, w: 3, h: 4 }); assert.equal(t.scissorTest, true); assert.deepEqual(t.scissor.v, [1, 2, 3, 4]);
  confine(t, null); assert.equal(t.scissorTest, false);
});

test('a twin reads its own patient, leaves the page\'s flow rate alone, and is let go on dispose', () => {
  const z = new Array(400).fill(0);
  const frame = healthyFrame({ P: z, Q: z, D: z.map(() => 1) });
  const before = liveTwins();
  // (the page's organ map, bound as its draw binds it: the twin's materials read the same shared uniforms)
  const page = organMapTargets(8, 8), U = ORGAN_VEIL_U, pageDepthGone = { v: false };
  U.tOrgCol.value = page.map.texture; U.tOrgDep.value = page.map.depthTexture!; U.tSeeMask.value = page.back.texture;
  page.map.depthTexture!.addEventListener('dispose', () => { pageDepthGone.v = true; });
  const twin = new Twin(frame, null, { look: 'light', phone: false });
  assert.equal(liveTwins(), before + 1);
  assert.notEqual(twin.scene.flowRate, flowRate);
  assert.equal(twin.scene.src, twin.source);
  assert.equal(twin.scene.src.frame(), frame);
  twin.step(0); twin.step(16);
  // (everything it holds on the GPU is let go with it, not only what each part's own list names: parts/sweep.ts; about 170 were left before, audit 10 Dec)
  const held = heldBy(twin.scene.uploadRoots), gone = new Set<unknown>();
  for (const x of held as Set<unknown>) (x as { addEventListener(n: 'dispose', f: () => void): void }).addEventListener('dispose', () => gone.add(x));
  twin.dispose();
  assert.equal(twin.disposed, true);
  assert.equal([...held].filter((x) => !gone.has(x)).length, 0, 'nothing it held is left on the GPU');
  // (a twin's dispose reset the page's veil to the placeholders and swept the map's depth texture: the printed notes' veil on in some runs, off in others)
  assert.deepEqual([U.tOrgCol.value, U.tOrgDep.value, U.tSeeMask.value], [page.map.texture, page.map.depthTexture, page.back.texture], 'the page\'s veil still reads the page\'s map');
  assert.equal(pageDepthGone.v, false, 'the page\'s organ-map depth texture is its target\'s, never swept');
  assert.equal(liveTwins(), before, 'leaving the slide takes the count back');
  assert.equal(twin.step(32), false);
  twin.dispose();
  assert.equal(liveTwins(), before, 'a second dispose does not count twice');
});

import { halveRoom, cutShare } from '../src/scene/twin/region.ts';
import { sweepYaws, leaveSplit, splitDebug, splitGoTo, splitSetRoom, splitMainRoom, useSplitUi } from '../src/scene/twin/split.ts';
import { splitOf } from '../src/decks/split-slides.ts';
import { OVERLAY } from '../src/decks/overlay.ts';
import { HVPG_DECK } from '../src/decks/hvpg.ts';

test('the free room is halved with the healthy liver on the left and the cut falls in the middle of it', () => {
  const { twin, main } = halveRoom({ x: 300, y: 40, w: 600, h: 500 });
  assert.deepEqual(twin, { x: 300, y: 40, w: 300, h: 500 });
  assert.deepEqual(main, { x: 600, y: 40, w: 300, h: 500 });
  assert.equal(cutShare({ x: 300, y: 40, w: 600, h: 500 }, 1200), 0.5);
});

test('the turn goes toward the patient\'s left, then the other way, then home', () => {
  const [a, b, c] = sweepYaws(0.1);
  assert.ok(a! < 0.1 && b! > 0.1 && c === 0.1);
  assert.ok(Math.abs((b! - a!) / 2 - (49 * Math.PI) / 180) < 1e-9);
});

test('HVPG 7 and 11 stay off the split (24 Nov); the slides that show it are Meso-Rex 8, Cause treated 3 (3 Dec, then and now) and Ascites 8 (8 Dec, schistosomiasis beside cirrhosis): tests/split-then.test.ts', () => {
  assert.equal(splitOf(HVPG_DECK.slides.find((s) => s.id === 'presin')), null);
  assert.equal(splitOf(HVPG_DECK.slides.find((s) => s.id === 'heart')), null);
  assert.deepEqual(Object.entries(OVERLAY).filter(([, o]) => o.split).map(([k]) => k).sort(), ['ascites/where-fig', 'cause-treated/year2', 'meso-rex/months']);
});

test('with no twin up the page keeps its whole room and leaving is harmless', () => {
  const room = { x: 10, y: 20, w: 300, h: 200 };
  assert.deepEqual(splitGoTo('play', room, 500), room);
  assert.deepEqual(splitSetRoom(room), room);
  assert.deepEqual(splitMainRoom(room), room);
  leaveSplit(); leaveSplit();
  assert.deepEqual(splitDebug(), { twin: false, building: false, job: false });
  assert.equal(useSplitUi.getState().on, false);
});

import { CelScene } from '../src/scene/scene.ts';
import { bindSplit, splitEnterNow, splitActive } from '../src/scene/twin/split.ts';

test('entering puts a twin beside the page\'s scene and leaving takes it all back', () => {
  try {
  const page = new CelScene();
  bindSplit({ scene: page, stage: () => ({ w: 1200, h: 800 }), look: () => 'light', phone: () => false });
  const z = new Array(400).fill(0);
  const before = liveTwins();
  splitGoTo('play', { x: 300, y: 0, w: 600, h: 800 }, 0);
  splitEnterNow({ P: z, Q: z, D: z.map(() => 1) }, { left: 'Healthy', right: 'Schistosomiasis' });
  assert.equal(liveTwins(), before + 1);
  assert.ok(page.split, 'the page draws the twin into its target');
  assert.equal(splitActive(), true);
  assert.deepEqual(splitMainRoom({ x: 300, y: 0, w: 600, h: 800 }), { x: 600, y: 0, w: 300, h: 800 });
  assert.equal(useSplitUi.getState().on, true);
  assert.equal(useSplitUi.getState().right, 'Schistosomiasis');
  leaveSplit();
  assert.equal(page.split, null);
  assert.equal(liveTwins(), before, 'the twin is disposed when the slide is left');
  assert.equal(splitActive(), false);
  assert.equal(useSplitUi.getState().on, false);
  bindSplit(null);
  // (the page scene is left to the process)
  } finally { leaveSplit(); bindSplit(null); }
});
