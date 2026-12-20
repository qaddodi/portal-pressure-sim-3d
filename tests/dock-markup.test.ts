// The dock (play bar and key readouts) is the original timeline's markup under the stylesheets themselves (src/ui/styles): the class names, the structure
// and the numbers of app-07-floating.css, app-08-cards.css and app-09-tests.css (the later file wins). The numbers are looked up in the copied original CSS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const FILES = ['app-07-floating.css', 'app-08-cards.css', 'app-09-tests.css'];
const css = FILES.map((f) => readFileSync(join(root, 'src/ui/styles', f), 'utf8')).join('\n');
const tsx = readFileSync(join(root, 'src/ui/shell/Dock.tsx'), 'utf8') + readFileSync(join(root, 'src/ui/shell/PlayBar.tsx'), 'utf8');   // (the dock's frame first, then the row and the strip it holds)

// [what, a line of dock.css that holds it, a line of the original CSS that holds it]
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

test('the dock keeps the original numbers (in the copied stylesheets)', () => {
  for (const [what, , theirs] of NUMBERS) assert.match(css, theirs, `the copied original CSS no longer says: ${what}`);
  assert.match(readFileSync(join(root, 'src/ui/styles/tokens.css'), 'utf8'), /--t-cap: 12px;/, 'speed\'s --t-cap is 12 px');
});

test('the play bar has the original timeline\'s structure and class names', () => {
  for (const c of ['vdock', 'stage-bar bottom', 'timeline', 'tl-left', 'tl-split', 'tl-speed', 'ib play', 'tl-restart', 'tl-time', 'tl-t-long', 'tl-t-short', 'tl-jumps', 'tl-ff', 'tl-chart', 'tl-pin', 'readouts', 'metric inert primary'])
    assert.ok(tsx.includes(c), `PlayBar.tsx has no .${c} (original timeline.js / dock.js)`);
  // the order of the row: split and restart, the clock, jump ahead, Chart, Compare (original timeline.js root.replaceChildren)
  const at = (s: string) => tsx.indexOf(s);
  assert.ok(at('className="tl-left"') < at('className="tl-time"') && at('className="tl-time"') < at('className="tl-jumps"') && at('className="tl-jumps"') < at('className="tl-pin tl-chart"') && at('className="tl-pin tl-chart"') < at('className="tl-pin"'));
  // one Chart entry: History's own button is gone (chart-home)
  assert.ok(!tsx.includes('tl-hist'), 'PlayBar.tsx still has a History button');
  // the strip comes after the row in the markup (the grid puts it right, or above on a phone)
  assert.ok(at('<Timeline') < at('<Readouts'));
});

test('Restart is in the page and hidden, as in the original; the Chart pin shows on every size', () => {
  assert.match(css, /\.tl-restart[^{]*\{[^}]*display: none/);
  assert.doesNotMatch(css, /\.vdock \.tl-chart \{[^}]*display: none/);
});
