// The device sizes the audit, promo and stress frames use (the ?debug=frame page itself was retired 3 Dec 2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitScale, FRAME_DEVICES } from '../src/ui/debug/frame/frame.ts';
import { DEVICES, GALLERY_DEVICES, deviceOf } from '../src/ui/debug/devices.ts';

test('the frame offers the original app\'s gallery devices, each turnable one way back', () => {
  assert.deepEqual(Object.keys(FRAME_DEVICES), ['mac', 'mac-short', 'ipad', 'ipad-portrait', 'iphone', 'iphone-landscape', 'iphone-max', 'iphone-max-landscape']);
  // the phones are the iPhone 18 Pro (402 x 874) and Pro Max (440 x 956); never a smaller one (his ruling, 2 Dec)
  assert.equal(FRAME_DEVICES.iphone!.w, 402); assert.equal(FRAME_DEVICES.iphone!.h, 874);
  assert.equal(FRAME_DEVICES['iphone-max']!.w, 440); assert.equal(FRAME_DEVICES['iphone-max']!.h, 956);
  for (const d of DEVICES) if (d.phone) assert.ok(d.w >= 402 || d.h >= 402, `${d.id} is no smaller than a Pro`);
  assert.equal(FRAME_DEVICES.ipad!.w, 1180); assert.equal(FRAME_DEVICES['ipad-portrait']!.h, 1180);
  for (const d of GALLERY_DEVICES) if (d.turn) assert.equal(deviceOf(d.turn)!.turn, d.id, `${d.id} turns to ${d.turn} and back`);
  assert.ok(DEVICES.find((d) => d.id === 'mac-xl' && !d.gallery), 'the full-screen Mac is a size only some tools want');
});



test('the frame is drawn smaller to fit and never blown up', () => {
  assert.equal(fitScale(390, 844, 1200, 800), 800 / 844);
  assert.equal(fitScale(390, 844, 2000, 2000), 1);
  assert.ok(fitScale(1440, 900, 10, 10) >= 0.1);
});


test('?debug=frame is gone: no page, no boot branch', async () => {
  const { debugPage } = await import('../src/ui/debug/flags.ts');
  assert.equal(debugPage('?debug=frame'), 'gallery', 'an old link opens the plain debug page');
  assert.equal(readFileSync(new URL('../src/entry.ts', import.meta.url), 'utf8').includes('bootFrame'), false);
});
