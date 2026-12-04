// The scope lens has no close button (Mohammad, 4 Dec 2026: "That [X] is hideous. Just remove it. It's obvious if we click or tap outside the scope view closes"; docs/approved/scope-lens.md).
// A tap or click anywhere outside it shuts it, read from pointer events (the figure's canvas cancels its touchstart, so a touch sends no click); a drag or pinch never does; Escape shuts it in a talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tapOutside, TAP_SLOP, LENS_OWN, scopeLens, type TapPtr } from '../src/ui/scope/scope-tap.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css|js)$/.test(f) ? [p] : []; });

test('the scope lens has no close button, its class or its style, anywhere', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.doesNotMatch(lens, /CloseX|<button[^>]*className="pz-lens-(?!hit)|aria-label="Close/, 'ScopeLens draws a close');
  // (the lens's own buttons are the disc and the ring's hit, nothing else)
  assert.deepEqual([...lens.matchAll(/className="(pz-lens-[\w-]+)"/g)].map((m) => m[1]).sort(), ['pz-lens-cap', 'pz-lens-cone', 'pz-lens-disc', 'pz-lens-hit', 'pz-lens-inst']);
  for (const f of [...walk('src'), ...walk('tests')].filter((p) => !p.endsWith('scope-lens-no-close.test.ts'))) assert.doesNotMatch(read(f), /pz-lens-x/, `${f} names the lens's close`);
});

test('the outside tap is read from pointer events, never click, and Escape reaches the lens in a talk', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.match(lens, /\['pointerup', pu\]/);
  assert.doesNotMatch(lens, /addEventListener\('click'|\['click',/, 'a touch on the figure sends no click (its touchstart is cancelled)');
  assert.match(read('src/scene/gesture/controller.ts'), /'touchstart'[^\n]*preventDefault/, 'the cause still stands: if the figure stops cancelling its touchstart, this test is worth a second look');
  assert.match(read('src/ui/deck/useDeckInput.ts'), /cardZoom\.close\(\); else if \(scopeLens\.isOpen\(\)\) scopeLens\.close\(\); else stopTalk\(\)/);
  assert.equal(scopeLens.isOpen(), false);
});

const P = (o: Partial<TapPtr>): TapPtr => ({ pointerId: 1, pointerType: 'touch', button: 0, clientX: 100, clientY: 100, target: null, ...o });
const own = { closest: (s: string) => (s === LENS_OWN ? {} : null) }, other = { closest: () => null };
const tracker = () => tapOutside((t) => !!(t as typeof own | null)?.closest?.(LENS_OWN));

test('a tap or click anywhere outside shuts it, on touch, pen and mouse', () => {
  for (const pointerType of ['touch', 'pen', 'mouse']) {
    const t = tracker();
    t.down(P({ pointerType, target: other }));
    assert.equal(t.up(P({ pointerType, target: other, clientX: 100 + TAP_SLOP - 1 })), true, pointerType);
    t.down(P({ pointerType, target: null }));
    assert.equal(t.up(P({ pointerType, target: null })), true, `${pointerType}: on the bare page`);
  }
});

test('a tap on the lens or its ring is its own; a drag, a pinch, a right click or a taken pointer never shut it', () => {
  const t = tracker();
  t.down(P({ target: own })); assert.equal(t.up(P({ target: own })), false, 'on the lens');
  t.down(P({})); assert.equal(t.up(P({ clientX: 100 + TAP_SLOP + 1 })), false, 'a drag');
  t.down(P({ pointerId: 1 })); t.down(P({ pointerId: 2, clientX: 200 }));
  assert.equal(t.up(P({ pointerId: 2, clientX: 200 })), false, 'a pinch, second finger'); assert.equal(t.up(P({ pointerId: 1 })), false, 'a pinch, first finger');
  t.down(P({ pointerType: 'mouse', button: 2 })); assert.equal(t.up(P({ pointerType: 'mouse', button: 2 })), false, 'a right click');
  t.down(P({})); t.cancel({ pointerId: 1 }); assert.equal(t.up(P({})), false, 'a pointer the browser took');
  assert.equal(t.up(P({ pointerId: 9 })), false, 'an up with no down (the tap that opened it)');
  t.down(P({})); assert.equal(t.up(P({})), true, 'and a plain tap after all that still shuts it');
});
