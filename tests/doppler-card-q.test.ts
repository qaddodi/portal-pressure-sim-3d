// The Tests card's Doppler pane as Mohammad picked it, mock Q (25 Nov 2026, docs/approved/doppler-card.md): the selection row without boxes, the figures as ruled rows, and no bar under Speed.
// Node only, no browser. (1) The pane is rendered, for real, by Vite's own transform and react-dom/server: the Tests card says the usual speed as a last row of the figures and has no gauge;
// a slide's data card keeps its gauge and has no such row. (2) The cascade resolver says doppler-card.css, the only sheet that names the Doppler, decides every property it sets, on a laptop, a phone and
// a tablet at the side. (3) The usual speed's words.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { loadRules, resolve } from '../scripts/css-cascade.mjs';
import { usualSpeed } from '../src/ui/tests/doppler/model.ts';

test('the usual speed is said in words: a range, or a floor where the range has no top', () => {
  assert.equal(usualSpeed({ n0: 15, n1: 40, open: false }), '15 to 40');
  assert.equal(usualSpeed({ n0: 30, n1: null as unknown as number, open: true }), '≥30');
  assert.equal(usualSpeed(null), '');
});

test('the Tests card has the usual-speed row and no gauge; a slide\'s card keeps its gauge and has no row', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } as never });
  try {
    const { DopplerPane } = await server.ssrLoadModule('/src/ui/tests/doppler/DopplerPane.tsx');
    const html = (slide: boolean) => renderToString(createElement(DopplerPane, { narrow: true, plot: 200, square: 200, slide }));
    const card = html(false), slide = html(true);
    const dl = (h: string) => h.slice(h.indexOf('<dl'), h.indexOf('</dl>'));
    assert.match(dl(card), /<div class="dop-usual"[^>]*><dt>Usual speed<\/dt><dd[^>]*>[^<]*<\/dd><\/div>$/, 'the last row of the figures says the usual speed');
    assert.ok(!card.includes('dop-range'), 'no gauge on the Tests card');
    assert.match(card, /<button[^>]*class="wg-vbtn dop-vessel"[^>]*aria-haspopup="listbox"[^>]*aria-label="Vessel"/, 'the vessel is the card backs\' VesselMenu button, not a native select (M5, 2 Dec)');
    assert.ok(!card.includes('<select'), 'no native select in the Doppler pane');
    assert.ok(!slide.includes('dop-usual'), 'a slide\'s card has no such row');
  } finally { await server.close(); }
});

const rules = loadRules();
const FILE = 'ui/tests/doppler/doppler-card.css';
// (the face is the root's own class and no other sheet names the Doppler (review R4), so no host can out-weigh it: every property it sets on these parts is its own, in every host)
const CARD = ['section.t-card.dock.instrument-workspace.float-ui', 'div.dock-body', 'div.dock-pane', 'div.dop.instrument-view.dop-tests'];
const CONTEXTS: Record<string, string[]> = { laptop: ['html', 'div#app.app'], phone: ['html', 'div#app.app.thumb', 'div.t-pos'], 'at the side': ['html', 'div#app.app', 'div.t-pos'] };
const MAIN = [...CARD, 'div.dop-main', 'div.dop-report', 'dl.dop-stats'];
/** null when the winner of `prop` on the element is a rule of doppler-card.css; otherwise who out-weighs it */
function ourWin(pre: string[], chain: string[], prop: string): string | null {
  const o = resolve(rules, [...pre, ...chain], [prop]) as Record<string, string | null>;
  return o[prop + ':rule']?.startsWith(FILE) ? null : `${prop}: ${o[prop + ':rule'] ?? 'nothing'} decides it`;
}

test('doppler-card.css decides every property it sets, on a laptop, a phone and a tablet at the side', () => {
  const HEAD = [...CARD, 'div.dop-head'];
  const sets: [string[], string[]][] = [
    [[...HEAD, 'button.wg-vbtn.dop-vessel'], ['flex', 'min-width', 'max-width', 'font-size']],
    [[...HEAD, 'div.dop-btns', 'div.ui-seg.dop-modes', 'button[aria-pressed=false]'], ['color', 'height', 'padding', 'font-size', 'flex']],
    [[...HEAD, 'div.dop-btns', 'button.dop-tint.dop-sweep'], ['color', 'height', 'width']],
    [[...HEAD, 'div.dop-btns', 'button.dop-tint.dop-inv'], ['color', 'height', 'width']],
    [MAIN, ['display', 'grid-auto-flow', 'grid-template-columns', 'grid-template-rows', 'column-gap', 'row-gap', 'padding', 'border']],
    [[...MAIN, 'div'], ['display', 'justify-content', 'align-items', 'gap', 'min-height', 'padding', 'border', 'border-top', 'border-radius', 'background']],
    [[...MAIN, 'div', 'dt'], ['font', 'color', 'text-transform', 'letter-spacing', 'white-space']],
    [[...MAIN, 'div', 'dd'], ['font', 'letter-spacing', 'white-space', 'text-align']],
    [[...MAIN, 'div', 'dd', 'small'], ['font-size', 'font-weight', 'color', 'margin-left']],
    [[...MAIN, 'div.dop-usual', 'dd'], ['font-size', 'font-weight', 'color']],
    [[...MAIN, 'div.on', 'dt.dop-k'], ['color', 'font-weight']],
    [[...MAIN, 'div[data-out=true]', 'dd.dop-v'], ['color']],
  ];
  const bad: string[] = [];
  for (const [ctx, pre] of Object.entries(CONTEXTS)) for (const [chain, props] of sets) for (const p of props) {
    const w = ourWin(pre, chain, p);
    if (w) bad.push(`${ctx} ${chain[chain.length - 1]}: ${w}`);
  }
  assert.deepEqual(bad, []);
});

test('a 2D longhand (a left border on each figure, its padding) cannot beat the shorthand that takes it off: no other sheet sets one on a figure', () => {
  const bad: string[] = [];
  for (const [ctx, pre] of Object.entries(CONTEXTS)) {
    for (const p of ['border-left', 'border-right', 'border-bottom', 'padding-left', 'padding-right', 'padding-top', 'padding-bottom']) {
      const o = resolve(rules, [...pre, ...MAIN, 'div'], [p]) as Record<string, string | null>;
      if (o[p + ':rule']) bad.push(`${ctx}: ${p}: ${o[p + ':rule']}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('no rule of ours leans on field-sizing (iOS Safari may not have it): the name\'s width is measured in code', () => {
  assert.deepEqual(rules.filter((r) => r.file === FILE && r.decls.has('field-sizing')).map((r) => r.selector), []);
});

test('the figures hold three rows of 24 px (two on a short window), so the card\'s height never depends on how many figures a vessel has', () => {
  const css = rules.filter((r) => r.file === FILE);
  const rows = css.filter((r) => r.decls.has('grid-template-rows') && /\.dop-stats\b/.test(r.selector)).map((r) => r.decls.get('grid-template-rows')!.value);
  assert.deepEqual(rows, ['repeat(3, 24px)', 'repeat(2, 24px)']);
});
