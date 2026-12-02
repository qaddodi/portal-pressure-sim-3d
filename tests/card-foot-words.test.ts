// The foot action is a word (Fable/Opus card review rec 78, approved 1 Dec 2026): no filled button inside a card's back. (The widget cards' own foot actions, Measure, Place a TIPS, Band, Drain and
// Eat a meal, went with the widget cards, 2 Dec.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('no card back file draws a filled button', () => {
  for (const f of readdirSync(new URL('../src/ui/cards/back/', import.meta.url)).filter((n) => n.endsWith('.tsx'))) {
    assert.doesNotMatch(read(`src/ui/cards/back/${f}`), /className="btn primary/, `${f}: a filled primary button inside a card`);
  }
});
