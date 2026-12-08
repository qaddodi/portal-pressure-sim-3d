// Mohammad, 8 Dec (iPhone 440, Sites and causes 11/14): the ladders card stood as its title, its line and the stations row, the six rows clipped by its foot. Root cause: the rows are the card's body and come from data
// that can be late (the baked file, the worker); the grid mounted empty, the card was measured and locked at that height, and the rows that came after were clipped. Every card that holds the six ladders (any deck,
// any screen: one LaddersCard) is marked `data-pending-tool` until its rows are in, so the card layer waits (card-want.ts OPEN_CHARTS) and lands at its final size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { OPEN_CHARTS } from '../src/ui/cards/card-want.ts';

test('the ladders grid is waited for by the card exactly while it has no rows', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { LaddersCard } = await vite.ssrLoadModule('/src/ui/charts/ladder/LaddersCard.tsx');
    const deck = { id: 'x', slides: [] };
    const html = (data: unknown) => renderToStaticMarkup(createElement(LaddersCard, { slide: { id: 'a', of: [] }, deck, data }));
    assert.match(html(null), /class="pz-grid" data-pending-tool=""/, 'no rows: the card is told to wait');
    assert.doesNotMatch(html({ rows: [], healthy: null }), /data-pending-tool/, 'rows in: it does not');
    assert.match(OPEN_CHARTS, /\[data-pending-tool\]/, 'and the card layer counts that mark as an open part');
  } finally { await vite.close(); }
});
