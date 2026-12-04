// One vessel menu (controls review, M5, 2 Dec 2026): the Vessel choice is the Doppler's VesselMenu (tests/doppler/VesselMenu.tsx: a button and a grouped glass list, the chosen vessel told
// by weight) wherever the app asks for a vessel, on every screen size. The browser's native <select> draws a different list on a Mac, on an iPhone and on an iPad, and none of them can be grouped or
// styled, so no component renders one. Node only: the rule is read from the source, and the menu's two sides from the component.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('../src/', import.meta.url).pathname;
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else if (/\.(tsx|jsx)$/.test(f)) out.push(p); }
  return out;
}

test('no component renders a native <select>: a choice from a list is a menu of the app\'s own', () => {
  const bad = walk(ROOT).filter((f) => /<select[\s>]/.test(readFileSync(f, 'utf8'))).map((f) => f.slice(ROOT.length));
  assert.deepEqual(bad, []);
});

test('Tests > Doppler\'s vessel is the VesselMenu, picked into the shared probe', () => {
  const pane = readFileSync(join(ROOT, 'ui/tests/doppler/DopplerPane.tsx'), 'utf8');
  assert.match(pane, /<VesselMenu\b[^>]*value=\{probe\}[^>]*onPick=\{setDopplerProbe\}/, 'the pane\'s vessel is VesselMenu on the shared probe');
  assert.doesNotMatch(pane, /PROBES\.map|probeName\(/, 'the pane no longer builds its own list of vessels');
});

test('the menu can line up with the button\'s left or right edge, and stays inside the window', () => {
  const src = readFileSync(join(ROOT, 'ui/tests/doppler/VesselMenu.tsx'), 'utf8');
  assert.match(src, /side = 'end'/, 'the card backs\' right-hand button is the default');
  assert.match(src, /side === 'start'[^\n]*left: Math\.max\(8, Math\.min\(r\.left, window\.innerWidth - 260 - 8\)\)/, 'a left-hand button lines the list up with its left edge, never past the window');
  assert.match(src, /right: Math\.max\(8, window\.innerWidth - r\.right\)/, 'a right-hand button lines it up with its right edge, never past the window');
});
