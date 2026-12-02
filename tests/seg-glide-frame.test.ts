// The gliding selection's frame (seg-glide.copied.ts frameOf): where a control stands in its parent, for a glide that starts from where the piece was drawn. A control's OWN translate is where it
// is drawn, and the piece rides with it, so it must not read as the frame having moved. The stain pill rises 8 px as it fades in; its first place was read mid-rise, and the first choice then
// glided out of the pill and back (Mohammad, 2 Dec 2026). The rule is the shared slider's, so every control with a rise of its own is covered, not the one pill.
import test from 'node:test';
import assert from 'node:assert/strict';

type Fake = { box: { left: number; top: number; width: number; height: number }; cs?: Record<string, string>; parent?: Fake; centred?: boolean; localName?: string };
const fakes = new WeakMap<object, Fake>();
function el(f: Fake): Element {
  const e = {
    getBoundingClientRect: () => ({ ...f.box, right: f.box.left + f.box.width, bottom: f.box.top + f.box.height }),
    get parentElement() { return f.parent ? [...made].find((m) => fakes.get(m) === f.parent) ?? null : null; },
    matches: (sel: string) => !!f.centred && sel === '.nb-views',
    offsetWidth: f.box.width, clientLeft: 0, clientTop: 0, scrollLeft: 0, scrollTop: 0,
  } as unknown as Element;
  fakes.set(e, f); made.push(e); return e;
}
const made: Element[] = [];
(globalThis as unknown as { getComputedStyle: (e: Element) => Record<string, string> }).getComputedStyle = (e) => fakes.get(e)?.cs ?? {};
const { frameOf } = await import('../src/ui/treat/seg-glide.copied.ts') as { frameOf: (c: Element) => { x: number; y: number } | null };

function stand(rise: number, centred = false) {
  const parent: Fake = { box: { left: 100, top: 400, width: 400, height: 42 }, centred };
  const ctl: Fake = { box: { left: 110, top: 402 + rise, width: 380, height: 38 }, parent, cs: { width: '380px', boxSizing: 'border-box', transform: rise ? `matrix(1, 0, 0, 1, 0, ${rise})` : 'none', translate: 'none' } };
  el(parent); return frameOf(el(ctl))!;
}
test('a control mid-rise has the same frame as at rest: its own translate is not a move of the frame', () => {
  const rest = stand(0);
  for (const rise of [8, 5.5, 1]) { const f = stand(rise); assert.ok(Math.abs(f.y - rest.y) < 1e-9 && Math.abs(f.x - rest.x) < 1e-9, `rise ${rise}: ${JSON.stringify(f)} vs ${JSON.stringify(rest)}`); }
});
test('the same holds for a pill whose parent centres it (the view pill\'s homes)', () => {
  const rest = stand(0, true), mid = stand(8, true);
  assert.ok(Math.abs(mid.y - rest.y) < 1e-9);
});
test('a frame that really moved (the parent moved, nothing of the control\'s own) is still read as moved', () => {
  const a = stand(0), parent: Fake = { box: { left: 100, top: 360, width: 400, height: 42 } };
  const ctl: Fake = { box: { left: 110, top: 402, width: 380, height: 38 }, parent, cs: { width: '380px', boxSizing: 'border-box', transform: 'none', translate: 'none' } };
  el(parent); const b = frameOf(el(ctl))!;
  assert.equal(b.y - a.y, 40);
});

// ---- ONE slider (2 Dec 2026): a second copy of it sat in tests/copied/, which a fix to the first never reached; the dock pills ran on the copy, so the stain pill's first glide still started 8 px low ----
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx|js)$/.test(n)) out.push(p); }
  return out;
}
test('the gliding selection exists once: one file builds the piece and measures the frame, and the page\'s dock pills run on it', async () => {
  assert.equal(existsSync('src/ui/tests/copied/seg-glide.copied.js'), false, 'the old second copy is gone');
  const files = walk('src');
  const definers = files.filter((f) => { const t = readFileSync(f, 'utf8'); return t.includes('export function startSegGlide') || t.includes('function frameOf(ctl)'); });
  assert.deepEqual(definers, ['src/ui/treat/seg-glide.copied.ts'], 'only one file defines the slider');
  const layer = readFileSync('src/ui/tests/TestsLayer.tsx', 'utf8');
  assert.ok(layer.includes("from '../treat/seg-glide.copied.ts'") && !layer.includes('copied/seg-glide'), 'TestsLayer starts the page\'s glide from the one file');
  const m = await import('../src/ui/treat/seg-glide.copied.ts') as Record<string, unknown>;
  for (const name of ['runSegGlide', 'startSegGlideOn', 'startSegGlide', 'glideNow', 'chosen', 'frameOf']) assert.equal(typeof m[name], 'function', name);
});
test('the page\'s glide has a handle of its own, so a card starting its glide does not stop it', () => {
  const t = readFileSync('src/ui/treat/seg-glide.copied.ts', 'utf8');
  assert.ok(t.includes('let page = null;\nexport function runSegGlide') && t.includes('page?.stop(); page = startSegGlide(root)'));
  assert.ok(t.includes('export function startSegGlideOn(root) { live?.stop(); live = startSegGlide(root);'));
});
