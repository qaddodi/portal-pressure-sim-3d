import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UI } from '../src/ui/strings.generated.ts';
import { VIEWS } from '../src/ui/shell/views.ts';
import { STAIN_ID, stainOfFigure, TILE_HEX, TILES } from '../src/ui/shell/figure-switch.ts';
import { stainPillOn, stainSlot, pillSpace, viewRoom, freeRoom, layoutClass, figureRoomInputs, lobuleRoom, sinusoidRoom, STAIN_PILL_MIN_H } from '../src/ui/shell/room.ts';
import { TRI_HEX, HNE_HEX, RET_HEX } from '../src/scene/lobule/trichrome.ts';

// The stain pill (owner, 2 Dec 2026, mock A; docs/approved/stain-pill.md): four choices over the view pill, on the Lobule and the Sinusoid only, never clipped, the same pick as Show > Stain.

const css = readFileSync('src/ui/shell/shell.css', 'utf8');
const pill = readFileSync('src/ui/shell/TopBar.tsx', 'utf8');
const menu = readFileSync('src/ui/shell/FigureMenu.tsx', 'utf8');
const dock = readFileSync('src/ui/shell/Dock.tsx', 'utf8');

test('the pill shows on the Lobule and the Sinusoid only, and takes the view pill\'s slot (one list for the pill, the room and the lift)', () => {
  for (const v of VIEWS) assert.equal(stainPillOn(v.id, 844), v.id === 'lobule' || v.id === 'sinusoid', `${v.id}`);
  assert.equal(stainPillOn(undefined, 844), false);
  for (const v of VIEWS) assert.equal(stainSlot(v.id, 844), stainPillOn(v.id, 844) ? pillSpace() : 0, `${v.id}`);
  assert.match(pill, /fadeAttrs\(stainPillOn\(view, h\)\)/);
  assert.equal(pillSpace(), 50, '8 px gap and the 42 px pill');
  assert.match(pill, /useUi\(\(s\) => s\.vp\.h\)/, 'the pill and the room read the same screen height');
});

test('the other views\' room is as it was: the screen less the bars', () => {
  for (const [w, h, b] of [[1440, 900, 0], [820, 1180, 20], [375, 812, 34]] as const) {
    const vp = { w, h, safe: { top: 0, right: 0, bottom: b, left: 0 } }, d = layoutClass(w < 1000);
    assert.deepEqual(viewRoom('circuit', vp, d), freeRoom(vp, d));
    assert.deepEqual(viewRoom('anatomic', vp, d), freeRoom(vp, d));
  }
});

test('the room shrinks by exactly the slot on the Lobule and the Sinusoid (the pill never stands on the figure)', () => {
  for (const [w, h, b] of [[1440, 900, 0], [820, 1180, 20], [375, 812, 34]] as const) {
    const vp = { w, h, safe: { top: 0, right: 0, bottom: b, left: 0 } }, d = layoutClass(w < 1000);
    const a = figureRoomInputs(vp, d), z = figureRoomInputs(vp, d, 'lobule');
    assert.equal(z.botOcc - a.botOcc, 50);
    assert.equal(lobuleRoom(vp, a).h - lobuleRoom(vp, z).h, 50, `${w}: lobule`);
    assert.equal(figureRoomInputs(vp, d, 'anatomic').botOcc, a.botOcc, 'anatomy unchanged');
    assert.ok(sinusoidRoom(vp, a).h - sinusoidRoom(vp, figureRoomInputs(vp, d, 'sinusoid')).h <= 50);
  }
});

test('a phone held sideways keeps its room: under 500 px high there is no pill and no slot', () => {
  assert.equal(stainPillOn('lobule', 390), false); assert.equal(stainSlot('lobule', 390), 0); assert.equal(stainSlot('sinusoid', 499), 0);
  assert.equal(stainPillOn('lobule', 500), true);
  const vp = { w: 844, h: 390, safe: { top: 0, right: 0, bottom: 21, left: 0 } };
  assert.equal(figureRoomInputs(vp, 'phone-landscape', 'lobule').botOcc, figureRoomInputs(vp, 'phone-landscape').botOcc);
  assert.equal(STAIN_PILL_MIN_H, 500);
});

test('the four choices are Show > Stain\'s own words and picks, and the menu and the pill read one table', () => {
  assert.deepEqual(UI.menus.stain.map((r) => r.label), ['Gross', 'H&E', 'Trichrome', 'Reticulin']);
  assert.deepEqual(UI.menus.stain.map((r) => STAIN_ID[r.label]), ['gross', 'hne', 'trichrome', 'reticulin']);
  assert.match(pill, /UI\.menus\.stain\.map/); assert.match(pill, /setStainPick\(id\)/); assert.match(pill, /stainOfFigure\(s\.figure\)/);
  assert.match(menu, /STAIN_ID\[r\.label\]/); assert.doesNotMatch(menu, /const STAIN_ID/);
  assert.equal(stainOfFigure({ trichrome: false }), 'gross');
  assert.match(dock, /<ViewPills \/><StainPill \/>/, 'inside the view pill\'s box, so it keeps every rule the view pill has');
});

test('the tiles wear the figure\'s own stain hexes (one source)', () => {
  assert.equal(TILE_HEX.hneCyto, HNE_HEX.cyto1); assert.equal(TILE_HEX.hneCyto3, HNE_HEX.cyto3); assert.equal(TILE_HEX.hneNucleus, HNE_HEX.nucleus);
  assert.equal(TILE_HEX.triCyto, TRI_HEX.cyto1); assert.equal(TILE_HEX.triCyto3, TRI_HEX.cyto3); assert.equal(TILE_HEX.triCollagen, TRI_HEX.collagen);
  assert.equal(TILE_HEX.triDense, TRI_HEX.dense); assert.equal(TILE_HEX.triNucleus, TRI_HEX.nucleus);
  assert.equal(TILE_HEX.retCyto, RET_HEX.cyto1); assert.equal(TILE_HEX.retLumen, RET_HEX.lumen); assert.equal(TILE_HEX.retFibre, RET_HEX.fibre);
  for (const k of ['gross', 'hne', 'trichrome', 'reticulin'] as const) assert.ok(TILES[k].length > 2, `${k} has a tile`);
});

// ---- never clipped: the pill's width from its own stylesheet, at each screen width ----
// Text widths of Inter 600 at 14 px (Inter-SemiBold, measured with Pillow, 1 Dec 2026), plus 4%: the width is read from the stylesheet's own numbers, so a padding added there is judged here.
const TEXT14: Record<string, number> = { Gross: 39.64, 'H&E': 28.19, Trichrome: 69.19, Reticulin: 58.46 };
function widthAt(vw: number): number {
  let gap = 0, padL = 0, padR = 0, tile = 0, font = 14, hideTile = false;
  const apply = (body: string, sel: string) => {
    const g = (re: RegExp) => re.exec(body);
    if (sel === 'btn') {
      const m = g(/gap:\s*(\d+)px/); if (m) gap = +m[1]!;
      const p = g(/padding:\s*0\s+(\d+)px(?:\s+0\s+(\d+)px)?/); if (p) { padR = +p[1]!; padL = p[2] !== undefined ? +p[2] : +p[1]!; }
      const f = g(/font-size:\s*var\(--fs-12\)/); if (f) font = 12;
    } else {
      const t = g(/--tile:\s*(\d+)px/); if (t) tile = +t[1]!;
      if (/display:\s*none/.test(body)) hideTile = true;
    }
  };
  const base = /\.ns-seg button \{([^}]*)\}/.exec(css)![1]!; apply(base, 'btn');
  const baseTile = /\.ns-tile \{([^}]*)\}/.exec(css)![1]!; apply(baseTile, 'tile');
  for (const m of css.matchAll(/@media \(max-width: (\d+)px\) \{([^@]*)\}\s*(?=\n|$)/g)) {
    if (vw > +m[1]!) continue;
    for (const r of m[2]!.matchAll(/(\.ns-seg button|\.ns-tile) \{([^}]*)\}/g)) apply(r[2]!, r[1] === '.ns-seg button' ? 'btn' : 'tile');
  }
  const t = hideTile ? 0 : tile, g2 = hideTile ? 0 : gap;
  const seg = Object.values(TEXT14).map((w) => padL + t + g2 + (w * font / 14) * 1.04 + padR);
  return 12 + seg.reduce((a, b) => a + b, 0) + 2 * 3;
}
test('the pill is never wider than the screen less 16 px, on every phone, an iPad and a page-zoomed phone', () => {
  for (const vw of [260, 280, 299, 300, 320, 340, 359, 360, 375, 390, 400, 414, 430, 480, 820, 1440]) {
    const w = widthAt(vw);
    assert.ok(w <= vw - 16, `${vw}px screen: the stain pill is ${w.toFixed(0)} px, room is ${vw - 16}`);
  }
  // the numbers the mock was drawn at (mock A: 381 on a laptop, 353 on the iPhone 375 with its first paddings; built tighter, about 334)
  assert.ok(Math.abs(widthAt(1440) - 381) < 12, `laptop width ${widthAt(1440).toFixed(0)}`);
  assert.ok(widthAt(375) <= 345, `iPhone 375 width ${widthAt(375).toFixed(0)}`);
});

test('the pill is built as the view pill is: glass, radius 21, padding 6, buttons 30 tall radius 15, 600 weight, tinted when chosen, 8 px over it', () => {
  assert.match(css, /--nb-r: 21px; --nb-br: 15px/);
  assert.match(css, /\.nb-views > \.nb-stain \{[^}]*--nb-gap: 8px[^}]*bottom: calc\(100% \+ var\(--nb-gap\)\)/);
  assert.match(css, /\.nb-stain > \.ns-seg \{[^}]*padding: 6px; border-radius: var\(--nb-r\); background: var\(--glass\)/);
  assert.match(css, /\.ns-seg button \{[^}]*height: 30px[^}]*border-radius: var\(--nb-br\)[^}]*font: 600 var\(--fs-14\)/);
  assert.match(css, /aria-pressed="true"\] \{ background: color-mix\(in srgb, var\(--text\) 9%, transparent\)/);
  assert.match(css, /transition: background-color var\(--d-flip\)/, 'the tint eases');
  assert.match(css, /\.ns-seg button::after \{[^}]*inset: -7px/, '44 px to touch');
});

test('the zoom pill and the note stand over the pill\'s slot by the one published lift', () => {
  const shell = readFileSync('src/ui/shell/Shell.tsx', 'utf8');
  assert.match(shell, /setProperty\('--stain-lift', px\(stain\)\)/);
  for (const [f, re] of [['src/ui/css3d-over-2d.css', /\.zoom-pill \{[^}]*--stain-lift/], ['src/ui/shell/shell.css', /\.sh-toast \{[^}]*--stain-lift/], ['src/ui/case/guard.css', /\.zoom-pill \{[^}]*--stain-lift/], ['src/ui/case/guard.css', /\.sh-toast \{[^}]*--stain-lift/]] as const)
    assert.match(readFileSync(f, 'utf8'), re, f);
});
