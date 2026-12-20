// The dock's strip in every view and the hint, derived from the real sources the app mounts (the components are .tsx, which node cannot import, so this reads
// them and the stylesheets they depend on): the Mac play-test (20 Nov) showed no readouts in the Sinusoid because the original's CSS hides the lobule group unless the strip carries `lob`,
// and the hint note sat under the view pill because the toast stood at a fixed 84 px from the foot instead of above the dock.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { layoutVars, layoutClass } from '../src/ui/shell/room.ts';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const bar = read('src/ui/shell/PlayBar.tsx'), css = read('src/ui/styles/app-08-cards.css'), shell = read('src/ui/shell/shell.css'), sh = read('src/ui/shell/viewport-watch.ts');

test('the strip reads HVPG and PPG in every view, Lobule and Sinusoid included: no lobule-flow group in the bar or the sheets (Mohammad, 5 Dec 2026; the 20 Nov `lob` strip is retired)', () => {
  const ro = bar.slice(bar.indexOf('export function Readouts'));
  assert.match(ro, /data-group="pressure"/, 'HVPG and PPG');
  assert.ok(!/data-group="lobule"|className="readouts lob"/.test(bar), 'no lobule group in the bar');
  assert.ok(!/ro-group\[data-group="lobule"\]|\.readouts:not\(\.lob\)/.test(css), 'no sheet rule for the retired lobule group');
});

test('the tile reads as the original\'s: "%" with " of healthy" in .u-x', () => {
  assert.match(bar, /'unit pct'/);
  assert.match(bar, /className="u-x"/);
});

test('the hint stands above the dock and the view pill: the toast reads --bot-occ, which the shell publishes on the root (the toast is outside .app)', () => {
  assert.match(shell, /\.sh-toast \{[^}]*bottom: calc\(var\(--safe-b, 0px\) \+ var\(--bot-occ, 0px\) \+ var\(--sheet-gap\)\)/);
  assert.match(sh, /put\('--bot-occ'/);
  for (const [w, h] of [[1024, 768], [800, 600], [1440, 900]]) {
    const v = layoutVars({ w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } } as never, layoutClass(false));
    assert.ok(parseFloat(v['--bot-occ']!) > 84, `the foot is taller than the old fixed 84 px at ${w}x${h} (${v['--bot-occ']})`);
  }
});

test('the note is a glass box: the shared glass tint, the page ink, no dot', () => {
  const t = shell.slice(shell.indexOf('.sh-toast {'), shell.indexOf('.sh-toast-act'));
  assert.match(t, /background: var\(--glass-tint\); color: var\(--text\)/);
  assert.doesNotMatch(t, /\.sh-toast::before|border-radius: 50%/);
  assert.doesNotMatch(t, /background: var\(--text\); color: var\(--surface\)/);
});
