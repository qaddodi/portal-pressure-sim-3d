// The phone's card sheet under the finger and on its side (Fable card review 1 Dec, recs 9 and 5; src/ui/widgets/foot-swipe.ts).
// Rec 9: the card follows the finger sideways and settles (on, or home); the pull down is the one every sheet shares; the glass holds the tallest card on screen, the leaving one
// included, and eases to the next card's height, never snapping. Rec 5: a phone held sideways shows the card as the left column's one card, inside the screen, clear of the figure's rail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DRAG_FADE, FLICK_PX, FLICK_SPEED, STEP_PX, dragOpacity, sidePlace, sidewaysHere, stageHeight, stepOf } from '../src/ui/widgets/foot-swipe.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import { slideCardW } from '../src/ui/layout/slide-scale.ts';
import { panelBand } from '../src/ui/surface/panel-place.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const W = 378;

test('the let-go: past a quarter of the card (80 px at most) or a quick flick steps, the way the finger went; a short slow drag comes home', () => {
  assert.equal(stepOf(-STEP_PX, 0, W), 1, 'a swipe left past the step: the next card');
  assert.equal(stepOf(STEP_PX, 0, W), -1, 'right: the card before');
  assert.equal(stepOf(-STEP_PX + 10, 0.05, W), 0, 'short and slow: home');
  assert.equal(stepOf(-FLICK_PX - 4, -FLICK_SPEED - 0.1, W), 1, 'a quick flick steps though short');
  assert.equal(stepOf(-FLICK_PX + 6, -2, W), 0, 'but never one shorter than 20 px (a tap that slid)');
  assert.equal(stepOf(-60, 0.8, W), 0, 'a flick back the other way at the let-go comes home');
  assert.equal(stepOf(-70, 0, 200), 1, 'a narrow card steps at its quarter');
});

test('the card under the finger fades with the drag but never below half while held', () => {
  assert.equal(dragOpacity(0, W), 1);
  assert.ok(Math.abs(dragOpacity(W / 2, W) - (1 - DRAG_FADE / 2)) < 1e-9);
  assert.equal(dragOpacity(-5 * W, W), 1 - DRAG_FADE);
  for (let dx = -W; dx <= W; dx += 7) assert.ok(dragOpacity(dx, W) >= 0.5 && dragOpacity(dx, W) <= 1);
});

test('the glass stands at the tallest card on screen (the leaving one too), bounded by the room', () => {
  assert.equal(stageHeight([420, 260]), 420, 'a taller card on its way out stays inside the glass');
  assert.equal(stageHeight([260]), 260, 'once it has gone, the new card\'s height');
  assert.equal(stageHeight([700, 260], 500), 500, 'never past the room over the dock (the stage scrolls)');
  assert.equal(stageHeight([]), 0);
});

test('a phone held sideways: the card is the left column\'s one card, a slide card\'s width, in the left-column band, clear of the rail', () => {
  const sizes = [[844, 390, 47], [932, 430, 59], [667, 375, 0], [812, 375, 44], [926, 428, 47]] as const;
  for (const [w, h, side] of sizes) {
    const vp = { w, h, safe: { top: 0, bottom: 21, left: side, right: side } };
    const d = deviceClass(w, h);
    assert.ok(sidewaysHere(d), `${w}x${h} is a phone on its side`);
    const r = sidePlace(vp), b = panelBand(vp, d);
    assert.equal(r.w, slideCardW(vp), `${w}x${h}: a slide card's width (the talk's one column)`);
    assert.ok(r.x === b.left && r.x >= side, `${w}x${h}: at the left safe edge (${r.x})`);
    assert.ok(r.x + r.w <= b.right, `${w}x${h}: clear of the rail (${r.x + r.w} <= ${b.right})`);
    assert.ok(r.y === b.top && r.y + r.h === b.bottom && r.h > 150, `${w}x${h}: under the top bar to over the foot (${JSON.stringify(r)})`);
    assert.ok(r.x + r.w <= 0.5 * w, `${w}x${h}: the figure keeps the right half`);
  }
  for (const [w, h] of [[390, 844], [820, 1180], [1440, 900]] as const) assert.ok(!sidewaysHere(deviceClass(w, h)), `${w}x${h} is not`);
});

test('the sheet\'s motion: the sideways drag writes translate and opacity by the clock, the pull down is the shared one, the glass eases its height', () => {
  const sw = read('src/ui/widgets/foot-swipe.ts');
  assert.match(sw, /follow\(\(v\) => put\(card, v, dragOpacity\(v, s\.w\)\), tag\)/, 'the card follows the finger from the claim');
  assert.ok(!/requestAnimationFrame|setTimeout|performance\.now/.test(sw), 'the one clock');
  assert.match(sw, /card\.dataset\.flung = ''/, 'a stepped card goes on from where the finger left it');
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  const foot = ui.slice(ui.indexOf('function FootWidgets'), ui.indexOf('/** The widget cards\' screen part'));
  assert.ok(!/dx\) > 40|onPointerUp=/.test(foot), 'no swipe that counts only once the finger lifts');
  assert.match(foot, /useSheetSwipe\(box, close, \(\) => useWidgets\.getState\(\)\.open && !side, sheet\.shown\)/);
  assert.match(foot, /stageHeight\(cards\.map/);
  assert.match(foot, /'--wg-in-wait'/, 'a taller card waits for the glass to grow');
  const css = read('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.wg-stage \{[^}]*transition: height var\(--d-small\) var\(--ease-move\)/, 'the glass eases to the next card\'s height');
  assert.match(css, /\.wg-stage \.wg-card\.leaving \{ position: absolute; left: 0; right: 0; top: 0; \}/, 'the leaving card stands at the stage\'s top, inside the glass');
  assert.match(css, /\.wg-stage \.wg-card\[data-flung\] \{ animation: none; \}/);
  assert.match(css, /\.wg-stage \.wg-card\.from-right \{ animation: wg-from-right var\(--d-surface\) var\(--ease-arrive\) var\(--wg-in-wait, 0ms\) both; \}/);
  assert.match(css, /\.wg-foot\.side \{[^}]*overflow-y: auto[^}]*touch-action: pan-y/, 'on its side the sheet scrolls up and down under the finger');
  assert.match(css, /\.wg-side \{[^}]*justify-content: center; pointer-events: none;/, 'centred top to bottom, the band itself takes no presses');
});
