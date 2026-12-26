// new-feature: src/decks/nw
// The spleen talk (src/decks/nw/spleen.ts) is a built-in talk that can be played, its model tells the story its words tell, and every card mounts without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { NW_IDS } from '../src/decks/nw/raw.ts';
import { interactProblems } from '../src/decks/interact.ts';
import { studyProblems } from '../src/decks/study.ts';
import { LEARNER } from '../src/decks/say/learner.ts';
import { SAY_NW } from '../src/decks/nw/say.ts';
import { fingerprintsOf } from './chain-results.ts';
import { PLAYABLE } from '../src/ui/menu/library.ts';

const ID = 'spleen';
/** The slides in the order the approved notes give their sections (two sections are told over two slides each), then the summary. */
const SLIDES = [
  'flow', 'enlargement', 'inflow', 'platelets', 'stiffness', 'change', 'procedure', 'pse', 'pse-month', 'pse-outcomes',
  'splenectomy', 'splenectomy-pvt', 'infection', 'indications', 'graft', 'artery', 'summary',
];
type Fp = Record<string, number>;
type Vary = { params?: Record<string, unknown>; days?: number };

test('the spleen talk is a built-in talk: listed with its count, loaded by the one path, with a question on every slide and study cards that can be drawn', async () => {
  assert.ok(NW_IDS.includes(ID) && SOURCE_IDS.includes(ID));
  const d = await loadSource(ID);
  assert.deepEqual(d.slides.map((s) => s.id), SLIDES);
  assert.equal(PLAYABLE[ID], SLIDES.length);
  const ids = d.slides.map((s) => s.id);
  let asked = 0, studies = 0;
  for (const s of d.slides) {
    assert.ok(!/\{fact:/.test(JSON.stringify(s)), `${s.id}: every fact token is laid in`);
    assert.ok(Array.isArray(s.ask) && s.ask.length === 2 && s.ask.every((x) => x.trim()), `${s.id} has a question and its answer`);
    assert.ok(SAY_NW[ID]![s.id], `${s.id} has its say line`);
    if (s.id !== 'summary') assert.ok(LEARNER[`${ID}/${s.id}`]?.notes, `${s.id} has its printed notes`);
    if (s.interact) { asked++; assert.deepEqual(interactProblems(s.interact, ids), [], s.id); }
    const tool = s.tool as { kind?: string; pmid?: string } | null | undefined;
    if (tool?.kind === 'study') { studies++; assert.deepEqual(studyProblems(tool), [], s.id); assert.ok(tool.pmid, `${s.id}: the abstract the card was read against`); }
  }
  assert.equal(asked, 2, 'two slides ask the room first');
  assert.equal(studies, 7, 'seven papers on cards');
});

test('the model tells the story the words tell, slide by slide', { timeout: 300_000 }, async () => {
  const d = await loadSource(ID);
  const slide = (id: string) => d.slides.find((s) => s.id === id)!;
  const fps = await fingerprintsOf(d.slides as never);
  const at = (id: string) => fps[d.slides.findIndex((s) => s.id === id) + 1] as Fp;
  /** A compare button's state: the slides up to this one, then the button's change laid on it. */
  const pressed = async (id: string, k: number): Promise<Fp> => {
    const i = d.slides.findIndex((s) => s.id === id), v = (slide(id).compare as Vary[])[k]!;
    const out = await fingerprintsOf([...d.slides.slice(0, i + 1), { id: `${id}-pressed`, params: v.params, days: v.days }] as never);
    return out[i + 2] as Fp;
  };
  const now = at('flow');
  // the notes' patient: MASH cirrhosis on carvedilol, Child–Pugh A without ascites, spleen 17 cm, platelets 42K, HVPG 14 mmHg
  assert.ok(Math.abs(now.spleen - 17) < 0.6 && Math.abs(now.plt - 42) < 2 && Math.abs(now.hvpg - 14) < 0.5, `her spleen, platelets and HVPG (${now.spleen}, ${now.plt}, ${now.hvpg})`);
  assert.ok(now.asc < 50, `no ascites (${now.asc} mL)`);
  // the balloon: portal flow falls, portal pressure by less than the sixth Nishida 1987 measured (17.4 to 14.4 mmHg); under a tenth until the 25 Dec inflow split
  const balloon = await pressed('inflow', 1);
  assert.ok(balloon.pvFlow < now.pvFlow - 0.1, `the balloon lowers portal flow (${now.pvFlow} to ${balloon.pvFlow})`);
  assert.ok(balloon.pv < now.pv && balloon.pv > now.pv * 0.83, `and portal pressure by little (${now.pv} to ${balloon.pv})`);
  // a year after a TIPS the count is higher and still below normal
  const tips = await pressed('platelets', 1);
  assert.ok(tips.plt > now.plt + 15 && tips.plt < 150, `platelets rise after a TIPS and stay under 150K (${now.plt} to ${tips.plt})`);
  // two years earlier: the spleen value alone ruled CSPH in, the liver value alone did not
  const early = at('stiffness');
  assert.ok(early.ssm > 55 && early.lsm < 25 && early.hvpg >= 10, `spleen stiffness over 55 kPa with a liver stiffness under 25 (${early.ssm}, ${early.lsm}, HVPG ${early.hvpg})`);
  const off = await pressed('change', 1), shunt = await pressed('change', 2);
  assert.ok(off.ssm > now.ssm + 3 && shunt.ssm < now.ssm - 10, `spleen stiffness follows the pressure (${shunt.ssm} after TIPS, ${now.ssm} on carvedilol, ${off.ssm} off it)`);
  // embolization: the HVPG falls at once and a little; a month later the spleen is smaller and the count has about doubled
  const before = at('procedure'), pse = at('pse'), month = at('pse-month');
  assert.ok(Math.abs(pse.plt - 36) < 2, `platelets of 36K at the embolization (${pse.plt})`);
  assert.ok(pse.hvpg < before.hvpg - 0.3 && pse.pvFlow < before.pvFlow, `the HVPG and portal flow fall at once (${before.hvpg} to ${pse.hvpg})`);
  // (as the cards' studies: Ishikawa 2021 a mean 22 % right after embolization, Kawanaka 2014 25 % after splenectomy; the engine's SPLEEN_BED and SPLEEN_TONE, 24 Dec 2026)
  const fall = (a: Fp) => (1 - a.hvpg / before.hvpg) * 100;
  assert.ok(fall(pse) > 12 && fall(pse) < 27, `embolization lowers her HVPG ${fall(pse).toFixed(0)} %, as the card's study`);
  assert.ok(month.spleen < pse.spleen - 2 && month.plt > pse.plt * 1.8, `a smaller spleen and more platelets at a month (${month.spleen} cm, ${month.plt}K)`);
  // splenectomy: no spleen, a higher count than after embolization, the lowest portal flow; a clot lowers the flow further
  const out = at('splenectomy'), clot = at('splenectomy-pvt'), clear = at('infection');
  assert.ok(out.spleen === 0 && out.plt > month.plt + 100 && out.pvFlow < month.pvFlow && out.hvpg < month.hvpg, `splenectomy does more of each (${out.plt}K, ${out.pvFlow} L/min)`);
  assert.ok(fall(out) > 20 && fall(out) < 30, `splenectomy lowers her HVPG ${fall(out).toFixed(0)} %, about one quarter`);
  assert.ok(clot.pvFlow < out.pvFlow - 0.03, `the thrombus lowers portal flow (${out.pvFlow} to ${clot.pvFlow})`);
  assert.ok(Math.abs(clear.pvFlow - out.pvFlow) < 0.02, `the thrombus is gone on the next slide (${clear.pvFlow})`);
  // splenic vein thrombosis: a normal portal pressure and liver, fundal varices that splenectomy decompresses
  const svt = at('indications'), svtOut = await pressed('indications', 1);
  assert.ok(svt.pv < 12 && svt.lsm < 8 && svt.gv > 5, `a normal portal pressure with fundal varices (${svt.pv} mmHg, ${svt.gv} mm)`);
  assert.ok(svtOut.gv < svt.gv - 1, `splenectomy shrinks them (${svt.gv} to ${svtOut.gv} mm)`);
  // the graft slide is her own liver again; embolizing the splenic artery lowers portal flow
  const graft = at('graft'), emb = await pressed('graft', 1);
  assert.ok(Math.abs(graft.hvpg - now.hvpg) < 0.05 && emb.pvFlow < graft.pvFlow - 0.05, `portal flow falls when the splenic artery is embolized (${graft.pvFlow} to ${emb.pvFlow})`);
  // the second woman: chronic portal vein thrombosis with a spleen near 16 cm and a liver that is not stiff
  const two = at('artery');
  assert.ok(Math.abs(two.spleen - 16) < 1 && two.lsm < 8 && two.pv > 15, `her spleen and portal pressure (${two.spleen} cm, ${two.pv} mmHg)`);
});

// (cards enter the stack in a layout effect, which a server render does not run: hand the wanted card over on the first render, as tests/deck-interact.test.ts does)
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('every slide of the spleen talk renders: the question card where a slide asks first, then the answer cards, on a Mac and an iPhone 18 Pro', { timeout: 180_000 }, async () => {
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
    let seen = 0;
    for (const vp of [{ w: 1440, h: 900 }, { w: 402, h: 874 }]) {
      useUi.getState().setViewport({ ...vp, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useUi.getState().setStops(stops);
      stops.forEach((st: { kind: string; beats?: number; slide?: { id: string; interact?: { prompt: string } } }, i: number) => {
        if (st.kind !== 'slide') return;
        for (let beat = 0; beat < (st.beats ?? 1); beat++) {
          useUi.setState({ pos: { stop: i, beat } });
          const html = renderToString(createElement(CardLayer, { deck }));
          const at = `${vp.w}x${vp.h} ${st.slide!.id} beat ${beat}`;
          assert.ok(html.length > 200, `${at}: a card is drawn`);
          seen++;
          if (st.slide!.interact && beat === 0) {
            assert.match(html, /pz-int/, `${at}: the choices`);
            const plain = html.replace(/<[^>]+>/g, '').replace(/&nbsp;|\u00a0|\u2009|\u202f/g, ' ').replace(/&#x27;/g, "'");
            assert.ok(plain.includes(st.slide!.interact.prompt.slice(0, 24)), `${at}: the question's words`);
          }
        }
      });
    }
    assert.ok(seen >= SLIDES.length * 2, `${seen} cards drawn`);
  } finally { await server.close(); }
});
