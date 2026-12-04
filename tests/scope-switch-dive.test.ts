// The Esophagus | Stomach switch is a dive (Mohammad, 4 Dec 2026: "Yes do the blur one"): the old picture rushes toward its centre and softens, the new one comes into focus, the disc's outer edge
// stays crisp, and the new pane's screen no longer fades with the old (both fading let the card show through: the dark screen turned grey at the halfway frame). The stylesheet is read as
// rules (selector to declarations), so the test judges what a rule says, not its spelling.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = readFileSync('src/ui/tests/endo/endo.css', 'utf8').split('/*').map((p, i) => (i ? p.slice(p.indexOf('*/') + 2) : p)).join('');
const glassCss = readFileSync('src/ui/glass.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tsx = readFileSync('src/ui/tests/endo/EndoPane.tsx', 'utf8');
/** the rules (inside the one @layer): selector -> declarations (an @keyframes block is kept whole under its name) */
function rules(css: string): Map<string, string> {
  const out = new Map<string, string>();
  let depth = 0, start = 0, sel = '';
  for (let i = 0; i < css.length; i++) {
    if (css[i] === '{') { if (depth === 0) { sel = css.slice(start, i).trim(); start = i + 1; } depth++; }
    else if (css[i] === '}') { depth--; if (depth === 0) { const body = css.slice(start, i).trim(); if (sel.startsWith('@layer')) for (const [k, v] of rules(body)) out.set(k, v); else out.set(sel, body); start = i + 1; } }
  }
  return out;
}
const R = rules(raw);
const decl = (sel: string): string => { const d = R.get(sel); assert.ok(d !== undefined, `no rule ${sel}`); return d!; };

test('the switch marks itself while a view is on its way out, never under Reduce Motion, and holds the old view for the whole dive', () => {
  assert.ok(tsx.includes('export const FLY_MS = 640;'));
  assert.ok(tsx.includes("data-swap={out && !still() ? '' : undefined}"));
  assert.ok(tsx.includes('\'--d-fly\': `${FLY_MS}ms`'));
  assert.ok(tsx.includes('still() ? 0 : FLY_MS + 40'), 'the old view is unmounted only after its dive has run');
});

test('both views mark their disc data-soften while on their way out', () => {
  for (const f of ['EndoPane.tsx', 'GastricView.tsx']) assert.ok(readFileSync('src/ui/tests/endo/' + f, 'utf8').includes("data-soften={ghost ? '' : undefined}"), f);
});

test('the blur in place: the old picture fades out, a backdrop blur inside the ring passes and clears, nothing zooms, the ring is never blurred', () => {
  assert.ok(decl('.endo-ghost .cv').includes('endo-fade-out var(--d-fly) linear both'));
  const at = glassCss.indexOf('html:not([data-noglass]) [data-soften]::after {');
  assert.ok(at >= 0, 'the blur layer is in glass.css, off with Blur effect off');
  const soft = glassCss.slice(at, glassCss.indexOf('}', at));
  assert.ok(soft.includes('clip-path: circle(calc(50% - 4px - 3.5px))'), 'the blur layer stops at the ring\'s inner edge: the lumen is 4 px in from the box, the ring 7 px wide (6 dark) about it');
  assert.ok(soft.includes('backdrop-filter: blur(0)') && soft.includes('-webkit-backdrop-filter: blur(0)') && soft.includes('soften-pass var(--d-fly)'));
  const mid = glassCss.slice(glassCss.indexOf('@keyframes soften-pass'), glassCss.indexOf('\n', glassCss.indexOf('@keyframes soften-pass')));
  const out = decl('@keyframes endo-fade-out');
  assert.ok(decl('.endo-ghost .cv').includes('linear'), 'the swap is quick and sits inside the blur\'s peak (45 to 55 %)');
  assert.ok(out.includes('0%, 45% { opacity: 1; }') && out.includes('55%, 100% { opacity: 0; }'));
  assert.equal(decl('.endo-ghost .endo-screen'), 'background: transparent;', 'the old pane\'s opaque panel would hide the new picture under it until the old view is unmounted (a pop): the new pane\'s own identical panel stands under it');
  assert.ok(out.includes('opacity: 0') && mid.includes('blur(9px)'));
  assert.ok(mid.includes('0%, 100%') && mid.includes('blur(0)'), 'it clears again: the new picture ends sharp');
  assert.ok(!/scale|zoom|translate|rotate/.test(out + mid + soft + decl('.endo-ghost .cv')), 'it never zooms (Mohammad, 4 Dec: "sucks cuz it actually zooms")');
  assert.ok(!/(^|[^-])filter:/.test(out + decl('.endo-ghost .cv')), 'no filter on the canvas itself: the ring is drawn in it');
  assert.ok(!/#000|black/.test(out + mid), 'never to black');
});

test('the screen panel does not fade with the words: during a switch no whole pane fades, only its words', () => {
  // (each view's own mark, data-blur, never the switch's: tests/scope-switch-no-replay.test.ts)
  assert.equal(decl('.endo-body[data-blur]'), 'animation: none;');
  assert.ok(decl('.endo-body[data-blur] :is(.endo-top, .endo-pos, .endo-figs, .endo-act)').includes('var(--words, crossfade) var(--d-small)'));
  assert.ok(decl('.endo-ghost').includes('--words: crossfade-out'));
});

