// W2 (UI production audit, 2 Dec): one answer to "what screen is this". layoutClassOf(w, h) names it (phone, phone-side, tablet-tall, wide), `data-layout` on the root carries it, and the readers that
// used to run a media query each (the surface mode, the device class, the thumb dock, the top bar's fit, the card planner) read it. This file pins the general rule: every width and height has exactly one
// class, the readers cannot disagree with it, the planner's numbers did not move, and no stylesheet or script names a kind of screen with a raw size query again (the ratchet).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { layoutClassOf, layoutOf, isSideways, isStackMQ, isTabletUp, LAYOUT_CLASSES, SHORT_H, type LayoutClass } from '../src/ui/layout/rules2d.ts';
import { publishLayout, layoutNow, isSheetLayout, onLayoutChange } from '../src/ui/layout/layout-class.ts';
import { deviceClass, deviceOfLayout, isPhone } from '../src/ui/layout/device.ts';
import { surfaceModeOf, surfaceModeNow, sheetMode } from '../src/ui/surface/mode.ts';
import { isThumb } from '../src/ui/shell/thumb.ts';
import { layoutClass, usesBottomBar, zoomPillUp } from '../src/ui/shell/room.ts';
import { mediaOk } from './tap-size-helpers.ts';
import { parseCss, stylesheets } from './css-parse.ts';
import { cssRawQueries, tsRawQueries, rawMediaCounts, overBaseline, BASELINE } from '../scripts/raw-media.mjs';

// ── the table of real screens (CSS px, the window the page sees) ────────────
const SCREENS: [string, number, number, LayoutClass][] = [
  ['iPhone SE', 375, 667, 'phone'],
  ['iPhone 15', 393, 852, 'phone'],
  ['iPhone 15 Pro Max', 430, 932, 'phone'],
  ['iPhone SE sideways', 667, 375, 'phone-side'],
  ['iPhone 15 sideways', 852, 393, 'phone-side'],
  ['iPhone 15 Pro Max sideways', 932, 430, 'phone-side'],
  ['iPad mini upright', 744, 1133, 'tablet-tall'],
  ['iPad mini sideways', 1133, 744, 'wide'],
  ['iPad Air upright', 820, 1180, 'tablet-tall'],
  ['iPad Air sideways', 1180, 820, 'wide'],
  ['iPad Pro 13 upright', 1032, 1376, 'tablet-tall'],
  ['iPad Pro 13 sideways', 1376, 1032, 'wide'],
  ['iPad Pro 13 half Split View, upright', 507, 1376, 'phone'],
  ['iPad Air half Split View, sideways', 590, 820, 'phone'],
  ['MacBook 13', 1280, 800, 'wide'],
  ['MacBook 16', 1728, 1117, 'wide'],
  ['a 27-inch display', 2560, 1440, 'wide'],
];

test('the table of real screens: each gives one layout', () => {
  for (const [name, w, h, want] of SCREENS) assert.equal(layoutClassOf(w, h), want, `${name} ${w}x${h}`);
});

// ── the old queries, as a frozen oracle ─────────────────────────────────────
const portrait = (w: number, h: number) => h >= w;
const OLD = {
  /** util.js STACK_MQ, which main.js thumbMQ and surface/mode.ts SHEET_MQ also copied (the last without its first clause). */
  stack: (w: number, h: number) => w <= 767 || (w <= 1100 && portrait(w, h)),
  sheetMq: (w: number, h: number) => w <= 1100 && portrait(w, h),
  /** bar-fit.ts PHONE_MQ. */
  phoneMq: (w: number, h: number) => w <= 767 || (w <= 1023 && h <= 500 && !portrait(w, h)) || (w <= 1100 && portrait(w, h)),
  sideways: (w: number, h: number) => w <= 1023 && h <= 500 && !portrait(w, h),
  tablet: (w: number, h: number) => w >= 700 && w <= 1100 && portrait(w, h),
  /** rules2d.ts layoutOf before W2. */
  layoutOf: (w: number, h: number) => {
    const shortSide = !portrait(w, h) && h <= 500;
    if ((w <= 767 || (w <= 1100 && portrait(w, h))) && !shortSide) return (w >= 700 && w <= 1100 && portrait(w, h)) ? 'tab' : 'stack';
    return h <= SHORT_H ? 'short' : 'wide';
  },
};
const GRID: [number, number][] = [];
for (let w = 200; w <= 2800; w += 7) for (let h = 200; h <= 2800; h += 11) GRID.push([w, h]);
for (const [, w, h] of SCREENS) GRID.push([w, h]);
// the edges themselves
for (const w of [699, 700, 767, 768, 1023, 1024, 1100, 1101]) for (const h of [499, 500, 501, 767, 768, 860, 861, w - 1, w, w + 1]) GRID.push([w, h]);

test('every width and height is in exactly one class (the four cells tile the plane)', () => {
  for (const [w, h] of GRID) {
    const c = layoutClassOf(w, h);
    assert.ok((LAYOUT_CLASSES as readonly string[]).includes(c), `${w}x${h} -> ${c}`);
    const inCell = [isSideways(w, h), !isSideways(w, h) && isTabletUp(w, h), !isSideways(w, h) && !isTabletUp(w, h) && isStackMQ(w, h), !isSideways(w, h) && !isTabletUp(w, h) && !isStackMQ(w, h)];
    assert.equal(inCell.filter(Boolean).length, 1, `${w}x${h}`);
  }
});

test('the card planner\'s numbers did not move: layoutOf is what it was at every width and height', () => {
  for (const [w, h] of GRID) assert.equal(layoutOf(w, h), OLD.layoutOf(w, h), `${w}x${h}`);
});

/** The one region where the old queries disagreed with each other and now agree: a narrow window held sideways with room to spare (landscape, up to 767 wide, over 500 tall, as a Mac window dragged
 *  narrow). The stylesheets and the cards called it a phone; the sheet rule and the thumb dock called it a laptop, so it had phone cards on a laptop's bars. It is a phone now, everywhere. */
const narrowLandscape = (w: number, h: number) => w <= 767 && !portrait(w, h) && h > 500;

test('the readers agree with the class, and with what each asked before, outside the one region the old rules disagreed about', () => {
  for (const [w, h] of GRID) {
    const c = layoutClassOf(w, h), at = `${w}x${h} (${c})`;
    // the sheet rule and the thumb dock
    const sheet = c === 'phone' || c === 'tablet-tall';
    assert.equal(isSheetLayout(c), sheet, at);
    assert.equal(surfaceModeOf(w, h), sheet ? 'sheet' : 'float', at);
    if (!narrowLandscape(w, h)) assert.equal(sheet, OLD.sheetMq(w, h), `${at}: the old sheet query`);
    // the device class
    const d = deviceClass(w, h);
    assert.equal(d, deviceOfLayout(c), at);
    assert.equal(d === 'phone-landscape', c === 'phone-side', at);
    assert.equal(isPhone(d), c === 'phone' || c === 'phone-side', at);
    assert.equal(d === 'tablet-portrait', OLD.tablet(w, h), `${at}: the old tablet query`);
    // the top bar's bottom-bar rule and the figure's room (room.ts) follow the dock
    assert.equal(usesBottomBar(d), c !== 'wide', at);
    assert.equal(zoomPillUp(c), c === 'wide' || c === 'phone-side', `${at}: the zoom pill is up exactly where the dock is not`);
    assert.equal(layoutClass(sheet), sheet ? 'phone-portrait' : 'desktop', at);
    // the bar's old PHONE_MQ is "not wide" (a narrow landscape window was a phone to it too)
    assert.equal(c !== 'wide', OLD.phoneMq(w, h), `${at}: the old phone query`);
    // sideways is the old sideways query, from every width up to 1023
    assert.equal(c === 'phone-side', OLD.sideways(w, h), `${at}: the old sideways query`);
  }
});

// ── the root's data-layout, and the readers that read it ────────────────────
function fakeRoot() {
  const attrs = new Map<string, string>();
  return { getAttribute: (k: string) => attrs.get(k) ?? null, setAttribute: (k: string, v: string) => { attrs.set(k, v); } } as unknown as Element;
}

test('publishLayout sets data-layout once per change and tells the listeners; every reader then answers from it', () => {
  const root = fakeRoot();
  const g = globalThis as unknown as { document?: unknown };
  const had = g.document;
  g.document = { documentElement: root };
  try {
    let calls = 0;
    const off = onLayoutChange(() => { calls++; });
    for (const [name, w, h, want] of SCREENS) {
      publishLayout(w, h, root);
      assert.equal(root.getAttribute('data-layout'), want, name);
      assert.equal(layoutNow(), want, name);
      assert.equal(surfaceModeNow(), isSheetLayout(want) ? 'sheet' : 'float', name);
      assert.equal(sheetMode(), isSheetLayout(want), name);
      assert.equal(isThumb(), isSheetLayout(want), name);
    }
    publishLayout(390, 844, root);
    const before = calls;
    publishLayout(1280, 800, root); publishLayout(1281, 801, root);   // (a resize inside the same class tells nobody)
    assert.equal(calls - before, 1, 'one change (to wide), the second resize is the same class');
    assert.equal(publishLayout(0, 0, root), false, 'a window with no size publishes nothing');
    off();
  } finally { g.document = had; }
});

// ── the vocabulary, and no raw size query ───────────────────────────────────
function files(dir: URL, ext: RegExp, out: string[] = []): string[] {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (d.isDirectory()) { if (d.name !== 'engine' && d.name !== 'node_modules') files(new URL(`${d.name}/`, dir), ext, out); }
    else if (ext.test(d.name)) out.push(new URL(d.name, dir).pathname);
  }
  return out;
}

test('data-layout has one vocabulary: the four names, and the planner\'s old words (stack, tab, short) never appear as its value', () => {
  const bad: string[] = [];
  for (const f of files(new URL('../src/', import.meta.url), /\.(css|ts|tsx)$/)) {
    const t = readFileSync(f, 'utf8');
    for (const m of t.matchAll(/data-layout(?:~|\||\^|\$|\*)?=\s*["']?([\w-]+)/g)) if (!(LAYOUT_CLASSES as readonly string[]).includes(m[1]!)) bad.push(`${f.split('/src/')[1]}: data-layout="${m[1]}"`);
  }
  assert.deepEqual(bad, []);
});

test('the readers have no media query of their own: the sheet rule, the thumb dock and the bar fit ask the class', () => {
  for (const f of ['ui/surface/mode.ts', 'ui/shell/thumb.ts', 'ui/shell/use-bar-fit.ts', 'ui/layout/device.ts', 'ui/shell/room.ts']) {
    assert.deepEqual(tsRawQueries(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')), [], f);
  }
  for (const gone of ['SHEET_MQ', 'THUMB_MQ', 'PHONE_MQ']) {
    for (const f of files(new URL('../src/', import.meta.url), /\.(ts|tsx)$/)) assert.ok(!readFileSync(f, 'utf8').includes(`const ${gone}`), `${f} still defines ${gone}`);
  }
});

test('the raw-query reader finds a size query and leaves pointer, hover, colour and motion alone', () => {
  assert.deepEqual(cssRawQueries('@media (max-width: 767px), (max-width: 1100px) and (orientation: portrait) { a { b: c } }'), ['(max-width: 767px), (max-width: 1100px) and (orientation: portrait)']);
  assert.deepEqual(cssRawQueries('@media (pointer: coarse) { a { b: c } }\n@media (prefers-reduced-motion: reduce) { a { b: c } }\n/* @media (max-width: 1px) { } */'), []);
  assert.deepEqual(cssRawQueries('@media (min-height: 601px) { a { b: c } }'), ['(min-height: 601px)']);
  assert.deepEqual(tsRawQueries("matchMedia('(max-width: 480px)').matches; matchMedia('(pointer: fine)')"), ['(max-width: 480px)']);
});

test('ratchet: no file gains a raw width, height or orientation media query, and no new file has one (tests/raw-media-baseline.json is frozen: only down)', () => {
  const counts = rawMediaCounts(new URL('../', import.meta.url).pathname) as Record<string, number>;
  const baseline = JSON.parse(readFileSync(new URL(`../${BASELINE}`, import.meta.url), 'utf8')) as Record<string, number>;
  assert.deepEqual(overBaseline(counts, baseline), [], 'name the screen with :where(:root[data-layout="..."]) instead (src/ui/layout/layout-class.ts), or lower the baseline with node scripts/raw-media.mjs --update when a query is removed');
  // a baseline that lists more than there is would let a query come back unseen
  const slack = Object.entries(baseline).filter(([k, n]) => !k.startsWith('_') && n > (counts[k] ?? 0)).map(([k, n]) => `${k}: baseline ${n}, now ${counts[k] ?? 0}`);
  assert.deepEqual(slack, [], 'run node scripts/raw-media.mjs --update to take the baseline down to what is left');
});

// ── the stylesheets: the old queries that named a kind of screen are selectors now ──────────────────────
/** The media queries that used to name a screen class in the stylesheets, and the classes each one is now. (`:where(:root[data-layout=...])`, zero specificity: the cascade is what the query gave.) */
const LEGACY: Record<string, LayoutClass[]> = {
  '(max-width: 767px), (max-width: 1100px) and (orientation: portrait)': ['phone', 'tablet-tall'],
  '(max-width: 767px) and (min-height: 501px), (max-width: 1100px) and (orientation: portrait)': ['phone', 'tablet-tall'],
  '(max-width: 1100px) and (orientation: portrait)': ['phone', 'tablet-tall'],
  '(max-width: 767px), (max-width: 1023px) and (max-height: 500px) and (orientation: landscape), (max-width: 1100px) and (orientation: portrait)': ['phone', 'phone-side', 'tablet-tall'],
  '(max-width: 1023px) and (max-height: 500px) and (orientation: landscape)': ['phone-side'],
  '(orientation: landscape) and (max-height: 500px)': ['phone-side'],
  '(min-width: 700px) and (max-width: 1100px) and (orientation: portrait)': ['tablet-tall'],
  '(min-width: 768px) and (orientation: landscape), (min-width: 1101px)': ['wide', 'phone-side'],
  'not all and (max-width: 1100px) and (orientation: portrait)': ['wide', 'phone-side'],
};

test('each old screen query and the classes that replace it agree at every size, but where the old queries disagreed with the rest of the app', () => {
  for (const [q, classes] of Object.entries(LEGACY)) {
    for (const [w, h] of GRID) {
      const was = mediaOk(`@media ${q}`, { id: 'mouse', w, h, coarse: false }), now = classes.includes(layoutClassOf(w, h));
      if (was === now) continue;
      // the three places the old queries disagreed with each other (and with the cards, which asked rules2d): a phone's own width up to 767 held sideways (the stack query took it as a stack),
      // a narrow window held sideways with room (the sheet query did not take it as a phone), a window under 501 tall that is wider than a phone (the short-landscape query took it as a phone on its side)
      const c = layoutClassOf(w, h);
      const known = (c === 'phone-side' && w <= 767) || narrowLandscape(w, h) || (c === 'wide' && !portrait(w, h) && h <= 500);
      assert.ok(known, `${q} at ${w}x${h}: it was ${was}, the classes ${classes.join(', ')} say ${now} (${c})`);
    }
  }
});

test('no stylesheet still asks a media query that names a screen class (the old queries are selectors now), and a selector on the class has no specificity of its own', () => {
  const left: string[] = [];
  for (const [f, css] of stylesheets()) for (const q of cssRawQueries(css)) if (LEGACY[q]) left.push(`${f}: @media ${q}`);
  // (the lens grid's one phone query in app-02-controls.css is W1's to delete: the chip and row work replaces that grid)
  assert.deepEqual(left, ['ui/styles/app-02-controls.css: @media (max-width: 767px), (max-width: 1100px) and (orientation: portrait)']);
  const loud: string[] = [];
  for (const [f, css] of stylesheets()) for (const r of parseCss(f, css)) {
    for (const sel of r.sel.split(',')) if (/:root\[data-layout/.test(sel) && !/:where\(/.test(sel)) loud.push(`${f}: ${sel.trim()}`);
  }
  assert.deepEqual(loud, []);
});
