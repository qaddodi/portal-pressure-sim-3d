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

// ── a landed zoom is laid out at its real size: nothing is scaled at rest, so every browser draws it natively (card-zoom-settle.ts) ──
import { createClock } from '../src/clock/frame.ts';
import { createCardZoom } from '../src/ui/cards/card-zoom.ts';
import { settleByZoom, grown, SETTLE_TOL } from '../src/ui/cards/card-zoom-settle.ts';

type Style = ReturnType<typeof styl>;
const styl = (init: Record<string, string> = {}) => {
  const v: Record<string, string> = { ...init };
  // (a browser keeps its own spelling of a number: "47.750px" is read back "47.75px")
  const spell = (x: string) => x.replace(/-?\d+\.\d+/g, (m) => String(Number(m)));
  return { v, setProperty: (n: string, x: string) => { v[n] = n === 'transform' ? spell(x) : x; }, removeProperty: (n: string) => { const o = v[n] ?? ''; delete v[n]; return o; }, getPropertyValue: (n: string) => v[n] ?? '' };
};
type Rect = { left: number; top: number; width: number; height: number };
interface Page { carrier: { style: Style }; card: { style: Style; getBoundingClientRect(): Rect; closest(sel: string): unknown; querySelectorAll(sel: string): { getBoundingClientRect(): Rect; tagName: string; style: Style; className: string }[] } }
/** A fake browser for one card: the carrier's `translate` moves the card by `tScale(zoom)` glass px a unit, `zoom` makes it that many times larger (unless `ignoresZoom`), and the card's own scale property too. */
const page = (o: { rest: Rect; tScale?: (z: number) => number; ignoresZoom?: boolean; reflow?: boolean }): Page => {
  const carrier = { style: styl({ transform: `translate3d(${o.rest.left}px, ${o.rest.top}px, 0px)` }) };
  const card = {
    style: styl(),
    getBoundingClientRect() {
      // (the scale as the browser draws it: about the origin, then the translate; this is where the cards stand while they glide and when they land)
      const sc = parseFloat(card.style.v.scale ?? ''), zoomed = !!carrier.style.v.zoom && !o.ignoresZoom;
      if (sc > 0 && !zoomed) {
        const og = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(card.style.v['transform-origin'] ?? ''), tr = /(-?[\d.]+)px\s+(-?[\d.]+)px/.exec(card.style.v.translate ?? '');
        const ox = og ? +og[1]! : 0, oy = og ? +og[2]! : 0;
        return { left: o.rest.left + (tr ? +tr[1]! : 0) + ox * (1 - sc), top: o.rest.top + (tr ? +tr[2]! : 0) + oy * (1 - sc), width: o.rest.width * sc, height: o.rest.height * sc };
      }
      const z = o.ignoresZoom ? 1 : parseFloat(carrier.style.v.zoom ?? '1') || 1, t = /translate(?:3d)?\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(carrier.style.v.transform ?? '');
      const ts = (o.tScale ?? ((zz: number) => zz))(z);
      const k = 1;
      return { left: (t ? +t[1]! : 0) * ts, top: (t ? +t[2]! : 0) * ts, width: o.rest.width * z * k, height: o.rest.height * z * k };
    },
    closest: (sel: string) => (sel === '.dk-pos' ? carrier : null),
    // (two parts inside the card, at fixed places in it: a line of words and a chart; under `reflow` the browser lays the words out on fewer lines when zoomed, as Safari did)
    querySelectorAll: () => kids,
  };
  const kidOf = (inner: Rect, tagName: string) => ({
    tagName, className: 'k', style: styl(),
    getBoundingClientRect(): Rect {
      const c = card.getBoundingClientRect(), z = o.ignoresZoom ? 1 : parseFloat(carrier.style.v.zoom ?? '1') || 1, k = parseFloat(card.style.v.scale ?? '1') || 1, f = z * k;
      const short = o.reflow && tagName === 'P' && z > 1 ? 0.8 : 1;
      return { left: c.left + inner.left * f, top: c.top + inner.top * f, width: inner.width * f, height: inner.height * f * short };
    },
  });
  const kids = [kidOf({ left: 30, top: 60, width: 330, height: 100 }, 'H2'), kidOf({ left: 30, top: 170, width: 330, height: 80 }, 'P')];
  return { carrier, card };
};
const REST = { left: 40, top: 60, width: 405, height: 300 }, CUR = { dx: 300, dy: 100, s: 2.2 }, CX = 242.5, CY = 210;
/** The card as the scale draws it at the end of the glide: the properties card-zoom.ts writes. */
const scaled = (pg: Page) => {
  pg.card.style.setProperty('scale', CUR.s.toFixed(4)); pg.card.style.setProperty('translate', `${CUR.dx}px ${CUR.dy}px`);
  pg.card.style.setProperty('transform-origin', `${CX - REST.left}px ${CY - REST.top}px`);
};

for (const [name, tScale] of [['a browser that scales a translate with the zoom', (z: number) => z], ['one that does not', () => 1]] as const) {
  test(`settleByZoom walks the card to where the scale had it, ${name}; nothing is scaled after`, () => {
    const pg = page({ rest: REST, tScale });
    scaled(pg);
    const got = settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2);
    assert.ok(got, 'laid out');
    const want = grown(REST, CUR, CX, CY), at = pg.card.getBoundingClientRect();
    assert.ok(Math.abs(at.left - want.left) <= SETTLE_TOL && Math.abs(at.top - want.top) <= SETTLE_TOL, `the card is where the scale had it (${at.left}, ${at.top} for ${want.left}, ${want.top})`);
    assert.ok(Math.abs(at.width - REST.width * 2.2) < 0.01, 'its width is s times the rest width, by layout');
    assert.equal(pg.carrier.style.v.zoom, '2.2000');
    assert.equal(pg.card.style.v.scale, undefined, 'no scale at rest'); assert.equal(pg.card.style.v.translate, undefined);
    assert.match(pg.carrier.style.v.transform ?? '', /^translate\(/, 'a plain 2D translate, no 3D');
    assert.equal(pg.carrier.style.v.transition, 'none', 'the swap is not eased');
  });
}

test('settleByZoom: a browser that does not lay the zoom out puts everything back and says so', () => {
  const pg = page({ rest: REST, ignoresZoom: true });
  const was = pg.carrier.style.v.transform, wasT = (pg.carrier.style.setProperty('transition', 'transform .4s'), pg.carrier.style.v.transition);
  assert.equal(settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2), null);
  assert.equal(pg.carrier.style.v.zoom, undefined); assert.equal(pg.carrier.style.v.transform, was); assert.equal(pg.carrier.style.v.transition, wasT);
});

test('settleByZoom: a ladder cell (a zoom of its own), a carrier it cannot read, or two cards on one carrier are left a scale', () => {
  const a = page({ rest: REST }), b = page({ rest: REST });
  assert.equal(settleByZoom([{ els: [a.card as never], rest: REST, unit: 1.4 }], CUR, CX, CY), null);
  b.carrier.style.setProperty('transform', 'rotate(3deg)');
  assert.equal(settleByZoom([{ els: [b.card as never], rest: REST, unit: 1 }], CUR, CX, CY), null);
  const c = page({ rest: REST });
  assert.equal(settleByZoom([{ els: [c.card as never], rest: REST, unit: 1 }, { els: [c.card as never], rest: REST, unit: 1 }], CUR, CX, CY), null);
  for (const p of [a, b, c]) assert.equal(p.carrier.style.v.zoom, undefined, 'nothing was changed');
});

test('the card zoom lands laid out at its size with no scale, and glides home as a scale; the end leaves nothing', async () => {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const tick = (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); };
  const zoom = createCardZoom(clock);
  const pg = page({ rest: REST }), other = page({ rest: { left: 40, top: 380, width: 405, height: 300 } });
  const mark = { dataset: {} as Record<string, string | undefined> };
  assert.equal(zoom.open({ focus: [pg.card as never], others: [[other.card as never]], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short', mark }), true);
  tick(100);
  assert.ok(pg.card.style.v.scale, 'a scale while it glides'); assert.equal(pg.carrier.style.v.zoom, undefined);
  for (let i = 0; i < 12; i++) tick(50);
  assert.equal(mark.dataset.cardZoom, 'up');
  for (const p of [pg, other]) {
    assert.equal(p.carrier.style.v.zoom, '2.2000', 'the carrier is laid out s times larger');
    assert.equal(p.card.style.v.scale, undefined, 'and the card carries no scale');
  }
  const back = zoom.close();
  assert.equal(pg.carrier.style.v.zoom, undefined, 'a scale again as it glides home');
  assert.ok(pg.card.style.v.scale);
  for (let i = 0; i < 12; i++) tick(50);
  await back;
  for (const p of [pg, other]) { assert.equal(p.carrier.style.v.zoom, undefined); assert.equal(p.card.style.v.scale, undefined); assert.equal(p.carrier.style.v.transition, undefined); }
  assert.equal(pg.carrier.style.v.transform, `translate3d(${REST.left}px, ${REST.top}px, 0px)`, 'the carrier is as React wrote it');
});

test('a zoom whose layout could not be laid out stays a scale and still works (the old zoom)', async () => {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const tick = (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); };
  const zoom = createCardZoom(clock);
  const pg = page({ rest: REST, ignoresZoom: true });
  zoom.open({ focus: [pg.card as never], others: [], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short' });
  for (let i = 0; i < 14; i++) tick(50);
  assert.equal(pg.carrier.style.v.zoom, undefined); assert.ok(pg.card.style.v.scale, 'the scale is back');
  zoom.close({ instant: true });
  assert.equal(pg.card.style.v.scale, undefined);
});

test('the card measures its own height through the carrier zoom (a rect under it is s times the card)', () => {
  const t = text('src/ui/cards/CardFrame.tsx');
  assert.equal((t.match(/\/ \(scaleOf\(el\) \* carrierZoomOf\(el\)\)/g) ?? []).length, 2, 'both measures divide it out');
});

test('settleByZoom: a zoom that lays the card out differently than the scale (a line fewer, a smaller word) is not used: the card stays an exact scale', () => {
  const pg = page({ rest: REST, reflow: true });
  scaled(pg);
  const warned: string[] = [], was = console.warn;
  console.warn = (m: string) => { warned.push(String(m)); };
  try { assert.equal(settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2), null); } finally { console.warn = was; }
  assert.equal(pg.carrier.style.v.zoom, undefined, 'taken back'); assert.match(pg.carrier.style.v.transform ?? '', /^translate3d/);
  assert.match(warned[0] ?? '', /<p class="k">/, 'and said which part moved, for the console');
});

test('settleByZoom: an exact zoom (every part where the scale had it) is used', () => {
  const pg = page({ rest: REST });
  scaled(pg);
  assert.ok(settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2));
});
