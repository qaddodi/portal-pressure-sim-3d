// 1-Page Bedside Pocket Card & Complete Book HTML generators (src/ui/deck/notes-pocket.ts, notes-book.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { pocketCardHTML } from '../src/ui/deck/notes-pocket.ts';
import { completeBookHTML } from '../src/ui/deck/notes-book.ts';

test('pocketCardHTML generates a single US Letter quick-reference card with QR deep-link', async () => {
  const d = (await loadBuiltin('variceal-bleed'))!;
  const html = pocketCardHTML(d);
  assert.match(html, /1-Page Bedside Pocket Card/);
  assert.match(html, /class="qr-svg"/, 'includes QR deep-link');
  assert.match(html, /Resuscitating an acute variceal bleed/);
  assert.doesNotMatch(html, /\{fact:/, 'no unexpanded clinical fact tokens');
});

test('completeBookHTML compiles multiple talks with cover, Master TOC, and chapter QR codes', async () => {
  const d1 = (await loadBuiltin('hvpg'))!;
  const d2 = (await loadBuiltin('sites'))!;
  const html = completeBookHTML([d1, d2]);
  assert.match(html, /Table of Contents/);
  assert.match(html, /Chapter 1 of 2/);
  assert.match(html, /Chapter 2 of 2/);
  assert.match(html, /class="qr-svg"/);
});
