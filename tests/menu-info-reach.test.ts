// The i button under a talk, patient or history opens a panel below its row; on a phone it opened below what the list showed. The list now eases so the whole panel is in view, on every row and size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scrollToShow } from '../src/ui/menu/open-scroll.ts';

test('a panel opened below the list\'s foot brings its foot (the buttons) into view, for every row, view height and scroll', () => {
  for (const viewH of [122, 300, 496, 700]) for (const scroll of [0, 150, 900]) for (const rowTop of [200, 600, 1500]) for (const panelH of [60, 180, 260]) {
    const top = rowTop, bottom = rowTop + 44 + panelH, max = 3000;
    const to = scrollToShow(scroll, viewH, top, bottom, max);
    assert.ok(to >= 0 && to <= max);
    if (bottom - top + 10 <= viewH) assert.ok(bottom <= to + viewH + 1e-9 && top >= to, `view ${viewH} scroll ${scroll} row ${rowTop}: ${to}`);
    else assert.ok(top >= to - 2.01 && top <= to + viewH, 'a panel taller than the view keeps the row\'s top in view');
  }
});
test('a panel already in view does not move the list', () => {
  assert.equal(scrollToShow(100, 500, 200, 400, 3000), 100);
});
test('the menu eases to the panel on every tab through the one path, and is still when motion is reduced', () => {
  const src = readFileSync(new URL('../src/ui/menu/UMenu.tsx', import.meta.url), 'utf8');
  assert.ok(/showOpenPanel\(scroller, li, !reduced\(\)\)/.test(src));
  const scr = readFileSync(new URL('../src/ui/menu/open-scroll.ts', import.meta.url), 'utf8');
  assert.ok(/behavior: 'smooth'/.test(scr));
});

test('a panel that grows after it opens (a talk\'s objectives come a moment later) is followed: the row is watched and the list eases to each new foot', () => {
  const src = readFileSync(new URL('../src/ui/menu/UMenu.tsx', import.meta.url), 'utf8');
  assert.ok(/new ResizeObserver\(show\)/.test(src) && /ro\.observe\(li\)/.test(src) && /ro\?\.disconnect\(\)/.test(src));
  // the screenshot: panel text to the list's foot, buttons 120 px below; grown by 120 after the first fit, the second fit brings the buttons in
  const first = scrollToShow(0, 500, 400, 600, 3000), grown = scrollToShow(first, 500, 400, 720, 3000);
  assert.ok(first + 500 >= 600 && grown + 500 >= 720, `fit ${first}, then ${grown}`);
});

test('a talk\'s panel opens only once its talk is read, so it lands at its final size', () => {
  const src = readFileSync(new URL('../src/ui/menu/UMenu.tsx', import.meta.url), 'utf8');
  assert.ok(/!builtinDeck\(id\)\) void loadBuiltin\(id\)\.then\(\(\) => setOpenRow\(k\)/.test(src));
});
