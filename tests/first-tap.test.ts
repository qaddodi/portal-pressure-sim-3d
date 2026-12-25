// "The first tap" (src/decks/nw/first-tap.ts), the first talk written in the 3D app rather than copied. What it must hold:
//  1. it is a built-in talk like the others: the menu lists it with its slide count, it loads through the one path, every slide asks first except the summary, and every ask can be played;
//  2. one source per number: each fluid the model makes is given to the room with the model's own serum albumin, ascitic albumin and protein (to a tenth), so the question and
//     the card that answers it cannot disagree; the fluids the model cannot make (no peritoneum) are the same numbers on the map as in the question;
//  3. it renders: every slide's question card and answer cards mount in the presenter's card layer without throwing (no browser: Vite's transform and react-dom/server).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';
import { interactProblems } from '../src/decks/interact.ts';
import { fingerprintsOf } from './chain-results.ts';
import { PLAYABLE } from '../src/ui/menu/library.ts';
import { CARCINOMATOSIS, TUBERCULOSIS } from '../src/decks/nw/first-tap.ts';
import { plainText } from '../src/ui/text/tokens.ts';

const ID = 'first-tap';
const tenth = (x: number) => Math.round(x * 10) / 10;
/** The numbers a question gives: serum albumin, ascitic albumin and total protein, in g/dL. */
const given = (prompt: string) => {
  const m = /Serum albumin (\d+\.\d) g\/dL, ascitic albumin (\d+\.\d) g\/dL, total protein (\d+\.\d) g\/dL/.exec(prompt);
  return m ? { salb: +m[1]!, aalb: +m[2]!, tp: +m[3]! } : null;
};

test('the first tap is a built-in talk: listed with its count, loaded by the one path, and every slide but the summary asks first with an ask that can be played', async () => {
  assert.ok(NW_IDS.includes(ID) && SOURCE_IDS.includes(ID));
  const d = await loadSource(ID);
  assert.equal(d.slides.length, 8);
  assert.equal(PLAYABLE[ID], 8);
  const ids = d.slides.map((s) => s.id);
  for (const s of d.slides) {
    if (s.id === 'summary') { assert.ok(!s.interact, 'the summary only shows'); continue; }
    assert.ok(s.interact, `${s.id} asks first`);
    assert.deepEqual(interactProblems(s.interact, ids), [], s.id);
    assert.ok(!s.vignette, `${s.id}: the patient comes after the fluid, never on the question's card`);
  }
});

test('each fluid the model makes is given to the room as the model makes it, to a tenth; the fluids it cannot make are the same on the map as in the question', { timeout: 300_000 }, async () => {
  const d = await loadSource(ID);
  const fps = await fingerprintsOf(d.slides as never);
  const modelled = ['cirrhosis', 'heart', 'veins', 'infection'];
  for (const id of modelled) {
    const i = d.slides.findIndex((s) => s.id === id), s = d.slides[i]!, fp = fps[i + 1] as Record<string, number>;
    // (the question reads the model's numbers through its braces, words read the model, H1: the room is given what the model makes because the words are the model's)
    const g = given(plainText(s.interact!.prompt, fp));
    assert.ok(g, `${id}: the question gives the three numbers`);
    assert.ok(fp.asc > 150, `${id}: the model has fluid to tap (${fp.asc} mL)`);
    assert.equal(g!.salb, tenth(fp.salb), `${id} serum albumin`);
    assert.equal(g!.aalb, tenth(fp.aalb), `${id} ascitic albumin`);
    assert.equal(g!.tp, tenth(fp.tp), `${id} protein`);
    // (the card's SAAG is the two printed albumins' difference, owner 21 Dec: the room's subtraction gives the number shown, exactly)
    assert.equal(tenth(g!.salb - g!.aalb), fp.saag, `${id}: the SAAG the room works out is the card's`);
    for (const o of (s.interact!.commit as { options: { text: string; why: string }[] }).options) {
      for (const n of o.why.match(/\d+\.\d/g) ?? []) assert.ok([g!.salb, g!.aalb, g!.tp, tenth(g!.salb - g!.aalb)].includes(+n) || +n === 2.5 || +n === 1.1, `${id} "${o.text}": ${n} is a number the question gave`);
    }
  }
  for (const [id, x] of [['peritoneum', CARCINOMATOSIS], ['tb', TUBERCULOSIS]] as const) {
    const g = given(d.slides.find((s) => s.id === id)!.interact!.prompt)!;
    assert.equal(tenth(g.salb - g.aalb), x.saag, `${id}: the map's SAAG is the question's`);
    assert.equal(g.tp, x.tp, `${id}: the map's protein is the question's`);
  }
  // the infected fluid is the cirrhotic fluid again: the model has no white cells, and the slide's notes say so
  const ci = d.slides.findIndex((s) => s.id === 'cirrhosis'), ii = d.slides.findIndex((s) => s.id === 'infection');
  assert.equal(tenth((fps[ci + 1] as Record<string, number>).saag), tenth((fps[ii + 1] as Record<string, number>).saag));
  assert.match(String(d.slides[ii]!.notes), /no white cells/);
  for (const id of ['peritoneum', 'tb']) assert.match(String(d.slides.find((s) => s.id === id)!.notes), /no peritoneum/);
});

// (cards enter the stack in a layout effect, which a server render does not run: hand the wanted card over on the first render, as tests/deck-interact.test.ts does)
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('every slide of the first tap renders: the question card, then the answer cards, on a Mac and an iPhone 18 Pro', { timeout: 180_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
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
      stops.forEach((st: { kind: string; beats?: number; slide?: { id: string; interact?: { prompt: string } } }, i: number) => {
        if (st.kind !== 'slide') return;
        for (let beat = 0; beat < (st.beats ?? 1); beat++) {
          useUi.setState({ pos: { stop: i, beat } });
          const html = renderToString(createElement(CardLayer, { deck }));
          const at = `${vp.w}x${vp.h} ${st.slide!.id} beat ${beat}`;
          if (st.slide!.interact && beat === 0) {
            assert.match(html, /data-card="case"/, `${at}: the question's card`);
            assert.match(html, /pz-int/, `${at}: the choices`);
            const plain = html.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0|\u2009|\u202f/g, ' ').replace(/&#x27;/g, "'");
            // (the words up to the first reading, which prints the model's number; a brace never prints: words read the model, H1)
            assert.ok(plain.includes(st.slide!.interact.prompt.replace(/\{[^}]*\}[\s\S]*$/, '').slice(0, 24)), `${at}: the question's words`);
            assert.doesNotMatch(plain, /\{[a-z]\w*(?:[:@][\w-]+)?\}/, `${at}: a reading prints its number, not its brace`);
          } else assert.doesNotMatch(html, /data-card="case"/, `${at}: the answer, not the question`);
        }
      });
    }
  } finally { await server.close(); }
});
