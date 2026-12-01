// The phone's card sheet under the finger and on its side (Fable card review 1 Dec, recs 9 and 5; src/ui/widgets/foot-swipe.ts).
// Rec 9: the card follows the finger sideways and settles (on, or home); the pull down is the one every sheet shares; the glass holds the tallest card on screen, the leaving one
// included, and eases to the next card's height, never snapping. Rec 5: a phone held sideways shows the card as the left column's one card, inside the screen, clear of the figure's rail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ownsArrows, FLICK_PX, FLICK_SPEED, GLASS_MS, SLIDE_GAP, STEP_PX, heldOffset, roomMs, sidePlace, sidewaysHere, stageHeight, stepOf } from '../src/ui/widgets/foot-swipe.ts';
// @ts-ignore plain JS copied from the 2D app
import { cssCurve, D_SMALL } from '../src/ui/tests/copied/ease.copied.js';
import { EASE_MOVE } from '../src/ui/motion.ts';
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
  assert.match(foot, /let prev = stepCard\(vis, -1\), next = stepCard\(vis, 1\);/, 'the neighbours are the swipe\'s own steps');
  assert.match(foot, /\{slot\(prev, 'prev'\)\}\{slot\(vis, 'cur'\)\}\{slot\(next, 'next'\)\}/, 'drawn beside the card on screen, so the next one is ready under the finger');
  assert.match(foot, /flushSync\(\(\) => live\.current\.step\(d\)\)/, 'the slots move in the let-go\'s own task');
  assert.ok(!/usePresentList\(\[card\]/.test(foot), 'no crossfade of a leaving card and a new one');
  assert.match(foot, /useSheetSwipe\(box, close, \(\) => useWidgets\.getState\(\)\.open && !side, sheet\.shown\)/, 'the pull down is the shared one');
  assert.match(foot, /const want = \[hOf\(vis\), pending \? hOf\(card\) : 0, moving \? hOf\(moving\.out\) : 0, hOf\(dragIn\)\];/, 'the glass holds every card the eye may see');
  // (Reduce Motion's crossfade, rec 55, is the one place a phone card's opacity moves: its own test below)
  const css = read('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media \(prefers-reduced-motion: reduce\) \{(?:[^{}]*\{[^}]*\})*\s*\}/g, '');
  // every rule that moves a phone card (the stage's) moves it by transform alone: no opacity in its keyframes, no fading animation on it
  const stageRules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => m[1]!.includes('.wg-stage .wg-card'));
  assert.ok(stageRules.length >= 6);
  for (const m of stageRules) assert.ok(!/opacity/.test(m[2]!), `${m[1]!.trim()} does not fade`);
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

// The glass over time, as the stylesheet runs it: given `to` at `at`, from `from`, D_SMALL on --ease-move.
const ease = cssCurve(EASE_MOVE) as (u: number) => number;
const glassAt = (from: number, to: number, at: number, t: number) => (t <= at ? from : from + (to - from) * ease(Math.min(1, (t - at) / D_SMALL)));

test('a card is never seen taller than the glass, so never over the groups\' row: an arrow or a group to a taller card waits for the glass, then slides', () => {
  for (const [hA, hB] of [[200, 420], [140, 141], [300, 600], [420, 200]] as const) {
    const cap = 520, t0 = 1000;
    // the change: the glass is given the taller of the two at t0 (want), the slide starts after roomMs
    const target = stageHeight([hA, hB], cap);
    const given = { h: target, at: t0 };
    const wait = roomMs(given, hB, cap, t0);
    if (hB <= hA) assert.equal(roomMs({ h: hA, at: t0 - 1000 }, hB, cap, t0), 0, 'a shorter card slides in at once');
    const start = t0 + wait;
    for (let t = t0; t <= start + 2 * D_SMALL; t += 4) {
      const glass = glassAt(hA, target, t0, t);
      // the incoming card is in sight once its slide has begun (it moves in from beyond the edge)
      if (t > start) assert.ok(glass + 0.5 >= Math.min(hB, cap), `${hA}->${hB} at ${t - t0} ms: the card (${hB}) stands over a ${glass.toFixed(1)} px glass`);
      // the going card is in sight until its slide ends: the glass holds it (moving.out in want)
      if (t <= start + D_SMALL) assert.ok(glass + 0.5 >= Math.min(hA, cap) || t <= t0, `${hA}->${hB}: the going card stands over the glass`);
    }
  }
});

test('a finger bringing in a taller card holds the cards within the gap until the glass stands its height, then catches the finger up', () => {
  const hA = 200, hB = 460, cap = 600, t0 = 5000, W = 378;
  const wait = roomMs({ h: hA, at: t0 - 2000 }, hB, cap, t0);
  assert.equal(wait, GLASS_MS, 'the glass needs its whole settle');
  const until = t0 + wait;
  let last = 0;
  for (let t = t0; t <= t0 + 900; t += 4) {
    const dx = -Math.min(W, (t - t0) * 0.9);   // (a quick finger)
    const eff = heldOffset(dx, until, t);
    const glass = glassAt(hA, hB, t0, t);
    // the incoming card (beside, SLIDE_GAP past the edge) is in sight once the cards stand further out than the gap
    if (Math.abs(eff) > SLIDE_GAP) assert.ok(glass + 0.5 >= hB, `at ${t - t0} ms the card shows over a ${glass.toFixed(1)} px glass`);
    if (t > until + D_SMALL) assert.equal(eff, dx, 'then it is the finger\'s again');
    assert.ok(Math.abs(eff - last) < 40, 'and it never jumps to catch up');
    last = eff;
  }
  assert.equal(heldOffset(-150, 0, t0), -150, 'no wait: the finger\'s own offset');
});

test('Reduce Motion on the phone\'s cards is a short crossfade, nothing slides and nothing changes in one frame (owner, 1 Dec: pick 1 of rec 55)', () => {
  const raw = read('src/ui/widgets/widgets.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const reduced = [...raw.matchAll(/@media \(prefers-reduced-motion: reduce\) \{((?:[^{}]*\{[^}]*\})*)\s*\}/g)].map((m) => m[1]!).join('\n');
  assert.match(reduced, /\.wg-stage \.wg-card \{ transition: opacity var\(--d-small\) var\(--ease-move\); \}/, 'the cards ease their opacity');
  assert.match(reduced, /\.slot-prev, \.wg-stage \.wg-card\.slot-next, \.wg-stage \.wg-card\.out \{ transform: none; opacity: 0; \}/, 'the waiting cards stand clear over the one on screen');
  assert.match(reduced, /\.wg-stage \.wg-card\.cur \{ opacity: 1; \}/);
  // normal motion: the base rules never write opacity (checked above); the finger's ease-out is skipped under Reduce Motion
  const sw = read('src/ui/widgets/foot-swipe.ts');
  assert.match(sw, /if \(reducedNow\(\)\) \{ for \(const c of els\) put\(c, 0\); return; \}/);
});

test('the cards waiting beside the one on screen are inert, and the arrows stay a control\'s own (rec 54)', () => {
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(ui, /inert=\{waiting \|\| undefined\} aria-hidden=\{waiting \|\| undefined\}/);
  assert.match(ui, /\{\.\.\.\(at === 'cur' \? \{\} : \{ actHidden: true, waiting: true \}\)\}/, 'every slot but the current is waiting');
  assert.match(ui, /actHidden waiting \/>/, 'the card going out too');
  const hit = (sels: string[]) => ({ closest: (q: string) => (sels.some((s) => q.split(',').map((x) => x.trim()).includes(s)) ? {} : null) });
  for (const s of ['input', 'select', '[role="slider"]', '[role="listbox"]', '[role="option"]', '[data-popup]']) assert.ok(ownsArrows(hit([s])), s);
  assert.ok(!ownsArrows(hit(['button'])) && !ownsArrows(null), 'a plain button or the page: the arrows step the card');
});
