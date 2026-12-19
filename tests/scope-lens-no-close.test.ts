// The scope lens has no close button (Mohammad, 4 Dec 2026: "That [X] is hideous. Just remove it. It's obvious if we click or tap outside the scope view closes"; docs/approved/scope-lens.md).
// A tap or click anywhere outside it shuts it, read from pointer events (the figure's canvas cancels its touchstart, so a touch sends no click); a drag or pinch never does; Escape shuts it in a talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tapOutside, TAP_SLOP, LENS_OWN, scopeLens, cardZoomUp, tapShuts, TAP_SETTLE_MS, type TapPtr } from '../src/ui/scope/scope-tap.ts';

const read = (p: string) => readFileSync(p, 'utf8');
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css|js)$/.test(f) ? [p] : []; });

test('the scope lens has no close button, its class or its style, anywhere', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.doesNotMatch(lens, /CloseX|<(?:button|Control)[^>]*className="pz-lens-(?!hit)|aria-label="Close/, 'ScopeLens draws a close');
  // (the lens's own buttons are the disc and the ring's hit, nothing else)
  assert.deepEqual([...lens.matchAll(/className="(pz-lens-[\w-]+)[" ]/g)].map((m) => m[1]).sort(), ['pz-lens-cap', 'pz-lens-cone', 'pz-lens-disc', 'pz-lens-hit', 'pz-lens-inst']);
  for (const f of [...walk('src'), ...walk('tests')].filter((p) => !p.endsWith('scope-lens-no-close.test.ts'))) assert.doesNotMatch(read(f), /pz-lens-x/, `${f} names the lens's close`);
});

test('the outside tap is read from pointer events, never click, and Escape reaches the lens in a talk', () => {
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.match(lens, /\['pointerup', pu\]/);
  assert.doesNotMatch(lens, /addEventListener\('click'|\['click',/, 'a touch on the figure sends no click (its touchstart is cancelled)');
  assert.match(read('src/scene/gesture/controller.ts'), /'touchstart'[^\n]*preventDefault/, 'the cause still stands: if the figure stops cancelling its touchstart, this test is worth a second look');
  assert.match(read('src/ui/deck/useDeckInput.ts'), /cardZoom\.close\(\); return; \}\n  if \(scopeLens\.isOpen\(\)\) \{ scopeLens\.close\(\); return; \}[\s\S]*?else stopTalk\(\)/);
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

// A card zoom parks the lens (Mohammad, 4 Dec: "when i zoom a card in the scope view ... goes away which is good, but when i zoom back out the scope view should come back").
test('a card zoom is no tap away: the tap that zooms a card, or puts it back, leaves the lens open; any other tap outside still shuts it', () => {
  assert.equal(tapShuts(false, false), true, 'a plain tap outside');
  assert.equal(tapShuts(false, true), false, 'the tap zoomed a card');
  assert.equal(tapShuts(true, false), false, 'the tap put a zoom back (the veil or the card)');
  assert.equal(tapShuts(true, true), false);
  assert.equal(cardZoomUp({ dataset: {} }), false);
  for (const v of ['', 'up', 'back']) assert.equal(cardZoomUp({ dataset: { cardZoom: v } }), true, `body[data-card-zoom="${v}"]`);
  assert.ok(TAP_SETTLE_MS >= 30 && TAP_SETTLE_MS <= 120, 'long enough for the click, short enough to read as at once');
  const lens = read('src/ui/scope/ScopeLens.tsx');
  assert.match(lens, /zoomAtDown = cardZoomUp\(\)/, 'the zoom is read when the press comes down');
  assert.match(lens, /clock\.afterReal\(\(\) => \{ wait = null; if \(L\.open && tapShuts\(atDown, cardZoomUp\(\)\)\) close\(\); \}, TAP_SETTLE_MS/, 'and again once the tap\'s click has landed');
});

test('while a card is zoomed the lens and its cone ease out and stay open; they ease back when the zoom ends, never a pop', () => {
  const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '');
  const vis = strip(read('src/ui/styles/app-11-deck-visuals.css')), ui = strip(read('src/ui/deck-ui.css'));
  assert.match(vis, /body\[data-card-zoom\] \.pz-lens\.on \{ opacity: 0;/);
  assert.match(vis, /\.pz-lens \{[^}]*transition: opacity var\(--d-small\)/, 'the lens eases its opacity');
  assert.match(vis, /body\[data-card-zoom\] \.pz-lens-disc \{ pointer-events: none; \}/, 'a hidden lens takes no tap');
  assert.match(ui, /\.pz-lens-cone g \{ transition: opacity var\(--d-small\)/, 'the cone eases');
  assert.match(ui, /body\[data-card-zoom\] \.pz-lens-cone g \{ opacity: 0;/);
  // (nothing in the lens's code closes or unmounts it for a zoom: it is parked by the stylesheet alone)
  assert.doesNotMatch(read('src/ui/scope/ScopeLens.tsx'), /cardZoom\.(on|up)|if \(cardZoomUp\(\)\) close/);
});
