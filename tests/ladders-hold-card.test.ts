// Mohammad, 8 Dec (iPhone 440, Sites and causes 11/14): the ladders card stood as its title, its line and the stations row, the six rows clipped by its foot. Root cause: the rows are the card's body and come from data
// that can be late (the baked file, the worker); the grid mounted empty, the card was measured and locked at that height, and the rows that came after were clipped. Now (one LaddersCard, every deck and screen):
//   a phone holds each row at once (names, the two pills' room, the strip's height), the numbers fill in; the wide form, whose charts have no height before they draw, makes the card wait for its rows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { OPEN_CHARTS } from '../src/ui/cards/card-want.ts';
import { holdRows, rowsOf, stripHeight } from '../src/ui/charts/ladder/model.ts';

ensureChartsBaked();

test('the held rows name the same cases, in the same order, as the rows the numbers will make', () => {
  const slides = [{ id: 'a', kicker: 'Prehepatic', title: 'Portal vein thrombosis', site: 'pre' }, { id: 'b', kicker: 'Intrahepatic · Sinusoidal', title: 'Cirrhosis', site: 'sin' }];
  const of = ['a', { id: 'b', name: 'Cirrhosis, advanced' }, { name: 'No slide', kicker: 'Posthepatic', preset: 'x' }];
  const held = holdRows(of, slides), real = rowsOf(of, slides, [{}, { a: 1 }, { a: 2 }], [{ a: 3 }]);
  assert.deepEqual(held.map(({ f: _f, ...r }) => r), real.map(({ f: _f, ...r }) => r));
});

test('a held strip is as tall as a drawn one at every type size', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { stripHoldFrame } = await vite.ssrLoadModule('/src/ui/charts/ladder/frame.ts');
    for (const f of [12, 12.5, 13.8, 15.2, 17]) assert.equal(stripHoldFrame({ w: 390, type: { sm: f } }).h, stripHeight(f), `${f}`);
  } finally { await vite.close(); }
});

test('the ladders grid is waited for by the card until its form and rows are known, and a phone holds its rows instead', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { LaddersCard } = await vite.ssrLoadModule('/src/ui/charts/ladder/LaddersCard.tsx');
    const deck = { id: 'x', slides: [] };
    const html = (data: unknown) => renderToStaticMarkup(createElement(LaddersCard, { slide: { id: 'a', of: [] }, deck, data }));
    assert.match(html(null), /class="pz-grid" data-pending-tool=""/, 'no form known, no rows: the card is told to wait');
    assert.match(OPEN_CHARTS, /\[data-pending-tool\]/, 'and the card layer counts that mark as an open part');
  } finally { await vite.close(); }
});

// Root cause of the late rows (8 Dec, iPhone): the card read the baked file once, when it mounted (`bakedLadders` in a memo). A file that came after (store.ts layIn, which the talk's states already adopt, calc.ts) was
// never read again, so the card stayed on the live path: the deck's states and the engine worker's run for the rows no slide shows, seconds on a phone, while the six rows sat in the file in hand.
test('a baked file laid in after the card mounted gives the card its rows, for its own deck only', async () => {
  const { forgetBaked, layIn, trustBaked } = await import('../src/ui/charts/baked/store.ts');
  const { BAKE_VERSION, deckSig, engineKey } = await import('../src/ui/charts/baked/key.ts');
  const { bakedLadders, onLaddersBaked } = await import('../src/ui/charts/ladder/data.ts');
  forgetBaked();
  process.env.PPS_NO_BAKED = '1';
  const deck = { id: 'sites-x', slides: [{ id: 'a' }] };
  assert.equal(trustBaked(deck), false);
  assert.equal(bakedLadders({ id: 'a' }, deck), null, 'at mount: no file, no rows');
  let heard = 0;
  const off = onLaddersBaked(deck, () => heard++), offOther = onLaddersBaked({ id: 'other' }, () => heard += 100);
  const rows = { rows: [{ id: 'a', name: 'n', kicker: 'k', title: 't', site: null, f: {} }], healthy: null };
  layIn('sites-x', { v: BAKE_VERSION, key: engineKey(), sig: deckSig(deck), states: [], curves: {}, cohort: {}, ladders: { a: rows }, tables: {}, waves: {}, healthy: null, patients: {} } as never);
  assert.equal(heard, 1, 'the card of this deck is told, another deck\'s is not');
  assert.deepEqual(bakedLadders({ id: 'a' }, deck), rows, 'and the rows are in the file in hand');
  off(); offOther();
});
