// Fable review 3 Dec: the Dark palette was written twice in styles/tokens.css (system dark under prefers-color-scheme and data-theme="dark", 260 identical lines), and one rule used the system-dark selector
// without its media query. The page script in index.html sets data-theme from the saved look, or from the system when there is none (system dark resolves to "dark"), before the first paint, so the
// palette is written once, under data-theme="dark".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/ui/styles/tokens.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const html = readFileSync('index.html', 'utf8');

test('the page sets data-theme before the first paint, and resolves "system" to light or dark itself', () => {
  const boot = html.indexOf('r.dataset.theme=t[4]'), paint = html.indexOf('<body');
  assert.ok(boot > 0 && boot < paint, 'the boot script writes data-theme in the head');
  assert.ok(html.includes("if(l==='system')l=d?'dark':'light'"), 'a system look becomes dark or light before the theme is written');
});

test('the Dark palette is written once: no prefers-color-scheme copy and no system-dark selector in tokens.css', () => {
  assert.ok(!css.includes('prefers-color-scheme'), 'a media copy of a palette can drift from data-theme="dark"');
  assert.ok(!css.includes(':not([data-theme="light"])'), 'a system-dark selector without its media query matches every look that is not light or soft');
  assert.equal((css.match(/:root\[data-theme="dark"\] \{[^}]*--surface: #242321/g) ?? []).length, 1, 'one Dark base block');
  assert.equal((css.match(/:root\[data-theme="dark"\] \.stage-wrap\.cmap \{/g) ?? []).length, 1, 'one Dark circuit-ground block');
});
