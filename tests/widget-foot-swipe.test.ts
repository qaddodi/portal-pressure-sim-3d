// The phone's card sheet under the finger and on its side (Fable card review 1 Dec, recs 9 and 5; src/ui/widgets/foot-swipe.ts).
// Rec 9: the card follows the finger sideways and settles (on, or home); the pull down is the one every sheet shares; the glass holds the tallest card on screen, the leaving one
// included, and eases to the next card's height, never snapping. Rec 5: a phone held sideways shows the card as the left column's one card, inside the screen, clear of the figure's rail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FLICK_PX, FLICK_SPEED, STEP_PX, sidePlace, sidewaysHere, stageHeight, stepOf } from '../src/ui/widgets/foot-swipe.ts';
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

test('cards slide like cards, never fading (owner, 1 Dec 3:59 PM: "like swiping cards, no fade please"): the card before and after stand beside, the finger moves all three', () => {
  const sw = read('src/ui/widgets/foot-swipe.ts');
  assert.match(sw, /follow\(\(v\) => \{ for \(const c of els\) put\(c, v\); \}, tag\)/, 'the three cards follow the finger together');
  assert.ok(!/opacity/.test(sw.replace(/^\s*\/\/.*$/gm, '')), 'the swipe writes no opacity');
  assert.ok(!/requestAnimationFrame|setTimeout|performance\.now/.test(sw), 'the one clock');
  assert.match(sw, /api\.step\(dir\);\n\s*const curve = move\(EASE_MOVE\);/, 'on a step the finger\'s offset eases out on the slots\' own curve');
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  const foot = ui.slice(ui.indexOf('function FootWidgets'), ui.indexOf('/** The widget cards\' screen part'));
  assert.match(foot, /const prev = stepCard\(card, -1\), next = stepCard\(card, 1\);/, 'the neighbours are the swipe\'s own steps');
  assert.match(foot, /\{slot\(prev, 'prev'\)\}\{slot\(card, 'cur'\)\}\{slot\(next, 'next'\)\}/, 'drawn beside the card on screen, so the next one is ready under the finger');
  assert.match(foot, /flushSync\(\(\) => live\.current\.step\(d\)\)/, 'the slots move in the let-go\'s own task');
  assert.ok(!/usePresentList\(\[card\]/.test(foot), 'no crossfade of a leaving card and a new one');
  assert.match(foot, /useSheetSwipe\(box, close, \(\) => useWidgets\.getState\(\)\.open && !side, sheet\.shown\)/, 'the pull down is the shared one');
  assert.match(foot, /stageHeight\(\[hOf\(card\), hOf\(held\), hOf\(dragIn\)\]/, 'the glass holds the card going out and the one a finger brings in');
  const css = read('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '');
  // every rule that moves a phone card (the stage's) moves it by transform alone: no opacity in its keyframes, no fading animation on it
  const stageRules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.includes('.wg-stage .wg-card'));
  assert.ok(stageRules.length >= 6);
  for (const m of stageRules) assert.ok(!/opacity/.test(m[2]!), `${m[1]!.trim()} does not fade`);
  for (const k of ['wg-jin-r', 'wg-jin-l', 'wg-jout-l', 'wg-jout-r']) {
    const kf = new RegExp(`@keyframes ${k} \\{([^]*?)\\}\\s*\\}`).exec(css)?.[1] ?? '';
    assert.ok(kf && /transform/.test(kf) && !/opacity/.test(kf), `${k} slides, never fades`);
  }
  assert.ok(!/wg-from-right|wg-to-left|data-flung/.test(css), 'the old fading entrances and exits are gone');
  assert.match(css, /\.wg-stage \.wg-card \{[^}]*animation: none; transition: transform var\(--d-small\) var\(--ease-move\);/, 'no card rise in the stage; slot changes slide');
  assert.match(css, /\.wg-stage \.wg-card\.slot-prev \{ transform: translateX\(calc\(-100% - 12px\)\); \}/);
  assert.match(css, /\.wg-stage \.wg-card\.slot-next \{ transform: translateX\(calc\(100% \+ 12px\)\); \}/);
  assert.match(css, /\.wg-stage \.wg-card\.still \{ transition: none; \}/, 'on a jump the neighbours never cross the sheet');
  assert.match(css, /\.wg-stage \{[^}]*overflow-x: clip;[^}]*transition: height var\(--d-small\) var\(--ease-move\)/, 'the neighbours are out of sight; the glass eases its height');
});

test('the rest of the phone sheet\'s motion: it rises once its card has drawn, the groups\' row eases away under the readings, on its side it scrolls', () => {
  const css = read('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /\.wg-foot\.opening:has\(> \.wg-stage > \.wg-card\.cur\[data-wait\]\) \{ visibility: hidden; animation-play-state: paused; \}/, 'the glass never rises empty');
  assert.match(css, /\.wg-groups\[data-off\] \{ grid-template-rows: 0fr;/, 'the groups\' row eases away rather than popping');
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  const foot = ui.slice(ui.indexOf('function FootWidgets'));
  assert.ok(!/\{readings \? null : <div className="wg-groups">/.test(foot), 'the groups\' row is never cut from the sheet');
  assert.match(css, /\.wg-foot\.side \{[^}]*overflow-y: auto[^}]*touch-action: pan-y/, 'on its side the sheet scrolls up and down under the finger');
  assert.match(css, /\.wg-side \{[^}]*justify-content: center; pointer-events: none;/, 'centred top to bottom, the band itself takes no presses');
});
