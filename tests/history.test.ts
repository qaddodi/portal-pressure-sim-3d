// "How we learned portal hypertension" (src/decks/nw/history.ts), a talk written in the 3D app: eleven papers, each asked before it is shown. What it must hold:
//  1. it is a built-in talk like the others: the menu lists it with its slide count, it loads through the one path, and every slide but the summary asks first, with an ask that can
//     be played and a paper card (tool kind 'study') that can be drawn and names the PubMed record its facts were read from;
//  2. the figure is set to each paper's finding: the patient is over 12 mmHg where the 1985 paper drew its line and under it on propranolol, the 8 mm stent lowers the
//     gradient by about what the 1994 paper found (57%), and the narrowed bare stent reads over 12, the 2004 trial's mark of dysfunction;
//  3. it renders: every slide's question card and answer cards mount in the presenter's card layer without throwing (no browser: Vite's transform and react-dom/server).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';
import { interactProblems } from '../src/decks/interact.ts';
import { studyProblems } from '../src/decks/study.ts';
import { chainOf } from '../src/decks/hp/numbers.ts';
import { runStepsNode } from '../src/decks/rw/numbers-node.ts';
import { PLAYABLE } from '../src/ui/menu/library.ts';

const ID = 'history';

test('the history talk is a built-in talk: listed with its count, loaded by the one path, and every paper asks first and has a card that can be drawn', async () => {
  assert.ok(NW_IDS.includes(ID) && SOURCE_IDS.includes(ID));
  const d = await loadSource(ID);
  assert.equal(d.slides.length, 12);
  assert.equal(PLAYABLE[ID], 12);
  const ids = d.slides.map((s) => s.id);
  for (const s of d.slides) {
    if (s.id === 'summary') { assert.ok(!s.interact, 'the summary only shows'); continue; }
    assert.ok(s.interact, `${s.id} asks first`);
    assert.deepEqual(interactProblems(s.interact, ids), [], s.id);
    // (Mohammad, 11 Dec: "make it multiple choice not slider": four answers to pick from, never a slider)
    const c = s.interact!.commit;
    assert.equal(c.kind, 'choose', `${s.id}: a choice, not a slider`);
    assert.equal(c.kind === 'choose' ? c.options.length : 0, 4, `${s.id}: four answers`);
    const t = s.tool as Record<string, unknown> | undefined;
    assert.equal(t?.kind, 'study', `${s.id}: one paper on its card`);
    assert.deepEqual(studyProblems(t), [], s.id);
    assert.match(String(t!.pmid ?? ''), /^\d{6,9}$/, `${s.id}: the PubMed record the card was read from`);
    assert.ok(t!.result, `${s.id}: the finding as numbers, shown large on the card and in the reveal`);
    // (the card carries the finding: the slide's words under it do not say its numbers again)
    for (const n of (t!.result as { numbers: { value: string }[] }).numbers) {
      if (/%/.test(n.value) || / of /.test(n.value)) assert.ok(!String(s.line ?? '').includes(n.value), `${s.id}: the slide's words repeat ${n.value}`);
    }
  }
});

test('the figure is set to each paper\'s finding', { timeout: 300_000 }, async () => {
  const d = await loadSource(ID);
  const fps = await runStepsNode(chainOf(d.slides));
  const at = (id: string) => fps[d.slides.findIndex((s) => s.id === id) + 1] as Record<string, number>;
  assert.ok(at('garcia-tsao').hvpg > 12, `1985: the man stands over the line (${at('garcia-tsao').hvpg})`);
  assert.ok(at('groszmann').hvpg <= 12, `1990: propranolol takes him to 12 or less (${at('groszmann').hvpg})`);
  const fall = 100 * (1 - at('rossle').ppg / at('richter').ppg);
  assert.ok(Math.abs(fall - 57) <= 10, `1994: the stent lowers the gradient by about the paper's 57% (${fall.toFixed(0)}%)`);
  assert.ok(at('bureau').ppg > 12, `2004: the narrowed bare stent reads over 12 (${at('bureau').ppg})`);
  assert.ok(at('gines-1987').asc > 4000 && at('gines-1988').asc < 1000, 'the tense ascites, then the tap');
});

// (cards enter the stack in a layout effect, which a server render does not run: hand the wanted card over on the first render, as tests/deck-interact.test.ts does)
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('every slide of the history talk renders: the question card, then the answer cards, on a Mac and an iPhone 18 Pro', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({
    configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow],
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  try {
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const { loadBuiltin } = await server.ssrLoadModule('/src/decks/registry.ts');
    const { stopsOf } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const deck = await loadBuiltin(ID);
    assert.ok(deck, 'the registry opens it');
    const stops = stopsOf(deck);
    for (const vp of [{ w: 1440, h: 900 }, { w: 402, h: 874 }]) {
      useUi.getState().setViewport({ ...vp, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useUi.getState().setStops(stops);
      stops.forEach((st: { kind: string; beats?: number; slide?: { id: string; interact?: { prompt: string }; tool?: { kind?: string } } }, i: number) => {
        if (st.kind !== 'slide') return;
        for (let beat = 0; beat < (st.beats ?? 1); beat++) {
          useUi.setState({ pos: { stop: i, beat } });
          const html = renderToString(createElement(CardLayer, { deck }));
          const where = `${vp.w}x${vp.h} ${st.slide!.id} beat ${beat}`;
          if (st.slide!.interact && beat === 0) {
            assert.match(html, /data-card="case"/, `${where}: the question's card`);
            assert.match(html, /pz-int/, `${where}: the guess or the choices`);
            const plain = html.replace(/<[^>]+>/g, '').replace(/&nbsp;| | | /g, ' ').replace(/&#x27;/g, "'");
            assert.ok(plain.includes(st.slide!.interact.prompt.slice(0, 24)), `${where}: the question's words`);
          } else assert.doesNotMatch(html, /data-card="case"/, `${where}: the answer, not the question`);
        }
      });
    }
  } finally { await server.close(); }
});
