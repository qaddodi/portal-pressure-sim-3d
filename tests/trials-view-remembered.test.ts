// The Trials pane's List | Forest switch is remembered while the Tests card is on another tab (reaudit 10 Dec, B5), as the other Tests tabs are (tests/tests-views-remembered.test.ts, src/ui/tests/views.ts).
// The pane is rendered for real (Vite's transform into node, react-dom/server) as the Tests card mounts it: a tap on the switch (its own onChange, caught as the Seg is given it), another pane in between, then
// the Trials pane mounted again. A slide-hosted pane keeps its own view and never moves the Tests card's.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';

type Tap = (v: string) => void;
const taps = ((globalThis as { __segTaps?: Record<string, Tap> }).__segTaps ??= {});
const catchSeg: Plugin = {
  name: 'catch-seg', enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('/src/ui/surface/Seg.tsx')) return undefined;
    return code.replace('export function Seg<', 'function SegReal<') + '\nexport function Seg(p) { (globalThis.__segTaps ??= {})[p.label] = p.onChange; return SegReal(p); }\n';
  },
};
const pressed = (html: string, label: string): string | undefined => {
  const at = html.indexOf(`aria-label="${label}"`); if (at < 0) return undefined;
  return /aria-pressed="true"[^>]*>([^<]+)</.exec(html.slice(at, html.indexOf('</div>', at)))?.[1];
};

test('the Trials pane comes back on the view it was left on, from its first paint; a slide card keeps its own', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [catchSeg], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { PaneHost } = await server.ssrLoadModule('/src/ui/tests/Cv.tsx');
    const { TrialsPane } = await server.ssrLoadModule('/src/ui/trials/TrialsPane.tsx');
    const { KidneyPane } = await server.ssrLoadModule('/src/ui/tests/kidney/KidneyPane.tsx');
    const dock = (el: React.ReactElement) => renderToString(createElement(PaneHost.Provider, { value: 'dock' }, el));
    const slide = (el: React.ReactElement) => renderToString(createElement(PaneHost.Provider, { value: 'slide' }, el));
    const trials = () => dock(createElement(TrialsPane, {}));

    assert.equal(pressed(trials(), 'Trials view'), 'List', 'the first visit opens on List');
    taps['Trials view']!('forest');
    dock(createElement(KidneyPane, {}));   // (another tab's pane mounted in between, as the card does)
    assert.equal(pressed(trials(), 'Trials view'), 'Forest', 'comes back on Forest');
    assert.match(trials(), /data-mode="forest"/, 'and the pane is in forest mode from the first paint');

    // a slide-hosted pane keeps its own view and does not read or move the Tests card's
    assert.equal(pressed(slide(createElement(TrialsPane, {})), 'Trials view'), 'List');
    taps['Trials view']!('list');   // (the slide pane's own setter: a local state, not the store)
    assert.equal(pressed(trials(), 'Trials view'), 'Forest', 'the Tests card is still on Forest');

    // back to List in the Tests card is remembered the same way
    dock(createElement(TrialsPane, {}));
    taps['Trials view']!('list');
    assert.equal(pressed(trials(), 'Trials view'), 'List');
  } finally { await server.close(); }
});
