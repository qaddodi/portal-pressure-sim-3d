// Mohammad, 8 Dec 2026 (iPhone): "When I first zoom into lobule the rest of the unfocused lobules remain black for like few seconds before appearing."
// Cause: the neighbours' tile was only asked at the first SHOWN frame (LobuleView.setVisible), so the field drew nothing (the page's clear colour) until the field worker started, painted and
// answered, then popped in. It is asked in the priming now (Lobule3D.askFirstPlate), and a tile that still lands while the neighbours are on screen eases in.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FieldClient, NeighbourField, FIELD_IN_MS, type FieldReply, type FieldWorkerLike } from '../src/scene/lobule/field.ts';

const fs = { su: 0.25, pre: 0.5, post: 0.5, sin: 0.5, cong: 0 };
function fakeWorker() {
  const asked: { id: number }[] = [];
  const w: FieldWorkerLike & { asked: typeof asked; answer(r: FieldReply): void } = {
    onmessage: null, onerror: null, asked, postMessage(m) { asked.push(m as { id: number }); }, terminate() { /* */ },
    answer(r) { w.onmessage?.({ data: r } as MessageEvent<FieldReply>); },
  };
  return w;
}
const ready = (f: NeighbourField): number => (f as unknown as { mat: { uniforms: { ready: { value: number } } } }).mat.uniforms.ready.value;
const reply = (w: ReturnType<typeof fakeWorker>) => w.answer({ id: w.asked[w.asked.length - 1]!.id, w: 4, h: 2, data: new Uint8ClampedArray(32) });

test('a tile laid while the neighbours are still hidden (the priming) is whole at the first shown frame', () => {
  const w = fakeWorker(), f = new NeighbourField(() => null, new FieldClient(() => w));
  f.want('dark', fs, null); assert.equal(ready(f), 0); reply(w);
  assert.equal(ready(f), 1, 'laid before the show: nothing to wait for'); assert.equal(f.step(16), false);
  f.setLive(true); assert.equal(ready(f), 1, 'and the show does not dip it');
});

test('a tile that lands while the neighbours are on screen eases in, never pops, and reaches 1 in FIELD_IN_MS', () => {
  const w = fakeWorker(), f = new NeighbourField(() => null, new FieldClient(() => w));
  f.setLive(true); f.want('dark', fs, null); reply(w);
  assert.equal(ready(f), 0, 'not at once');
  let t = 0, last = 0, steps = 0;
  while (f.step(16)) { t += 16; steps++; assert.ok(ready(f) > last && ready(f) <= 1); assert.ok(ready(f) - last < 0.1, 'no step above a tenth'); last = ready(f); }
  assert.equal(ready(f), 1); assert.ok(steps > 10 && t <= FIELD_IN_MS + 16, `${steps} steps, ${t} ms`);
});

test('the priming asks the neighbours\' tile at the first plate step, with the Lobule still hidden', async () => {
  const { CelScene } = await import('../src/scene/scene.ts');
  const s = new CelScene() as unknown as { microStep(): boolean; microWhat: string; buildMicro(): { lobule: { flat: { field: { paints: number }; isVisible: boolean } } }; buildMicroIdle(u?: boolean): void };
  const lob = s.buildMicro().lobule;
  (lob as unknown as { plates: unknown }).plates = { available: true, ask() {}, dispose() {} };
  s.buildMicroIdle = () => undefined;
  assert.equal(lob.flat.field.paints, 0, 'before the priming: no tile asked (the old behaviour: first asked at the first shown frame)');
  let guard = 0, parked = false, seen = -1;
  while (!parked && guard++ < 200000) { parked = s.microStep(); if (seen < 0 && lob.flat.field.paints > 0) seen = guard; }
  assert.ok(seen > 0 && (lob.flat.field.paints as number) === 1, `asked once, at step ${seen}`);
  assert.equal(lob.flat.isVisible, false, 'hidden all along');
});
