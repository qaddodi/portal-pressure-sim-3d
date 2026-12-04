// The launch, error and edge words (4 Dec UI review, rows E-01, E-03 to E-06, E-08, E-12 to E-18, E-20): each note says what happened and what to do,
// names the device it is on, and never shows internal details (docs/HUMANIZED-DESIGN.md section 4).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DISPLAY_FAMILY } from '../src/ui/type-faces.ts';

const html = readFileSync('index.html', 'utf8');

test('E-01: every preload names a file that exists, and the display face preloaded is the one the app draws in', () => {
  const pre = [...html.matchAll(/<link rel="preload" href="([^"]+)"/g)].map((m) => m[1]!);
  assert.ok(pre.length > 0);
  for (const h of pre) assert.ok(existsSync(`public${h.startsWith('/') ? h : `/${h}`}`), `${h} exists in public/`);
  const css = readFileSync('public/fonts/fonts.css', 'utf8');
  const display = [...css.matchAll(/@font-face\s*\{[^}]*font-family:\s*['"]?([^;'"]+)['"]?;[^}]*src:\s*url\(([^)]+)\)[^}]*unicode-range:[^}]*U\+0000/g)]
    .filter((m) => m[1] === DISPLAY_FAMILY).map((m) => m[2]!);
  assert.ok(display.length > 0, 'fonts.css declares the display face');
  assert.ok(display.some((f) => pre.includes(`/fonts/${f}`)), `the display face's latin file (${display.join(', ')}) is preloaded`);
});

test('E-04, E-05: the cover notes blame "this device", never "this computer"; the late hint waits for the app\'s code to start', () => {
  const notes = html.slice(html.indexOf('<body>'));
  assert.doesNotMatch(notes, /this computer/i);
  assert.match(html, /#boot-late \{[^}]*opacity: 0; \}/, 'the hint has no clock of its own');
  assert.match(html, /html\.pps-started #boot-late \{ animation: boot-late-in 600ms ease 25s forwards; \}/, 'its 25 s count starts when the app\'s code runs');
  assert.match(readFileSync('src/boot/started.ts', 'utf8'), /classList\.add\('pps-started'\)/);
});

test('E-05: the too-old note offers no Reload (reloading an old browser changes nothing) and names the update path', () => {
  const old = html.match(/if\(!floorOk\(\)\)\{[\s\S]*?\}\n/)![0];
  assert.doesNotMatch(old, /data-reload/);
  assert.match(old, /Update this browser/);
  assert.match(old, /Settings › General › Software Update/);
});

test('E-05: the no-WebGL page says what to do and has Reload', async () => {
  const { NO_WEBGL } = await import('../src/ui/shell/words.ts');
  assert.match(NO_WEBGL.body, /reopen the browser/);
  assert.equal(NO_WEBGL.reload, 'Reload');
  assert.match(readFileSync('src/ui/shell/NoWebGL.tsx', 'utf8'), /NO_WEBGL\.reload/);
});
