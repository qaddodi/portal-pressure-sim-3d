// THE RULE: every picture a worker paints for the page reaches it as BYTES (lobule/mip-chain.ts PicturePixels) and goes to the GPU in bands under the frame's share (materials/warm.ts
// sendAhead, stepUpload, UploadPace) before any frame draws it; no worker hands over a bitmap, which three sends whole in one call (and whose levels the GPU makes in the same breath).
// ROOT CAUSE, 6 Dec 2026 (Mohammad's iPhone ?perf at 6572469e): in the Lobule, frames of 6 to 12 ms of work came after gaps of 206, 471 and 579 ms. The zoom window (strand-detail-layer.ts)
// was the one worker picture left as bitmaps: two 2560 x 2560 pictures, 26 MB each, the tissue's levels made by the GPU, all sent whole by the first frame that drew them. The page hands the
// bytes over in a millisecond; the GPU's process copies them after the frame, so the wait was the NEXT frame's gap, read in ?perf as that frame's own scene systems.
// The plates, strands and times had been moved to bytes and bands on 5 Dec; this pins the rule for every worker, so a new one cannot bring a bitmap back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { Texture, Vector4, Object3D, PerspectiveCamera } from 'three';
import { bindAheadRenderer, byteLevels, setUploadFrameMs } from '../src/scene/materials/warm.ts';
import { mipChain } from '../src/scene/lobule/mip-chain.ts';

const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
/** The code of a source file without its comments (a comment may name a bitmap to say why there is none). */
const code = (f: string): string => readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// (every top-level await stands over the first test: the run ends with --test-force-exit, which drops a test declared after an await that outlasts the ones before it)
const { StrandDetail } = await import('../src/scene/lobule/strand-detail-layer.ts');

test('no worker in src hands the page a bitmap: every picture a worker makes is bytes', () => {
  const workers = walk('src').filter((f) => /worker\.(ts|js|mjs)$/.test(f));
  assert.ok(workers.length >= 5, `the workers are found (${workers.length})`);
  for (const f of workers) {
    const c = code(f);
    assert.ok(!/createImageBitmap|transferToImageBitmap/.test(c), `${f} makes a bitmap for the page: hand over bytes (mip-chain.ts pictureOfCanvas)`);
  }
});

test('no scene code takes a picture from a worker as a bitmap', () => {
  for (const f of walk('src/scene').filter((x) => /\.(ts|tsx)$/.test(x) && !/worker\.ts$/.test(x))) {
    const c = code(f);
    // (naming a bitmap's kind for ?perf is reading, not taking one: materials/warm.ts pictureWords)
    const hits = c.split('\n').filter((l) => /ImageBitmap/.test(l) && !/instanceof ImageBitmap/.test(l));
    assert.deepEqual(hits, [], `${f} takes a bitmap`);
  }
});

// ---- the zoom window: bytes, sent ahead under the frame's share, shown only once all of it is on the GPU ----
interface Sent { m: { id: number }; w: { onmessage: (e: { data: unknown }) => void } }
const asked: Sent[] = [];
const g = globalThis as Record<string, unknown>;
g.OffscreenCanvas ??= class {};
g.Worker = class { onmessage: ((e: { data: unknown }) => void) | null = null; onerror: unknown = null; postMessage(m: { id: number }) { asked.push({ m, w: this as unknown as Sent['w'] }); } terminate() {} };

/** A window's picture as the worker hands it over: bytes, with its levels when asked (small: nothing here reads the pixels). */
const pic = (levels: boolean) => {
  const w = 64, data = new Uint8Array(w * w * 4).fill(200);
  return { width: w, height: w, data, levels: levels ? mipChain(data, w, w) : null };
};

test('the zoom window comes as bytes and is sent to the GPU a frame\'s share at a time before it is shown; the tissue\'s levels are the worker\'s, never the GPU\'s', () => {
  const blank = new Texture();
  const u = {
    uStrD: { value: blank }, uDet: { value: new Vector4() }, uDetHalf: { value: 0 }, mapD: { value: blank }, uDetT: { value: 0 },
    uStrD0: { value: blank }, uDet0: { value: new Vector4() }, mapD0: { value: blank }, uDetT0: { value: 0 },
  };
  const d = new StrandDetail(u, blank, () => undefined);
  const cam = new PerspectiveCamera(40, 1.4, 0.01, 100), plate = new Object3D();
  cam.position.set(0, 0, 0.35); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  let t = 1000;
  const frame = (): boolean => { t += 16; return d.step({ camera: cam, plate, side: 1, devW: 2510, moving: false, calm: true, shown: true, now: t, look: 'dark', half: 'stain', stain: 'trichrome',
    plateKey: 'p', tissue: { s: {} as never, zones: false, stain: 'trichrome' }, ahead: null }); };
  const sent: Texture[] = [];
  // (a renderer that sends a picture whole a step: each step is a whole picture, so the frame's share is spent by one; the bands themselves are tests/texture-upload.test.ts)
  bindAheadRenderer({ initTexture: (x) => { sent.push(x); } });
  setUploadFrameMs(0);
  try {
    for (let i = 0; i < 40 && !asked.length; i++) frame();
    const a = asked.pop();
    assert.ok(a, 'a window was asked once the camera rested');
    a.w.onmessage({ data: { id: a.m.id, pic: pic(false), tpic: pic(true) } });
    const perFrame: number[] = [];
    let shownAt = -1;
    for (let i = 0; i < 20 && shownAt < 0; i++) {
      const before = sent.length;
      assert.equal(frame(), true, 'frames are asked for while the window is sent and fades in');
      perFrame.push(sent.length - before);
      if (u.uStrD.value !== blank) shownAt = i;
    }
    assert.equal(sent.length, 2, 'both pictures were sent ahead, once each');
    assert.ok(perFrame.every((n) => n <= 1), `one picture a frame at most under the share: ${perFrame.join(',')}`);
    assert.ok(shownAt >= 1, `nothing of the window is drawn before all of it is sent (shown at frame ${shownAt})`);
    assert.ok(sent.includes(u.uStrD.value) && sent.includes(u.mapD.value), 'the window on screen is the one sent');
    for (const x of sent) {
      assert.ok((x as { isDataTexture?: boolean }).isDataTexture, `${x.name} is bytes`);
      assert.equal(x.generateMipmaps, false, `${x.name}: the GPU makes no levels`);
    }
    const tissue = u.mapD.value;
    assert.ok(tissue.mipmaps.length === 0 || byteLevels(tissue)!.length > 1, 'the tissue was sent with its own levels');
  } finally { bindAheadRenderer(null); setUploadFrameMs(4); }
});
