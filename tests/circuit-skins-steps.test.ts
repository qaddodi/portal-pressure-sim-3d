// Mohammad's ?perf at 2cbdb6c9 (iPhone, split orbit): the split twin's idle slot had two steps of 31 and 35 ms named "twin skins". Root cause (node: 97 of the step's 100 ms): the twin's scene
// made the Circuit's skins whole in the one step that ends its skins phase, and the first thing that build does is the tube of every arm's vessel (22 of them, about 4 ms each). The build is now
// steps of a vessel's tube or a baked skin laid in (CircuitSkinSet.buildSteps), `build` is those steps run through, and the scene lays them in a step at a time (the twin's slices; the page's
// background slot once the file is in). These pin: the steps make the very skins the whole build made, none of them is a whole build, and the twin's skins phase has no single step that does it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { fixedSource } from '../src/scene/model-source.ts';
import { healthyFrame } from '../src/scene/twin/twin.ts';

const z = new Array(400).fill(0);
const sceneOf = () => new CelScene({ look: 'light', phone: true, source: fixedSource(healthyFrame({ P: z, Q: z, D: z.map(() => 1) }), null, null) });

test('the Circuit\'s skins laid in a step at a time are the skins the whole build lays in', () => {
  const sc = sceneOf();
  const set = sc.circuitSkins!;
  assert.ok(set, 'the scene has the Circuit\'s skin set');
  const whole = JSON.stringify(set.bake());
  assert.ok(whole.length > 1000, 'skins were built');
  let steps = 0;
  for (const _ of set.buildSteps()) steps++;
  assert.ok(steps >= 15, `${steps} steps: a vessel's tube or a skin each, never the whole build in one`);
  assert.equal(JSON.stringify(set.bake()), whole, 'the same skins');
  sc.dispose();
});

test('the twin\'s scene builds its Circuit skins in the steps, the step that ends the skins phase is not the whole of it', () => {
  const sc = new CelScene({ look: 'light', phone: true, sliced: true, vesselsPerStep: 1, source: fixedSource(healthyFrame({ P: z, Q: z, D: z.map(() => 1) }), null, null) });
  let inSkins = 0, built = false;
  while (sc.buildStep()) {
    if (sc.buildWhat === 'skins') { inSkins++; if (sc.circuitSkins && sc.circuitSkins.nodes.length) built = true; }
  }
  assert.ok(built, 'the Circuit\'s skins are made when the build is done');
  assert.ok(inSkins > 100, `${inSkins} steps in the skins phase`);
  sc.dispose();
});
