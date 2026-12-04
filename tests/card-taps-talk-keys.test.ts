// 07-interactions (external review, 3 Dec), builder 8: card taps hear only the card's empty part, the talk's keys yield to the focused control and to anything above,
// the page's keys go by the surface's kind, the Apple Pencil is a finger everywhere, and the Chart pins only on a tap. Each rule is held across every place its code path runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { emptyOnly } from '../src/ui/cards/card-zoom.ts';
import { clickerKey, type ClickCtx } from '../src/ui/deck/clicker.ts';
import { holdKeys, keyHeld, keyIsAbove } from '../src/ui/surface/dialog-stack.ts';
import { escStep, type EscState } from '../src/ui/keys/escape.ts';
import { decideKey, type KeyCtx } from '../src/ui/keys/keymap.ts';
import { isFinger, pinchStep, PINCH_FLOOR_PX, PINCH_STEP_MAX } from '../src/ui/surface/gesture.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p, out); else if (/\.(ts|tsx)$/.test(n)) out.push(p); }
  return out;
}

// ── I-01, I-18: one gate ahead of every card tap ──
type Fake = { parentElement: Fake | null; nodeType: number; matches(sel: string): boolean };
const el = (parent: Fake | null, control = false): Fake => ({ parentElement: parent, nodeType: 1, matches: () => control });

test('a tap on a control in a card is the control\'s alone; a tap on the empty part is the card\'s', () => {
  const card = el(null), body = el(card), button = el(body, true), label = el(button);
  let taps = 0;
  const h = emptyOnly(() => { taps++; });
  h({ target: label as unknown as EventTarget, currentTarget: card as unknown as Element });   // Show answer, a choice, a link: inside a control
  assert.equal(taps, 0, 'Show answer moves the talk once (its own move), a choice moves it zero times');
  h({ target: body as unknown as EventTarget, currentTarget: card as unknown as Element });
  assert.equal(taps, 1, 'the empty part still moves the talk, zooms the card or closes its zoom');
});

test('every card tap (case Next, zoom, zoom close, dock, column) goes through the one gate', () => {
  const frame = read('src/ui/cards/CardFrame.tsx');
  assert.match(frame, /onClick=\{onTap && emptyOnly\(onTap\)\}/);
  assert.doesNotMatch(frame, /onClick=\{onTap\}/);
  // (the layer hands its every branch to CardFrame's onTap: none is wired past it)
  assert.doesNotMatch(read('src/ui/cards/CardLayer.tsx'), /<div[^>]*className="dk-card[^>]*onClick=/);
});

// ── I-02, I-03, I-29: the talk's keys ──
const c0: ClickCtx = { digits: '', jumpOpen: false, wallet: false, controlOwnsEnter: false, controlOwnsArrows: false, inField: false, stops: 10 };
test('a control that moves with the arrows keeps Left, Right, Home, End and the Page keys in a talk', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown']) {
    assert.equal(clickerKey({ key }, { ...c0, controlOwnsArrows: true }), null, `${key} stays with the tab strip, list or slider`);
    assert.notEqual(clickerKey({ key }, c0), null, `${key} still turns slides elsewhere`);
  }
});
test('Esc is the talk\'s, in its order, even from a field or a slider (no accidental end through the page\'s Esc)', () => {
  assert.deepEqual(clickerKey({ key: 'Escape' }, { ...c0, inField: true }), { type: 'escape' });
  const uk = read('src/ui/keys/useKeys.ts');
  assert.match(uk, /else if \(step === 'talk'\) break;/);
  assert.doesNotMatch(uk, /stopTalk\(\)/, 'only the talk\'s own Esc (black, then enlarged, then the scope view, then end) ends a talk');
  const di = read('src/ui/deck/useDeckInput.ts');
  assert.match(di, /case 'escape': if \(ui\.black\) ui\.setBlack\(false\); else if \(cardZoom\.on\) void cardZoom\.close\(\); else if \(scopeLens\.isOpen\(\)\) scopeLens\.close\(\); else stopTalk\(\);/);
});
test('the talk asks the one dialog stack and every popup before it takes a key', () => {
  assert.equal(keyIsAbove('Escape'), false);
  const off = holdKeys();
  assert.equal(keyHeld('ArrowRight'), true);
  off();
  const offEsc = holdKeys((k) => k === 'Escape');
  assert.equal(keyHeld('Escape'), true);
  assert.equal(keyHeld(' '), false, 'a slider\'s open − and + keep only Esc');
  offEsc();
  assert.equal(keyIsAbove('Escape'), false);
  assert.match(read('src/ui/deck/useDeckInput.ts'), /if \(keyIsAbove\(e\.key\)\) return;/);
  // every popup that listens on the window in the capture phase says it keeps the keys
  for (const f of ['src/ui/tests/doppler/VesselMenu.tsx', 'src/ui/shell/context-menu/ContextMenu.tsx', 'src/ui/controls/SliderRow.tsx']) assert.match(read(f), /holdKeys\(/, f);
  assert.match(read('src/ui/controls/SliderRow.tsx'), /if \(e\.key === 'Escape' && steps\) \{ e\.stopPropagation\(\); fold\(\); return; \}/);
});

// ── I-04, I-07, I-20, I-27, I-28: the page's keys by surface kind ──
const k0: KeyCtx = { target: 'page', searchOpen: false, sheetOpen: false, talk: false, keysOn: true };
test('Space presses a button only when the keyboard took the focus there', () => {
  assert.equal(decideKey({ key: ' ' }, { ...k0, target: 'button', tabbed: true }), null);
  assert.deepEqual(decideKey({ key: ' ' }, { ...k0, target: 'button', tabbed: false }), { type: 'play-pause', prevent: true }, 'a clicked button, or one a dialog gave the focus back to');
  assert.match(read('src/ui/keys/useKeys.ts'), /tabbed: focusByKeyboard\(\)/);
});
test('the Chart is a panel: the page\'s keys and Cmd Z work beside it; a menu still holds them', () => {
  assert.match(read('src/ui/keys/useKeys.ts'), /sheetOpen: \(sh\.sheet !== null && !isPanel\(sh\.sheet\)\) \|\| sh\.dialog !== null \|\| dialogOpen\(\)/);
});
test('one Esc closes one thing: the toast is a step of its own', () => {
  const none: EscState = { dialog: false, sheet: false, testsOpen: false, testsFocus: false, treatOpen: false, sinusoid: false, selection: false, talk: false };
  assert.equal(escStep({ ...none, toast: true, selection: true }), 'toast');
  assert.equal(escStep({ ...none, toast: true, treatOpen: true }), 'treat');
  assert.doesNotMatch(read('src/ui/shell/Toast.tsx'), /addEventListener\('keydown'/, 'the toast has no Esc listener of its own');
});
test('the right-click menu goes with the focus; Search leaves an input method its Enter', () => {
  const cm = read('src/ui/shell/context-menu/ContextMenu.tsx');
  assert.match(cm, /if \(e\.key === 'Tab'\) \{ close\(\); return; \}/);
  assert.match(cm, /addEventListener\('focusout', out\)/);
  assert.match(read('src/ui/search/SearchSheet.tsx'), /if \(e\.nativeEvent\.isComposing \|\| e\.keyCode === 229\) return;/);
});

// ── I-16: the Apple Pencil is a finger everywhere ──
test('a pen is a finger, a mouse is not; no recogniser tests for touch alone', () => {
  assert.equal(isFinger('touch'), true);
  assert.equal(isFinger('pen'), true);
  assert.equal(isFinger('mouse'), false);
  const bad: string[] = [];
  for (const f of walk('src')) {
    if (f.includes('/engine/')) continue;
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
      // (the system edge is the only touch-only test: an iPhone's back swipe and home bar are a finger's, never a pencil's)
      if (/pointerType [!=]== 'touch'/.test(line) && !/e\.pointerType === 'touch' && \(e\.clientY > vp\.h - 34/.test(line) && !f.endsWith('surface/gesture.ts')) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
});

// ── I-12, I-13: the Chart ──
test('the Chart\'s pinch reads its spread from a floor and caps each step', () => {
  assert.equal(pinchStep(20, 200), PINCH_STEP_MAX, 'two fingers that came down close together never zoom 3x at once');
  assert.equal(pinchStep(10, 30), 1, 'both under the floor: no zoom');
  assert.ok(Math.abs(pinchStep(200, 220) - 1.1) < 1e-9);
  assert.ok(Math.abs(pinchStep(220, 200) - 200 / 220) < 1e-9);
  assert.ok(PINCH_FLOOR_PX >= 40);
  const tc = read('src/ui/bigtime/TimelineCard.tsx');
  assert.match(tc, /Math\.hypot\(a!\.x - b!\.x, a!\.y - b!\.y\)/, 'the spread at any angle');
  assert.doesNotMatch(tc, /p\.d > 8 && d > 8/);
});
test('the Chart pins only on a tap; a finger\'s pin waits the double tap\'s time', () => {
  const tc = read('src/ui/bigtime/TimelineCard.tsx');
  assert.match(tc, /if \(!isTap\) \{ set\(finger \? \{ cursor: null \} : \{ cursor: d \}\); return; \}/);
  assert.match(tc, /tapLater\.current = clock\.after\(\(\) => \{ tapLater\.current = null; tapped\.current = null; act\(\); \}, DOUBLE_TAP_MS, 'bigtime-tap'\);/);
});
test('the Chart\'s arrows pin a day, as the approved sheet says; Alt with an arrow pans', () => {
  assert.match(read('docs/approved/chart-home.md'), /an arrow key\*\* eases the story|an arrow key\)/);
  const tc = read('src/ui/bigtime/TimelineCard.tsx');
  assert.match(tc, /if \(m\.kind === 'pan' && !e\.altKey\) \{/);
  assert.match(tc, /set\(\{ pin: to, cursor: null \}\);/);
});

// ── I-15, I-21, I-24, Q10 ──
test('in the sinusoid, Zoom out and Fit say where they go', async () => {
  const { ZOOM_SINUSOID } = await import('../src/ui/shell/words.ts');
  assert.equal(ZOOM_SINUSOID.label, 'Back to the lobule');
  for (const f of ['src/ui/shell/ZoomGroup.tsx', 'src/ui/shell/ShowMenu.tsx']) assert.match(read(f), /ZOOM_SINUSOID/, f);
});
test('a view with one lens shows a plain label, with no chevron and nothing to press', () => {
  const tb = read('src/ui/shell/TopBar.tsx');
  assert.match(tb, /if \(!pickable\) return <div className="lens-btn" id="btnLayers" data-plain="">/);
  assert.doesNotMatch(tb, /if \(pickable\) useShell\.getState\(\)\.toggle\('lens'\)/);
});
test('the card\'s number keys key every shown control in the order the card lays them out', () => {
  const ac = read('src/ui/action/ActionCard.tsx');
  assert.match(ac, /for \(const i of layoutOf\(card, snap\.verbs, bottom\)\.flatMap\(\(p\) => p\.verbs\)\)/);
  assert.match(ac, /v\.type === 'button' \|\| v\.type === 'link'/);
  assert.match(ac, /v\.type === 'seg'/);
});
test('every time-lapse slide says "Model, accelerated" from one place, and no deck types it', () => {
  const sc = read('src/ui/cards/SlideControls.tsx');
  assert.match(sc, /export const LAPSE_MODEL = 'Model, accelerated';/);
  // (the counter row is drawn on every slide with a lapse, by TeachingCard's one LapseRow)
  assert.match(read('src/ui/cards/TeachingCard.tsx'), /deck && slide\.lapse \? <LapseRow/);
  assert.match(sc, /<span className="pzl-model">\{LAPSE_MODEL\}<\/span>/);
  const typed = walk('src/decks').filter((f) => /model, accelerated/i.test(readFileSync(f, 'utf8')));
  assert.deepEqual(typed, []);
});
