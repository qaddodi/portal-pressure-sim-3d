// Each Tests tab comes back on the inner view it was left on (Mohammad, 10 Dec 2026: "when i switch a tab in one of the test cards and go to another card and come back i wanna be in the tab i was in").
// A pane unmounts when another tab is picked, so a view held in the pane's own useState went back to its first view; the views are now held in src/ui/tests/views.ts.
// The panes are rendered, for real (Vite's transform into node, react-dom/server), as the Tests card mounts them: a tap on a head's switch (the Seg's own onChange, caught as the Seg is given it),
// then another tab's pane, then the first tab's pane mounted again. A server render is the pane's first paint, so the view it shows there is the one on screen from the first frame (no flash of the
// first view, then a swap). A slide's card keeps its own view and does not move the Tests card's.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';

type Tap = (v: string) => void;
const taps = ((globalThis as { __segTaps?: Record<string, Tap> }).__segTaps ??= {});
// (the switch as the pane gives it: its onChange is kept by its label, so the test taps it as a press of its button would)
const catchSeg: Plugin = {
  name: 'catch-seg', enforce: 'pre',
  transform(code, id) {
    if (!id.split('?')[0].endsWith('/src/ui/surface/Seg.tsx')) return undefined;
    return code.replace('export function Seg<', 'function SegReal<') + '\nexport function Seg(p) { (globalThis.__segTaps ??= {})[p.label] = p.onChange; return SegReal(p); }\n';
  },
};
/** the pressed button's words in the switch named `label` */
const pressed = (html: string, label: string): string | undefined => {
  const at = html.indexOf(`aria-label="${label}"`); if (at < 0) return undefined;
  return /aria-pressed="true"[^>]*>([^<]+)</.exec(html.slice(at, html.indexOf('</div>', at)))?.[1];
};

test('a Tests tab comes back on the inner view it was left on, from its first paint, for every tab with a switch', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [catchSeg], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { PaneHost } = await server.ssrLoadModule('/src/ui/tests/Cv.tsx');
    const { AbdomenPane } = await server.ssrLoadModule('/src/ui/tests/abdomen/AbdomenPane.tsx');
    const { KidneyPane } = await server.ssrLoadModule('/src/ui/tests/kidney/KidneyPane.tsx');
    const { DopplerPane } = await server.ssrLoadModule('/src/ui/tests/doppler/DopplerPane.tsx');
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    const kidney = { una: 78, own: 11, d: 67, diu: 67, naIn: 88, need: 78, renin: 7.7, inL: 88 / 140, urineL: 78 / 140, otherL: 10 / 140, netL: 0, plasma: 0.7, interstitial: 4.0, ascites: 2.7, perf: 72.4, perfMap: 84.2, perfVein: 11.8, rbf: 0.77 };
    eng.latest.frame = { metrics: { kidney, ascites: { volume: 3200, grade: 2, iap: 14, ratePerDay: 240, albumin: 1.4, totalProtein: 2.8, hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, ascitesLoss: 0 } }, P: new Float32Array(64).fill(8) };
    const dock = (el: React.ReactElement) => renderToString(createElement(PaneHost.Provider, { value: 'dock' }, el));
    const ascites = () => dock(createElement(AbdomenPane, { square: 200 }));
    const kid = () => dock(createElement(KidneyPane, {}));
    const dop = () => dock(createElement(DopplerPane, { narrow: false, plot: 200, square: 200 }));

    // the first visit: each opens on its first view
    assert.equal(pressed(ascites(), 'Ascites view'), 'Abdomen'); assert.match(ascites(), /data-view="belly"/);
    assert.equal(pressed(kid(), 'Kidney view'), 'Blood');
    const dop0 = pressed(dop(), 'Doppler display'); assert.ok(dop0, 'the Doppler display switch is drawn');

    // a tap on each head, then another tab, then back: the view left is the view shown, on the first paint
    taps['Ascites view']!('fluid'); taps['Kidney view']!('sodium'); taps['Doppler display']!('velocity');
    kid(); ascites(); dop();   // (other tabs mounted in between, each pane mounted afresh as the card does)
    const a = ascites();
    assert.equal(pressed(a, 'Ascites view'), 'Fluid balance', 'Ascites comes back on Fluid balance');
    assert.match(a, /data-view="fluid"/); assert.match(a, /data-part="fluid" data-on=""/, 'the Fluid balance card is on from the first paint');
    const k = kid();
    assert.equal(pressed(k, 'Kidney view'), 'Sodium', 'Kidney comes back on Sodium');
    assert.equal((k.match(/class="kd-view" data-on=""/g) ?? []).length, 1, 'only the Sodium view is on');
    assert.notEqual(pressed(dop(), 'Doppler display'), dop0, 'Doppler comes back on the display it was left on');
    assert.match(dop(), /Color Doppler/, 'the chart is named for the color display');

    // a Kidney view the patient does not have now (no Blood before the clock's first day) shows the first that stands, and the one asked for comes back when it does
    taps['Kidney view']!('blood');
    eng.latest.frame = { ...eng.latest.frame, metrics: { ...eng.latest.frame.metrics, kidney: { ...kidney, perf: null } } };
    assert.equal(pressed(kid(), 'Kidney view'), 'Sodium', 'no Blood yet: Sodium');
    eng.latest.frame = { ...eng.latest.frame, metrics: { ...eng.latest.frame.metrics, kidney } };
    assert.equal(pressed(kid(), 'Kidney view'), 'Blood', 'Blood back: Blood');

    // a slide's own Ascites card (no dock host) is the belly alone, whatever the Tests card was left on
    assert.doesNotMatch(renderToString(createElement(AbdomenPane, { square: 200 })), /data-part="fluid"/, 'a slide card shows no Fluid balance card');
    assert.match(ascites(), /data-view="fluid"/, 'the Tests card still holds Fluid balance');
  } finally { await server.close(); }
});
