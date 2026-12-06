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
