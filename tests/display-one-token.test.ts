// The display face (titles, names, sheet headings) is ONE token, so changing the title font is a one-place change and no title can drift from the others (owner, 2 Dec 2026: "what is this font for Chart and
// for the titles of teaching slides? can we change it?"; the two stylesheets each typed the family, and five more places typed it again). The rule pinned here is the general one: the face is named in
// `--display` (shell/global.css), its twin for non-CSS code (type-faces.ts), its @font-face (public/fonts/fonts.css) and the cover's pre-CSS fallback (index.html), and NOWHERE else. Every other title reads the token.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { DISPLAY_FAMILY, DISPLAY_STACK, displayLoad } from '../src/ui/type-faces.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const walk = (d: string, out: string[] = []): string[] => {
  for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p, out); else if (/\.(css|ts|tsx)$/.test(n)) out.push(p); }
  return out;
};
const noComments = (s: string): string => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => (/^\s*\/\//.test(l) ? '' : l)).join('\n');
const norm = (s: string): string => s.replace(/"/g, "'").replace(/\s+/g, ' ').trim();

test('the one display token is --display in global.css, equal to its TypeScript twin', () => {
  const m = read('src/ui/shell/global.css').match(/\n\s*--display:\s*([^;]+);/);
  assert.ok(m, 'global.css defines --display');
  assert.equal(norm(m![1]!), norm(DISPLAY_STACK), 'global.css --display and type-faces.ts DISPLAY_STACK differ');
  assert.equal(displayLoad(600, '20px'), `600 20px "${DISPLAY_FAMILY}"`);
});

test('the slides\' older name, --font-display, is an alias of the one token, not a second copy of the family', () => {
  const t = read('src/ui/styles/tokens.css').match(/--font-display:\s*([^;]+);/);
  assert.ok(t, 'tokens.css defines --font-display');
  assert.equal(norm(t![1]!), 'var(--display)');
});

test('the face is declared in fonts.css, its files exist, and the cover\'s fallback in index.html names the same family', () => {
  const css = read('public/fonts/fonts.css');
  const blocks = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!).filter((b) => b.includes(`font-family: '${DISPLAY_FAMILY}'`));
  assert.ok(blocks.length >= 3, 'Latin, Latin-extended and the symbols are declared');
  for (const b of blocks) { const f = b.match(/url\(([\w-]+\.woff2)\)/)![1]!; assert.ok(existsSync(`public/fonts/${f}`), `${f} exists`); }
  const html = read('index.html');
  assert.ok(html.includes(`var(--display, "${DISPLAY_FAMILY}", Georgia, serif)`), 'index.html: the cover name falls back to the same family before the stylesheet is in');
  assert.ok(html.includes(`fonts.load('600 20px "${DISPLAY_FAMILY}"'`), 'index.html: the cover waits for the same family');
});

test('no other source file names a display family: every title reads the token (--display, --font-display or DISPLAY_STACK)', () => {
  const ALLOWED = new Set(['src/ui/shell/global.css', 'src/ui/type-faces.ts']);
  const NAMED = /Fraunces|Source Serif|Iowan|Georgia|Times New Roman|\bserif\b(?<!sans-serif)/;
  const bad: string[] = [];
  for (const f of walk('src')) {
    if (ALLOWED.has(f)) continue;
    noComments(read(f)).split('\n').forEach((l, i) => { if (NAMED.test(l.replace(/\/\*.*?\*\//g, ''))) bad.push(`${f}:${i + 1}: ${l.trim().slice(0, 100)}`); });
  }
  // (the About credit names the typefaces in words, as the licence asks; it is text, not a font rule)
  const rest = bad.filter((b) => !b.startsWith('src/ui/shell/about.copied.ts'));
  assert.deepEqual(rest, [], 'a title names a font family: read the token instead');
});

test('a title or name rule sets its face from a token, never a family', () => {
  // every `font` / `font-family` declaration whose selector is a title (h1-h4, .title, .pz-h, a name) and that is not a var() is a hard-coded family
  const bad: string[] = [];
  for (const f of walk('src').filter((x) => x.endsWith('.css'))) {
    noComments(read(f)).split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/(^|\})\s*([^{}]*\b(?:h[1-4]|\.pz-h|\.pz-dtitle|\.cs-title|\.hs-body h4|\.sh-dialog h2)\b[^{}]*)\{([^}]*)\}/g)) {
        for (const d of m[3]!.matchAll(/font(?:-family)?\s*:\s*([^;]+);?/g)) {
          const v = d[1]!;
          if (/^\s*(inherit|initial|unset)\s*$/.test(v)) continue;
          if (!/var\(--(?:display|font-display|ui|font-ui|font-num|font-mono)\b/.test(v)) bad.push(`${f}:${i + 1}: ${m[2]!.trim().slice(0, 40)} { ${d[0]!.slice(0, 70)} }`);
        }
      }
    });
  }
  assert.deepEqual(bad, [], 'a title rule sets a font without the display or UI token');
});
