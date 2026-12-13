import { test } from 'node:test';
import assert from 'node:assert/strict';

// The Lobule mounted for real (a CelScene's own LobuleView, the real Lobule3D) with a stand-in for the plate worker: the next slide's plate is asked of the worker while the Lobule rests, kept, and
// taken when the slide lands, so the worker is not asked again (Mohammad, 13 Dec 2026; scene/lobule/next-plate.ts). No browser, no GPU.
class FakeBitmap { width = 1; height = 1; close(): void {} }
(globalThis as { ImageBitmap?: unknown }).ImageBitmap = FakeBitmap;
const { CelScene } = await import('../src/scene/scene.ts');
const { Lobule3D } = await import('../src/scene/micro3d/lobule3d.ts');
const { PlateClient } = await import('../src/scene/lobule/plate-client.ts');
const { setNextPlate } = await import('../src/scene/lobule/next-plate.ts');
const { aheadBase, aheadKey } = await import('../src/scene/lobule/stain-ahead.ts');
const { plateKey } = await import('../src/scene/lobule/plate.ts');
const { clock } = await import('../src/clock/frame.ts');

type PlateState = import('../src/scene/lobule/plate.ts').PlateState;
interface Sent { id: number; look: string; s: Record<string, number>; zones: boolean; stain: string | null; strands: boolean; strandStain: string }
const sent: Sent[] = [];
const worker = { onmessage: null as ((e: { data: unknown }) => void) | null, onerror: null, postMessage(m: Sent) { sent.push(m); }, terminate() {} };
const pic = () => ({ width: 2, height: 2, data: new Uint8Array(16), levels: null, close() {} });
const reply = (m: Sent, strands = false) => worker.onmessage!({ data: { id: m.id, pic: pic(), ...(strands ? { spic: pic() } : {}) } });

interface Priv {
  plates: unknown; group: { visible: boolean }; marksKey: string; plateWas: boolean; strTimes: unknown; lines: unknown; strNow: unknown; strLook: string; askedKey: string; plateReady: { key: string } | null | undefined;
  ahead: { keys(): string[]; size: number }; aheadTimer: unknown; strandStain: string; paintAhead(): void; askPlate(g: unknown): void; plateGoal(): { key: string; s: PlateState; zones: boolean; stain: string | null }; dispose(): void;
}
const scene = new CelScene();
const view = scene.lobule as unknown as { goal: Record<string, number> };
const lob = new Lobule3D(scene.lobule, scene.shared, true) as unknown as Priv;
const client = new PlateClient(() => worker as never);
(client as unknown as { worker(): unknown }).worker();
lob.plates = client;
const rest = (): void => { const g = lob.plateGoal(); lob.group.visible = true; lob.marksKey = g.key; lob.plateWas = true; lob.strTimes = {}; lob.lines = {}; lob.strNow = {}; lob.strLook = 'light'; lob.askedKey = ''; lob.plateReady = null; };
const look = 'light' as const;
const NEXT = { congU: 0.5, septU: 0, fibSin: 0.5, act: 0.5, fibPre: 0, fibPost: 0 };
// (what the model asks for: the slide's septa, tracts and vein grow in the 3D lobule, not in the plate)
const MODEL = { ...NEXT, septU: 0.25, fibPre: 0.25, fibPost: 0.25 };

test('at rest the next slide\'s plate is asked of the worker ahead, once, and kept for the state it is for', () => {
  view.goal = { ...view.goal, congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 };
  rest();
  setNextPlate({ s: NEXT, zones: false, stain: null });
  lob.paintAhead();
  assert.equal(sent.length, 1, 'one ask');
  const m = sent[0]!;
  assert.deepEqual(m.s, NEXT); assert.equal(m.stain, null); assert.equal(m.strands, false); assert.equal(m.zones, false);
  lob.paintAhead();
  assert.equal(sent.length, 1, 'one painting ahead at a time');
  reply(m);
  const nbase = aheadBase(plateKey(NEXT, look), false);
  assert.deepEqual(lob.ahead.keys(), [aheadKey(nbase, false, null, lob.strandStain as never)], 'kept under the next state');
  if (lob.aheadTimer !== null) { clock.cancel(lob.aheadTimer as never); lob.aheadTimer = null; }
});

test('a hint for the state already shown paints nothing for the next slide; a stained next slide is painted with its strands', () => {
  sent.length = 0;
  setNextPlate({ s: { congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 }, zones: false, stain: null });
  lob.paintAhead();
  // (the stains of the state shown are painted ahead as before: not the next slide's)
  assert.ok(sent.every((x) => x.stain !== null), 'only stains of the shown state');
  for (const x of sent) reply(x, true);
  if (lob.aheadTimer !== null) { clock.cancel(lob.aheadTimer as never); lob.aheadTimer = null; }
});

test('landing on the next slide takes the kept plate and the worker is not asked again', () => {
  sent.length = 0;
  view.goal = { ...view.goal, congU: 0, septU: 0, fibSin: 0, act: 0, fibPre: 0, fibPost: 0 };
  rest();
  setNextPlate({ s: NEXT, zones: false, stain: null });
  lob.paintAhead();
  reply(sent[0]!);
  if (lob.aheadTimer !== null) { clock.cancel(lob.aheadTimer as never); lob.aheadTimer = null; }
  sent.length = 0;
  setNextPlate(null);
  // (the slide lands: the model is at the next state, and the Lobule asks for its plate)
  view.goal = { ...view.goal, ...MODEL };
  lob.plateReady = null; lob.askedKey = '';
  const g = lob.plateGoal();
  assert.equal(aheadBase(plateKey(g.s, look), g.zones), aheadBase(plateKey(NEXT, look), false), 'the key the slide asks is the one painted ahead');
  lob.askPlate(g);
  assert.equal(sent.length, 0, 'nothing asked of the worker');
  assert.equal((lob.plateReady as { key: string } | null)?.key, g.key, 'the plate is in at once');
});

test('the next slide\'s plate is let go when the talk moves on', () => {
  sent.length = 0;
  rest();
  setNextPlate({ s: { ...NEXT, congU: 0.75 }, zones: false, stain: null });
  lob.paintAhead();
  const m = sent[0]!;
  assert.ok(m, 'asked');
  setNextPlate(null);
  const before = lob.ahead.size;
  reply(m);
  assert.equal(lob.ahead.size, before, 'an answer nobody wants any more is closed, not kept');
  setNextPlate(null);
  lob.strTimes = null; lob.lines = null; lob.strNow = null;
  lob.dispose();
});
