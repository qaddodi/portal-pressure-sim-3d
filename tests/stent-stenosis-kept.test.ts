// TIPS Doppler 8 (capture 94f3447 item 8): the stent's label lost "distal stenosis 3.5 mm" on the iPhone, the line the slide warns of. No place by the stent held the label's two lines beside
// the three Doppler points, so it shortened, and it let the stenosis go first. His pick (4 Dec 2026, "Keep the stenosis line"): where the label must shorten, the stenosis stays and
// "TIPS 10 mm" goes (stent-labels.ts geoSets). On the slide, at the iPhone 18 Pro, Pro Max and the Mac, with the stent drawn as a line the names keep off, the stenosis is on the figure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadDecks, slideFigure, TARGET_SCREENS } from './helpers-slide-labels.ts';
import { decodeGeo, type StentView } from '../src/scene/labels/stent-labels.ts';

test('TIPS Doppler 8 shows the distal stenosis on every target screen', async () => {
  const stops = (await loadDecks()).find(([id]) => id === 'tips-doppler')![1];
  const i = stops.findIndex((s) => s.kind === 'slide' && s.slide.id === 'warn');
  assert.ok(i >= 0, 'TIPS Doppler 8 is in the deck');
  const stents: StentView = {
    ready: (s) => s === 'TIPS', all: () => true, sampled: () => 'distal',
    facts: () => ({ d: 10, waist: null, wLen: 0, sten: 3.5, end: 'distal' }), read: () => ({ number: '99', none: false, tint: '' }),
  };
  for (const scr of TARGET_SCREENS) {
    const f = slideFigure('tips-doppler', stops, i, scr, { stents, drawn: (v) => v.kind !== 'collateral' && (v.kind !== 'shunt' || v.id === 'TIPS') })!;
    f.settle();
    const geo = f.ctl.out.find((x) => x.id === 'TIPS:geo' && !x.ghost && x.alpha > 0.5);
    assert.ok(geo, `${scr}: the stent's label stands`);
    const words = decodeGeo(geo!.word).map((l) => l.map((r) => r.t).join(' '));
    assert.ok(words.some((w) => w.startsWith('distal stenosis 3.5')), `${scr}: the stenosis is named (${words.join(' / ')})`);
  }
});
