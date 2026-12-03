// The quick check on a phone (capture 28 Nov, HVPG and PPG 15/15): the question floated right of centre in a card a screen tall and empty. Root cause: the hidden copy that sizes the card (`.pzc-ghost`) takes
// column 1 of the list's grid for every row, so each real row, which named only its row, was placed by auto-placement in a second, implicit column. Every row now names column 1.
// Look: D of the 28 Nov mocks (docs/approved/quick-check.md): compact type on a phone, a chevron (no pill) that turns when the answer opens.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/ui/styles/app-05-presenter-cards.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string): string => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css); assert.ok(m, `a rule for ${sel}`); return m![1]!; };

/** The value a rule gives one property (the declarations read as data, not matched as text). */
const decl = (body: string, prop: string): string | undefined => body.split(';').map((d) => d.split(/:(.*)/s)).find((kv) => kv[0]!.trim() === prop)?.[1]?.trim();
const has = (body: string, prop: string): boolean => decl(body, prop) !== undefined;

test('every row of the check list, the ghost included, stands in column 1', () => {
  assert.equal(decl(rule('.pz-check li'), 'grid-column')?.split(/\s/)[0], '1');
  assert.equal(decl(rule('.pz-check li.pzc-ghost'), 'grid-column')?.split(/\s/)[0], '1');
});

test('the tap mark is a chevron with no fill and no pill, and it turns when the answer is open', () => {
  const h = rule('.pzc-hint');
  assert.ok(!has(h, 'border-radius') && !has(h, 'background'));
  assert.equal(parseFloat(decl(h, 'font-size')!), 0);
  assert.equal(decl(rule('.pz-check li.open .pzc-hint::before'), 'rotate'), '225deg');
});

test('a phone\'s check card is compact: title 21, line 13.5, questions 16 (answers 14)', () => {
  const sel = '.pz.stack .pz-panel[data-visual="check"]';
  assert.equal(decl(rule(`${sel} .pz-h`), 'font-size'), '21px');
  // (the line is the ladder's label step since R5, 3 Dec 2026: 13.5 px became --t-lab, logged in docs/approved/type.md's conversion log)
  assert.equal(decl(rule(`${sel} .pz-line`), 'font-size'), 'var(--t-lab)');
  assert.equal(decl(rule(`${sel} .pz-check`), '--pzc-fs'), '16px');
  assert.equal(decl(rule(`${sel} .pz-check`), 'font-size'), 'var(--pzc-fs)');
  assert.equal(decl(rule('.pzc-a > p'), 'font')?.startsWith('400 .875em'), true);
});

test('the spare room for the longest answer is shared by the rows, never left as a band under the last question', () => {
  const src = readFileSync(new URL('../src/ui/cards/CheckCard.tsx', import.meta.url), 'utf8');
  const m = /gridTemplateRows:\s*`([^`]*)`/.exec(src);
  assert.ok(m, 'the list names its rows');
  assert.ok(!m![1]!.split(/\s+/).some((w) => w.endsWith('fr')), 'no flexible last row: it takes all the spare room as a band');
  assert.ok(m![1]!.includes('repeat(${shown.length}, auto)'));
  assert.equal(decl(rule('.pz-check li.pzc-ghost'), 'grid-row')?.replace(/\s+/g, ''), '1/-1');
});
