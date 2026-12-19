import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 2D's teaching card (presenter-question.js) is its title, equation, line, caveat and cite: no kicker row above the title. A card never pages (owner, 28 Nov, e5ff861c: words that do not fit are cut into
// more slides), so it carries no page count either, and no style for one stays behind.
test('the teaching card has no kicker row and no page count', () => {
  const src = readFileSync('src/ui/cards/TeachingCard.tsx', 'utf8');
  assert.ok(!src.includes('{slide.kicker}'), 'the slide\'s section name is not printed above its title');
  assert.ok(!src.includes('pz-pageno'), 'a card never pages, so it prints no page count');
  assert.ok(!/<div className="pz-kick" data-site="none">/.test(src), 'no row of its own above the title');
  const css = readFileSync('src/ui/deck-ui.css', 'utf8');
  assert.ok(!css.includes('.pz-pageno'), 'no style for a page count is left');
});

// Capture 2b947e48, Gastric varices 7: the level tab ("SINUSOIDAL", top left) must never share its band with another name. Wherever the level tab is on screen the name tab is hidden.
test('the name tab is hidden wherever the level tab shows', () => {
  const css = readFileSync('src/ui/deck-ui.css', 'utf8');
  assert.match(css, /\.pz-tabname:has\(~ \.pz-sitetab:not\(\[data-rail\]\)\) \{ display: none; \}/);
  assert.match(css, /\.pz-shade\.stack \.pz-tabname:has\(~ \.pz-sitetab\[data-rail\]\) \{ display: none; \}/);
});

// Capture af88a9c2, Sites and causes 13 (iPad upright): "No ascites" ran past the table's edge. The small-size rule for the cell lost to `td.num`'s body size on specificity; it now carries `.num`.
test('the "No ascites" cell rule stands above the number cells\' size', () => {
  const css = readFileSync('src/ui/base-overrides.css', 'utf8');
  assert.match(css, /\.pz-table td\.num\.none \{ font-size: 12px; white-space: normal;/);
  assert.ok(!/\n\s*\.pz-table td\.none \{ font-size: 12px/.test(css), 'no weaker copy of the rule');
});
