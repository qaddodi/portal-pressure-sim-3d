// A phone's quick check keeps its tap hint (capture 36b7deac, slide 14: the answer rows had no hint at all and read as plain text). Root cause: the 2D rule `.pz.stack .pzc-hint { display: none }`
// took the hint away on every stacked layout. It is the app's one chevron now (4 Dec: the family's `chev-down` icon, the same 1.8 stroke and round caps as every other chevron, not a CSS
// border corner): the hint's own box is sized from the caption size, the question row keeps a column for it, and the revealed answer starts where the question's words do.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/ui/styles/app-05-presenter-cards.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string): string => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css); assert.ok(m, `a rule for ${sel}`); return m![1]!; };

test('on a phone the quick check keeps a tap hint, drawn as a chevron with a real size', () => {
  const hint = rule('.pzc-hint');
  assert.doesNotMatch(hint, /display:\s*none/, 'the hint is not taken away');
  assert.doesNotMatch(hint, /font-size:\s*0/, 'no hidden words: the mark is an icon');
  assert.doesNotMatch(hint, /(width|height):\s*[\d.]+em/, 'sized from the caption size, not from its own em');
  assert.match(hint, /width:\s*calc\([\d.]+ \* var\(--s-cap\)\)/);
  assert.equal(css.includes('.pzc-hint::before'), false, 'no drawn corner: the chevron is the family icon');
  assert.match(rule('.pzc-q'), /grid-template-columns:\s*1\.8em minmax\(0, 1fr\) auto/, 'the row keeps a column for it');
});

test('the revealed answer starts where the question\'s words do', () => {
  assert.match(rule('.pzc-a > p'), /padding:\s*0 0 0 calc\(1\.8em \+ \.8em \+ \.2em\)/);
});

// The chevron turns about its own centre and sits on its question's first line (3 Dec, Sites slide 14: it swung round its bottom-right corner, and sat at a different height per row).
// Root cause: the turn was `rotate: 180deg` on the whole hint box, whose centre is not the drawn chevron's (a corner square pushed up by a margin), and the box was centred on the whole
// question, so a two-line question put its chevron between the lines. Declarations are read as name/value pairs and compared as values.
const decls = (sel: string): Record<string, string> => Object.fromEntries(rule(sel).split(';').map((d) => d.trim()).filter(Boolean).map((d) => { const k = d.indexOf(':'); return [d.slice(0, k).trim(), d.slice(k + 1).trim().replace(/\s+/g, ' ')]; }));

test('the chevron is the family icon in its ladder size, turns about its own centre, easing, and the turn is on the icon itself', () => {
  const ch = decls('.pzc-hint .chev');
  assert.equal(ch['width'], 'var(--ic-s)', 'a size on the 16/20/24 ladder');
  assert.equal(ch['height'], 'var(--ic-s)');
  assert.equal(ch['transition'], 'rotate var(--d-small) var(--ease)', 'it eases');
  for (const k of ['transform-origin', 'translate', 'margin-top', 'border-width', 'border']) assert.equal(k in ch, false, `no ${k}: the art is centred in its own 24 grid, so it turns about its centre by default`);
  assert.equal(decls('.pz-check li.open .pzc-hint .chev')['rotate'], '180deg', 'open turns it half a turn, to point up');
  assert.equal('rotate' in decls('.pzc-hint'), false, 'the box itself is not turned');
  const src = readFileSync(new URL('../src/ui/cards/CheckCard.tsx', import.meta.url), 'utf8');
  const hints = [...src.matchAll(/<span className="pzc-hint"[^>]*>([^<]*(?:<[^/][^>]*\/>)?[^<]*)<\/span>/g)];
  assert.equal(hints.length, 2, 'the row and its sizing ghost');
  for (const h of hints) assert.match(h[1]!, /<I n="chev-down" className="chev" \/>/, 'the family chev-down, drawn by the shared icon component');
});

test('every row\'s chevron is centred on the first line of its question, at every size the list is set in', () => {
  const hint = decls('.pzc-hint');
  assert.equal(hint['align-self'], 'start', 'top of the row, not the middle of a wrapped question');
  assert.equal(hint['height'], 'calc(1.35 * var(--pzc-fs, var(--s-body)))', 'one line of the list\'s own line height (1.35)');
  const list = decls('.pz-check');
  assert.equal(list['--pzc-fs'], 'var(--s-body)');
  assert.equal(list['font'], '400 var(--pzc-fs)/1.35 var(--font-display)', 'the list sets its size from the same variable');
  // every place that re-sizes the list sets the variable with it
  for (const m of css.matchAll(/(?:^|\n)([^{}\n]*\.pz-check)\s*\{([^}]*)\}/g)) {
    const names = m[2]!.split(';').map((d) => d.split(':')[0]!.trim());
    if (names.includes('font-size')) assert.ok(names.includes('--pzc-fs'), `${m[1]} sets --pzc-fs with its font-size`);
  }
  const presenter = readFileSync(new URL('../src/ui/styles/app-04-presenter.css', import.meta.url), 'utf8').split('\n');
  assert.ok(presenter.some((l) => l.startsWith('.pz.low .pz-text .pz-check {') && l.includes('--pzc-fs: var(--s-lab)')));
});
