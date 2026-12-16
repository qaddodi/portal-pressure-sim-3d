// Pure QR code SVG encoder for printed lecture-note covers (src/ui/deck/notes-qr.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { qrMatrix, qrSvg, talkQrUrl } from '../src/ui/deck/notes-qr.ts';

test('qrMatrix encodes a talk deep-link into a valid QR matrix with finder patterns', () => {
  const url = talkQrUrl('variceal-bleed');
  const { size, dark } = qrMatrix(url);
  assert.ok(size >= 29 && size <= 41, `valid QR version size (${size})`);
  // Top-left 7x7 finder outer border is all dark
  for (let i = 0; i < 7; i++) {
    assert.equal(dark[i], 1);
    assert.equal(dark[6 * size + i], 1);
    assert.equal(dark[i * size], 1);
    assert.equal(dark[i * size + 6], 1);
  }
  // Center 3x3 of top-left finder is all dark
  for (let r = 2; r <= 4; r++) for (let c = 2; c <= 4; c++) assert.equal(dark[r * size + c], 1);
});

test('qrSvg renders a single-path vector SVG with quiet zone', () => {
  const svg = qrSvg(talkQrUrl('hvpg'));
  assert.match(svg, /^<svg class="qr-svg" viewBox="0 0 \d+ \d+"/);
  assert.match(svg, /<path d="M/);
});
