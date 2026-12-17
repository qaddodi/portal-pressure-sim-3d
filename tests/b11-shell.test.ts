// The Tests card's shell, as the 2D dock has it (dock.js, dock-sheet.js, seg-glide.js, swipe.js, hand-over.js, lazy-pane.js): the numbers it takes from the 2D app are copied by script and checked here;
// the rules that are pure (place, store, the classes .app wears, the status words) are run; the gestures (swipe, pull, divider) are driven with stand-in elements and touch events, no browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { testsPlace, sideWidth, sideFixed, sidewaysWidth, sheetStops, sideVars, SIDE_MAX_H, TESTS_HALF_PX, HALF_SHARE, WANT_CLEAR } from '../src/ui/tests/place.ts';
import { deviceClass } from '../src/ui/layout/device.ts';
import { useTests } from '../src/ui/tests/store.ts';
import { appClasses, GRADIENT_PANES } from '../src/ui/tests/dock/app-classes.ts';
import { statusWords } from '../src/ui/tests/dock/status.ts';
import { attachTabSwipe, type TabSwipeApi } from '../src/ui/surface/tab-swipe.ts';
import { attachSheetPull } from '../src/ui/surface/sheet-pull.ts';
import type { PaneId } from '../src/ui/tests/panes.ts';
import { attachDivider, sheetHeightOf } from '../src/ui/tests/dock/resize.ts';
import { need } from '../src/ui/tests/dock/lazy.ts';
import { TABS } from '../src/ui/tests/panes.ts';
// @ts-ignore plain JS copied from the 2D app
import { chosen } from '../src/ui/treat/seg-glide.copied.ts';
// @ts-ignore plain JS copied from the 2D app
import { handOver } from '../src/ui/tests/copied/hand-over.copied.js';
// @ts-ignore plain JS copied from the 2D app
import { testsHalfPx } from '../src/ui/tests/copied/stack-plan.copied.js';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const layer = read('src/ui/tests/TestsLayer.tsx');
const safe = { top: 0, right: 0, bottom: 0, left: 0 };


test('the copied files say where they come from, and the sideways phone\'s rules are the 2D rules with .app wearing what :has(#dock.side) asked', () => {
  for (const f of ['hand-over', 'stack-plan', 'hold-until-loaded']) assert.match(read(`src/ui/tests/copied/${f}.copied.js`), /^\/\/ Copied from the 2D app at [0-9a-f]{8} /, f);
  const css = read('src/ui/tests/dock/dock-side.generated.css');
  assert.match(css, /\.app\.dock-open\.dock-side \.vdock \{ right: calc\(var\(--safe-r\) \+ var\(--side-ws-w, 340px\)/, 'the play bar ends at the card');
  assert.match(css, /\.app\.dock-open\.dock-side \.vdock \.readouts \{ display: none; \}/);
  assert.match(css, /\.app\.dock-open:not\(\.instrument-focus\)\.dock-side \.action-card\.docked/);
  assert.ok(!/#dock/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'no :has(#dock) is left in the rules');
});

test('placement numbers: the fixed side width, the sideways phone\'s remembered width, the side card\'s 760 px, the sheet\'s Half and Full', () => {
  assert.equal(sideFixed(1000), 500); assert.equal(sideFixed(1667), 500); assert.equal(sideFixed(2000), 600); assert.equal(sideWidth(700), Math.max(360, 700 * 0.62), 'a narrow window gives way, never more than 62 %'); assert.equal(sideWidth(1440), 500);
  assert.ok(Math.abs(sidewaysWidth(844, null) - 379.8) < 1e-9, '45 % of the stage');
  assert.equal(sidewaysWidth(844, 100), 320); assert.equal(sidewaysWidth(844, 900), Math.max(360, 844 * 0.62)); assert.equal(sidewaysWidth(844, 400), 400);
  const mac = { w: 1440, h: 1200, safe }, tall = testsPlace(mac, deviceClass(mac.w, mac.h));
  assert.equal(tall.rect.h, SIDE_MAX_H, 'the side card grows to the room it has, up to 760 px');
  const ls = { w: 844, h: 390, safe: { top: 0, right: 47, bottom: 21, left: 47 } }, dl = deviceClass(ls.w, ls.h);
  assert.equal(dl, 'phone-landscape');
  assert.ok(Math.abs(testsPlace(ls, dl).rect.w - 379.8) < 1e-9); assert.equal(testsPlace(ls, dl, { widthPx: 430 }).rect.w, 430, 'the divider\'s width is kept');
  assert.ok(testsPlace(ls, dl).rect.h > 150, 'a phone held sideways has the laptop\'s foot, not the thumb dock\'s (the card was 134 px tall)');
  assert.deepEqual(sheetStops('phone-portrait', 844, 600), [Math.round(HALF_SHARE * 844), 600], 'Half is 2D\'s 520 px, held under HALF_SHARE of the screen');
  // (and never nearer Full than WANT_CLEAR, the share included: Mohammad, 4 Dec 2026, "Half stops 100 px under Full", bug hunt S1)
  assert.deepEqual(sheetStops('phone-portrait', 1200, 600), [600 - WANT_CLEAR, 600]);
  assert.deepEqual(sheetStops('phone-portrait', 1200, 800), [TESTS_HALF_PX, 800]);
  assert.deepEqual(sheetStops('phone-portrait', 844, 400), [400 - WANT_CLEAR, 400], 'Half is 90 % of the room at most, and WANT_CLEAR under Full');
  assert.deepEqual(sheetStops('tablet-portrait', 1180, 900), [531, 732]);
  assert.equal(testsHalfPx(600, 520, true), 600 - 200 - 56 - 6, 'the vessel card above takes its strip, the figure keeps its band');
  const phone = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, dp = deviceClass(phone.w, phone.h);
  const half = testsPlace(phone, dp), full = testsPlace(phone, dp, { sheetSize: 1 });
  assert.equal(half.rect.h, half.stops![0]); assert.equal(full.rect.h, full.stops![1]); assert.equal(half.rect.y + half.rect.h, full.rect.y + full.rect.h, 'both stops stand on the same foot');
  const focus = testsPlace(mac, deviceClass(mac.w, mac.h), { focus: true });
  assert.ok(focus.focus && focus.rect.w > 1400 && focus.rect.x < 20, 'a focused instrument fills the screen but for the bars');
  assert.deepEqual(sideVars(500, 700, 1), { plot: 380, square: 380 }); assert.deepEqual(sideVars(500, 700, 2), { plot: 260, square: 380 }); assert.deepEqual(sideVars(300, 300, 2), { plot: 190, square: 220 });
});

test('the card\'s store: a tab shows one instrument, a second one is picked, Esc steps back, the divider\'s size is kept', () => {
  const s = () => useTests.getState();
  s().close();
  s().show('doppler');
  assert.ok(s().open && s().pane === 'doppler' && s().second === null);
  s().toggleSecond(); assert.ok(s().picking, 'the tabs wait for a second instrument');
  s().pickSecond('hvpg'); assert.ok(!s().picking && s().second === 'hvpg' && s().pane === 'doppler');
  s().pickSecond('doppler'); assert.equal(s().second, 'hvpg', 'the open tab is not its own second');
  s().show('abdomen'); assert.equal(s().second, null, 'a tapped tab shows that instrument alone');
  s().show('profile'); s().show('hvpg', { alongside: true }); assert.equal(s().second, 'hvpg');
  s().show('profile'); assert.equal(s().second, 'hvpg', 'the open tab shown again keeps the second one');
  s().toggleSecond(); assert.equal(s().second, null, 'with two up, back to one');
  s().toggleSecond(); s().back(); assert.ok(!s().picking && s().open, 'Esc ends a pick first');
  s().setState('focus'); s().back(); assert.ok(s().state === 'open' && s().open, 'Esc takes a focused instrument back to open');
  s().back(); assert.ok(!s().open, 'then closes the card');
  s().setSize({ w: 410 }); assert.equal(s().widthPx, 410); s().setSize({ h: 0.5 }); assert.equal(s().heightRatio, 0.5); assert.equal(s().widthPx, 410);
  s().setSize({ w: null, h: null });
  s().close(); s().setSheetSize(1); s().toggle(); assert.equal(s().sheetSize, 0, 'the sheet opens at Half each time');
  s().close();
});

test('.app wears what the card tells it: dock-open, instrument-focus, tests-grad on the panes that show the HVPG and PPG, dock-side while the card is on the right', () => {
  const base = { open: true, pane: 'doppler' as const, second: null, focus: false, side: true };
  assert.equal(appClasses({ ...base, open: false }), '');
  assert.equal(appClasses(base), ' dock-open dock-side');
  assert.equal(appClasses({ ...base, pane: 'readouts' }), ' dock-open tests-grad dock-side');
  assert.equal(appClasses({ ...base, second: 'hvpg', side: false }), ' dock-open tests-grad');
  assert.equal(appClasses({ ...base, focus: true, side: false }), ' dock-open instrument-focus');
  assert.deepEqual([...GRADIENT_PANES].sort(), ['hvpg', 'readouts']);
  const shell = read('src/ui/shell/Shell.tsx');
  assert.ok(shell.includes('useTestsAppClasses()') && shell.includes('${testsCls}'), 'the shell puts them on .app');
  assert.ok(layer.includes('publishSideWidth(app, open && !away && side ? place.rect.w : null)'), '--side-ws-w follows the card\'s width');
});

test('the head\'s status: nothing while it runs, Paused, the day count (2D dayText); the Doppler\'s vessel is never named beside the title (its menu names it, 4 Dec W7)', () => {
  assert.equal(statusWords(true, 0), ''); assert.equal(statusWords(false, 0), 'Paused'); assert.equal(statusWords(true, 41), 'Day 41'); assert.equal(statusWords(false, 41), 'Paused · Day 41');
  assert.ok(!layer.includes('sub={status.vessel}') && !layer.includes('dop-on'), 'no vessel beside the title');
});

test('the layer builds the card the 2D dock does: the divider, the grab handle, the title and status, the pick hint, the staged and leaving panes', () => {
  // (the title, its vessel line, the status and the tabs' slot markers are drawn by the one panel head, surface/PanelHead.tsx and Tabs.tsx)
  const head = read('src/ui/surface/PanelHead.tsx'), tabs = read('src/ui/surface/Tabs.tsx');
  assert.ok(layer.includes('titleClass="dock-title"') && head.includes('className={`card-title${titleClass'), 'the card has dock-title card-title');
  for (const c of ['dt-l', 'card-meta']) assert.ok(head.includes(c), `the head draws ${c}`);
  assert.ok(tabs.includes('data-slot'), 'the tabs carry data-slot');
  for (const c of ['workspace-divider', 'role="separator"', 'sheet-grab', 'workspace-live', 'instr-hint', 'dock-pane', 'slot:', 'picking']) assert.ok(layer.includes(c), `the card has ${c}`);
  for (const c of ['active staging', 'swipe-peer', "' landed'", 'pane-out']) assert.ok(layer.includes(c), `a pane can be ${c}`);
  assert.ok(layer.includes('usePaneSwap(') && layer.includes('attachTabSwipe(') && layer.includes('attachSheetPull(') && layer.includes('attachDivider(') && layer.includes('runSegGlide()') && layer.includes('handOver('), 'every piece is wired');
  assert.ok(/onWarm: \(id\) => \{ need\(id as PaneId\); \}/.test(layer) && /onPointerEnter=\{warm\} onPointerDown=\{warm\} onFocus=\{warm\}/.test(tabs), 'a tab asks for its instrument as the pointer or a finger arrives, and on focus');
  const swap = read('src/ui/tests/dock/swap.ts');
  assert.ok(swap.includes('STAGE_MAX = 320') && swap.includes("clock.on('tags'") && swap.includes('n >= 2'), 'two frames, at most 320 ms, then the swap');
  assert.ok(!swap.includes('tabOf'), 'every pane is a tab of its own: no swap in place, every change stages and fades');
  assert.ok(!/requestAnimationFrame/.test(swap + read('src/ui/surface/tab-swipe.ts') + read('src/ui/surface/sheet-pull.ts') + read('src/ui/tests/dock/resize.ts')), 'no raw requestAnimationFrame: the clock');
  // the 2D sheets that style the states are the ones copied
  const css = ['app-07-floating', 'app-10-thumb-dock'].map((f) => read(`src/ui/styles/${f}.css`)).join('\n');
  for (const c of ['.dock-pane.pane-out:not(.active)', '.dock-pane.swipe-peer', '.staging', '.dock-guide', '.workspace-divider']) assert.ok(css.includes(c), `the lifted 2D CSS styles ${c}`);
});

test('lazy instruments: a tab for one still on its way waits for it; the ones built in are never waited for', () => {
  // (Ascites is lazy since its pressure dial is a chart again, Mohammad 3 Dec 2026: the charts' code is not in the boot entry)
  assert.equal(need('readouts'), null);
  assert.deepEqual(TABS.filter((id) => !['readouts'].includes(id)), ['profile', 'hvpg', 'doppler', 'endoscopy', 'abdomen', 'kidney', 'fibroscan', 'trials']);
});

// ── stand-in elements and touches ──
type Fn = (e: unknown) => void;
function el(extra: Record<string, unknown> = {}) {
  const on = new Map<string, Fn[]>(), style: Record<string, unknown> = { setProperty(k: string, v: string) { style[k] = v; }, removeProperty(k: string) { delete style[k]; } };
  return Object.assign({
    nodeType: 1, parentElement: null, scrollWidth: 0, clientWidth: 0, style, dataset: {}, matches: () => false, closest: () => null, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    addEventListener(t: string, f: Fn) { (on.get(t) ?? on.set(t, []).get(t)!).push(f); }, removeEventListener(t: string, f: Fn) { on.set(t, (on.get(t) ?? []).filter((x) => x !== f)); },
    fire(t: string, e: Record<string, unknown> = {}) { for (const f of on.get(t) ?? []) f(e); },
  }, extra);
}
const touch = (el0: unknown, x: number, y: number) => ({ target: el0, touches: [{ clientX: x, clientY: y }], cancelable: true, preventDefault() {} });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('a sideways drag pages to the next tab and a short one springs back; nothing moves in a card with two instruments up', async () => {
  const body = el(), a = el(), b = el(), cur = { id: 'profile', peer: null as string | null, landed: null as string | null, begun: 0, finished: 0 };
  let enabled = true;
  // (the one tab swipe, surface/tab-swipe.ts, as the Tests card wires it)
  const api: TabSwipeApi<PaneId> = {
    enabled: () => enabled, tabs: () => TABS, open: () => cur.id as PaneId, ready: () => true, width: () => 400, scrollers: false,
    peer: (id) => { cur.peer = id; return id ? b as unknown as HTMLElement : null; }, active: () => a as unknown as HTMLElement,
    begin: () => { cur.begun++; }, finish: () => { cur.finished++; }, land: (id) => { cur.landed = id; },
  };
  const off = attachTabSwipe(body as unknown as HTMLElement, api);
  // (a slow drag: the finger rests before it lifts, so only how far it went counts)
  const drag = async (to: number) => { body.fire('touchstart', touch(body, 300, 100)); body.fire('touchmove', touch(body, 300 - 20, 102)); await sleep(100); body.fire('touchmove', touch(body, 300 - to, 104)); await sleep(100); body.fire('touchend', {}); };
  await drag(260);   // 260 of 400 px: past a third
  assert.equal(cur.peer, 'profile' === cur.id ? TABS[1] : null, 'the next tab\'s pane is built beside the finger');
  await sleep(450);
  assert.equal(cur.landed, TABS[1], 'let go far out, it lands on the next tab');
  assert.equal(cur.finished, 1);
  cur.landed = null; cur.peer = null;
  await drag(60);   // a short drag, slow
  await sleep(450);
  assert.equal(cur.landed, null, 'a short drag springs back'); assert.equal(cur.peer, null, 'and takes the neighbour away');
  enabled = false; cur.begun = 0;
  await drag(260);
  assert.equal(cur.begun, 0, 'a card with two instruments does not page');
  off();
});

test('a vertical pull settles the sheet at Peek, Half or Full, or closes it past Peek; a pull that goes sideways is the swipe\'s', async () => {
  const card = el(), pos = el();
  const calls: string[] = [];
  let size: 0 | 1 | 2 = 0;
  // (the one pull of every phone panel, surface/sheet-pull.ts; the Tests store's sizes are 0 Half, 1 Full, 2 Peek)
  const AT = ['half', 'full', 'peek'] as const, N = { half: 0, full: 1, peek: 2 } as const;
  const off = attachSheetPull(card as unknown as HTMLElement, pos as unknown as HTMLElement, {
    enabled: () => true, heights: () => ({ h0: size === 1 ? 700 : size === 2 ? 72 : 520, half: 520, full: 700, peek: 72, at: AT[size] }),
    setSize: (d) => { size = N[d]; calls.push(`size ${N[d]}`); }, close: () => { calls.push('close'); },
  });
  // (slow pulls: the finger rests before it lifts, so only how far it went counts; a flick has its own case below)
  const ptr = (target: unknown, x: number, y: number) => ({ target, pointerId: 1, pointerType: 'touch', button: 0, buttons: 1, clientX: x, clientY: y });
  const pull = async (dy: number, dx = 0, flick = false) => {
    card.fire('pointerdown', ptr(card, 200, 400)); card.fire('pointermove', ptr(card, 200 + dx / 2, 400 + dy / 2)); if (!flick) await sleep(100);
    card.fire('pointermove', ptr(card, 200 + dx, 400 + dy)); if (!flick) await sleep(100); card.fire('pointerup', ptr(card, 200 + dx, 400 + dy));
  };
  await pull(-90); await sleep(450);
  assert.deepEqual(calls, ['size 1'], 'a pull up from Half goes to Full');
  await pull(80); await sleep(450);
  assert.deepEqual(calls, ['size 1', 'size 0'], 'a pull down from Full settles at Half, whatever its speed');
  calls.length = 0;
  await pull(-20); await sleep(450);
  assert.deepEqual(calls, [], 'a short pull up eases back');
  await pull(15, 200); await sleep(450);
  assert.deepEqual(calls, [], 'a sideways move is left to the swipe');
  await pull(200); await sleep(450);
  assert.deepEqual(calls, ['size 2'], 'a pull down from Half short of Peek rests at Peek (approved decision 4: Peek, Half and Full for every phone panel)');
  await pull(-60); await sleep(450);
  assert.deepEqual(calls, ['size 2', 'size 0'], 'a pull up from Peek brings it back to Half');
  calls.length = 0;
  await pull(460); await sleep(450);
  assert.deepEqual(calls, ['close'], 'a pull down from Half past Peek closes the card in that one pull (owner, 20 Nov: close in one pull)');
  assert.equal((pos as unknown as { dataset: Record<string, string> }).dataset.swiped, '', 'and it is marked as pulled shut: it is already out of sight, so it plays no leave of its own');
  size = 0; calls.length = 0;
  await pull(30, 0, true); await sleep(450);
  assert.deepEqual(calls, [], 'a short pull, even a quick one, is not a flick past 40 px: it eases back');
  const field = el({ closest: (sel: string) => (/input/.test(sel) ? field : null) });
  card.fire('pointerdown', ptr(field, 200, 400)); card.fire('pointermove', ptr(field, 200, 480)); card.fire('pointerup', ptr(field, 200, 480)); await sleep(30);
  assert.deepEqual(calls, [], 'a field keeps its own drag');
  off();
});

test('the divider: the track keys size the card (Right and Up larger, Left and Down smaller), Home and End the bounds; a fixed side card has none', () => {
  const d = el(), got: { w?: number | null; h?: number | null }[] = [];
  let side = true, fixed = false;
  const off = attachDivider(d as unknown as HTMLElement, {
    side: () => side, fixed: () => fixed, card: () => ({ x: 400, y: 70, w: 380, h: 200 }), stage: () => ({ W: 844, H: 390, sheetMax: 300 }), widthPx: () => null, heightRatio: () => 0.5, set: (o) => got.push(o),
  });
  const key = (k: string) => d.fire('keydown', { key: k, shiftKey: false, preventDefault() {} });
  // (07 interactions I-31: the number a screen reader says is the card's size, so the arrows that raise a slider raise it: Right and Up larger)
  key('ArrowRight'); key('ArrowLeft'); key('PageUp'); key('Home'); key('End');
  assert.deepEqual(got.map((o) => o.w), [420, 340, 844 * 0.62, 360, 844 * 0.62].map((w) => Math.max(320, w)), 'wider to the right, narrower to the left, five steps a page (held to the 62 % most), 360 px, 62 % of the stage');
  got.length = 0; side = false;
  key('ArrowUp'); key('ArrowDown'); key('ArrowRight'); key('PageDown'); key('Home'); key('End');
  assert.deepEqual(got.map((o) => o.h), [0.55, 0.45, 0.55, 0.25, 0.25, 0.75], 'a tenth more, less; the bounds');
  got.length = 0; side = true; fixed = true; key('ArrowLeft');
  assert.deepEqual(got, [], 'the fixed width on a Mac and an iPad on its side is not dragged (owner, 6 Nov 2026)');
  assert.equal(sheetHeightOf(844, 600, 0.25), 211); assert.equal(sheetHeightOf(844, 300, 0.75), 300); assert.equal(sheetHeightOf(400, 600, 0.25), 180);
  off();
});

test('the glide finds the one chosen button of a control (a fold\'s ghost, a hidden button or two chosen are none), and a turn of the device puts a scroller back to its top', () => {
  const btn = (pressed: boolean, o: Record<string, unknown> = {}) => ({ localName: 'button', hidden: false, dataset: {}, matches: () => pressed, ...o });
  assert.equal(chosen({ children: [btn(false), btn(true), btn(false)] }) !== null, true);
  assert.equal(chosen({ children: [btn(true), btn(true)] }), null);
  assert.equal(chosen({ children: [btn(true, { hidden: true })] }), null);
  assert.equal(chosen({ children: [btn(true, { dataset: { ghost: '' } })] }), null);
  const keep: { mode?: string } = {}, top = { scrollTop: 40 };
  assert.equal(handOver(keep, 'side', [top]), false); assert.equal(top.scrollTop, 40, 'the first placement keeps the scroll');
  assert.equal(handOver(keep, 'sheet', [top, null]), true); assert.equal(top.scrollTop, 0);
});

test('a phone\'s Half is 2D\'s (about 90 % of the room, 520 px at most) held under HALF_SHARE of the screen: a pane has its content and the card does not open high up', () => {
  const H = 812, R = H - 100 - 90 - 22;
  const [half, full] = sheetStops('phone-portrait', H, R);
  assert.equal(full, Math.round(R));
  assert.ok(half >= 380 && half <= TESTS_HALF_PX, `Half ${half} is a pane's worth`);
  assert.ok(half <= Math.round(HALF_SHARE * H));
  assert.equal(sheetStops('phone-portrait', 1400, 1200)[0], TESTS_HALF_PX);
  // a remembered side-card ratio or a content height never sets a sheet's height: it has its two stops (and Peek)
  const phone = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, dp = deviceClass(phone.w, phone.h);
  assert.equal(testsPlace(phone, dp, { heightRatio: 0.9 }).rect.h, testsPlace(phone, dp).rect.h);
  assert.equal(testsPlace(phone, dp, { contentH: 150 }).rect.h, testsPlace(phone, dp).rect.h);
});

test('the figure is framed in a room as large as the full one, moved to the middle of what the card leaves: opening a card pans, never zooms', async () => {
  const { panRoom } = await import('../src/ui/tests/place.ts');
  const phone = { w: 390, h: 844, safe: { top: 47, right: 0, bottom: 34, left: 0 } }, dp = deviceClass(phone.w, phone.h);
  const room = { x: 0, y: 60, w: 390, h: 640 }, pl = testsPlace(phone, dp);
  const r = panRoom(room, pl);
  assert.equal(r.w, room.w); assert.equal(r.h, room.h, 'the same size: the same zoom');
  assert.ok(r.y < room.y, 'the middle moved up to the free part');
  assert.deepEqual(panRoom(room, null), room);
});
