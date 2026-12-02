import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { snapPx } from '../src/ui/snap-px.ts';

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

test('every card, its plate, its carrier and all inside are never pinned at a raster scale, over an inline will-change too', () => {
  const css = text('src/ui/css3d-over-2d.css');
  const m = css.match(/\n:is\(([^)]*)\) \{ will-change: auto !important; \}/);
  assert.ok(m, 'the one rule is there, !important (the chart words carry their will-change inline)');
  const sel = m![1]!.split(',').map((s) => s.trim());
  for (const need of ['.dk-pos', '.dk-plate', '.dk-card', '.dk-card *']) assert.ok(sel.includes(need), `${need} is covered`);
});

test('a place written for a layer of its own is whole device pixels (snap-px.ts), the card carrier and the chart words included', () => {
  assert.equal(snapPx(412.37, 2), 412.5);
  assert.equal(snapPx(412.2, 2), 412);
  assert.equal(snapPx(88.3, 1), 88);
  assert.equal(snapPx(-5.26, 3), -5.333333333333333);
  assert.equal(snapPx(10.4, 0), 10, 'an unknown ratio is 1');
  assert.equal(snapPx(10.4, NaN), 10);
  for (const [f, needle] of [['src/ui/cards/CardFrame.tsx', /className="dk-pos"[^\n]*translate3d\(\$\{snapPx\(rect\.x\)\}px/], ['src/ui/charts/text-layer.ts', /translate3d\(\$\{snapPx\(w\.x\)\}px,\$\{snapPx\(w\.y/]] as const) {
    assert.match(text(f), needle, `${f} snaps its place`);
  }
  for (const f of ['src/ui/cards/CardFrame.tsx', 'src/ui/charts/text-layer.ts']) assert.doesNotMatch(text(f), /translate3d\(\$\{rect\.x\}|Math\.round\(w\.x \* 100\)/, f);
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

// ── the landed zoom is one 2D transform on a 2D carrier (Safari: a layer of its own keeps the picture it first drew, and the individual `scale` property and a 3D carrier left the landed card soft) ──
import { createClock } from '../src/clock/frame.ts';
import { createCardZoom, SCALE_VAR } from '../src/ui/cards/card-zoom.ts';
import { scaleOf } from '../src/ui/charts/fit.ts';

const sty = (init: Record<string, string> = {}) => {
  const v: Record<string, string> = { ...init };
  return { v, setProperty: (n: string, x: string) => { v[n] = x; }, removeProperty: (n: string) => { const o = v[n] ?? ''; delete v[n]; return o; }, getPropertyValue: (n: string) => v[n] ?? '' };
};
const card = (rect: { left: number; top: number; width: number; height: number }, pos: ReturnType<typeof sty>) => {
  const style = sty(), e = { style, getBoundingClientRect: () => rect, contains: (n: unknown) => n === e, closest: (sel: string) => (sel === '.dk-pos' ? { style: pos, getBoundingClientRect: () => rect } : null) };
  return e;
};
const world = () => {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  return { zoom: createCardZoom(clock), tick: (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); } };
};

test('once the glide in lands: one transform (translate then scale), the carrier 2D, --zoom-s says the growth; the glide home and the end undo all of it', async () => {
  const { zoom, tick } = world();
  const pos = sty({ transform: 'translate3d(40px, 60px, 0px)' }), ride = sty({ transform: 'translate3d(40px, 380px, 0px)' });
  const a = card({ left: 40, top: 60, width: 405, height: 300 }, pos), b = card({ left: 40, top: 380, width: 405, height: 300 }, ride);
  const mark = { dataset: {} as Record<string, string | undefined> };
  assert.equal(zoom.open({ focus: [a], others: [[b]], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short', mark }), true);
  tick(100);
  assert.ok(a.style.v.scale && !a.style.v.transform, 'while it glides: the properties');
  assert.equal(pos.v.transform, 'translate3d(40px, 60px, 0px)', 'the carrier is untouched while it glides');
  for (let i = 0; i < 12; i++) tick(50);
  assert.equal(mark.dataset.cardZoom, 'up');
  for (const [e, p, x, y] of [[a, pos, 40, 60], [b, ride, 40, 380]] as const) {
    assert.match(e.style.v.transform ?? '', /^translate\(-?[\d.]+px, -?[\d.]+px\) scale\(2\.2000\)$/, 'one transform');
    assert.equal(e.style.v.scale, undefined); assert.equal(e.style.v.translate, undefined);
    assert.equal(e.style.v[SCALE_VAR], '2.2000');
    assert.equal(p.v.transform, `translate(${x}px, ${y}px)`, 'the carrier is a plain 2D translate');
  }
  const body = {}, doc = { body }, inside = { ownerDocument: doc, parentElement: { ownerDocument: doc, parentElement: body, style: a.style } };
  assert.equal(scaleOf(inside as never), 2.2, 'a chart inside the landed card still divides the growth out of its rect (it is --zoom-s now, not scale)');
  const back = zoom.close();
  assert.equal(a.style.v.transform, undefined, 'the transform is taken back before the glide home');
  assert.ok(a.style.v.scale && a.style.v.translate, 'and the properties glide it home');
  assert.equal(pos.v.transform, 'translate3d(40px, 60px, 0px)', 'the carrier is as React wrote it');
  for (let i = 0; i < 12; i++) tick(50);
  await back;
  for (const e of [a, b]) assert.deepEqual(Object.keys(e.style.v), [], 'nothing left on a card at rest');
});

test('a card the rail holds a transform on keeps the properties, and a carrier React has rewritten is left as it is', () => {
  const { zoom, tick } = world();
  const pos = sty({ transform: 'translate3d(40px, 60px, 0px)' });
  const a = card({ left: 40, top: 60, width: 405, height: 300 }, pos);
  a.style.setProperty('transform', 'translateX(12.00px)');
  zoom.open({ focus: [a], others: [], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short' });
  for (let i = 0; i < 12; i++) tick(50);
  assert.equal(a.style.v.transform, 'translateX(12.00px)', 'the rail\'s transform stays');
  assert.ok(a.style.v.scale, 'the zoom stays on the property');
  zoom.close({ instant: true });
  assert.equal(a.style.v.transform, 'translateX(12.00px)', 'and is never taken');
});
