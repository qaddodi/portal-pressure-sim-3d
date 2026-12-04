// The Esophagus | Stomach switch is a dive (Mohammad, 4 Dec 2026: "Yes do the blur one"): the old picture rushes toward its centre and softens, the new one comes into focus, the disc's outer edge
// stays crisp, and the new pane's screen no longer fades with the old (both fading let the card show through: the dark screen turned grey at the halfway frame). The stylesheet is read as
// rules (selector to declarations), so the test judges what a rule says, not its spelling.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = readFileSync('src/ui/tests/endo/endo.css', 'utf8').split('/*').map((p, i) => (i ? p.slice(p.indexOf('*/') + 2) : p)).join('');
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

test('the blur in place: old softens out, new comes into focus, nothing zooms or scales, the round edge is clipped crisp, on one time', () => {
  assert.equal(decl('.endo-views[data-swap] .endo-disc'), 'border-radius: 50%; overflow: clip;');
  assert.ok(decl('.endo-views[data-swap] .cv').includes('var(--dive, endo-focus-in) var(--d-fly) var(--ease-move) both'));
  assert.ok(decl('.endo-ghost').includes('--dive: endo-blur-out'), 'the old view takes the way out');
  const out = decl('@keyframes endo-blur-out'), inn = decl('@keyframes endo-focus-in');
  for (const bit of ['blur(0)', 'blur(10px)', 'opacity: 0']) assert.ok(out.includes(bit), bit);
  for (const bit of ['blur(10px)', 'blur(0)']) assert.ok(inn.includes(bit), bit);
  assert.ok(!/scale|zoom|translate|rotate/.test(out + inn + decl('.endo-views[data-swap] .cv')), 'it never zooms (Mohammad, 4 Dec: "sucks cuz it actually zooms")');
  assert.ok(!inn.includes('opacity'), 'the new view is whole from the first frame: the card never shows through');
  assert.ok(!/#000|black/.test(out + inn), 'never to black');
});

test('the screen panel does not fade with the words: during a switch no whole pane fades, only its words', () => {
  assert.equal(decl('.endo-views[data-swap] .endo-body'), 'animation: none;');
  assert.ok(decl('.endo-views[data-swap] :is(.endo-top, .endo-pos, .endo-figs, .endo-act)').includes('var(--words, crossfade) var(--d-small)'));
  assert.ok(decl('.endo-ghost').includes('--words: crossfade-out'));
});
