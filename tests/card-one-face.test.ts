// Cards carry one face, the UI face (owner, 1 Dec 2026 5:52 PM: the serif card titles read as an "AI font": "just use the unified font"). A slide's data card takes the display face back to the UI
// face at its root.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
const SERIF = /var\(--display\b|var\(--font-display\b|Source Serif|Georgia|\bserif\b(?<!sans-serif)/;

test('every slide data card takes the display face back to the UI face at its root', () => {
  const g = read('src/ui/shell/global.css');
  assert.match(g, /\n\.pz-data \{ --display: var\(--ui\); --font-display: var\(--font-ui, var\(--ui\)\); \}/, 'global.css: the slide data card sets --display and --font-display to the UI face at its root');
});


// The case and question card's words, the quick check's questions and the case stop's title are cards too (owner, 16 Dec 2026, review DES-02: "no serif on cards"): the UI face, never the display token.
test('the case and question card, the quick check and the case stop title set in the UI face', () => {
  const rule = (file: string, sel: string): string => {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const m = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((r) => r[1]!.split(',').map((x) => x.trim()).includes(sel));
    assert.ok(m, `${file} has a rule for ${sel}`);
    return m![2]!;
  };
  for (const [file, sel] of [['src/ui/styles/app-04-presenter.css', '.pz-case-p'], ['src/ui/styles/app-05-presenter-cards.css', '.pz-check'], ['src/ui/case/case.css', '.cs-title']] as const) {
    const body = rule(file, sel);
    assert.ok(!SERIF.test(body), `${sel} (${file}) is not set in the display face`);
    assert.match(body, /font:[^;]*var\(--(?:font-)?ui\)/, `${sel} names the UI face`);
  }
});
