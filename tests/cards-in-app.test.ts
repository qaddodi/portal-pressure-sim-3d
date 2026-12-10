// The 2D cards live inside `.app` and the lifted 2D stylesheets reach them through it (`.app.dock-open .instrument-workspace { display: flex }` is the only rule that shows the Tests dock, found by the
// 19 Nov play-test: the card was in the shell root, outside .app, computed display: none, and showed blank). Every card that wears those sheets is mounted inside #app.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the Tests dock is a child of .app (Shell.tsx), the Treat card and the action card go in through InApp', () => {
  const shell = read('src/ui/shell/Shell.tsx'), sheets = read('src/ui/shell/Sheets.tsx');
  const appOpen = shell.indexOf('id="app"'), appClose = shell.indexOf('</div>', shell.indexOf('<KeptDock '));
  const at = shell.indexOf('<KeptTestsSlot');   // (kept: memo, tests/shell-subscriptions.test.ts; the slot mounts TestsLayer where it stands once its chunk is in: ui/tests/TestsSlot.tsx)
  assert.ok(appOpen > 0 && at > appOpen && at < appClose, 'TestsSlot (and so TestsLayer) sits inside the .app element');
  // (one InApp holds every panel of the shell: the cards, Compare and Why)
  const inAppBlock = sheets.match(/<InApp>((?:(?!<\/InApp>)[\s\S])*)<\/InApp>/)![1]!;
  for (const c of ['TreatCard', 'ActionCard', 'DifferencesSheet', 'WhySheet']) assert.ok(inAppBlock.includes(`<${c} />`), `${c} goes through InApp`);
  const inApp = read('src/ui/shell/InApp.tsx');
  assert.ok(inApp.includes("getElementById('app')") && inApp.includes('createPortal'));
});

test('the sheet that shows the dock is written with .app as its ancestor, which is why the dock must be in it', () => {
  const css = readdirSync(new URL('../src/ui/styles', import.meta.url)).filter((f) => f.endsWith('.css')).map((f) => read(`src/ui/styles/${f}`)).join('\n');
  assert.match(css, /\.app\.dock-open \.instrument-workspace \{ display: flex; \}/);
});

test('the Tests layer\'s own overrides name #app, so they reach the card only inside it', () => {
  const css = read('src/ui/tests/tests.css');
  assert.ok(css.includes('#app .t-pos > .t-card.instrument-workspace.float-ui'));
});
