// "The first 72 hours" (src/decks/nw/bleed-72h.ts), one variceal bleed hour by hour. What it must hold:
//  1. it is a built-in talk: the menu lists it with its slide count, it loads through the one path, every slide but the summary asks first with an ask that can be played;
//  2. the model tells the story the words tell: the first hemoglobin lags the loss, transfusion lifts the portal pressure, the bands leave it, the rebleed drops the pressure,
//     the TIPS brings the gradient down, and the hemoglobin at a week is low enough for iron;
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

const ID = 'bleed-72h';

test('the 72 hours is a built-in talk: listed with its count, loaded by the one path, and every slide but the summary asks first with an ask that can be played', async () => {
  assert.ok(NW_IDS.includes(ID) && SOURCE_IDS.includes(ID));
  const d = await loadSource(ID);
  assert.equal(d.slides.length, 10);
  assert.equal(PLAYABLE[ID], 10);
  const ids = d.slides.map((s) => s.id);
  for (const s of d.slides) {
    if (s.id === 'summary') { assert.ok(!s.interact, 'the summary only shows'); continue; }
    assert.ok(s.interact, `${s.id} asks first`);
    assert.deepEqual(interactProblems(s.interact, ids), [], s.id);
    assert.ok(!/\{fact:/.test(JSON.stringify(s)), `${s.id}: every fact token is laid in`);
  }
  // the clock runs forward on the kickers, and no title gives the answer away
  const hours = d.slides.filter((s) => s.id !== 'summary').map((s) => { const m = /^(Hour|Day) (\d+)$/.exec(s.kicker ?? ''); assert.ok(m, `${s.id} kicker`); return m![1] === 'Day' ? +m![2]! * 24 : +m![2]!; });
  for (let i = 1; i < hours.length; i++) assert.ok(hours[i]! >= hours[i - 1]!, `the clock never runs back (${hours[i - 1]} to ${hours[i]})`);
});

test('the model tells the story the words tell, slide by slide', { timeout: 300_000 }, async () => {
  const d = await loadSource(ID);
  const fps = await fingerprintsOf(d.slides as never);
  const at = (id: string) => fps[d.slides.findIndex((s) => s.id === id) + 1] as Record<string, number>;
  const door = at('door'), first = at('first-hour'), volume = at('volume'), scope = at('scope'), slot = at('slot');
  const rebleed = at('rebleed'), salvage = at('salvage'), week = at('week');
  // (shock index, heart rate over systolic pressure, 0.9 or more: the volume afferent was halved on 25 Dec, his ruling, so a bleeding cirrhotic man at 94 beats is shocked by pressure, not by a rate over 100)
  assert.ok(door.hr / door.sbp >= 0.9 && door.map < 70, `shocked at the door (HR ${door.hr}, SBP ${door.sbp}, MAP ${door.map})`);
  assert.ok(door.hb - door.hbTo > 1.5, `the first hemoglobin lags the loss (${door.hb} now, ${door.hbTo} settled)`);
  assert.ok(volume.map > first.map && volume.pv > first.pv, `the second unit lifts the blood pressure and the portal pressure (MAP ${first.map} to ${volume.map}, PV ${first.pv} to ${volume.pv})`);
  assert.ok(scope.pv >= volume.pv - 0.5, `the bands do not lower the portal pressure (${volume.pv} to ${scope.pv})`);
  assert.ok(Math.abs(slot.hb - slot.hbTo) < 0.5, `by hour 58 the hemoglobin has caught up (${slot.hb}, settling ${slot.hbTo})`);
  assert.ok(rebleed.map < slot.map - 4, `the rebleed drops the pressure (${slot.map} to ${rebleed.map})`);
  assert.ok(salvage.ppg < 12 && salvage.ppg < rebleed.ppg, `the TIPS brings the gradient under 12 (${rebleed.ppg} to ${salvage.ppg})`);
  assert.ok(week.hb < 10, `a hemoglobin low enough for iron at a week (${week.hb})`);
});

// (cards enter the stack in a layout effect, which a server render does not run: hand the wanted card over on the first render, as tests/deck-interact.test.ts does)
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('every slide of the 72 hours renders: the question card, then the answer cards, on a Mac and an iPhone 18 Pro', { timeout: 180_000 }, async () => {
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
            assert.ok(plain.includes(st.slide!.interact.prompt.slice(0, 24)), `${at}: the question's words`);
          } else assert.doesNotMatch(html, /data-card="case"/, `${at}: the answer, not the question`);
        }
      });
    }
  } finally { await server.close(); }
});
