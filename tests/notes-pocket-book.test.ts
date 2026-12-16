// 1-Page Bedside Pocket Card & Complete Book HTML generators (src/ui/deck/notes-pocket.ts, notes-book.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { pocketCardHTML } from '../src/ui/deck/notes-pocket.ts';
import { completeBookHTML } from '../src/ui/deck/notes-book.ts';

test('pocketCardHTML generates a single US Letter quick-reference card with no QR code', async () => {
  const d = (await loadBuiltin('variceal-bleed'))!;
  const html = pocketCardHTML(d);
  assert.match(html, /1-Page Bedside Pocket Card/);
  assert.doesNotMatch(html, /qr-svg/, 'no QR code on pocket card');
  assert.doesNotMatch(html, /<style>\s*\/\//, 'no invalid // comment in CSS');
  assert.match(html, /Resuscitating an acute variceal bleed/);
  assert.doesNotMatch(html, /\{fact:/, 'no unexpanded clinical fact tokens');
});

test('completeBookHTML compiles multiple talks with cover and Master TOC, no QR codes', async () => {
  const d1 = (await loadBuiltin('hvpg'))!;
  const d2 = (await loadBuiltin('sites'))!;
  const html = completeBookHTML([d1, d2]);
  assert.match(html, /Table of Contents/);
  assert.match(html, /Chapter 1 of 2/);
  assert.match(html, /Chapter 2 of 2/);
  assert.doesNotMatch(html, /qr-svg/, 'no QR code in complete book');
  assert.doesNotMatch(html, /<style>\s*\/\//, 'no invalid // comment in CSS');
});

test('handoutHTML cover has no QR code', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const html = handoutHTML(d);
  assert.doesNotMatch(html, /qr-svg|cover-qr/, 'no QR code on lecture notes cover');
});
