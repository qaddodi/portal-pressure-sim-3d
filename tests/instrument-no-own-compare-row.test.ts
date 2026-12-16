// 16 Dec 2026 review (INST-02): b86a4db65 gave the Doppler and the Endoscopy panes each its own "vs <then>" row. The Doppler row put the probed vessel's speed beside the pinned moment's
// PORTAL VEIN speed (the hepatic artery read "20 -> 80 cm/s"), and both rows mounted when a moment was pinned, so a card that had landed grew taller (the "card never changes size after it
// lands" rule). The rows were taken out; this pins the general rule so no pane brings one back: (1) an instrument pane may not read the compare store itself to draw a row (the shared compare
// parts, CompareLine and the Readouts runtime, and the panes that already show a pinned moment inside their own figures, are the allowed readers), and (2) the Doppler and Endoscopy panes
// render the same markup with a moment pinned as without one. (1) is the test that fails on the old code; (2) only proves the panes still mount and add nothing with a pin (react-dom/server runs no effects, so the pane has no probe reading and the old row would not have shown there either). Node only: (1) reads source, (2) is Vite's own transform + react-dom/server, as tests/ascites-pane-mounts.test.ts does.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** The files under src/ui/tests that may read the compare store: the one shared "then" line, the Readouts runtime, the Profile pane's and the IR Compare view's own figures. */
const ALLOWED = new Set([
  'src/ui/tests/CompareLine.tsx',
  'src/ui/tests/readouts/runtime.ts',
  'src/ui/tests/profile/ProfilePane.tsx',
  'src/ui/tests/ir/CompareView.tsx',
]);
const walk = (d: string, out: string[] = []): string[] => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out); else if (/\.(tsx?|jsx?)$/.test(e.name)) out.push(p);
  }
  return out;
};

test('no instrument pane under src/ui/tests reads the compare store to draw a row of its own', () => {
  const readers = walk('src/ui/tests').filter((f) => /compare\/store/.test(readFileSync(f, 'utf8')));
  const stray = readers.filter((f) => !ALLOWED.has(f));
  assert.deepEqual(stray, [], `these panes read the compare store themselves (a "vs then" row of their own pops in and grows a landed card; use the shared CompareLine or a reserved slot): ${stray.join(', ')}`);
  for (const f of ['src/ui/tests/doppler/DopplerPane.tsx', 'src/ui/tests/endo/EndoPane.tsx']) assert.doesNotMatch(readFileSync(f, 'utf8'), /rp-cmp|vs \{snap\.label\}/, `${f} has no compare row of its own`);
});

test('the Doppler and the Endoscopy panes draw the same markup with a moment pinned as without one (a landed card does not grow or pop)', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { PaneHost } = await server.ssrLoadModule('/src/ui/tests/Cv.tsx');
    const { DopplerPane } = await server.ssrLoadModule('/src/ui/tests/doppler/DopplerPane.tsx');
    const { EndoPane } = await server.ssrLoadModule('/src/ui/tests/endo/EndoPane.tsx');
    const { useCompare } = await server.ssrLoadModule('/src/ui/compare/store.ts');
    const base = { narrow: false, plot: 160, square: 220 };
    const panes: [string, unknown][] = [['Doppler', DopplerPane], ['Endoscopy', EndoPane]];
    // a pinned moment with a portal vein speed and a varix diameter, the two numbers the removed rows read
    const pin = { label: 'Then', when: 'Day 10', changes: [], metrics: { pvVel: 80, pv: { vel: 80 }, varix: { d: 6 }, varixD: 6 } };
    for (const [name, Pane] of panes) {
      const html = () => renderToString(createElement(PaneHost.Provider, { value: 'dock' }, createElement(Pane as never, base as never)));
      useCompare.getState().stop();
      const free = html();
      assert.ok(free.length > 200, `${name}: the pane rendered`);
      useCompare.getState().pin(pin);
      try { assert.equal(html(), free, `${name}: the markup is the same with a moment pinned`); assert.doesNotMatch(html(), /vs Then|rp-cmp/, `${name}: no compare row`); }
      finally { useCompare.getState().stop(); }
    }
  } finally { await server.close(); }
});
