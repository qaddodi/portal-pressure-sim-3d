import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the Treat card is mounted inside #app (InApp), as in the original: the stylesheet defines its variables (--gap, --card-head-pad) and its .app rules there', () => {
  assert.match(read('src/ui/shell/Sheets.tsx'), /<InApp>(?:(?!<\/InApp>)[\s\S])*<TreatCard \/>[\s\S]*?<\/InApp>/, 'TreatCard goes through InApp');
  // what only .app defines in the original tokens: a card outside it would read nothing
  const chrome = read('src/ui/styles/app-01-chrome.css');
  const rule = chrome.slice(chrome.indexOf('\n.app {'), chrome.indexOf('}', chrome.indexOf('\n.app {')));
  for (const v of ['--gap']) assert.ok(rule.includes(v), `.app defines ${v}`);
  // (the head's padding is every panel's, in #app or in the shell's root: one token on :root, surface/PanelHead.tsx)
  assert.match(chrome, /\n:root \{ --card-head-pad: 12px 8px 8px 16px; \}/, ':root defines --card-head-pad');
});

test('the brand mark has its bitmap (original index.html style): without it the top bar showed a solid square of --brand-bg', () => {
  const css = read('src/ui/shell/chrome-3d.css');
  assert.match(css, /\.brand-mark\s*\{[^}]*background-image:\s*url\("\.\.\/brand\/icons\/mark\.png"\)/);
  assert.ok(readFileSync(new URL('../src/ui/brand/icons/mark.png', import.meta.url)).length > 1000, 'the bitmap is there');
});

test('Treat is `hidden` while closed, as before, and stays displayed so it can fade; the phone view pill steps aside on the .treat-up mark (19 Dec: the old :has() restyled the app each fade)', () => {
  assert.match(read('src/ui/treat/TreatCard.tsx'), /id="treatCard" hidden=\{!open\}/);
  assert.match(read('src/ui/treat/treat.css'), /\.sh-root #treatCard\.treat-card\[hidden\]\s*\{\s*display:\s*block !important/);
  assert.match(read('src/ui/styles/app-10-thumb-dock.css'), /\.app\.thumb\.treat-up \.vdock:not\(\.mini\) > \.nb-views/);
});

test('the Show tab is never disabled: the original dims no tab, and Anatomy and Circuit have Show content (Fit to screen, Turn upright, the Show rows)', () => {
  const bar = read('src/ui/shell/ThumbBar.tsx');
  assert.ok(!/disabled=/.test(bar), 'no tab of the thumb bar is disabled');
  const sheet = read('src/ui/shell/ShowMenu.tsx');
  assert.match(sheet, /<ShowRows view=\{view\} \/>/, 'the sheet holds the Show rows in every view');
  assert.match(sheet, /view === 'circuit' &&/, 'and Turn upright in Circuit');
  assert.match(bar, /view === 'sinusoid' && \(c\.id === 'treat' \|\| c\.id === 'tests' \|\| c\.id === 'show'\)\) goToView\('lobule'\)/, 'from the sinusoid view the tab goes to the lobule (outOfSin)');
});

test('the colour-lens menu is one ruled list of Rows on every device: no tile grid, no two looks picked by a media query (UI audit, 2 Dec)', () => {
  const top = read('src/ui/shell/TopBar.tsx'), menu = read('src/ui/shell/LensMenu.tsx');
  assert.match(top, /cls="layers-pop"/, 'the original popover class sizes it: min(360px, 100vw - 16px)');
  assert.match(top, /<LensMenu \/>/);
  assert.match(menu, /<RowGroup label=\{LENS_MENU_LABEL\}>/);
  assert.match(menu, /end=\{\{ kind: 'check', on: lens === id \}\}/, 'the lens in force: weight and a check');
  assert.ok(!/lens-grid/.test(menu + top + read('src/ui/styles/app-02-controls.css')), 'the tile grid is gone');
  assert.ok(!/\.sh-grid\b/.test(read('src/ui/shell/shell.css')), 'no min-width: 420px grid');
});
