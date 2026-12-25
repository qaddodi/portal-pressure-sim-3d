import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyText, copyTextLater } from '../src/ui/shell/copy-text.ts';

// Audit 10 Dec, 7.1: the Copy buttons (crash card, error note, build row, feedback, capture) called the async clipboard bare, so where it was missing or refused nothing was copied and
// nothing said so. One helper: the async clipboard, else the old copy command on a hidden text box, false only when both fail.
const g = globalThis as Record<string, unknown>;
const world = (clip: ((t: string) => Promise<void>) | null, exec: boolean | 'throw') => {
  const put: string[] = [], boxes: { removed: boolean; value: string }[] = [];
  const nav = clip ? { clipboard: { writeText: async (t: string) => { await clip(t); put.push(`clip:${t}`); } } } : {};
  const doc = {
    body: { appendChild: () => undefined },
    createElement: () => {
      const box = { value: '', removed: false, style: { cssText: '' }, setAttribute: () => undefined, select: () => undefined, setSelectionRange: () => undefined, remove() { this.removed = true; }, blur: () => undefined, isConnected: false };
      boxes.push(box); return box;
    },
    activeElement: null,
    execCommand: (c: string) => { if (exec === 'throw') throw new Error('no'); if (exec && c === 'copy') put.push(`cmd:${boxes.at(-1) && (boxes.at(-1) as unknown as { value: string }).value}`); return exec; },
  };
  Object.defineProperty(g, 'navigator', { value: nav, configurable: true, writable: true });
  g.document = doc;
  return { put, boxes };
};

test('the async clipboard first', async () => {
  const w = world(async () => undefined, true);
  assert.equal(await copyText('a'), true); assert.deepEqual(w.put, ['clip:a']); assert.equal(w.boxes.length, 0);
});

test('a refused or missing clipboard falls back to the copy command, and the hidden box is kept on the page but always emptied (nothing added and taken off on a tap: tests/no-pop.test.ts)', async () => {
  let w = world(async () => { throw new Error('NotAllowed'); }, true);
  assert.equal(await copyText('b'), true); assert.deepEqual(w.put, ['cmd:b']); assert.equal(w.boxes[0]!.removed, false); assert.equal(w.boxes[0]!.value, '');
  w = world(null, true);
  assert.equal(await copyText('c'), true); assert.deepEqual(w.put, ['cmd:c']);
});

test('false, never a throw, when both fail (the caller says so)', async () => {
  let w = world(null, false);
  assert.equal(await copyText('d'), false); assert.equal(w.boxes[0]!.value, '');
  w = world(async () => { throw new Error('x'); }, 'throw');
  assert.equal(await copyText('e'), false); assert.equal(w.boxes[0]!.value, '');
  delete g.document;
  assert.equal(await copyText('f'), false, 'no document (a worker, node)');
});

// Owner 20 Dec: no address ships, so Copy feedback report is the only way a report leaves. The write starts inside the tap with a pending item (Safari refuses a write that waits for the text first).
test('copyTextLater hands the browser a pending item at once, and the text fills it in later, even one with a lone surrogate', async () => {
  const got: string[] = [];
  let release!: (t: string) => void;
  class Item { parts: Record<string, Promise<Blob>>; constructor(p: Record<string, Promise<Blob>>) { this.parts = p; } }
  g.ClipboardItem = Item;
  Object.defineProperty(g, 'navigator', { value: { clipboard: { write: async (items: Item[]) => { got.push('started'); got.push(await (await items[0]!.parts['text/plain']!).text()); } } }, configurable: true, writable: true });
  const p = copyTextLater(new Promise<string>((ok) => { release = ok; }));
  await Promise.resolve();
  assert.deepEqual(got, ['started'], 'the write began before the text existed');
  release('report \uD83D end');
  assert.equal(await p, true); assert.equal(got[1], 'report \uFFFD end');
});

test('copyTextLater: a refused pending write, or a browser without one, waits for the text and copies the plain way; false when nothing can', async () => {
  const put: string[] = [];
  class Item { parts: Record<string, Promise<Blob>>; constructor(p: Record<string, Promise<Blob>>) { this.parts = p; } }
  g.ClipboardItem = Item;
  Object.defineProperty(g, 'navigator', { value: { clipboard: { write: async () => { throw new Error('NotAllowed'); }, writeText: async (t: string) => { put.push(t); } } }, configurable: true, writable: true });
  assert.equal(await copyTextLater(Promise.resolve('x')), true); assert.deepEqual(put, ['x']);
  delete g.ClipboardItem;
  assert.equal(await copyTextLater(Promise.resolve('y')), true); assert.deepEqual(put, ['x', 'y']);
  world(null, false);
  assert.equal(await copyTextLater(Promise.resolve('z')), false);
  assert.equal(await copyTextLater(Promise.reject(new Error('no text'))), false, 'never a throw');
});
