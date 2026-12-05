// A new plate for the Lobule on screen (a stain, a fibrosis step, a look) is sent to the GPU a step a frame before it crosses over (materials/warm.ts sendAhead),
// never whole by the first frame that draws it: a 2048 px plate and 4096 x 2048 strands held that frame for 80 ms and more on an iPhone (3 Dec).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Texture } from 'three';
import { CelScene } from '../src/scene/scene.ts';
import { Lobule3D, setUploadFrameMs } from '../src/scene/micro3d/lobule3d.ts';
import { bindAheadRenderer } from '../src/scene/materials/warm.ts';

test('a plate that comes while the Lobule is on screen crosses over only once its pictures are on the GPU, one picture a frame', () => {
  const sc = new CelScene();
  const lob = new Lobule3D(sc.lobule, sc.shared);
  // (the plate worker stood in for: the test hands the plate over when it likes; the material read to see when the crossing begins)
  const l3 = lob as unknown as { plates: unknown; marksMat: { uniforms: Record<string, { value: unknown }> } };
  const got: { cb: ((bmp: unknown, extra?: unknown) => void) | null } = { cb: null };
  const bmp = (w: number, h: number) => ({ width: w, height: h, close() { /* */ } });
  l3.plates = { available: true, ask: (_r: unknown, cb: (bmp: unknown, extra?: unknown) => void) => { got.cb = cb; }, dispose() { /* */ } };
  const sent: Texture[] = [];
  bindAheadRenderer({ initTexture: (t) => { sent.push(t); } });
  // (one step a frame, whatever the clock: the real budget is judged by tests/stain-upload.test.ts)
  setUploadFrameMs(0);
  try {
    sc.lobule.setVisible(true);
    let now = 0;
    const frame = () => { now += 16.7; lob.update(true, 0, now, 1, false, 1); };
    // the first plate, laid while the Lobule is on screen
    frame(); assert.ok(got.cb, 'a plate was asked');
    got.cb(bmp(2048, 2048), { strands: bmp(4096, 2048) });
    const blank = l3.marksMat.uniforms.mapB!.value;
    const perFrame: number[] = [];
    let crossedAt = -1;
    for (let i = 0; i < 20 && crossedAt < 0; i++) {
      const before = sent.length; frame(); perFrame.push(sent.length - before);
      if (l3.marksMat.uniforms.mapB!.value !== blank) crossedAt = i;
    }
    assert.ok(crossedAt >= 1, `the crossing waits for the pictures (frame ${crossedAt})`);
    assert.equal(sent.length, 2, 'the plate and its strands, each sent ahead once');
    assert.ok(perFrame.every((n) => n <= 1), `one picture a frame at most: ${perFrame.join(',')}`);
    assert.ok(sent.includes(l3.marksMat.uniforms.mapB!.value as Texture), 'the plate crossing in is the one sent');
  } finally { bindAheadRenderer(null); setUploadFrameMs(4); }
});

// iPhone ?perf at c54bbe78: a 186 ms frame, "7 new textures uploaded", on coming back to the Lobule after its rasters were let go: the strands' arrival times (2048 px) came with the
// plate and were laid straight into the shader, so the next frame that drew the Lobule sent them whole.
test('the strands\' arrival times that come with a plate are sent ahead with it, and laid only once sent', () => {
  const sc = new CelScene();
  const lob = new Lobule3D(sc.lobule, sc.shared);
  const l3 = lob as unknown as { plates: unknown; marksMat: { uniforms: Record<string, { value: unknown }> } };
  const got: { cb: ((bmp: unknown, extra?: unknown) => void) | null } = { cb: null };
  const bmp = (w: number, h: number) => ({ width: w, height: h, close() { /* */ } });
  l3.plates = { available: true, ask: (_r: unknown, cb: (bmp: unknown, extra?: unknown) => void) => { got.cb = cb; }, dispose() { /* */ } };
  const sent: Texture[] = [];
  bindAheadRenderer({ initTexture: (t) => { sent.push(t); } });
  // (one step a frame, whatever the clock: the real budget is judged by tests/stain-upload.test.ts)
  setUploadFrameMs(0);
  try {
    sc.lobule.setVisible(true);
    let now = 0;
    const frame = () => { now += 16.7; lob.update(true, 0, now, 1, false, 1); };
    frame(); assert.ok(got.cb, 'a plate was asked');
    const blank = l3.marksMat.uniforms.uStrT!.value, times = bmp(2048, 2048);
    got.cb(bmp(2048, 2048), { strands: bmp(4096, 2048), strandTimes: times });
    frame();
    assert.equal(l3.marksMat.uniforms.uStrT!.value, blank, 'not laid before it is sent');
    for (let i = 0; i < 20; i++) frame();
    const laid = l3.marksMat.uniforms.uStrT!.value as Texture;
    assert.equal(laid.image, times, 'laid once sent');
    assert.ok(sent.includes(laid), 'the times were sent ahead');
    assert.equal(sent.length, 3, 'the plate, the strands and the times, each once');
  } finally { bindAheadRenderer(null); setUploadFrameMs(4); }
});

// Mac ?perf at a6b0d498, frame #551: the first visit to the Lobule took 59 ms, its first frame sending the first plate, the strands and their times whole. They had been laid while
// the Lobule was not drawn (the priming) and left to the idle slot, which motion parks; they were not sent by then. Now they go up in bands every frame from the next one on.
test('pictures laid while the Lobule is not drawn are sent ahead every frame wherever the camera is, before any frame draws them', () => {
  const sc = new CelScene();
  const lob = new Lobule3D(sc.lobule, sc.shared);
  const l3 = lob as unknown as { plates: unknown; group: { visible: boolean } };
  const got: { cb: ((bmp: unknown, extra?: unknown) => void) | null } = { cb: null };
  const bmp = (w: number, h: number) => ({ width: w, height: h, close() { /* */ } });
  l3.plates = { available: true, ask: (_r: unknown, cb: (bmp: unknown, extra?: unknown) => void) => { got.cb = cb; }, dispose() { /* */ } };
  const sent: Texture[] = [];
  bindAheadRenderer({ initTexture: (t) => { sent.push(t); } });
  setUploadFrameMs(0);
  try {
    sc.lobule.setVisible(true);
    // (the priming: the Lobule is built and its first plate laid, nothing drawn)
    lob.update(true, 0, 0, 1, true);
    assert.ok(got.cb, 'the first plate was asked');
    got.cb(bmp(2048, 2048), { strands: bmp(4096, 2048), strandTimes: bmp(2048, 2048) });
    lob.update(true, 0, 16, 1, true);
    assert.equal(l3.group.visible, false, 'not drawn');
    assert.equal(sent.length, 0, 'nothing sent in the frame it was laid');
    let frames = 0; while (lob.stepAway() && frames < 20) frames++;
    assert.equal(sent.length, 3, 'the plate, the strands and their times, each once, a step a frame');
    assert.ok(frames >= 2, 'over several frames, not in one');
    assert.equal(lob.stepAway(), false, 'and then nothing more');
  } finally { bindAheadRenderer(null); setUploadFrameMs(4); }
});
