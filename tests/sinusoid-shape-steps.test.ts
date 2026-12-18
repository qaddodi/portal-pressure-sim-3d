// The sinusoid's background build in steps a phone can take between two frames (11 Dec; iPhone ?perf at 6425ffe6, the step walk tests/background-step-cap.test.ts).
// Three root causes, each pinned here and each failing on the code before it:
//  1. the shapes' long loops ran unpaced: the two far troughs (19 000 vertices) and the trough (8 400) were each one step, 20 000 of the build meter where a step is 4 000;
//  2. each of the nine passes grew new builder arrays by push to hundreds of thousands of entries (most of a shapes step's 4 to 22 ms in node, and of its 2.4 GB of garbage):
//     every pass lays the same vertices, so the passes after the first write over the first's arrays;
//  3. the catch-up's wall paint (55 000 colours) and the first boring of the pores (9 to 12 ms cold in node) were one step each: they are runs, a step each.
// The bytes are the same as before (the shapes' 22 geometries, the bores, the tail: digests compared on the old and the new code when this was written;
// tests/micro-slices.test.ts holds the stepped build to the whole one).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CelScene } from '../src/scene/scene.ts';
import { Sinusoid3D } from '../src/scene/micro3d/sinusoid3d.ts';
import { STEP_WORK, meshWork } from '../src/scene/micro3d/cel3d.ts';

const made = (): any => { const sc = new CelScene(); return new Sinusoid3D(sc.sinus, sc.shared); };

test('every step of the sinusoid\'s shapes is at most two steps of the build meter, and the passes after the first grow no new arrays', () => {
  const sin = made();
  let worst = 0, shell: unknown = null, same = 0, passes = 0, last = -1;
  for (let done = false; !done;) {
    const m = meshWork.n;
    done = sin.prepareShapeStep();
    worst = Math.max(worst, meshWork.n - m);
    if (sin.shapePass !== last) { last = sin.shapePass; passes++; }
    const b = sin.shapeBs?.get('shell');
    if (b && sin.shapePass >= 2) { if (shell === null) shell = b.p; else if (b.p === shell) same++; }
  }
  assert.ok(passes >= 9, `the shapes' passes ran (${passes})`);
  assert.ok(worst <= 2 * STEP_WORK, `the biggest step took ${Math.round(worst)} of the meter, a step is ${STEP_WORK}`);
  assert.ok(shell !== null && same > 50, 'the shell\'s builder writes over the same array in pass after pass');
  assert.equal(sin.shapeBs.size, 0, 'the builders are let go once the shapes are ready');
});

test('the catch-up lays the wall\'s colours and the pores a run a step, and its first steps read the look\'s tokens and the palette alone', () => {
  const sin = made();
  while (!sin.prepareShapeStep());
  const seen: string[] = [];
  for (let i = 0; i < 200 && !sin.catchUpStep(); i++) seen.push(sin.caughtUp);
  const count = (w: string) => seen.filter((s) => s === w).length;
  // (the tokens in parts, 18 Dec: the first read of a look was 5 ms cold; then the palette alone)
  const firstPal = seen.indexOf('palette');
  assert.ok(firstPal >= 1 && seen.slice(0, firstPal).every((w) => w === 'look tokens'), `the look's tokens first, in steps of their own, then the palette: ${seen.slice(0, 8).join(', ')}`);
  assert.ok(count('stellate cell and collagen') >= 5, `the tail in parts (${count('stellate cell and collagen')})`);
  assert.ok(count('wall colours') >= 3, `the wall in runs (${count('wall colours')})`);
  assert.ok(count('pores') >= 8, `the pores in parts (${count('pores')})`);
  assert.equal(sin.catchUpStep(), true, 'then nothing is left');
});
