// The talks menu on a phone or upright tablet is a bottom sheet (surface/mode.ts). By the stylesheet's own numbers (app-07-floating.css, html.thumb-ui .umenu.sheet) it must lie wholly between
// the top bar and the dock on every such screen, with room left for its list, and a menu cut by the placer (a phone held sideways) must lie between the top bar and the bottom (menu-room.test.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheetFoot, topBarH } from '../src/ui/shell/room.ts';
import { fitRoom } from '../src/ui/shell/place.ts';

const SCREENS: [number, number, number, number][] = [[320, 568, 20, 0], [375, 667, 20, 0], [390, 844, 47, 34], [393, 852, 59, 34], [430, 932, 59, 34], [744, 1133, 24, 20], [820, 1180, 24, 20], [1024, 1366, 24, 20]];

test('the menu sheet lies between the top bar and the dock on every phone and upright tablet, with 200 px or more for its list', () => {
  for (const [w, h, st, sb] of SCREENS) {
    const d = 'phone-portrait' as const, vp = { w, h, safe: { top: st, right: 0, bottom: sb, left: 0 } };
    const occ = sb + sheetFoot(d), thumbTop = st + topBarH(vp, d);
    const sheetH = Math.min(0.88 * h, h - occ - Math.max(72, thumbTop + 8)), top = h - occ - sheetH;
    assert.ok(top >= thumbTop, `${w}x${h}: sheet top ${top} is under the top bar (${thumbTop})`);
    assert.ok(top + sheetH <= h - occ + 1e-9, `${w}x${h}: sheet foot is over the dock`);
    assert.ok(sheetH - (16 + 52 + 44 + 44) >= 200, `${w}x${h}: ${sheetH - 156} px for the list`);
  }
});

test('a phone held sideways: the menu under its button is cut to the room above the foot, never past it, at every foot height', () => {
  for (const [w, h] of [[667, 375], [844, 390], [932, 430]] as const) for (const foot of [0, 60, 100, 140]) {
    const f = fitRoom({ aTop: 8, aBottom: 52, h: 640, side: 'below', gap: 8, top: 52, bottom: h - foot - 12, flip: false });
    assert.ok(f.y + f.maxH <= h - foot - 12 + 1e-9 && f.y >= 52, `${w}x${h} foot ${foot}: box ${f.y}..${f.y + f.maxH}`);
  }
});

test('the sheet is held to the frame it stands in as well as to the screen height (iOS toolbar), above the dock and under the top bar', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('../src/ui/styles/app-07-floating.css', import.meta.url), 'utf8');
  assert.ok(/html\.thumb-ui \.umenu\.sheet \{ max-height: calc\(100% - max\(var\(--menu-kb, 0px\), var\(--thumb-occ, 0px\)\) - max\(72px, var\(--thumb-top, 0px\) \+ 8px\)\); \}/.test(css), 'the sheet has a frame-based cap');
});
