// Settings › Diagnostics › Preview pill: the orange build tab is hidden by default, the choice is kept on the device, and the build stays readable in Settings with the pill hidden.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSettings, DEFAULTS, useSettings } from '../src/state/settings.ts';
import { buildNote, settingsBuildRow } from '../src/ui/shell/build-pill.ts';

const src = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the pill is hidden by default, with no saved choice, a damaged one, or a save from before the setting existed', () => {
  assert.equal(DEFAULTS.showBuildPill, false);
  assert.equal(parseSettings(null).showBuildPill, false);
  assert.equal(parseSettings('{not json').showBuildPill, false);
  assert.equal(parseSettings(JSON.stringify({ look: 'dark', lookChosen: true })).showBuildPill, false);
  assert.equal(parseSettings(JSON.stringify({ showBuildPill: 'no' })).showBuildPill, false, 'only a real boolean counts');
  assert.equal(parseSettings(JSON.stringify({ showBuildPill: true })).showBuildPill, false, 'an old save\'s "on" was only the old default');
  assert.equal(parseSettings(JSON.stringify({ showBuildPill: true, pillV: 1 })).showBuildPill, true, 'a choice made since is kept');
});

test('hiding it is saved and read back on reload; showing it again is saved too', () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
  useSettings.getState().set('showBuildPill', true);
  assert.equal(parseSettings(store.get('pps3d.settings.v1') ?? null).showBuildPill, true);
  useSettings.getState().set('showBuildPill', false);
  assert.equal(parseSettings(store.get('pps3d.settings.v1') ?? null).showBuildPill, false);
  useSettings.getState().set('showBuildPill', true);
  useSettings.getState().reset();
  assert.equal(useSettings.getState().showBuildPill, false, 'Reset everything hides the pill again');
});

test('the build row names the commit; its action is Update now only when a newer build is out', () => {
  assert.equal(buildNote('56cb768a'), 'Build 56cb768a');
  assert.equal(buildNote(''), 'Build local');
  assert.deepEqual(settingsBuildRow('56cb768a', null, false), { text: 'Build 56cb768a', action: null }, 'current: just the build');
  assert.deepEqual(settingsBuildRow('56cb768a', 'abc12345', false), { text: 'Build 56cb768a', action: 'Update now' });
  assert.deepEqual(settingsBuildRow('56cb768a', '', false), { text: 'Build 56cb768a', action: 'Update now' }, 'the worker said so without a commit');
  assert.deepEqual(settingsBuildRow('56cb768a', 'abc12345', true), { text: 'Build 56cb768a', action: 'Reloading…' });
});

test('the pill draws nothing while hidden, and Settings offers the switch on a preview build only', () => {
  const pill = src('../src/ui/shell/BuildPill.tsx');
  assert.match(pill, /useSettings\(\(s\) => s\.showBuildPill\)/);
  assert.match(pill, /if \(!shown\) return null;/);
  const sheet = src('../src/ui/settings/SettingsSheet.tsx');
  assert.match(sheet, /sec\.title === 'Diagnostics' && import\.meta\.env\.VITE_CHANNEL === 'preview' \? <BuildPillRow \/>/);
});

test('the pill and Settings reload through the one path (boot/reload.ts loadNewestBuild): drop this copy, then reload onto what is on the screen', () => {
  const reload = src('../src/boot/reload.ts');
  assert.match(reload, /export function loadNewestBuild/);
  assert.match(reload, /drop: dropThisCopy[\s\S]*reload: reloadKeepingState/);   // (once, whichever of the cleanup and the 3 s comes first: tests/eng-review-12dec.test.ts)
  const pill = src('../src/ui/shell/BuildPill.tsx'), sheet = src('../src/ui/settings/SettingsSheet.tsx');
  assert.match(pill, /loadNewestBuild\(\)/); assert.match(sheet, /loadNewestBuild\(\)/);
  for (const [name, text] of [['pill', pill], ['settings', sheet]]) {
    assert.ok(!/serviceWorker|caches\.|location\.replace/.test(text), `${name} holds no reload code of its own`);
  }
});

test('the build and the update are ONE row, the very first row of Settings (every size: one sheet serves Mac, iPad and iPhone), on preview builds only', () => {
  const sheet = src('../src/ui/settings/SettingsSheet.tsx');
  // the first group's first child is the build row, ahead of Copy feedback report and every other row
  const first = sheet.slice(sheet.indexOf('<MenuGroup title={sec.title}>'));
  const firstChild = first.slice(first.indexOf('\n') + 1).trimStart();
  assert.match(firstChild, /^\{i === 0 && import\.meta\.env\.VITE_CHANNEL === 'preview' \? <BuildRow \/> : null\}/);
  assert.equal(sheet.split('<BuildRow />').length - 1, 1, 'drawn once, nowhere else');
  assert.equal(sheet.indexOf('<MenuGroup title={sec.title}>'), sheet.lastIndexOf('<MenuGroup title={sec.title}>'), 'one Settings group renderer: no second layout for another size');
  // Copy feedback report (the first listed row) is in the same first group, after it
  const rows = src('../src/ui/settings/rows.ts');
  assert.match(rows.slice(rows.indexOf('SECTIONS')), /^SECTIONS[^\n]*\n\s*\{ title: null, rows: \[\n\s*\{ row: settingsRow\(null, 'Copy feedback report'\) \}/);
  // the row: ONE element holding the build and its two icon actions (a button cannot hold a button, so the row itself is not one)
  const row = sheet.slice(sheet.indexOf('function BuildRow'), sheet.indexOf('function useFullscreen'));
  assert.equal(row.split('className="bt-act"').length - 1, 1, 'one button element draws the actions');
  assert.equal([...row.matchAll(/\{ id: '(copy|check|reload)'/g)].length, 3, 'exactly three actions: copy, check and refresh');
  assert.match(row, /<div className=\{`menu-item menu-static build-row[^`]*`\} id="settings-build">/);
  assert.match(row, /id: 'copy', label: copied \? 'Build copied' : 'Copy build'[^\n]*icon: copied \? 'check' : 'copy'/, 'the copy icon, a check for a moment after');
  assert.match(row, /id: 'reload', label: action \?\? 'Refresh'[^\n]*icon: 'refresh', text: action/, 'the refresh icon, naming itself Update now when a newer build is out');
  assert.match(row, /copyText\(commit \|\| 'local'\)/, 'copies the build number itself (shell/copy-text.ts)');
  assert.match(row, /clock\.after\(/, 'the check goes back on the clock, not a raw timer');
  assert.ok(!/useSettings|showBuildPill/.test(row), 'the row does not depend on the pill switch');
  assert.ok(!/Reload newest build|buildNote|a newer build is out/.test(sheet), 'no separate build line or reload row remains');
  assert.doesNotMatch(sheet.slice(sheet.indexOf('function BuildPillRow'), sheet.indexOf('function BuildRow')), /useUpdate|loadNewestBuild|buildLabel/, 'the pill switch holds no build or update');
});

test('a newer build turns the build row\'s Update now and the Settings gear/tab accent, colour only, and never reloads by itself', () => {
  assert.match(src('../src/ui/settings/SettingsSheet.tsx'), /build-row\$\{newer !== null \? ' upd-ready' : ''\}/);
  assert.match(src('../src/ui/shell/TopBar.tsx'), /settingsNewer \? 'ib upd-ready'/);
  assert.match(src('../src/ui/shell/ThumbBar.tsx'), /settings' && newer \? 'nb-tab upd-ready'/);
  const css = src('../src/ui/styles/ease-states.css');
  const rule = css.slice(css.indexOf('.menu-item.upd-ready'));
  assert.match(rule, /color: var\(--accent\)/);
  assert.doesNotMatch(rule, /box-shadow|text-shadow|::before|::after|border-radius/, 'no glow, dot or badge');
});

test('Settings has no "What\'s wrong here?" row (Mohammad, 2 Dec); the report stays on the bar, the pill hold and the chord', () => {
  const sheet = src('../src/ui/settings/SettingsSheet.tsx');
  assert.doesNotMatch(sheet, /wrong here|WrongHere|pps\?*\.packet/i, 'no row, component or packet call in the Settings sheet');
  assert.match(sheet, /label=\{l\} onClick=\{\(\) => \{ close\(\); void copyReport\(\); \}\}/, 'the Copy feedback report row is always there: it needs no address');
  assert.match(src('../src/ui/debug/packet/trigger.ts'), /Alt\+Shift/, 'the other ways to open the report are still there');
});

test('the build row\'s icon actions are drawn and sized for a finger, one row at every size', () => {
  const icons = src('../src/ui/shell/icon-paths.ts');
  assert.match(icons, /\bcopy: '/, 'the copy glyph exists');
  const css = src('../src/ui/styles/app-02-controls.css');
  assert.match(css, /\.build-row \.bt-acts \{[^}]*margin-left: auto/, 'the icons sit at the row\'s end');
  assert.match(css, /@media \(pointer: coarse\) \{ \.build-row \.bt-act \{ min-height: 40px; min-width: 40px; \} \}/);
  assert.doesNotMatch(css.split('\n').filter((l) => l.startsWith('.build-row') || l.includes('.build-row .bt-act')).join('\n'), /flex-wrap|position: absolute/, 'it never wraps to a second line');
});

test('the check button: a newer commit, the same one, and "could not tell" are told apart; a local run is never compared; nothing reloads', async () => {
  const { checkAnswer } = await import('../src/pwa/update.ts');
  const { checkWords } = await import('../src/ui/shell/build-pill.ts');
  assert.deepEqual(await checkAnswer('aaa', async () => 'commit bbb\n'), { kind: 'newer', commit: 'bbb' });
  assert.deepEqual(await checkAnswer('aaa', async () => 'commit aaa\n'), { kind: 'same' });
  assert.deepEqual(await checkAnswer('aaa', async () => null), { kind: 'unknown' });
  assert.deepEqual(await checkAnswer('aaa', async () => { throw new Error('offline'); }), { kind: 'unknown' });
  assert.deepEqual(await checkAnswer('', async () => 'commit bbb'), { kind: 'unknown' });
  assert.equal(checkWords('idle'), null);
  assert.equal(checkWords('same'), 'Up to date');
  const row = src('../src/ui/settings/SettingsSheet.tsx');
  assert.match(row, /label: 'Check for updates'/);
  assert.ok(!/check\s*=\s*\(\)\s*=>[^;]*loadNewestBuild/.test(row), 'checking never reloads');
});
