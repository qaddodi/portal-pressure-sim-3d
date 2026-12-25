// A laboratory table prints once in a talk: a later slide whose tiles read the same numbers does not print the same table again (design lead ruling A9, 14 Dec: masld printed
// "Platelets 183 K/µL, ≥150" under Fig. 9 and again at the head of the next page). No baked chart data: every slide is given the same readings, so every lab table the talk would print is the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

const tablesOf = (html: string): string[] => [...html.matchAll(/<table class="labs">[\s\S]*?<\/table>/g)].map((m) => m[0]);

test('a lab table the notes printed before, the same readings, is not printed again', async () => {
  const d = (await loadBuiltin('spleen'))!;
  assert.ok(d.slides.filter((s) => s.tiles?.keys?.includes('plt')).length >= 2, 'the talk shows the platelets on more than one slide');
  const html = handoutHTML(d, d.slides.map(() => ({ plt: 183, hb: 13.1 })));
  const tables = tablesOf(html);
  assert.ok(tables.length >= 1, 'the table prints');
  assert.equal(tables.length, new Set(tables).size, 'each table prints once');
  // (another reading is another table, and prints)
  const moved = handoutHTML(d, d.slides.map((_, i) => ({ plt: 183 - i, hb: 13.1 })));
  assert.ok(tablesOf(moved).length > tables.length, 'tables of other readings still print');
});
