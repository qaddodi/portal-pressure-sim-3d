import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ctxOf } from '../src/ui/tests/fibro/ctx.ts';

test('a slide card judges its context from the slide\'s settled state, not the live metrics still easing up (Stiffness 3: "Vascular disease" under "Fibrosis stiffens the liver")', () => {
  const settled = { lsm: 12.4, scar: 0.4, fhvp: 4, ppg: 8 }, easing = { lsm: 12.4, scar: 0.05, fhvp: 4, ppg: 8 };
  assert.equal(ctxOf(null, easing), 'vascular');
  assert.equal(ctxOf(settled, easing), null);
  assert.equal(ctxOf({ lsm: 12.4 }, easing), 'vascular');
});

test('FibroScan uses one patient for the map, platelets and verdict, including when a pinned slide goes live', { timeout: 120_000 }, async () => {
  const server = await createServer({
    configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { latest } = await server.ssrLoadModule('/src/engine/store.ts');
    const { setSlidePin, setSlideLive } = await server.ssrLoadModule('/src/ui/tests/slide/pin.ts');
    const { FibroPane } = await server.ssrLoadModule('/src/ui/tests/fibro/FibroPane.tsx');
    const { ChartEnv } = await server.ssrLoadModule('/src/ui/charts/Chart.tsx');
    const pane = (slide = true) => createElement(FibroPane, { plot: 200, slide, platelets: true });
    const render = (slide = true) => renderToString(pane(slide));
    // Have Chart draw the same map and bar as SVG to check the visible readings as well as the spoken ones.
    const draw = () => renderToString(createElement(ChartEnv.Provider, { value: { print: { w: 360 } } }, pane()));
    const patient = { lsm: 14.4, plt: 165, scar: 0.4, ppg: 8, hvCongest: 3 };
    latest.frame = { metrics: { lsm: 30.1, spleen: { platelets: 90 }, hvCongest: 14, scar: 0.7, ppg: 15 } };
    setSlidePin(patient);
    const pinned = render();
    assert.match(pinned, /Simulated FibroScan, liver: 14\.4 kilopascals, suggests cACLD/);
    assert.match(pinned, /Platelets 165K, 150 or more\. CSPH ruled out/);
    assert.match(draw(), />14\.4<.*>Platelets 165K, 150 or more<.*>CSPH ruled out</s);
    setSlideLive('test/slide');
    for (const html of [render(), render(false)]) {
      assert.match(html, /Simulated FibroScan, liver: 30\.1 kilopascals, congestion/);
      assert.match(html, /Platelets 90K, under 150\. Congestion: CSPH rules do not apply/);
    }
    setSlideLive(null);
    assert.equal(render(), pinned);
    setSlidePin({ ...patient, scar: 0, ppg: 12 });
    assert.match(render(), /Vascular disease: CSPH rules do not apply/);
    setSlidePin({ ...patient, plt: null });
    assert.doesNotMatch(render(), /Platelets \d+K|CSPH ruled out/);
    setSlidePin({ ...patient, lsm: null });
    assert.match(render(), /Simulated FibroScan, liver: no reading/);
    const empty = draw();
    assert.match(empty, />–</);
    assert.doesNotMatch(empty, />30\.1<|>CSPH ruled out</);
  } finally {
    await server.close();
  }
});

test('a printed spleen FibroScan with no spleen reading (after splenectomy) says no reading, never 0 kPa', { timeout: 120_000 }, async () => {
  const React = (await import('react')).default;
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({
    configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { ToolCard } = await server.ssrLoadModule('/src/ui/talk/ToolCardBody.tsx');
    const { ChartEnv } = await server.ssrLoadModule('/src/ui/charts/Chart.tsx');
    const { loadBuiltin } = await server.ssrLoadModule('/src/decks/registry.ts');
    const { copiedOf } = await server.ssrLoadModule('/src/decks/hp/copied-of.ts');
    const { useStates } = await server.ssrLoadModule('/src/decks/hp/calc.ts');
    const deck = await loadBuiltin('spleen'), slides = copiedOf('spleen').slides as { tool?: { kind?: string; organ?: string } }[];
    const i = slides.findIndex((s) => s.tool?.kind === 'fibroscan' && s.tool.organ === 'spleen');
    assert.ok(i >= 0, 'the talk has a spleen FibroScan slide');
    const print = (ssm: number | null) => {
      useStates.setState({ results: { spleen: slides.map((_, j) => (j === i ? { fp: { ssm, lsm: 6, plt: 200 }, params: {} } : undefined)) } });
      return renderToString(createElement(ChartEnv.Provider, { value: { print: { w: 360 } } }, createElement(ToolCard, { deck, slide: deck.slides[i] })));
    };
    assert.match(print(52), /Spleen stiffness 52\.0 kPa/);
    const none = print(null);
    assert.match(none, /Spleen stiffness on the 100 Hz probe: no reading/);
    assert.doesNotMatch(none, /0\.0 kPa|CSPH not ruled in/);
  } finally { await server.close(); }
});
