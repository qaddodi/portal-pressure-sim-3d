// The hidden views' pictures are sent to the GPU before they are first shown, one texture per idle slice (materials/warm.ts TextureUploader, Stage.tsx 'upload-textures').
// 3 Dec, iPhone ?perf in a talk: the first Lobule frame took 153 ms "most in render" with no late program: its 2048 px plates (mipmapped) and 4096 x 2048 strands were uploaded by that frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, PlaneGeometry, ShaderMaterial, Texture, MeshBasicMaterial } from 'three';
import { TextureUploader, texturesUnder } from '../src/scene/materials/warm.ts';
import { createQuiet, type QuietEnv } from '../src/clock/idle.ts';

const pic = (w: number, h: number, name: string): Texture => { const t = new Texture({ width: w, height: h } as never); t.name = name; return t; };

test('every texture a hidden view samples is uploaded once, largest first, one per step; a texture with no picture is left alone', () => {
  const plate = pic(2048, 2048, 'plate'), strands = pic(4096, 2048, 'strands'), times = pic(2048, 2048, 'times'), small = pic(1, 1, 'blank'), none = new Texture();
  const root = new Group(); root.visible = false;
  root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { uPlate: { value: plate }, uStr: { value: [strands, small] }, uT: { value: times }, uNone: { value: none }, k: { value: 1 } } })));
  root.add(new Mesh(new PlaneGeometry(), new ShaderMaterial({ uniforms: { again: { value: plate } } })));
  root.add(new Mesh(new PlaneGeometry(), new MeshBasicMaterial({ map: pic(512, 512, 'map') })));
  const sent: string[] = [];
  const up = new TextureUploader({ initTexture: (t) => { sent.push(t.name); } });
  up.add(root); up.add(root);
  assert.equal(up.pending, 5, 'each picture once (a shared one, a second add), none without a picture');
  let steps = 0; while (up.step()) steps++; steps++;
  assert.equal(steps, 5, 'one texture a step');
  assert.deepEqual(sent, ['strands', 'plate', 'times', 'map', 'blank'], 'largest first');
  assert.deepEqual(texturesUnder(root).map((t) => t.name).sort(), [...sent].sort(), 'nothing is left for the first frame');
});

test('the slot runs the texture job one step a slice (budget 0), with a rest between, so one picture is the most a slice sends', () => {
  let t = 0; const posts: (() => void)[] = []; const timers: { at: number; fn: () => void }[] = []; const sliced: number[] = [];
  const env: QuietEnv = {
    now: () => t, held: () => 0, onCalm: () => () => undefined,
    after: (fn, ms) => { timers.push({ at: t + ms, fn }); return timers.length; }, cancel: () => undefined,
    post: (fn) => posts.push(fn), input: { last: () => -1e9, down: () => false },
    sliced: (_tag, a, b) => sliced.push(b - a),
  };
  const q = createQuiet(env);
  let n = 0;
  q.whenQuiet(() => { t += 3; return ++n >= 6; }, { tag: 'upload-textures', budgetMs: 0 });
  for (let g = 0; g < 200 && (posts.length || timers.length); g++) {
    if (posts.length) { posts.shift()!(); continue; }
    timers.sort((a, b) => a.at - b.at); const x = timers.shift()!; t = Math.max(t, x.at); x.fn();
  }
  assert.equal(n, 6); assert.equal(sliced.length, 6, 'six slices for six textures');
  assert.ok(sliced.every((ms) => ms === 3), 'each slice is one step');
});

