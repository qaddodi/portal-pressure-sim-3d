// Cards carry one face, the UI face (owner, 1 Dec 2026 5:52 PM: the serif card titles read as an "AI font": "just use the unified font"). A slide's data card takes the display face back to the UI
// face at its root, and a card's back (the flip, its rows, its Vessel list) names no serif. (The widget cards' roots went with the widget cards, 2 Dec.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const SERIF = /var\(--display\b|var\(--font-display\b|Source Serif|Georgia|\bserif\b(?<!sans-serif)/;

test('every slide data card takes the display face back to the UI face at its root', () => {
  const g = read('src/ui/shell/global.css');
  assert.match(g, /\n\.pz-data \{ --display: var\(--ui\); --font-display: var\(--font-ui, var\(--ui\)\); \}/, 'global.css: the slide data card sets --display and --font-display to the UI face at its root');
});

test('no stylesheet of a card\'s back names the serif', () => {
  for (const f of readdirSync('src/ui/cards/back').filter((x) => x.endsWith('.css'))) {
    read(`src/ui/cards/back/${f}`).split('\n').forEach((l, i) => {
      if (/^\s*(\/\*|\*)/.test(l)) return;
      const code = l.replace(/\/\*.*?\*\//g, '');
      assert.doesNotMatch(code.replace(/sans-serif/g, ''), SERIF, `src/ui/cards/back/${f}:${i + 1} names the serif`);
    });
  }
});

test('the back\'s raised control glides its chosen half, as Treat\'s tabs do, on its own glide so Treat\'s is never stopped', () => {
  const g = read('src/ui/cards/back/glide.ts');
  assert.match(g, /startSegGlide\(el\)/);
  assert.doesNotMatch(g, /startSegGlideOn\(/, 'never the one-at-a-time glide Treat holds');
  assert.match(read('src/ui/cards/back/flip.css'), /\.instr-tabs\.wg-tabs\.seg-glide::before \{ display: block; \}/);
});
