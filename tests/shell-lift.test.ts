// The always-on chrome is the original markup under the original stylesheets (owner, 19 Nov: "the shell is definitely still not good… doesn't look like the 2D version").
// One test per item of his side-by-side list: each checks the markup the original stylesheet is keyed on, the copied stylesheet's numbers and the numbers the shell computes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { DEFAULTS } from '../src/state/settings.ts';
import { layoutVars, layoutClass, footHeight, freeRoom, topBarH } from '../src/ui/shell/room.ts';
import { M } from '../src/ui/shell/metrics.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = (f: string) => readFileSync(join(root, f), 'utf8');
const baseCss = readdirSync(join(root, 'src/ui/styles')).filter((f) => f.endsWith('.css')).map((f) => src(`src/ui/styles/${f}`)).join('\n');

test('0. The original stylesheets are imported once, right after global.css, and the shell lays them over the canvas with one small overlay', () => {
  const main = src('src/main.tsx');
  assert.ok(main.indexOf("./ui/styles/index.css") < main.indexOf("./ui/shell/global.css"), "index.css first: its first sheet names the cascade layers");
  assert.equal(main.split("styles/index.css").length, 2);
  assert.match(src('src/ui/shell/Shell.tsx'), /import '\.\/chrome-3d\.css'/);
  const shellCss = src('src/ui/shell/shell.css');
  for (const dead of ['.sh-id', '.sh-figpill', '.sh-acts', '.sh-dock', '.sh-zoom', '.sh-play', '.sh-thumb', '.sh-views', '.sh-credit', '.sh-fps', '.sh-legend']) assert.ok(!shellCss.includes(dead + ' ') && !shellCss.includes(dead + '{'), `${dead} is still restyled by hand`);
  assert.ok(src('src/ui/shell/chrome-3d.css').split('\n').length < 60, 'the overlay stays small: the original stylesheet does the work');
});

test('1. the first screen follows the device (System), as the original page opens with no saved look', () => {
  assert.equal(DEFAULTS.look, 'system');
  assert.ok(/\[data-theme="dark"\]/.test(baseCss), 'the tokens are keyed on data-theme, which the boot sets for System too');
});

test('2. the view pill floats above the dock, centred (the original .nb-views: bottom calc(100% + 8px), padding 6, radius 21)', () => {
  const dock = src('src/ui/shell/Dock.tsx');
  assert.ok(dock.indexOf('className="nb-views"') > dock.indexOf('className="vdock'), 'the pill is inside the dock');
  assert.match(baseCss, /\.nb-views\s*\{[^}]*bottom:\s*calc\(100% \+ 8px\)/);
  assert.match(baseCss, /\.nb-views\s*\{[^}]*padding:\s*6px/);
  assert.match(baseCss, /\.nb-views\s*\{[^}]*border-radius:\s*21px/);
  assert.equal(M.viewGapAbove, 8); assert.equal(M.viewPad, 6); assert.equal(M.viewRadius, 21);
});

test('3. the play bar is centred at the foot with HVPG and PPG inside the same card (the original .vdock: min(100% - 24px, 640px) wide, readouts 274 px)', () => {
  const dock = src('src/ui/shell/Dock.tsx');
  assert.ok(dock.indexOf('<Timeline') < dock.indexOf('<Readouts'), 'the timeline row, then the readouts, in one .vdock');
  assert.match(baseCss, /\.vdock:not\(\.mini\) \{ width: min\(calc\(100% - 2 \* var\(--gap\)\), 640px\)/);
  assert.match(baseCss, /\.vdock:not\(\.mini\) \.readouts \{ width: 274px; \}/);
  assert.equal(M.dockMaxW, 640); assert.equal(M.readoutsW, 274);
  const play = src('src/ui/shell/PlayBar.tsx');
  assert.ok(play.includes('cuts.HVPG_CUTS') && play.includes('cuts.PPG_CUTS'), 'the tiles take the cut-offs from the engine\'s one table');
});

test('4. the top bar is the original one: app icon and patient menu, Blood and the lens with its key, Treat / Tests / History in one group, the gear and Search', () => {
  const tb = src('src/ui/shell/TopBar.tsx');
  const at = (s: string) => tb.indexOf(s);
  for (const c of ['topbar float-ui stage-blocker', 'float-pill tb-id', 'brand-mark', 'menu-btn', 'stage-bar top', 'sb-left', 'sb-right has-face', 'lens-btn', 'id="btnLayers"', 'top-right float-pill stage-blocker', 'tb-act', 'tb-sep', 'pal-btn'])
    assert.ok(tb.includes(c), `TopBar.tsx has no ${c}`);
  assert.ok(at('float-pill tb-id') < at('stage-bar top') && at('stage-bar top') < at('top-right float-pill'), 'the original order: patient, figure controls, actions');
  assert.ok(at("c.id === 'settings' ? <><span className=\"tb-sep\"") > 0, 'a divider before the gear and Search (the table puts the gear before Search)');
  assert.ok(tb.includes('LensKey'), 'the colour key sits in the lens button');
  assert.match(baseCss, /\.topbar\s*\{[^}]*padding:[^;]*10px/);
});

test('5. the zoom group has Zoom in, Fit and Zoom out (and Rotate for the Circuit), above the dock on the right', () => {
  const z = src('src/ui/shell/ZoomGroup.tsx');
  for (const id of ['zoomIn', 'zoomFit', 'zoomOut', 'rotateCircuit']) assert.ok(z.includes(`id="${id}"`), id);
  assert.ok(z.indexOf('id="zoomIn"') < z.indexOf('id="zoomOut"'), 'plus, then minus, then Fit (the original index.html)');
  assert.match(baseCss, /bottom: calc\(var\(--bot-occ, 120px\) \+ 8px\)/, 'the zoom pill rides on --bot-occ');
});

// (The credit's size is the ladder's caption role since R5, docs/approved/type.md, where the original wrote --fs-12.)
test('6. the © credit and the frame-rate readout are the original elements (.stage-credit placed 12 px in; .fps-counter 8 px in)', () => {
  assert.ok(src('src/ui/shell/Credit.tsx').includes('className="stage-credit"'));
  assert.ok(src('src/ui/shell/Diagnostics.tsx').includes('className="fps-counter"'));
  assert.match(baseCss, /\.stage-credit \{[^\n]*font-size: var\(--t-cap\)[^\n]*line-height: 1\.4/);
  assert.match(baseCss, /\.fps-counter \{ position: fixed; left: max\(8px, var\(--safe-l\)\); bottom: max\(8px/);
  assert.equal(M.creditInset, 12); assert.equal(M.fpsInset, 8);
});

test('the numbers main.js publishes on .app (--top-safe, --vdock-h, --bot-occ…) are computed from the same sums, and the figure keeps clear of them', () => {
  const vp = { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const v = layoutVars(vp, layoutClass(false));
  // dock 60 + 8 + view pill (6 + 30 + 6) = 110; with the 12 px under the dock: 122
  assert.equal(v['--vdock-h'], '110px');
  assert.equal(v['--bot-occ'], '122px');
  assert.equal(v['--top-safe'], '56px', 'the laptop\'s top bar: 10 px of padding and a 46 px pill, as the original measures it (never the 64 px CSS fallback)');
  assert.equal(layoutVars({ ...vp, safe: { ...vp.safe, top: 47 } }, 'desktop')['--top-safe'], '103px');
  assert.equal(layoutVars({ w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, 'phone-portrait')['--top-safe'], '97px', 'a phone: 8 + 42');
  assert.equal(layoutVars({ w: 844, h: 390, safe: { top: 0, right: 47, bottom: 21, left: 47 } }, 'phone-landscape')['--top-safe'], '48px', 'a phone held sideways: 6 + 42');
  const room = freeRoom(vp, layoutClass(false));
  assert.equal(room.y, 56);
  assert.equal(room.y + room.h, 800 - (footHeight('desktop') + M.zoomAboveDock));
  assert.ok(footHeight(layoutClass(true)) > footHeight(layoutClass(false)), 'the thumb layout keeps its tab row too');
});

test('the Tests card stands the panels\' 12 px under the top bar (4 Dec UI review L-10; it stood 4 px under, as the original\'s did), from the bar\'s real height, not a fixed 64', async () => {
  const { testsPlace } = await import('../src/ui/tests/place.ts');
  const { deviceClass } = await import('../src/ui/layout/device.ts');
  const vp = { w: 1024, h: 768, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  assert.equal(testsPlace(vp, deviceClass(vp.w, vp.h)).rect.y, 56 + 12);
  const ph = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } };
  assert.equal(topBarH(ph, 'phone-portrait'), 50);
  assert.equal(topBarH(vp, 'desktop'), 56);
  assert.equal(topBarH({ w: 844, h: 390, safe: ph.safe }, 'phone-landscape'), 48);
});

test('a phone\'s Tests sheet rests one sheet gap above the dock (--thumb-occ), with no room kept for the view pill that goes with the card, and the dock\'s open tab is pressed', async () => {
  const { testsPlace } = await import('../src/ui/tests/place.ts');
  const { dockHeight, dockInset } = await import('../src/ui/shell/room.ts');
  const { readFileSync } = await import('node:fs');
  const vp = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } };
  const pl = testsPlace(vp, 'phone-portrait');
  assert.equal(pl.kind, 'sheet');
  assert.equal(vp.h - (pl.rect.y + pl.rect.h), vp.safe.bottom + dockInset('phone-portrait') + dockHeight('phone-portrait') + M.sheetGap, 'its foot is the dock\'s top plus the one sheet gap');
  const bar = readFileSync(new URL('../src/ui/shell/ThumbBar.tsx', import.meta.url), 'utf8');
  assert.match(bar, /aria-pressed=\{c\.id === 'tests' \? testsOpen : c\.id === 'treat' \? treatOpen : undefined\}/);
});

test('an upright iPad\'s Tests sheet is the 70 % column in the middle, as the original\'s (left: 15%; right: 15%), so the tab row shows the short names instead of a cut "Endosc…"', async () => {
  const { testsPlace } = await import('../src/ui/tests/place.ts');
  const { fitTabs } = await import('../src/ui/surface/tab-fit.ts');
  const vp = { w: 820, h: 1180, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const pl = testsPlace(vp, 'tablet-portrait');
  assert.equal(pl.rect.x, 123); assert.equal(pl.rect.w, 574, 'the dock\'s own width: 123 to 697 in the original at 820 wide');
  assert.equal(fitTabs(pl.rect.w, 8, 'Pressure').compact, true, 'a 574 px card is under 780: short names');
  const ph = testsPlace({ w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, 'phone-portrait');
  assert.equal(ph.rect.x, 8); assert.equal(ph.rect.w, 374, 'a phone keeps its 8 px margins');
});

test('a phone on its side: the Tests card stands left of the toolbar rail and runs from the top bar to 6 px above the bottom (402 to 782, 50..384 at 844 x 390 measured)', async () => {
  const { testsPlace, RAIL_W } = await import('../src/ui/tests/place.ts');
  const vp = { w: 844, h: 390, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
  const pl = testsPlace(vp, 'phone-landscape');
  assert.equal(RAIL_W, 54);
  assert.ok(Math.abs(pl.rect.x + pl.rect.w - (844 - 8 - 54)) < 1e-9, 'it ends 8 px left of the 54 px rail, so the rail\'s Tests, History, Settings and Search stay reachable');
  assert.ok(Math.abs(pl.rect.w - 379.8) < 1e-9);
  assert.equal(pl.rect.y, 50, 'the top bar (48) + 2');
  assert.equal(pl.rect.y + pl.rect.h, 390 - 6, 'down to 6 px above the bottom edge');
  assert.equal(testsPlace(vp, 'phone-landscape', { contentH: 100 }).rect.h, pl.rect.h, 'it does not shrink to its content: the original\'s card spans top to bottom');
});
