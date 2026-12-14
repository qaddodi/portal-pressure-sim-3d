// The microscope figures of the Lecture notes (owner, 14 Dec 2026: crisp at print resolution, cut cleanly to their outline): which slides they are, and the finer drawing they get.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { MICRO_QUALITY, MICRO_RATIO, figureAsks, isMicroscope } from '../src/ui/deck/figures/blocks.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];

test('a microscope figure is a lobule or sinusoid slide; the body, the circuit and the named shots are not', async () => {
  let micro = 0, other = 0;
  for (const id of IDS) {
    const d = (await loadBuiltin(id))!, byId = new Map(d.slides.map((s) => [s.id, s]));
    for (const a of figureAsks(d)) {
      const s = byId.get(a.slide)!;
      const view = s.scene?.view;
      assert.equal(isMicroscope(s), view === 'lobule' || view === 'sinusoid', `${id}/${a.slide}`);
      if (isMicroscope(s)) micro++; else other++;
    }
  }
  assert.ok(micro >= 30, `${micro} microscope figures across the talks`);
  assert.ok(other > micro, 'most figures are of the body');
});

test('a microscope figure is drawn at 2x or finer and kept at a quality that holds the tissue\'s thin coloured lines', () => {
  assert.ok(MICRO_RATIO >= 2);
  assert.ok(MICRO_QUALITY >= 0.9 && MICRO_QUALITY < 1);
});
