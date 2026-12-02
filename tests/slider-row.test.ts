// Controls review C2 (owner's pick A, 2 Dec 2026): the row owns the slider's behaviour (controls/SliderRow.tsx). Before it each of the five sites wrote its own History grouping,
// held value and spoken words, none showed it was held on an iPhone (the CSS's .held was never set), none moved ten steps on Shift, and a finger had no way to an exact
// value but a 140 px drag. A site cannot reach the input's handlers any more: SliderRowProps has no `input`, so the type checker holds that part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { createServer } from 'vite';

test('keys: an arrow is a step, Shift with an arrow ten, Page a tenth, Home and End the ends; every value lands on a step inside the range', async () => {
  const { keyValue, snap } = await import('../src/ui/controls/slider-keys.ts');
  const G = await import('../src/ui/surface/gesture.ts');
  const r = { min: 0, max: 10, step: 0.1 };
  assert.equal(keyValue('ArrowRight', false, 5, r), 5.1);
  assert.equal(keyValue('ArrowDown', false, 5, r), 4.9);
  assert.equal(keyValue('ArrowRight', true, 5, r), 5 + G.GROW_STEPS * 0.1);
  assert.equal(keyValue('PageUp', false, 5, r), 6);
  assert.equal(keyValue('Home', false, 5, r), 0);
  assert.equal(keyValue('End', false, 5, r), 10);
  assert.equal(keyValue('ArrowRight', true, 9.5, r), 10, 'Shift never runs past the end');
  assert.equal(keyValue('a', false, 5, r), null);
  assert.equal(snap(0.1 + 0.2, r), 0.3, 'no float tails');
  assert.equal(snap(7.26, { min: 6, max: 12, step: 0.5 }), 7.5);
  assert.equal(snap(-3, r), 0);
});

test('− and + wait folded over the track: the steps are drawn, off and inert, until the value is tapped; the value says it opens them', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
  try {
    const { SliderRow } = await server.ssrLoadModule('/src/ui/controls/SliderRow.tsx');
    const html = renderToStaticMarkup(createElement(SliderRow, { name: 'Cirrhosis', label: 'Cirrhosis', min: 0, max: 100, step: 1, value: 40, show: (v: number) => `${v} %`, onValue: () => {} }));
    assert.match(html, /<div class="range-wrap"[^>]*data-fade="on"/, 'the track shows');
    assert.match(html, /<div class="sl-steps"[^>]*data-fade="off"[^>]*inert=""/, '− and + are laid in, faded off and inert');
    assert.match(html, /aria-label="Less Cirrhosis"/); assert.match(html, /aria-label="More Cirrhosis"/);
    assert.match(html, /class="ui-b ui-b-text sl-v"[^>]*aria-expanded="false"/);
    assert.match(html, /aria-label="Cirrhosis 40 %: a step at a time"/);
    const none = renderToStaticMarkup(createElement(SliderRow, { name: 'x', label: 'x', min: 0, max: 1, step: 1, value: 0, show: () => '', onValue: () => {} }));
    assert.match(none, /<span class="sl-v"><\/span>/, 'a slider that prints no value has nothing to tap');
  } finally { await server.close(); }
});
