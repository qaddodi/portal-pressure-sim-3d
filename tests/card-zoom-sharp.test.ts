import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

// Mohammad, 2 Dec 2026: "when I'm zooming a card in the slides on Mac, it's low quality". A card zoom is a CSS `scale` on the card (cards/card-zoom.ts). A browser keeps any layer that declares
// `will-change: transform` at the raster scale it first drew at and stretches that picture: the chart words (text-layer.ts writes it inline on every span), the Doppler box, the case placeholder and
// the card carrier (.dk-pos) all went soft. THE RULE: while a zoom stands up, nothing in a zoomed card (any card type, any deck, any device) is held at a raster scale, so it is drawn again at its
// size on the glass times the device ratio. One blanket rule, not one per card type, and no other rule may beat it.
const root = new URL('../', import.meta.url).pathname;
const walk = (d: string, out: string[] = []): string[] => {
  for (const n of readdirSync(join(root, d))) { const p = `${d}/${n}`; if (statSync(join(root, p)).isDirectory()) walk(p, out); else if (/\.(css|ts|tsx)$/.test(n)) out.push(p); }
  return out;
};
const files = walk('src');
const text = (p: string) => readFileSync(join(root, p), 'utf8');

test('while a zoom stands up, every card, its plate and its carrier give up will-change, over an inline one too', () => {
  const css = text('src/ui/css3d-over-2d.css');
  const m = css.match(/body\[data-card-zoom="up"\] :is\(([^)]*)\) \{ will-change: auto !important; \}/);
  assert.ok(m, 'the one rule is there, !important (the chart words carry their will-change inline)');
  const sel = m![1]!.split(',').map((s) => s.trim());
  for (const need of ['.dk-pos', '.dk-plate', '.dk-card', '.dk-card *']) assert.ok(sel.includes(need), `${need} is covered`);
});

test('"up" is written when the glide in lands, so the layers are drawn again at the zoomed size (card-zoom.ts)', () => {
  const t = text('src/ui/cards/card-zoom.ts');
  assert.match(t, /dataset\.cardZoom = 'up'/);
});

test('no other rule pins a raster scale with !important (it would beat the zoom rule)', () => {
  for (const f of files) {
    if (f.endsWith('.css') || /cssText|style\./.test(text(f))) {
      for (const [i, line] of text(f).split('\n').entries()) {
        if (/will-change:\s*(transform|opacity|[a-z, -]*transform[a-z, -]*)\s*!important/.test(line)) assert.fail(`${f}:${i + 1} pins will-change with !important`);
      }
    }
  }
});

test('the card-zoom class names the zoom reads are the ones every card wears (the rule has no card type to forget)', () => {
  const t = text('src/ui/cards/CardLayer.tsx');
  assert.match(t, /\.dk-card\[data-card\]:not\(\[data-phase="out"\]\)/, 'a zoom lifts the live .dk-card elements');
  assert.match(t, /\.dk-pos\[data-slot=/);
});
