// The live number rows that follow the model are rendered, for real, and print their numbers; a model frame that prints the same numbers re-renders nothing (10 Dec 2026, owner's rule:
// a live view is built once and only its figures change). The comparison line under the Tests head and the TIPS card's three readings read what they print in the engine's selector,
// so the selector's answer is the same string for a frame that moves nothing they show. No browser: Vite's own transform loads them into node and react-dom/server renders them.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

test('the comparison line and the TIPS readings render their numbers, and re-render only when a printed number changes', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    const { useCompare } = await server.ssrLoadModule('/src/ui/compare/store.ts');
    const { CompareLine } = await server.ssrLoadModule('/src/ui/tests/CompareLine.tsx');
    await server.ssrLoadModule('/src/ui/action/stent/StentPanel.tsx');
    const { headFor } = await server.ssrLoadModule('/src/ui/action/panels.ts');
    const metrics = (ppg: number) => ({ ppg, hvpg: ppg + 1, trueHVPG: ppg + 1, hepFlow: 0.9, shunt: 0.2, tips: { flow: 1.234, vPeak: 112.4 } });
    eng.latest.frame = { metrics: metrics(12.04), P: new Float32Array(64).fill(8) };
    useCompare.setState({ snap: { when: 'the start', metrics: metrics(20) } });
    const line = renderToString(createElement(CompareLine, { active: true }));
    assert.match(line, /Since the start/, 'the comparison line is drawn');
    const Keys = headFor('stent');
    assert.ok(Keys, 'the TIPS card registers its readings');
    const keys = renderToString(createElement(Keys, { id: 'TIPS' }));
    assert.match(keys, /<b>12\.0<\/b>/, 'the PPG'); assert.match(keys, /<b>1\.2<\/b>/, 'the flow'); assert.match(keys, /<b>112<\/b>/, 'the peak velocity');
    // a newer frame that prints the same: the engine's selector gives the same string (React keeps the render); one that prints a new figure gives a new one
    const sel = (f: unknown) => { eng.latest.frame = f; return renderToString(createElement(Keys, { id: 'TIPS' })); };
    assert.equal(sel({ metrics: metrics(12.01), P: new Float32Array(64).fill(8) }), keys, 'a frame that moves the PPG by 0.03 prints the same row');
    assert.match(sel({ metrics: metrics(12.6), P: new Float32Array(64).fill(8) }), /<b>12\.6<\/b>/, 'a new figure is printed');
  } finally { await server.close(); }
});

test('a known refusal takes precedence over a missing number on current and referenced slides', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error',
    appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { Line } = await server.ssrLoadModule('/src/ui/cards/Line.tsx');
    const show = (text: string, values: Record<string, number>) => renderToString(createElement(Line, {
      text, read: (key: string, at?: string) => values[at ? key + '@' + at : key], still: true,
    }));
    assert.match(show('{eus}', { eusValid: 0, hvpgValid: 1 }), /not measurable/);
    assert.match(show('{eus@prior}', { 'eusValid@prior': 0, eus: 4.2 }), /not measurable/);
    assert.match(show('{hvpg}', { hvpgValid: 0 }), /not measurable/);
    assert.match(show('{hvpg@prior}', { 'stentFlow@prior': 0 }), /not read with a stent in/);
    assert.match(show('{eus}', { eusValid: 1, hvpgValid: 0, eus: 0 }), /0\.0/);
    assert.match(show('{eus}', {}), /…/);
  } finally { await server.close(); }
});

test('the endoscopy pane reserves all four measurement rows on first render, before there is a frame', { timeout: 120_000 }, async () => {
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error',
    appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    const { ScopeView } = await server.ssrLoadModule('/src/ui/tests/endo/EndoPane.tsx');
    const draw = (frame: unknown) => {
      eng.latest.frame = frame;
      const html = renderToString(createElement(ScopeView, { square: 200, slide: false, opt: { air: 0, red: null, readings: false } }));
      const figures = html.match(/<dl class="endo-figs">([\s\S]*?)<\/dl>/)?.[1] ?? '';
      assert.deepEqual(Array.from(figures.matchAll(/<dt>(.*?)<\/dt>/g), (m) => m[1]), ['Diameter', 'Wall thickness', 'Bands placed', 'Cherry spots']);
      return figures;
    };
    assert.equal(draw(null).match(/—/g)?.length, 4);
    const varix = { present: true, grade: { label: 'Large' }, d: 7.5, w: 0.4, ptm: 20, redWale: true };
    assert.match(draw({ metrics: { varix }, bands: 1 }), /7\.5/);
  } finally { await server.close(); }
});
