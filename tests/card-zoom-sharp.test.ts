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
  const css = text('src/ui/base-overrides.css');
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
import { createCardZoom, LAID_ZOOM } from '../src/ui/cards/card-zoom.ts';
import { settleByZoom, unsettle, grown, SETTLE_TOL } from '../src/ui/cards/card-zoom-settle.ts';

type Style = ReturnType<typeof styl>;
const styl = (init: Record<string, string> = {}) => {
  const v: Record<string, string> = { ...init };
  // (a browser keeps its own spelling of a number: "47.750px" is read back "47.75px")
  const spell = (x: string) => x.replace(/-?\d+\.\d+/g, (m) => String(Number(m)));
  return { v, setProperty: (n: string, x: string) => { v[n] = n === 'transform' ? spell(x) : x; }, removeProperty: (n: string) => { const o = v[n] ?? ''; delete v[n]; return o; }, getPropertyValue: (n: string) => v[n] ?? '' };
};
interface Page { carrier: { style: Style; flushes: number; getBoundingClientRect(): { left: number; top: number; width: number; height: number } }; card: { style: Style; getBoundingClientRect(): { left: number; top: number; width: number; height: number }; closest(sel: string): unknown } }
/** A fake browser for one card: the carrier's `translate` moves the card by `tScale(zoom)` glass px a unit, `zoom` makes it that many times larger (unless `ignoresZoom`), and the card's own scale property too. */
const page = (o: { rest: { left: number; top: number; width: number; height: number }; tScale?: (z: number) => number; ignoresZoom?: boolean; sheetScale?: boolean }): Page => {
  const carrier = { style: styl({ transform: `translate3d(${o.rest.left}px, ${o.rest.top}px, 0px)` }), flushes: 0, getBoundingClientRect() { carrier.flushes++; return { left: 0, top: 0, width: 0, height: 0 }; } };
  const card = {
    style: styl(),
    getBoundingClientRect() {
      const z = o.ignoresZoom ? 1 : parseFloat(carrier.style.v.zoom ?? '1') || 1, t = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(carrier.style.v.transform ?? '');
      const ts = (o.tScale ?? ((zz: number) => zz))(z);
      const k = parseFloat(card.style.v.scale ?? '1') || 1;
      return { left: (t ? +t[1]! : 0) * ts, top: (t ? +t[2]! : 0) * ts, width: o.rest.width * z * k, height: o.rest.height * z * k };
    },
    closest: (sel: string) => (sel === '.dk-pos' ? carrier : null),
  };
  return { carrier, card };
};
const REST = { left: 40, top: 60, width: 405, height: 300 }, CUR = { dx: 300, dy: 100, s: 2.2 }, CX = 242.5, CY = 210;

for (const [name, tScale] of [['a browser that scales a translate with the zoom', (z: number) => z], ['one that does not', () => 1]] as const) {
  test(`settleByZoom walks the card to where the scale had it, ${name}; nothing is scaled after`, () => {
    const pg = page({ rest: REST, tScale });
    pg.card.style.setProperty('scale', '2.2000'); pg.card.style.setProperty('translate', '1px 1px');
    const got = settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2);
    assert.ok(got, 'laid out');
    const want = grown(REST, CUR, CX, CY), at = pg.card.getBoundingClientRect();
    assert.ok(Math.abs(at.left - want.left) <= SETTLE_TOL && Math.abs(at.top - want.top) <= SETTLE_TOL, `the card is where the scale had it (${at.left}, ${at.top} for ${want.left}, ${want.top})`);
    assert.ok(Math.abs(at.width - REST.width * 2.2) < 0.01, 'its width is s times the rest width, by layout');
    assert.equal(pg.carrier.style.v.zoom, '2.2000');
    assert.equal(pg.card.style.v.scale, undefined, 'no scale at rest'); assert.equal(pg.card.style.v.translate, undefined);
    assert.match(pg.carrier.style.v.transform ?? '', /^translate\(/, 'a plain flat translate, no 3D');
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

// (LAID_ZOOM is a shelved switch, off until his card 17 date: while it is off the zoom stays a scale all the way and this checks that; a skip here turned the nightly red, 4 Dec)
test('the card zoom lands laid out at its size with no scale (a scale throughout while LAID_ZOOM is off), and glides home as a scale; the end leaves nothing', async () => {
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
  if (LAID_ZOOM) for (const p of [pg, other]) {
    assert.equal(p.carrier.style.v.zoom, '2.2000', 'the carrier is laid out s times larger');
    assert.equal(p.card.style.v.scale, undefined, 'and the card carries no scale');
  } else for (const p of [pg, other]) {
    assert.equal(p.carrier.style.v.zoom, undefined, 'the swap is off: no carrier zoom');
    assert.ok(p.card.style.v.scale, 'the card stays a scale');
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

test('a carrier the ?zoomflat flag wrote flat is laid out too, and put back as it was', () => {
  const pg = page({ rest: REST });
  pg.carrier.style.setProperty('transform', `translate(${REST.left}px, ${REST.top}px)`);
  const got = settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2);
  assert.ok(got, 'laid out');
  const want = grown(REST, CUR, CX, CY), at = pg.card.getBoundingClientRect();
  assert.ok(Math.abs(at.left - want.left) <= SETTLE_TOL && Math.abs(at.top - want.top) <= SETTLE_TOL);
  unsettle(got!);
  assert.equal(pg.carrier.style.v.transform, `translate(${REST.left}px, ${REST.top}px)`);
  assert.equal(pg.carrier.style.v.zoom, undefined);
});

// Layout is unchanged by the swap: a carrier under `zoom: s` lays its card out as it did at rest (same width times s, same wraps), so any code that sizes itself from a rect divides the carrier zoom
// out, wherever it reads one. Every file that divides a rect by `scaleOf` must divide `carrierZoomOf` too.
test('every rect read that divides out a card scale also divides out the landed carrier zoom', () => {
  for (const f of files) {
    if (f === 'src/ui/charts/fit.ts' || !/\.(ts|tsx)$/.test(f)) continue;
    const t = text(f);
    for (const [i, line] of t.split('\n').entries()) {
      if (/getBoundingClientRect\(\)[^;]*\/[^;]*\bscaleOf\(/.test(line) && !/ratings|plot\/scales/.test(f)) assert.match(line, /carrierZoomOf\(/, `${f}:${i + 1}`);
    }
  }
});

// Mohammad, 3 Dec 2026: "why does the card change layout when zoomed?" (site-bar labels wrapped, "Prehepatic" became "Pre- / hepatic"). THE RULE: a landed zoom is the resting card made larger,
// line for line; a card that would wrap differently at the larger size is put back and stays a scale. layoutSig reads the card's boxes as shares of its own box.
import { layoutSig, sameLayout } from '../src/ui/cards/card-zoom-settle.ts';
const withKids = (get: () => { w: number; kids: { l: number; t: number; w: number; h: number; lines: number }[] }) => ({
  getBoundingClientRect: () => ({ left: 0, top: 0, width: get().w, height: 300 * get().w / 405 }),
  querySelectorAll: () => get().kids.map((k) => ({ getBoundingClientRect: () => ({ left: k.l, top: k.t, width: k.w, height: k.h }), getClientRects: () => ({ length: k.lines }) })),
});
const kidsAt = (z: number, lines: number) => ({ w: 405 * z, kids: [{ l: 20 * z, t: 30 * z, w: 100 * z, h: 14 * z * lines, lines }] });

test('layoutSig: the same card at twice the size is the same layout; a label that wraps is not', () => {
  const rest = layoutSig(withKids(() => kidsAt(1, 1)))!;
  assert.ok(sameLayout(rest, layoutSig(withKids(() => kidsAt(2.2, 1)))!), 'proportional');
  assert.ok(!sameLayout(rest, layoutSig(withKids(() => kidsAt(2.2, 2)))!), 'two lines for one');
  assert.ok(!sameLayout(rest, [...rest, 0, 0, 0, 0, 1]), 'a box that was not there');
  assert.equal(layoutSig({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 5, height: 5 }) }), null, 'a stand-in with no children has none');
});

test('settleByZoom puts everything back when the zoomed card wraps its words differently, and keeps the layout when it does not', () => {
  for (const [lines, ok] of [[1, true], [2, false]] as const) {
    const pg = page({ rest: REST });
    const zoomNow = () => parseFloat(pg.carrier.style.v.zoom ?? '1') || 1;
    // (the stand-in's children stand in the card's box, `lines` lines each once zoomed)
    const kids = () => { const z = zoomNow(), b = pg.card.getBoundingClientRect(), n = z === 1 ? 1 : lines; return [{ getBoundingClientRect: () => ({ left: b.left + 20 * z, top: b.top + 30 * z, width: 100 * z, height: 14 * z * n }), getClientRects: () => ({ length: n }) }]; };
    const el = Object.assign(pg.card, { querySelectorAll: kids });
    const restSig = layoutSig(el as never);
    const got = settleByZoom([{ els: [el as never], rest: REST, unit: 1, sig: restSig }], CUR, CX, CY, 2);
    assert.equal(!!got, ok, lines === 1 ? 'the same layout settles' : 'a reflow is refused');
    if (!ok) { assert.equal(pg.carrier.style.v.zoom, undefined); assert.match(pg.carrier.style.v.transform ?? '', /^translate3d\(/); }
  }
});

// Mohammad, 3 Dec 2026: "once the zoom is done it glitches out it moves out of view". While the swap is off, a landed card is exactly the glide's last frame: nothing is written after it lands.
test('with the swap off a landed zoom writes nothing after the glide ends: the card stands where the last frame put it', async () => {
  assert.equal(LAID_ZOOM, false, 'the swap stays off until a real WebKit pass shows it seamless');
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const tick = (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); };
  const zoom = createCardZoom(clock);
  const pg = page({ rest: REST });
  const mark = { dataset: {} as Record<string, string | undefined> };
  assert.equal(zoom.open({ focus: [pg.card as never], others: [], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short', mark }), true);
  for (let i = 0; i < 80 && mark.dataset.cardZoom !== 'up'; i++) tick(16);
  assert.equal(mark.dataset.cardZoom, 'up');
  const last = { ...pg.card.style.v }, carrier = { ...pg.carrier.style.v };
  for (let i = 0; i < 10; i++) tick(16);
  assert.deepEqual(pg.card.style.v, last, 'the card is as the last glide frame left it');
  assert.deepEqual(pg.carrier.style.v, carrier, 'the carrier is untouched');
  assert.equal(pg.carrier.style.v.zoom, undefined);
  assert.ok(parseFloat(pg.card.style.v.scale ?? '1') > 1.19, 'still a scale');
});

// Mohammad, 3 Dec 2026: "once the zoom is done it glitches out it moves out of view" (WebKit on his Mac: the card landed about 440 px too high and slid back). The cause: putting the carrier back
// (a card that could not be laid out, or the glide home) wrote its resting place in the same style change that gave the carrier its transition back, so .dk-pos[data-live] eased the place from the
// zoomed one (its `zoom` already gone) to the resting one: the card left its spot and slid home. THE RULE: the carrier takes its resting place with no transition, the browser takes it in
// (a layout read), and only then is the transition given back, on every way a swap is undone: a refused layout, a refused place, the glide home, a slide change.
test('putting a laid-out carrier back never eases its place: the transition comes back only after the resting place is taken in', () => {
  const runs: [string, (pg: Page) => void][] = [
    ['a layout that would reflow', (pg) => {
      const el = Object.assign(pg.card, { querySelectorAll: () => { const z = parseFloat(pg.carrier.style.v.zoom ?? '1') || 1; return [{ getBoundingClientRect: () => ({ left: 0, top: 0, width: 10 * z, height: 10 * z }), getClientRects: () => ({ length: z === 1 ? 1 : 2 }) }]; } });
      assert.equal(settleByZoom([{ els: [el as never], rest: REST, unit: 1, sig: layoutSig(el as never) }], CUR, CX, CY, 2), null);
    }],
    ['the glide home', (pg) => { const got = settleByZoom([{ els: [pg.card as never], rest: REST, unit: 1 }], CUR, CX, CY, 2); assert.ok(got); unsettle(got!); }],
  ];
  for (const [name, run] of runs) {
    const pg = page({ rest: REST });
    pg.carrier.style.setProperty('transition', 'transform .4s');
    const log: string[] = [], set = pg.carrier.style.setProperty, rm = pg.carrier.style.removeProperty, rect = pg.carrier.getBoundingClientRect.bind(pg.carrier);
    pg.carrier.style.setProperty = (n: string, x: string) => { log.push(`${n}=${x}`); set(n, x); };
    pg.carrier.style.removeProperty = (n: string) => { log.push(`-${n}`); return rm(n); };
    pg.carrier.getBoundingClientRect = () => { log.push('read'); return rect(); };
    run(pg);
    const home = log.lastIndexOf(`transform=translate3d(${REST.left}px, ${REST.top}px, 0px)`), unzoom = log.lastIndexOf('-zoom'), back = log.lastIndexOf('transition=transform .4s');
    assert.ok(home >= 0 && unzoom >= 0 && back >= 0, `${name}: put back (${log.join(' ')})`);
    assert.equal(log.slice(log.lastIndexOf('transition=none'), home).filter((x) => x.startsWith('transition=') && x !== 'transition=none').length, 0, `${name}: no transition while the place goes back`);
    const read = log.indexOf('read', Math.max(home, unzoom));
    assert.ok(read > Math.max(home, unzoom) && read < back, `${name}: the resting place is read in before the transition returns (${log.join(' ')})`);
    assert.equal(pg.carrier.style.v.transition, 'transform .4s');
  }
});

test('?laidzoom=1 (open({ laid: true })) lands the zoom laid out at its size while LAID_ZOOM is off, and puts it back with nothing eased', async () => {
  let t = 1000, cb: ((t: number) => void) | null = null;
  const clock = createClock({ raf: (f) => { cb = f; return 1; }, cancel: () => { cb = null; }, now: () => t });
  const tick = (ms: number) => { t += ms; const f = cb; cb = null; f?.(t); };
  const zoom = createCardZoom(clock);
  const pg = page({ rest: REST });
  pg.carrier.style.setProperty('transition', 'transform .4s');
  const mark = { dataset: {} as Record<string, string | undefined> };
  assert.equal(zoom.open({ focus: [pg.card as never], others: [], area: { left: 0, top: 0, width: 1180, height: 746 }, layout: 'short', mark, laid: true }), true);
  for (let i = 0; i < 80 && mark.dataset.cardZoom !== 'up'; i++) tick(16);
  assert.equal(mark.dataset.zoomLaid, 'ok');
  assert.ok(pg.carrier.style.v.zoom, 'laid out'); assert.equal(pg.card.style.v.scale, undefined, 'no scale at rest');
  const back = zoom.close();
  assert.equal(pg.carrier.style.v.zoom, undefined); assert.equal(pg.carrier.style.v.transition, 'transform .4s');
  for (let i = 0; i < 12; i++) tick(50);
  await back;
  assert.equal(pg.card.style.v.scale, undefined);
});
