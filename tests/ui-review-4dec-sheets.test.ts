// The 4 Dec 2026 UI review, the rows this thread owns (reviews/2026-12-04-ui/RECS.md "Routing of defects"): sheet sizes (L-01, L-05, L-06, L-10, L-13, K-11) and the shared
// gestures (K-21, K-22; K-13 is tests/tests-pull-claim.test.ts). Each rule is checked on every size it runs on, his phones and iPads first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stylesheets, parseCss } from './css-parse.ts';
import { centredBox, cardColumn } from '../src/ui/layout/plan.ts';
import { cardWidth } from '../src/ui/layout/card-rules.ts';
import { COL_SHARE, COL_INSET, PHONE_EDGE, TOP_GAP } from '../src/ui/layout/column.ts';
import { testsPlace } from '../src/ui/tests/place.ts';
import { abBellyWant } from '../src/ui/tests/pane-need.ts';
import { panelBand, PANEL_TOP_GAP, PANEL_GAP } from '../src/ui/surface/panel-place.ts';
import { topBarH, layoutClass } from '../src/ui/shell/room.ts';
import { deviceClass, type Viewport } from '../src/ui/layout/device.ts';
import { grabStep, oneStop } from '../src/ui/surface/sheet-stops.ts';
import { holdArms } from '../src/ui/shell/play-hold.ts';
import { talkHistory } from '../src/ui/shell/talk-history.ts';

const vp = (w: number, h: number, top: number, bottom: number, side = 0): Viewport => ({ w, h, safe: { top, right: side, bottom, left: side } });
const PHONES: Record<string, Viewport> = { 'iPhone 18 Pro': vp(402, 874, 62, 34), 'iPhone 18 Pro Max': vp(440, 956, 62, 34) };
const IPADS: Record<string, Viewport> = { 'iPad mini': vp(744, 1133, 24, 20), 'iPad Air': vp(820, 1180, 24, 20), 'iPad Pro 13': vp(1032, 1376, 24, 20) };
const WIDE: Record<string, Viewport> = { 'Mac 1440': vp(1440, 900, 0, 0), 'Mac 1280': vp(1280, 800, 0, 0), 'iPad Air sideways': vp(1180, 820, 24, 20) };
const rules = stylesheets().flatMap(([f, css]) => parseCss(f, css));
const declOf = (sel: string, prop: string, layout?: string) =>
  rules.find((r) => r.sel === sel && (!layout || !!r.layouts?.includes(layout)) && r.decls.some((d) => d.prop === prop))?.decls.find((d) => d.prop === prop)?.value;

test('L-01: a talk\'s stacked panel stands under the safe top (the island), never 8 px from the screen\'s top, and stays clear of the pill', () => {
  for (const [name, v] of Object.entries(PHONES)) for (const kind of ['outline', 'check', 'table'] as const) {
    const c = centredBox(v, 'panel', kind);
    assert.ok(c.top >= v.safe.top, `${name} ${kind}: top ${c.top} under the safe top ${v.safe.top}`);
    assert.equal(c.foot, c.top + c.room);
    assert.ok(c.room > 400, `${name} ${kind}: ${c.room} px of room`);
  }
});

test('L-06: the touch context sheet on a wide screen or a sideways phone stands over the home bar, with no empty band inside it', () => {
  for (const layout of ['wide', 'phone-side']) {
    assert.equal(declOf('.fcm[data-mode="sheet"]', 'bottom', layout), 'calc(var(--safe-b, 0px) + var(--sp-2))', layout);
    assert.equal(declOf('.fcm[data-mode="sheet"]', 'padding-bottom', layout), '0', layout);
  }
});

test('L-13: the upright iPad\'s 70 % column is one number: the planner, the card width, the Tests sheet, Ascites\' belly and --col-inset', () => {
  assert.equal(COL_SHARE, 0.7); assert.equal(COL_INSET, 0.15);
  assert.equal(declOf(':root', '--col-inset'), `${Math.round(COL_INSET * 100)}%`);
  for (const [name, v] of Object.entries(IPADS)) {
    assert.equal(cardColumn(v).w, Math.round(v.w * COL_SHARE), name);
    assert.equal(cardWidth(v.w, v.h, 'tab'), v.w * COL_SHARE, name);
    const t = testsPlace(v, deviceClass(v.w, v.h));
    assert.equal(t.rect.w, Math.round(v.w * COL_SHARE), `${name}: the Tests sheet`); assert.equal(t.rect.x, Math.round(v.w * COL_INSET), name);
    assert.equal(abBellyWant(v.w) >= 96, true);
  }
});

test('L-05: one phone edge, 8 px from the safe inset, for the dock, every sheet, the action card, the case sheet and card and the context sheet', () => {
  assert.equal(PHONE_EDGE, 8);
  assert.equal(declOf(':root', '--edge-phone'), 'var(--sp-2)');
  const edge = (sel: string, layout?: string) => {
    const l = declOf(sel, 'left', layout) ?? '';
    assert.match(l, /var\(--edge-phone\)/, `${sel}: left ${l}`);
  };
  // (the dock's sides are tokens.css --dock-l and --dock-r, which are the phone edge from the safe inset: tests/dock-sides-one.test.ts)
  assert.equal(declOf('.vdock', 'left', 'phone'), 'var(--dock-l)');
  assert.match(declOf(':root', '--dock-l') ?? '', /var\(--edge-phone\)/);
  assert.match(declOf(':root', '--dock-r') ?? '', /var\(--edge-phone\)/);
  edge('.ac-card[data-bottom]');
  edge('.cs-card.cs-sheet');
  edge('html.thumb-ui .fcm[data-mode="sheet"]');
  edge('html.thumb-ui .umenu.sheet');
  // (Treat, History, Compare and Why: the one shell sheet rule, whose left is the iPad column's or the phone edge)
  assert.match(declOf('.sh-root[data-bottom="true"][data-mode="free"] .sh-sheet', 'left') ?? '', /var\(--edge-phone\)/);
  // the planner: the Tests sheet, a talk's cards and a phone's case card stand at the same edge
  for (const [name, v] of Object.entries(PHONES)) {
    const t = testsPlace(v, 'phone-portrait');
    assert.equal(t.rect.x, v.safe.left + PHONE_EDGE, `${name}: the Tests sheet`);
    assert.equal(cardColumn(v).left, PHONE_EDGE, `${name}: a talk's cards`);
    assert.equal(centredBox(v, 'case').w, v.w - 2 * PHONE_EDGE, `${name}: the case card`);
  }
});

test('L-10: on a wide screen every panel and the Tests card stand 12 px under the top bar, the panels\' own gap', () => {
  assert.equal(TOP_GAP, PANEL_GAP); assert.equal(PANEL_TOP_GAP, 12);
  for (const [name, v] of Object.entries(WIDE)) {
    const d = deviceClass(v.w, v.h), band = panelBand(v, d), bar = v.safe.top + topBarH(v, layoutClass(false));
    assert.equal(band.top, bar + 12, name);
    const t = testsPlace(v, d);
    if (t.kind === 'side') assert.equal(t.rect.y, v.safe.top + topBarH(v, d) + 12, `${name}: the Tests card`);
  }
});

test('K-11: a one-stop sheet\'s grab tap moves nothing (Half is Full); a two-stop sheet\'s goes Half to Full and back, Peek to Half', () => {
  const one = { half: 500, full: 500 }, two = { half: 400, full: 500 };
  assert.ok(oneStop(one)); assert.ok(!oneStop(two));
  assert.equal(grabStep('half', one), 'half'); assert.equal(grabStep('full', one), 'full'); assert.equal(grabStep('peek', one), 'half');
  assert.equal(grabStep('half', two), 'full'); assert.equal(grabStep('full', two), 'half'); assert.equal(grabStep('peek', two), 'half');
  assert.equal(grabStep('half'), 'full', 'with no stops given, as before');
});

test('K-22: holding Play opens speed only for a finger or a pen on the main button, never a slow mouse click or another button', () => {
  assert.equal(holdArms({ pointerType: 'touch', button: 0 }), true);
  assert.equal(holdArms({ pointerType: 'pen', button: 0 }), true);
  assert.equal(holdArms({ pointerType: 'mouse', button: 0 }), false);
  assert.equal(holdArms({ pointerType: 'touch', button: 2 }), false);
});

test('K-21: a talk keeps one history entry: the browser\'s Back (a Safari tab\'s edge swipe) goes back one slide and the entry comes back; when the talk ends the entry goes and the address is cleaned', () => {
  let on = false, slide = 5, cleaned = 0;
  const stack: unknown[] = [null];
  const fire: (() => void)[] = [];
  const history = {
    get state() { return stack[stack.length - 1]; },
    pushState(s: unknown) { stack.push(s); },
    back() { if (stack.length > 1) { stack.pop(); fire.forEach((f) => f()); } },
  } as unknown as Pick<History, 'pushState' | 'back' | 'state'>;
  const h = talkHistory({ history, listen: (f) => { fire.push(f); return () => {}; }, href: () => '/x' }, { on: () => on, back: () => { slide--; }, clean: () => { cleaned++; } });
  h.sync(); assert.equal(stack.length, 1, 'no talk: no entry');
  on = true; h.sync(); assert.equal(stack.length, 2, 'a talk: one entry');
  h.sync(); assert.equal(stack.length, 2, 'one entry, however often it is told');
  // the browser's Back
  history.back();
  assert.equal(slide, 4, 'back one slide'); assert.equal(stack.length, 2, 'the entry is put back');
  history.back(); assert.equal(slide, 3);
  // the talk ends with ✕: the entry goes, the address is cleaned, nothing moves back a slide
  on = false; h.sync();
  assert.equal(stack.length, 1); assert.equal(slide, 3); assert.equal(cleaned, 1);
  h.off();
});
