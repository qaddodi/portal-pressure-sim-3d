// new-feature: src/ui/a11y (the page's heading outline, docs/accessibility.md "Headings")
// Root cause of "no h1 to h3": titles were styled divs, each surface picking its own element; now h1 app, h2 region/panel/menu/dialog/slide, h3 sections.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { outlineOf, outlineProblems } from '../src/ui/a11y/outline.ts';
import { figureHeading, APP_TITLE } from '../src/ui/a11y/page-headings.ts';
import { PICK_REACH, MIN_TARGET_PX } from '../src/scene/parts/pick-reach.ts';
import { barRoom, viewsInBar } from '../src/ui/shell/views-place.ts';
import { VIEWS } from '../src/ui/shell/views.ts';
import { buildScreen } from '../src/ui/debug/screen/build.ts';
import { app, dom } from './debug-helpers.ts';

test('outlineOf reads native headings and role="heading" with its level, in order', () => {
  const html = '<h1 class="sr-only">App</h1><div role="heading" aria-level="3" class="menu-title">Display</div><h2>Tests &amp; more</h2><h3 class="pz-h"><span>Outline</span></h3>';
  assert.deepEqual(outlineOf(html), [{ level: 1, text: 'App' }, { level: 3, text: 'Display' }, { level: 2, text: 'Tests & more' }, { level: 3, text: 'Outline' }]);
});

test('outlineProblems: no heading, an empty one, a second h1 and a skipped level are named; a reader\'s first heading may be any level', () => {
  assert.deepEqual(outlineProblems([{ level: 1, text: 'App' }, { level: 2, text: 'Figure' }, { level: 3, text: 'Pressure' }, { level: 2, text: 'Readouts' }]), []);
  assert.deepEqual(outlineProblems([{ level: 2, text: 'Search' }]), [], 'a dialog over the page makes the page inert: its h2 is the first heading a reader has');
  assert.deepEqual(outlineProblems([]), ['no heading at all']);
  assert.deepEqual(outlineProblems([{ level: 1, text: 'App' }, { level: 4, text: 'Deep' }]), ['h4 "Deep" follows h1: a level is skipped']);
  assert.deepEqual(outlineProblems([{ level: 1, text: 'A' }, { level: 1, text: 'B' }]), ['more than one h1']);
  assert.deepEqual(outlineProblems([{ level: 1, text: 'A' }, { level: 2, text: '' }]), ['an empty h2']);
});

test('the self-check rule reads that outline off the page and stays quiet when the page has none to read', () => {
  const fires = (headings?: { level: number; text: string }[]) => buildScreen({ app: app(), dom: dom({ a11y: { ...dom().a11y, headings } }), only: undefined }).findings.filter((f: { rule: string }) => f.rule === 'a11y-heading-outline');
  assert.equal(fires([{ level: 1, text: 'App' }, { level: 2, text: 'Figure' }]).length, 0);
  assert.equal(fires([{ level: 1, text: 'App' }, { level: 3, text: 'Skipped' }]).length, 1);
  assert.equal(fires([]).length, 1, 'a page with no heading is a finding');
  assert.equal(fires(undefined).length, 0, 'no outline collected: nothing to judge');
});

test('the figure\'s heading names each of the four views as the view switch does', () => {
  assert.equal(APP_TITLE, 'Portal Pressure Simulator');
  assert.deepEqual(VIEWS.map((v) => figureHeading(v.id)), VIEWS.map((v) => `Figure: ${v.label}`));
  assert.equal(VIEWS.length, 4);
});

test('every surface renders its title as a heading of the level its kind has', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const html = (el: unknown) => renderToStaticMarkup(el as React.ReactElement);
    const { SrHeading, heading, LEVEL } = await server.ssrLoadModule('/src/ui/a11y/headings.tsx');
    assert.deepEqual(outlineOf(html(createElement(SrHeading, { level: LEVEL.app }, 'App'))), [{ level: 1, text: 'App' }]);
    assert.deepEqual(outlineOf(html(createElement('div', { className: 'x', ...heading(LEVEL.section) }, 'Part'))), [{ level: 3, text: 'Part' }]);

    // a panel's head is its h2 even when the title is not drawn (Tests gives it up to the tabs): the markup keeps the h2
    const { PanelHead } = await server.ssrLoadModule('/src/ui/surface/PanelHead.tsx');
    const head = html(createElement(PanelHead, { title: 'Tests', yieldTitle: true, closeLabel: 'Close Tests', onClose() {}, tabs: { variant: 'icon', label: 'Tests', value: 'a', onPick() {}, items: [{ id: 'a', label: 'A', icon: 'catheter' }] } }));
    assert.deepEqual(outlineOf(head), [{ level: 2, text: 'Tests' }]);

    // a menu group's title is an h3 (Settings, Help), under the menu's h2
    const { MenuGroup } = await server.ssrLoadModule('/src/ui/shell/Menu.tsx');
    assert.deepEqual(outlineOf(html(createElement(MenuGroup, { title: 'Display' }, createElement('p', null, 'rows')))), [{ level: 3, text: 'Display' }]);

    // a talk's opening card: the talk's name is the slide's h2, its Outline and Objectives are h3; every other slide's title is an h2 (TeachingCard), never an h1
    const reg = await server.ssrLoadModule('/src/decks/registry.ts');
    const { TitleCard } = await server.ssrLoadModule('/src/ui/cards/TitleCard.tsx');
    const deck = (await reg.loadBuiltin('portal-circulation')) ?? reg.builtinDecks()[0];
    assert.ok(deck, 'a talk to draw');
    const open = outlineOf(html(createElement(TitleCard, { deck, page: 0, pages: 1 })));
    assert.deepEqual(open.map((h) => h.level), deck.objectives.length ? [2, 3, 3] : [2, 3]);
    assert.equal(open[0]!.text, deck.title);
    assert.deepEqual(outlineProblems(open), []);

    // a case, a question and an "your turn" slide have no drawn title: their kicker is the slide's h2
    const { CaseCard } = await server.ssrLoadModule('/src/ui/cards/CaseCard.tsx');
    const read = () => null;
    for (const [slide, kicker] of [[{ id: 'a', vignette: 'A man.' }, 'Case'], [{ id: 'b', question: 'Which?' }, 'Question']] as const) {
      assert.deepEqual(outlineOf(html(createElement(CaseCard, { slide, deck, read }))), [{ level: 2, text: kicker }], kicker);
    }
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});

test('a vessel is a pointer target of at least 24 px in both figures, mouse and touch (WCAG 2.5.8); the keyboard walk\'s buttons are not pointer targets', () => {
  for (const [where, reach] of [['Anatomy mouse', PICK_REACH.body.mouse], ['Anatomy touch', PICK_REACH.body.touch], ['Circuit mouse', PICK_REACH.circuit.mouse], ['Circuit phone', PICK_REACH.circuit.phone]] as const) {
    assert.ok(2 * reach >= MIN_TARGET_PX, `${where}: a tap within ${reach} px of a vessel picks it, a target ${2 * reach} px across`);
  }
});

test('a sideways phone stands the view pill in the top bar only where its width fits the gap (874 and 956 wide do; 200 % zoom on a Mac keeps it above the dock)', () => {
  assert.equal(viewsInBar(barRoom(147, 559), 266), true, '874 x 402');
  assert.equal(viewsInBar(barRoom(148, 641), 269), true, '956 x 440');
  assert.equal(viewsInBar(barRoom(148, 405), 269), false, '720 x 450');
  assert.equal(viewsInBar(500, 0), false, 'a pill with no width yet is not placed');
});
