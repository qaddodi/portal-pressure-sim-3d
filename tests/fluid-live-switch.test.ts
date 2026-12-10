// The Fluid balance card on a live patient (10 Dec 2026 re-audit, batch 4): a new patient starts the easing over (it read 72 % of the old patient on its first frame), the card coming into view
// reads the model as it is now, the rebuild key holds every number the card draws (the lymph's protein too) and is no finer than what it prints, the card's spoken label says what it shows,
// and the abdomen's parts are not tappable while they fade out. Node only: the controller (FluidLook) is React-free; the card itself is rendered once through Vite SSR.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { FluidLook, ForcesAverage, cardKey, fluidInputs, settledKey } from '../src/ui/charts/fluid/data.ts';
import { fluidOf, type Forces } from '../src/ui/charts/fluid/model.ts';
import { fluidFrame, fluidLabel } from '../src/ui/charts/fluid/frame.ts';
import { ctxOf } from './charts-helpers.ts';

const frameOf = (fill: number, hep: number, gen: number, jump = false) => ({
  gen, jump, P: new Float32Array(64).fill(fill), Pf: new Float32Array(64).fill(fill),
  metrics: { ascites: { volume: 3200, grade: 2, iap: 14, ratePerDay: 240, albumin: 1.4, totalProtein: 2.8, hepLymph: hep, splLymph: 1.6, lymphCap: 4, lymphProt: 0.58, ascitesLoss: 0 } },
});
const params = { albumin: 2.5, cirrhosis: 1 };
const A = frameOf(10, 3.2, 1), B = frameOf(22, 1.1, 2, true);

test('a new patient is read as it is, not 72 % of the old one: the engine\'s jump (or a new gen) starts the easing over', () => {
  const rawB = fluidInputs(null, B, params).forces!;
  assert.notEqual(rawB.pc, fluidInputs(null, A, params).forces!.pc, 'the two patients differ');
  // the old way, for the record: one patient eased for ten seconds, then another a second later
  const old = new ForcesAverage();
  for (let t = 0; t <= 10_000; t += 16) old.next(fluidInputs(null, A, params).forces!, t);
  const blended = old.next(rawB, 11_000);
  assert.ok(Math.abs(blended.pc - rawB.pc) > 0.5 * Math.abs(fluidInputs(null, A, params).forces!.pc - rawB.pc), 'without a reset the first frame is mostly the old patient');
  // the epoch (a frame's gen): a change starts over, the same gen eases
  const avg = new ForcesAverage();
  for (let t = 0; t <= 10_000; t += 16) avg.next(fluidInputs(null, A, params).forces!, t, 1);
  assert.deepEqual(avg.next(rawB, 11_000, 2), rawB, 'a new gen: the raw numbers');
  assert.ok(avg.next({ ...rawB, pc: rawB.pc + 1 }, 11_016, 2).pc < rawB.pc + 1, 'the same gen: the breath is still eased');
  // the controller: a jump frame it was told of, even when the card looked at no frame between
  const look = new FluidLook();
  look.note(A); look.look(A, params, 0);
  for (let t = 16; t <= 10_000; t += 16) { look.note(A); look.look(A, params, t); }
  look.note(B);   // (the jump frame: the page may skip it, the tap does not)
  const n = look.look(B, params, 10_016);
  assert.ok(n, 'the card is built again');
  assert.deepEqual(n!.forces, rawB, 'on the new patient\'s very first frame the forces are the new patient\'s own');
  // and a gen change without the jump flag does the same
  const look2 = new FluidLook();
  look2.note(A); look2.look(A, params, 0);
  for (let t = 16; t <= 10_000; t += 16) look2.look(A, params, t);
  look2.note({ gen: 2, jump: false });
  assert.deepEqual(look2.look(B, params, 10_016)!.forces, rawB);
  // the same patient, the next frames: still eased (a breath moves the number a little, not at once)
  const swing = (k: number) => frameOf(10 + k, 3.2, 1);
  const look3 = new FluidLook();
  look3.note(A); look3.look(A, params, 0);
  const base = fluidInputs(null, A, params).forces!.pc, up = fluidInputs(null, swing(3), params).forces!.pc;
  assert.notEqual(base, up);
  look3.note(swing(3));
  const next = (look3.look(swing(3), params, 16) ?? look3.last)!.forces!;   // (null: the easing moved less than the card prints, so no rebuild)
  assert.ok(Math.abs(next.pc - base) < 0.05 * Math.abs(up - base), 'one frame later on the same patient it has eased only a little of the way');
});

test('the card coming into view reads the model as it is now: restart gives the latest frame\'s numbers on the first look, not the last ones it held', () => {
  const look = new FluidLook();
  look.note(A);
  const first = look.look(A, params, 0)!;
  for (let t = 16; t <= 3000; t += 16) look.look(A, params, t);   // (looking, on a slide; then the view goes off and the model moves on without a look)
  assert.deepEqual(first.forces, fluidInputs(null, A, params).forces);
  look.restart();
  const rawB = fluidInputs(null, B, params);
  const again = look.look(B, params, 20_000)!;
  assert.ok(again, 'built on that first look, even where the printed numbers happen to match');
  assert.deepEqual(again.forces, rawB.forces, 'the forces as the model holds them');
  assert.deepEqual(again.f, rawB.f, 'the balance as the model holds it');
  assert.equal(look.last, again, 'and it is what the card holds');
});

test('the rebuild key: the lymph\'s protein is in it, and the settled key rounds the day as the card prints it (10 mL a day), not to the mL', () => {
  const F: Forces = { out: 9.4, pull: 6.1, pc: 14.4, pi: 5, sigma: 0.4, pic: 23.75, pii: 8.5, sin: 18.4, cv: 7.8 };
  const mk = (hep: number, prot: number) => fluidOf({ hepLymph: hep, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5, lymphProt: prot })!;
  assert.notEqual(cardKey(mk(3.2, 0.58), F), cardKey(mk(3.2, 0.59), F), 'a new protein share rebuilds the card');
  assert.notEqual(cardKey(mk(3.2, 0.58), F), cardKey(mk(3.2, 0.58), { ...F, pic: F.pic + 0.5 }), 'so does a printed oncotic number');
  const day = 4608 / 1440;   // (3.2 mL/min is 4,608 mL a day, printed 4,610)
  assert.equal(settledKey(mk(day, 0.58), F, params), settledKey(mk(day + 2 / 1440, 0.58), F, params), '2 mL a day more prints the same, so no rebuild');
  assert.equal(settledKey(mk(day, 0.58), F, params), settledKey(mk(day, 0.584), F, params), 'a protein share within the printed percent is the same');
  assert.notEqual(settledKey(mk(day, 0.58), F, params), settledKey(mk(day + 8 / 1440, 0.58), F, params), '8 mL a day more prints another 10: rebuilt');
  assert.notEqual(settledKey(mk(day, 0.58), F, params), settledKey(mk(day, 0.59), F, params));
});

test('the spoken label says what the card shows: the wall\'s forces and the lymph\'s protein with forces, and it is the frame\'s own label', () => {
  const F: Forces = { out: 9.4, pull: 6.1, pc: 14.4, pi: 5, sigma: 0.4, pic: 23.75, pii: 8.5, sin: 18.4, cv: 7.8 };
  const f = fluidOf({ hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5, lymphProt: 0.58 })!;
  const o = { window: true, forces: true };
  const said = fluidLabel(f, o, F);
  assert.match(said, /Starling forces across the sinusoid wall/, 'the wall');
  assert.match(said, /The lymph carries 58 % of the plasma's protein\./, 'the protein');
  assert.equal(said, fluidFrame(f, F, ctxOf('dark', 326), o).label, 'one sentence, whoever reads it');
  assert.doesNotMatch(fluidLabel(f, { window: true }, null), /Starling|protein/, 'no forces on the card, none said');
  assert.match(fluidLabel(f, { window: true }), /Fluid balance, mL\/day: Ascites accumulating, 720/);
});

test('the abdomen\'s parts take no touch from the moment they fade out, and neither does the Fluid balance view while it fades out', () => {
  // (the stylesheet is parsed into its rules, not searched as text)
  const cssPath = new URL('../src/ui/tests/abdomen/abdomen.css', import.meta.url);
  const css = readFileSync(cssPath, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = css.split('}').map((r) => r.split('{')).filter((p) => p.length === 2).map(([sel, body]) => ({ sel: sel.trim(), body }));
  const decl = (sel: string) => rules.filter((r) => r.sel === sel).map((r) => r.body).join(';');
  assert.ok(decl('.ab[data-view="fluid"] > :not(.ab-head):not(.ab-fv)').includes('pointer-events: none'), 'the Abdomen parts, from the first frame of the fade');
  assert.ok(decl('.ab-fv').includes('pointer-events: none'), 'the Fluid balance view takes none while it is not on (so none while it fades out)');
  assert.ok(decl('.ab-fv[data-on]').includes('pointer-events: auto'), 'and does once on');
});

test('FluidLive mounts: the card is rendered from the latest frame when its view is on and when it is off', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const root = new URL('..', import.meta.url).pathname;
  const server = await createServer({
    configFile: false, root, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  });
  try {
    const { FluidLive } = await server.ssrLoadModule('/src/ui/tests/abdomen/FluidLive.tsx');
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    eng.latest.frame = B;
    // (the page's parameters are not set in node, so the card has its balance and no forces: the wall's words are in the label test above)
    for (const on of [true, false]) {
      const html = renderToString(createElement(FluidLive, { on }));
      assert.match(html, /class="pz-fluid"/, `on=${on}: the card is drawn`);
      assert.match(html, /The lymph carries 58 % of the plasma/, `on=${on}: and the protein`);
    }
  } finally { await server.close(); }
});
