// The dock (play bar and key readouts) is the timeline's markup under the stylesheets themselves (src/ui/styles): the class names, the structure
// and the numbers of app-07-floating.css, app-08-cards.css and app-09-tests.css (the later file wins). The numbers are looked up in the copied CSS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { planDock, usableRow, PAIR_GAP, SIDE_PILL_H, type DockWidths } from '../src/ui/shell/dock-fit.ts';
import { footHeight, layoutVars } from '../src/ui/shell/room.ts';
import { layoutClassOf } from '../src/ui/layout/layout-class.ts';
import { loadRules, resolve, matches, node } from '../scripts/css-cascade.mjs';
import type { Viewport } from '../src/ui/layout/device.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const FILES = ['app-07-floating.css', 'app-08-cards.css', 'app-09-tests.css'];
const css = FILES.map((f) => readFileSync(join(root, 'src/ui/styles', f), 'utf8')).join('\n');
const tsx = readFileSync(join(root, 'src/ui/shell/Dock.tsx'), 'utf8') + readFileSync(join(root, 'src/ui/shell/PlayBar.tsx'), 'utf8');   // (the dock's frame first, then the row and the strip it holds)

// [what, a line of dock.css that holds it, a line of the CSS that holds it]
const NUMBERS: [string, RegExp, RegExp][] = [
  ['the timeline row is 60 px high', /\.stage-bar\.bottom \{ grid-area: tl; height: 60px; padding: 0 8px 0 12px;/, /\.vdock \.stage-bar\.bottom \{ grid-area: tl; height: 60px; background: transparent; padding: 0 8px 0 12px;/],
  ['the readouts are clamp(440px, 38vw, 580px) wide from 1100 px', /clamp\(440px, 38vw, 580px\)/, /clamp\(440px, 38vw, 580px\)/],
  ['the split is 40 px high with 3 px inside it and 2 px between speed and play', /\.tl-split \{ display: flex; align-items: stretch; height: 40px; padding: 3px; gap: 2px;/, /\.tl-split \{ --split-r: var\(--r-inner\); --inset: 3px; height: 40px; padding: var\(--inset\); gap: 2px;/],
  // (type ladder R5, 3 Dec 2026: speed's 12 px is the --t-cap role, tokens.css, checked below)
  ['speed is 44 px wide', /width: 44px; min-width: 44px/, /width: 44px; min-width: 44px; padding: 0 1px 0 0; font-size: var\(--t-cap\)/],
  ['play is 46 px wide', /\.ib\.play \{ width: 46px;/, /\.timeline \.tl-split \.ib\.play, \.vdock \.tl-split \.ib\.play \{ width: 46px;/],
  ['jump, History and Compare are 36 px quiet icon buttons', /width: 36px; height: 36px; min-width: 0; padding: 0; gap: 0;/, /\.vdock :is\(\.tl-ff, \.tl-pin\) \{ position: relative; flex: none; width: var\(--hit\); height: var\(--hit\); min-width: 0; padding: 0; gap: 0;/],
  // (type ladder R5 second pass, 0e9131b6, 3 Dec 2026: the clock is the --t-lab role, 14 px on a Mac and iPad landscape; docs/approved/type.md)
  ['the clock is --t-lab, 600, at least 3.4em, right aligned', /\.tl-time \{ flex: none; min-width: 3\.4em; font: 600 14px/, /\.vdock \.tl-time \{ flex: none; min-width: 3\.4em; font-size: var\(--t-lab\); font-weight: 600; color: var\(--text-2\); text-align: right; \}/],
  // (the History count badge, .tl-hc, left with the History button and its dead rule with the dead-code sweep, 3 Dec 2026)
  ['a phone: the timeline row is 52 px and the readouts stand above it', /height: 52px; padding: 0 6px;/, /\.vdock \.stage-bar\.bottom \{ height: 52px; padding: 0 6px; \}/],
];

test('the dock keeps the numbers (in the copied stylesheets)', () => {
  for (const [what, , theirs] of NUMBERS) assert.match(css, theirs, `the copied CSS no longer says: ${what}`);
  assert.match(readFileSync(join(root, 'src/ui/styles/tokens.css'), 'utf8'), /--t-cap: 12px;/, 'speed\'s --t-cap is 12 px');
});

test('the play bar has the timeline\'s structure and class names', () => {
  for (const c of ['vdock', 'stage-bar bottom', 'timeline', 'tl-left', 'tl-split', 'tl-speed', 'ib play', 'tl-restart', 'tl-time', 'tl-t-long', 'tl-t-short', 'tl-jumps', 'tl-ff', 'tl-chart', 'tl-pin', 'readouts', 'metric inert primary'])
    assert.ok(tsx.includes(c), `PlayBar.tsx has no .${c}`);
  // the order of the row: split and restart, the clock, jump ahead, Chart, Compare
  const at = (s: string) => tsx.indexOf(s);
  assert.ok(at('className="tl-left"') < at('className="tl-time"') && at('className="tl-time"') < at('className="tl-jumps"') && at('className="tl-jumps"') < at('className="tl-pin tl-chart"') && at('className="tl-pin tl-chart"') < at('className="tl-pin"'));
  // one Chart entry: History's own button is gone (chart-home)
  assert.ok(!tsx.includes('tl-hist'), 'PlayBar.tsx still has a History button');
  // the strip comes after the row in the markup (the grid puts it right, or above on a phone)
  assert.ok(at('<Timeline') < at('<Readouts'));
});

test('Restart is in the page and hidden; the Chart pin shows on every size', () => {
  assert.match(css, /\.tl-restart[^{]*\{[^}]*display: none/);
  assert.doesNotMatch(css, /\.vdock \.tl-chart \{[^}]*display: none/);
});

// H4 (audit, 20 Dec): a phone held sideways had the view selector at the right of a dock centred by a guessed 99 px, so Anatomy to Sinusoid ran off the screen (667 and 844 wide). The two now share
// one plan from their own widths: one row when it fits the usable width, else the pill over the dock, else over a dock that has dropped its readings. Every control stays inside the usable width.
const SIDEWAYS: [number, number][] = [[568, 320], [667, 375], [736, 414], [812, 375], [844, 390], [932, 430]];
test('sideways phone: dock and view pill lie inside the usable width at every size, with and without insets, long clocks included', () => {
  let rows = 0, stacked = 0, compact = 0;
  for (const [w, h] of SIDEWAYS) for (const inset of [0, 47, 59]) for (const dock of [604, 640, 720]) for (const pill of [263, 271]) {
    const vp: Viewport = { w, h, safe: { top: 0, right: inset, bottom: inset ? 21 : 0, left: inset } };
    assert.equal(layoutClassOf(w, h), 'phone-side', `${w}x${h} is a phone held sideways`);
    const plan = planDock(vp, { dock, pill } as DockWidths), u = usableRow(vp), at = `${w}x${h} inset ${inset} dock ${dock} pill ${pill}: ${plan.mode}`;
    assert.ok(u.x >= inset && u.x + u.w <= w - inset, `${at}: the usable width stays off the safe insets`);
    assert.ok(plan.dock.x >= u.x && plan.dock.x + plan.dock.w <= u.x + u.w, `${at}: the dock is inside`);
    assert.ok(plan.pill.x >= u.x && plan.pill.x + plan.pill.w <= u.x + u.w, `${at}: the pill is inside`);
    if (plan.mode === 'pair') {
      rows++;
      assert.equal(plan.pill.x - (plan.dock.x + plan.dock.w), PAIR_GAP, `${at}: the pill stands one gap beside the dock`);
      assert.ok(Math.abs((plan.dock.x - u.x) - (u.x + u.w - plan.pill.x - plan.pill.w)) <= 1, `${at}: the pair is centred in the usable width`);
      assert.equal(plan.dock.w, dock, `${at}: the dock keeps its own width`);
    } else {
      plan.mode === 'stack' ? stacked++ : compact++;
      assert.ok(dock + PAIR_GAP + pill > u.w, `${at}: the pill only stands over the dock when the row does not fit`);
      assert.equal(plan.mode === 'compact', dock > u.w, `${at}: the readings leave only when the dock alone is wider than the room`);
    }
    // (the foot room.ts reserves under the camera and the sheets holds the whole of it, the pill over the dock included)
    assert.ok(plan.bounds.y >= h - vp.safe.bottom - footHeight('desktop'), `${at}: the reserved foot holds the dock and the pill`);
    assert.ok(plan.bounds.y + plan.bounds.h <= h - vp.safe.bottom && plan.bounds.x >= u.x && plan.bounds.x + plan.bounds.w <= u.x + u.w, `${at}: the bounds are on the screen`);
    assert.equal(plan.bounds.h, plan.mode === 'pair' ? 52 : 52 + PAIR_GAP + SIDE_PILL_H, `${at}: the bounds are the row's height, or with the pill over it`);
    assert.equal(layoutVars(vp, 'desktop', plan)['--dock-pair-x'], `${Math.round(plan.bounds.x)}px`, `${at}: the bounds are published`);
  }
  assert.ok(rows > 0 && stacked > 0 && compact > 0, `the sweep meets every arrangement (${rows} rows, ${stacked} stacked, ${compact} compact)`);
  assert.equal(planDock({ w: 932, h: 430, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, { dock: 604, pill: 263 }).mode, 'pair', 'a wide enough screen keeps the one row');
  assert.equal(planDock({ w: 667, h: 375, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, { dock: 604, pill: 263 }).mode, 'stack', 'the 667 x 375 of the audit stacks (875 px of row in 651)');
  assert.equal(layoutVars({ w: 667, h: 375, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, 'desktop')['--dock-pair-x'], undefined, 'nothing is published without a plan');
});

test('sideways phone: the stylesheet takes each arrangement from the marks, and a card beside the dock still arranges it', () => {
  const all = loadRules(), at = (app: string, el: string, props: string[]) =>
    resolve(all, ['html', 'div.sh-root', app, 'main.stage-wrap', 'div.vdock.float-ui.stage-blocker', ...(el ? [el] : [])], props) as Record<string, string | null>;
  const row = at('div.app', '', ['left', 'right', 'width', 'max-width', 'transform']);
  assert.deepEqual([row.left, row.right, row.width, row['max-width'], row.transform], ['var(--dock-pair-l, var(--dock-l))', 'auto', 'max-content', 'none', 'none'], 'a row: the dock at its measured left, its own width, no half-width shift');
  assert.equal(at('div.app', 'div.nb-views', ['left']).left, `calc(100% + ${PAIR_GAP}px)`, 'a row: the pill one gap past the dock');
  const stack = at('div.app[data-dock-stack]', '', ['left', 'right', 'width', 'max-width', 'transform']);
  assert.deepEqual([stack.left, stack.right, stack.width, stack['max-width'], stack.transform], ['var(--dock-l)', 'var(--dock-r)', 'auto', 'none', 'none'], 'stacked: the dock across the usable width');
  const pill = at('div.app[data-dock-stack]', 'div.nb-views', ['left', 'right', 'bottom']);
  assert.deepEqual([pill.left, pill.right, pill.bottom], ['0', '0', `calc(100% + ${PAIR_GAP}px)`], 'stacked: the pill centred over the dock');
  // (the readings: a rule that hides them for this arrangement matches it; the cascade's flat reading of a print-only `display: none !important` would hide them everywhere, so the match is asked of the rules)
  const hides = (app: string) => all.some((r) => r.file === 'ui/styles/app-11-deck-visuals.css' && r.decls.get('display')?.value === 'none' && matches(r.selector, ['html', 'div.sh-root', app, 'main.stage-wrap', 'div.vdock.float-ui.stage-blocker', 'div.readouts'].map(node)));
  assert.ok(hides('div.app[data-dock-stack][data-dock-compact]'), 'compact: the readings leave the dock');
  assert.ok(!hides('div.app[data-dock-stack]') && !hides('div.app'), 'stacked alone, and a row, keep them');
  assert.equal(at('div.app[data-dock-stack][data-dock-compact]', '', ['grid-template-columns'])['grid-template-columns'], 'minmax(0, 1fr)', 'compact: one column, the play bar alone');
  const side = at('div.app.dock-open.dock-side[data-dock-stack]', '', ['left']);
  assert.equal(side['left:rule']?.split(':')[0], 'ui/tests/dock/dock-side.generated.css', 'a card standing beside the dock sets the dock\'s left, over either arrangement');
});
