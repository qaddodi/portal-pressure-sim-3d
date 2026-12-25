// iPhone ?perf at e8291866, frame #1782 on the FibroScan: "micro flat lobule and sinusoid" 48 ms. A new state moved the neighbours' field a step, and its tile was painted, read back and
// blurred on the page inside that frame (field.ts paintFieldTile). It is painted in a worker now (field-worker.ts, FieldClient) and laid when its bytes land.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Texture } from 'three';
import { FieldClient, NeighbourField, type FieldReply, type FieldWorkerLike } from '../src/scene/lobule/field.ts';

/** A canvas the page would paint on: counts the paintings. */
let pagePaints = 0;
const fakeCanvas = (w: number, h: number): HTMLCanvasElement => {
  pagePaints++;
  const store: Record<string, unknown> = { canvas: { width: w, height: h }, getImageData: (_x: number, _y: number, W: number, H: number) => ({ data: new Uint8ClampedArray(W * H * 4), width: W, height: H }) };
  const ctx = new Proxy(store, { get: (o, p: string) => (p in o ? o[p] : p.startsWith('create') ? () => ({ addColorStop: () => undefined }) : () => undefined) });
  return { width: w, height: h, getContext: () => ctx } as unknown as HTMLCanvasElement;
};
function fakeWorker() {
  const asked: { id: number }[] = [];
  const w: FieldWorkerLike & { asked: typeof asked; answer(r: FieldReply): void } = {
    onmessage: null, onerror: null, asked,
    postMessage(m) { asked.push(m as { id: number }); }, terminate() { /* */ },
    answer(r) { w.onmessage?.({ data: r } as MessageEvent<FieldReply>); },
  };
  return w;
}
const tileOf = (f: NeighbourField) => (f as unknown as { mat: { uniforms: Record<string, { value: Texture }> } }).mat.uniforms.tile!.value;
const fs = (su: number) => ({ su, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 });

test('with a worker the page paints no tile: the one shown stays until the worker\'s lands, and only the newest is laid', () => {
  const w = fakeWorker(); let laid = 0;
  const f = new NeighbourField(fakeCanvas, new FieldClient(() => w)); f.onTile = () => { laid++; };
  pagePaints = 0;
  f.want('dark', fs(0.25), null);
  const before = tileOf(f);
  f.want('dark', fs(0.5), null);
  assert.equal(pagePaints, 0, 'nothing painted on the page'); assert.equal(w.asked.length, 2);
  assert.equal(tileOf(f), before, 'the tile shown stays while the worker paints');
  w.answer({ id: w.asked[0]!.id, w: 4, h: 2, data: new Uint8ClampedArray(32) });
  assert.equal(tileOf(f), before, 'an older tile that lands after a newer ask is dropped'); assert.equal(laid, 0);
  w.answer({ id: w.asked[1]!.id, w: 4, h: 2, data: new Uint8ClampedArray(32).fill(7) });
  const t = tileOf(f) as Texture & { image: { width: number; height: number; data: Uint8Array }; isDataTexture?: boolean };
  assert.ok(t.isDataTexture && t.image.width === 4 && t.image.height === 2 && t.image.data[0] === 7, 'the worker\'s bytes laid as the tile');
  assert.equal(laid, 1, 'and a frame asked for');
  // (the same settings as the page's canvas tile: it is the same picture)
  assert.equal(t.flipY, false); assert.equal(t.generateMipmaps, true); assert.equal(t.anisotropy, 4); assert.equal(t.name, 'lobule field tile');
});

test('a worker that fails twice hands the painting back to the page', () => {
  const w = fakeWorker();
  const f = new NeighbourField(fakeCanvas, new FieldClient(() => w));
  pagePaints = 0;
  f.want('dark', fs(0.25), null);
  w.answer({ id: w.asked[0]!.id, error: 'x' });
  assert.equal(w.asked.length, 2, 'asked once more');
  w.answer({ id: w.asked[1]!.id, error: 'x' });
  assert.equal(pagePaints, 1, 'painted on the page');
  f.want('dark', fs(0.5), null); assert.equal(pagePaints, 2, 'and from then on');
});

test('without a worker (node, or a canvas handed in) the page paints at once, as before', () => {
  pagePaints = 0;
  const f = new NeighbourField(fakeCanvas, new FieldClient());
  f.want('dark', fs(0.25), null);
  assert.equal(pagePaints, typeof Worker === 'undefined' ? 1 : 0);
});

test('a nodular patient paints its two sharp tiles once, ahead of the camera, and a change of scar repaints nothing: the page blends them by the scar (19 Dec: each state was painted and morphed after the press)', () => {
  const w = fakeWorker(), sw = fakeWorker();
  const f = new NeighbourField(fakeCanvas, new FieldClient(() => w), new FieldClient(() => sw));
  const p = f as unknown as { mat: { uniforms: Record<string, { value: unknown }> } };
  const nod = (su: number) => ({ su, pre: 0, post: 0, sin: 0, cong: 0, nrh: su ? undefined : 0.75 });
  f.want('light', nod(0), null);
  assert.equal(sw.asked.length, 2, 'both tiles asked before any lock of the camera');
  assert.equal(f.sharpNow, 0);
  for (const a of sw.asked) sw.answer({ id: a.id, w: 4, h: 2, data: new Uint8ClampedArray(32).fill(9) });
  assert.equal(p.mat.uniforms.uNod!.value, 1, 'laid as the pair'); assert.equal(p.mat.uniforms.uScar!.value, 0);
  f.want('light', nod(0.5), null); f.want('light', nod(0.5), null);
  assert.equal(sw.asked.length, 2, 'the scar rose and nothing was painted');
  f.step(300);
  const at = p.mat.uniforms.uScar!.value as number; assert.ok(at > 0 && at < 1, 'the scar grows over its own ease');
  for (let i = 0; i < 10; i++) f.step(300);
  assert.equal(p.mat.uniforms.uScar!.value, 1, 'to the scar whole');
  f.want('light', nod(0), null); for (let i = 0; i < 10; i++) f.step(300);
  assert.equal(p.mat.uniforms.uScar!.value, 0, 'and back');
});

test('the next slide\'s nodular tiles are painted ahead and kept, never laid over the tile on screen, and the slide takes them at once (19 Dec: entry showed the quiet tile)', () => {
  const w = fakeWorker(), sw = fakeWorker();
  const f = new NeighbourField(fakeCanvas, new FieldClient(() => w), new FieldClient(() => sw));
  const p = f as unknown as { mat: { uniforms: Record<string, { value: unknown }> } };
  f.prepNod('light', 'reticulin');
  assert.equal(sw.asked.length, 2, 'the pair asked from the hint alone');
  for (const a of sw.asked) sw.answer({ id: a.id, w: 4, h: 2, data: new Uint8ClampedArray(32).fill(9) });
  assert.equal(p.mat.uniforms.uNod!.value, 0, 'nothing laid over what is on screen');
  f.want('light', { su: 0, pre: 0, post: 0, sin: 0, cong: 0, nrh: 0.75 }, 'reticulin');
  assert.equal(sw.asked.length, 2, 'the patient arrives and nothing more is painted');
  assert.equal(p.mat.uniforms.uNod!.value, 1, 'the pair is laid at once');
  f.want('light', { su: 0, pre: 0, post: 0, sin: 0, cong: 0, nrh: 0.75 }, 'reticulin');
  assert.equal(sw.asked.length, 2, 'and the same stain asked again paints nothing');
  // (the slide after next is prepared before the next one's patient arrives: the first pair is still kept)
  const g = new NeighbourField(fakeCanvas, new FieldClient(() => w), new FieldClient(() => sw));
  const q = g as unknown as { mat: { uniforms: Record<string, { value: unknown }> } };
  g.prepNod('light', 'reticulin');
  for (const a of sw.asked.slice(2)) sw.answer({ id: a.id, w: 4, h: 2, data: new Uint8ClampedArray(32).fill(9) });
  g.prepNod('light', 'trichrome');
  for (const a of sw.asked.slice(4)) sw.answer({ id: a.id, w: 4, h: 2, data: new Uint8ClampedArray(32).fill(9) });
  const before = sw.asked.length;
  g.want('light', { su: 0, pre: 0, post: 0, sin: 0, cong: 0, nrh: 0.75 }, 'reticulin');
  assert.equal(sw.asked.length, before, 'the earlier pair is taken, not painted again'); assert.equal(q.mat.uniforms.uNod!.value, 1);
});

test('no tile let go is left in the material: each one held is sent to the graphics chip again, a copy nothing deletes (22 Dec, patient changes)', () => {
  const w = fakeWorker(), sw = fakeWorker();
  const f = new NeighbourField(fakeCanvas, new FieldClient(() => w), new FieldClient(() => sw));
  const uni = (f as unknown as { mat: { uniforms: Record<string, { value: unknown }> } }).mat.uniforms;
  const gone = new Set<Texture>(), watched = new Set<Texture>();
  const held = () => ['tile', 'tileB', 'tileS', 'tileSB', 'tileS2', 'tileSB2'].map((k) => [k, uni[k]!.value as Texture] as const);
  const watch = () => { for (const [, t] of held()) if (!watched.has(t)) { watched.add(t); t.addEventListener('dispose', () => gone.add(t)); } };
  const answered = new Set<number>();
  const land = () => { for (const x of [w, sw]) for (const a of x.asked) if (!answered.has(a.id)) { x.answer({ id: a.id, w: 4, h: 2, data: new Uint8ClampedArray(32) }); answered.add(a.id); watch(); } };
  f.setSharp(1);
  // (two plain states, a nodular one, and plain again: the quiet tile, the sharp tile, and the way out of the pair)
  for (const su of [0, 0.01, 0, 0.5, 0, 0.01]) {
    f.want('dark', { su, pre: su ? 0 : 0.5, post: 0, sin: su ? 0 : 0.2 + su, cong: 0 }, null); land(); f.step(10_000); watch();
    assert.deepEqual(held().filter(([, t]) => gone.has(t)).map(([k]) => k), [], `after the state with scar ${su}`);
  }
  assert.ok(gone.size > 3, 'tiles were let go on the way');
});
