// The quick check on a phone (capture 28 Nov, HVPG and PPG 15/15): the question floated right of centre in a card a screen tall and empty. Root cause: the hidden copy that sizes the card (`.pzc-ghost`) takes
// column 1 of the list's grid for every row, so each real row, which named only its row, was placed by auto-placement in a second, implicit column. Every row now names column 1.
// Look: D of the 28 Nov mocks (docs/approved/quick-check.md): compact type on a phone, a chevron (no pill) that turns when the answer opens.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../src/ui/styles/app-05-presenter-cards.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string): string => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css); assert.ok(m, `a rule for ${sel}`); return m![1]!; };

test('every row of the check list, the ghost included, stands in column 1', () => {
  assert.match(rule('.pz-check li'), /grid-column:\s*1\b/);
  assert.match(rule('.pz-check li.pzc-ghost'), /grid-column:\s*1\b/);
});

test('the tap mark is a chevron with no fill and no pill, and it turns when the answer is open', () => {
  const h = rule('.pzc-hint');
  assert.doesNotMatch(h, /border-radius|background/);
  assert.match(h, /font-size:\s*0/);
  assert.match(rule('.pz-check li.open .pzc-hint'), /rotate:\s*180deg/);
});

test('a phone\'s check card is compact: title 21, line 13.5, questions 16 (answers 14)', () => {
  const sel = '.pz.stack .pz-panel[data-visual="check"]';
  assert.match(rule(`${sel} .pz-h`), /font-size:\s*21px/);
  assert.match(rule(`${sel} .pz-line`), /font-size:\s*13\.5px/);
  assert.match(rule(`${sel} .pz-check`), /font-size:\s*16px/);
  assert.match(rule('.pzc-a > p'), /font:\s*400 \.875em/);
});

test('the spare room for the longest answer is shared by the rows, never left as a band under the last question', () => {
  const src = readFileSync(new URL('../src/ui/cards/CheckCard.tsx', import.meta.url), 'utf8');
  const m = /gridTemplateRows:\s*`([^`]*)`/.exec(src);
  assert.ok(m, 'the list names its rows');
  assert.doesNotMatch(m![1]!, /\bfr\b/, 'no flexible last row: it takes all the spare room as a band');
  assert.match(m![1]!, /repeat\(\$\{shown\.length\}, auto\)/);
  assert.match(rule('.pz-check li.pzc-ghost'), /grid-row:\s*1 \/ -1/);
});
