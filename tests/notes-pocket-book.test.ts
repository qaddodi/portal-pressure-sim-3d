// Magazine lecture notes no-QR guard (src/ui/deck/handout.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';

test('handoutHTML cover has no QR code', async () => {
  const d = (await loadBuiltin('hvpg'))!;
  const html = handoutHTML(d);
  assert.doesNotMatch(html, /qr-svg|cover-qr/, 'no QR code on lecture notes cover');
});
