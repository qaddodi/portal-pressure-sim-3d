// new-feature: src/ui/live
// The five live Tests panes build their layout once and only numbers change (owner, 10 Dec; review 19 Dec D-4): a number-only frame keeps every pane's layout. No browser: Vite loads them into node.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer, type ViteDevServer } from 'vite';

type Any = Record<string, any>;
const P = new Float32Array(64).fill(8);
const asc = (v: number, iap: number, rate: number) => ({ volume: v, grade: v > 4000 ? 3 : 2, iap, ratePerDay: rate, albumin: 1.4, totalProtein: 2.8, hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, ascitesLoss: 0 });
const kid = (k: number) => ({ una: 78 - k, own: 11 - k, d: 67, diu: 67, naIn: 88, need: 78 - k, renin: 7.7 + k / 10, inL: 88 / 140, urineL: (78 - k) / 140, otherL: 10 / 140, netL: k / 140, plasma: 0.7, interstitial: 4.0, ascites: 2.7, perf: 72.4 - k, perfMap: 84.2 - k, perfVein: 11.8 + k / 5, rbf: 0.77 });
const varix = (d: number, ptm: number) => ({ present: true, grade: { label: d > 3 ? 'Large' : 'Small' }, d, w: 0.4, ptm, air: 0, redWale: d > 3 });
const metrics = (n: number) => ({ ascites: asc(3200 + n * 300, 14 + n, 240 - n * 20), kidney: kid(n * 4), lsm: 14.2 + n, ssm: 28.4 + n, spleen: { platelets: 90 + n * 7 }, varix: varix(4.1 + n * 0.2, 14 + n) });
const frame = (n: number) => ({ metrics: metrics(n), P, bands: 1, running: true });
/** a text with its figures taken out: what the layout is made of */
const skeleton = (html: string) => html.replace(/-?\d+(\.\d+)?/g, '#');
const digits = (html: string) => html.match(/-?\d+(\.\d+)?/g)?.join(' ') ?? '';

async function withServer<T>(run: (s: ViteDevServer) => Promise<T>): Promise<T> {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try { return await run(server); } finally { await server.close(); }
}

test('the number writer: a slot writes only what changed, a selection tells React only when the layout moves', { timeout: 120_000 }, async () => {
  await withServer(async (server) => {
    const { createLive, writeSlot, watchSel, shallow } = await server.ssrLoadModule('/src/ui/live/live.ts');
    // a slot: the first print is React's, a frame that prints the same writes nothing, a digit changed writes the text and nothing else
    const el = { textContent: '12.0', attrs: {} as Record<string, string>, style: {} as Record<string, unknown>, setAttribute(k: string, v: string) { this.attrs[k] = v; }, removeAttribute(k: string) { delete this.attrs[k]; } };
    const spec = { text: (v: { n: number }) => v.n.toFixed(1), attrs: (v: { n: number }) => ({ 'data-sev': v.n > 15 ? 'bad' : undefined }), style: (v: { n: number }) => ({ opacity: String(v.n > 15 ? 1 : 0.5) }) };
    const memo = { text: '12.0', attrs: { 'data-sev': undefined }, style: { opacity: '0.5' } };
    assert.equal(writeSlot(el, spec, { n: 12.04 }, memo), 0, 'the same print writes nothing');
    assert.equal(writeSlot(el, spec, { n: 12.6 }, memo), 1, 'a new figure writes the text alone');
    assert.equal(el.textContent, '12.6');
    assert.equal(writeSlot(el, spec, { n: 16 }, memo), 3, 'a new mark and look write theirs');
    assert.equal(el.attrs['data-sev'], 'bad');
    assert.equal(writeSlot(el, spec, { n: 12 }, memo), 3); assert.ok(!('data-sev' in el.attrs), 'a mark that goes away is removed');
    // the store: nothing reads the engine until someone watches, and a watcher hears every change; the selection speaks only when its answer moves
    let now = { n: 1, kind: 'a' }, reads = 0, fire = () => {};
    const store = createLive(() => { reads++; return { ...now }; }, [(cb: () => void) => { fire = cb; return () => { fire = () => {}; }; }]);
    const held = { v: { kind: store.get().kind } }, said: number[] = []; let told = 0;
    const off = watchSel(store, (v: typeof now | null) => ({ kind: v?.kind }), shallow, () => held.v, () => { told++; });
    now = { n: 2, kind: 'a' }; fire(); said.push(told);
    now = { n: 3, kind: 'a' }; fire(); said.push(told);
    assert.deepEqual(said, [0, 0], 'a frame that moves only numbers is not told to React');
    now = { n: 3, kind: 'b' }; fire();
    assert.equal(told, 1, 'a change of layout is');
    off(); fire(); assert.equal(told, 1, 'a watcher that left hears nothing');
    assert.ok(shallow({ a: 1, b: 'x' }, { a: 1, b: 'x' }) && !shallow({ a: 1 }, { a: 2 }) && !shallow({ a: 1 }, { a: 1, b: 2 }));
  });
});

test('every live pane selects the same layout from a frame that moves only numbers, and another from one that changes the layout', { timeout: 120_000 }, async () => {
  await withServer(async (server) => {
    const { kidneyView } = await server.ssrLoadModule('/src/ui/tests/kidney/model.ts');
    const { kidneyShape } = await server.ssrLoadModule('/src/ui/tests/kidney/KidneyPane.tsx');
    const { abView } = await server.ssrLoadModule('/src/ui/tests/abdomen/model.ts');
    const { abdomenShape } = await server.ssrLoadModule('/src/ui/tests/abdomen/AbdomenPane.tsx');
    const { readingsOf } = await server.ssrLoadModule('/src/ui/tests/endo/readings.ts');
    const { scopeShape } = await server.ssrLoadModule('/src/ui/tests/endo/EndoPane.tsx');
    const { gastricShape } = await server.ssrLoadModule('/src/ui/tests/endo/GastricView.tsx');
    const { dopplerShape } = await server.ssrLoadModule('/src/ui/tests/doppler/DopplerPane.tsx');
    const same = (shape: (v: never) => unknown, a: unknown, b: unknown, what: string) => assert.deepEqual(shape(a as never), shape(b as never), `${what}: only numbers moved, the layout holds`);
    const differ = (shape: (v: never) => unknown, a: unknown, b: unknown, what: string) => assert.notDeepEqual(shape(a as never), shape(b as never), `${what}: the layout changed, the pane is told`);

    const kv = (n: number, diu = false) => kidneyView(kid(n), 3200 + n * 300, diu, 14 + n);
    for (const n of [1, 5, 9]) same(kidneyShape, kv(0), kv(n), 'Kidney');
    differ(kidneyShape, kv(0), kv(0, true), 'Kidney with diuretics');
    differ(kidneyShape, kv(0), null, 'Kidney with no patient');

    const av = (n: number, p: Any = { albumin: 3.2 }) => abView(metrics(n), p, 0, null);
    for (const n of [1, 5, 9]) same(abdomenShape, { ...av(0), tap: null }, { ...av(n), tap: null }, 'Abdomen');
    differ(abdomenShape, { ...av(0), tap: null }, { ...av(0, { albumin: 3.2, diuretics: true }), tap: null }, 'Abdomen with diuretics');
    differ(abdomenShape, { ...av(0), tap: null }, { ...av(0), tap: { removed: '1.0 L', dose: '8 g', on: true, big: false } }, 'Abdomen mid-paracentesis');

    const sv = (n: number) => ({ ...readingsOf(frame(n)), has: true });
    for (const n of [1, 5]) same(scopeShape, sv(0), sv(n), 'Endo scope');
    differ(scopeShape, sv(0), null, 'Endo with no frame');

    assert.equal(gastricShape({ why: '' } as never), gastricShape({ why: '' } as never), 'Endo gastric');
    differ(gastricShape, { why: '' }, { why: 'Not drawn: the model has no gastric varices yet.' }, 'Endo gastric with a reason to show');

    const rep = (n: number, over: Any = {}) => ({ acquiring: false, dir: 'Hepatopetal', vel: new Array(3).fill(String(21 - n)), none: false, pattern: 'Continuous', kind: 'portal', gauge: { p0: 20, p1: 60, pm: 40 - n }, ...over });
    for (const n of [1, 5, 9]) same(dopplerShape, rep(0), rep(n), 'Doppler');
    differ(dopplerShape, rep(0), rep(0, { kind: 'hepatic' }), 'Doppler on another vessel');
    differ(dopplerShape, rep(0), rep(0, { gauge: undefined }), 'Doppler with no gauge');
  });
});

test('every live pane draws its numbers as slots: a frame that moves only numbers leaves the same markup but for its digits', { timeout: 120_000 }, async () => {
  await withServer(async (server) => {
    const { PaneHost } = await server.ssrLoadModule('/src/ui/tests/Cv.tsx');
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    const dm = await server.ssrLoadModule('/src/ui/tests/doppler/model.ts');
    let n = 0;
    const tile = (k: string, v: string) => ({ k, label: k, v, unit: 'cm/s', show: true, title: `${k} tip` });
    dm.DopplerModel.prototype.report = () => ({ acquiring: false, text: 'x', dir: 'Hepatopetal', sev: '', vel: String(21.3 - n), none: false, pattern: 'Continuous', note: 'A note about the flow.', kind: 'portal', aria: 'Portal vein',
      tiles: [tile('Speed', String(21.3 - n)), tile('Max', String(30.2 - n))], gauge: { p0: 20, p1: 60, pm: 40 - n, pz: 4, n0: 15, n1: 40, open: false, out: false, model: true, title: 'usual' } });
    const panes: [string, string, string, Any][] = [
      ['Kidney', '/src/ui/tests/kidney/KidneyPane.tsx', 'KidneyPane', {}], ['Kidney on its side', '/src/ui/tests/kidney/KidneyPane.tsx', 'KidneyPane', { side: true }],
      ['Abdomen', '/src/ui/tests/abdomen/AbdomenPane.tsx', 'AbdomenPane', {}], ['Abdomen, fluid balance', '/src/ui/tests/abdomen/AbdomenPane.tsx', 'AbdomenPane', { view: 'fluid' }],
      ['Fibro', '/src/ui/tests/fibro/FibroPane.tsx', 'FibroPane', { plot: 200 }], ['Endo', '/src/ui/tests/endo/EndoPane.tsx', 'EndoPane', { square: 200 }],
      ['Doppler', '/src/ui/tests/doppler/DopplerPane.tsx', 'DopplerPane', { narrow: true, plot: 200, square: 200 }],
    ];
    for (const [name, path, exportName, props] of panes) {
      const Pane = (await server.ssrLoadModule(path))[exportName];
      const draw = (step: number) => { n = step; eng.latest.frame = frame(step); return renderToString(createElement(PaneHost.Provider, { value: 'dock' }, createElement(Pane, props))); };
      const a = draw(1), b = draw(2);
      assert.doesNotMatch(a, /This pane stopped|not running yet/, `${name} draws`);
      assert.ok(digits(a) !== digits(b), `${name}: the numbers it prints follow the frame`);
      assert.equal(skeleton(a), skeleton(b), `${name}: a frame that moves only numbers leaves the markup the same but for its figures`);
    }
  });
});

test('the Compare table and the case bar follow the same rule: a tick that moves only numbers selects the same layout and prints only new figures', { timeout: 120_000 }, async () => {
  await withServer(async (server) => {
    const eng = await server.ssrLoadModule('/src/engine/store.ts');
    const { useCompare } = await server.ssrLoadModule('/src/ui/compare/store.ts');
    const { Differences, differencesShape } = await server.ssrLoadModule('/src/ui/compare/Differences.tsx');
    const { CaseBar } = await server.ssrLoadModule('/src/ui/case/CaseBar.tsx');
    const { useCase } = await server.ssrLoadModule('/src/ui/case/store.ts');
    const m = (n: number) => ({ hvpg: 12 + n, pv: 20 + n, ppg: 14 + n, pvFlow: 1.2 + n / 10, liverPerfPct: 60 + n, shuntFraction: 0.2 + n / 100, varix: varix(4 + n * 0.2, 14 + n), ascites: asc(3200 + n * 300, 14 + n, 240 - n * 20), ra: 4 + n, map: 80 + n, co: 5 + n / 10, hv: [] });
    useCompare.setState({ snap: { when: 'the start', label: 'The start', changes: [], metrics: m(0) } });
    const table = (n: number) => { eng.latest.frame = { metrics: m(n), P, params: {}, running: true }; return renderToString(createElement(Differences)); };
    const t1 = table(1), t2 = table(2);
    assert.match(t1, /cmp-table/, 'the table draws');
    assert.notEqual(digits(t1), digits(t2), 'its numbers follow the model');
    assert.equal(skeleton(t1), skeleton(t2), 'a tick that moves only numbers leaves the same markup but for its figures');
    assert.equal(differencesShape({ rows: [{}], nowName: '', nowDetail: '' }), true);
    assert.equal(differencesShape({ rows: [], nowName: '', nowDetail: '' }), false, 'no frame: no rows stand');
    // the case bar: the day running prints new words in the same bar
    const stops = [0, 40, 90].map((day, i) => ({ id: `s${i}`, day, type: i ? 'stop' : 'start', title: `Stop ${i}` }));
    const bar = (day: number) => { useCase.setState({ phase: 'travel', id: 'x', stops, at: 0, to: 1, day, paused: false }); return renderToString(createElement(CaseBar, { cv: null, thumb: false, exploring: false, on: true })); };
    const b1 = bar(5), b2 = bar(17);
    assert.match(b1, /cb-when/); assert.notEqual(digits(b1), digits(b2), 'the day it says follows the days');
    assert.equal(skeleton(b1), skeleton(b2), 'a day running changes only the bar\'s words');
    // the card on the way: the days left count down in the same card; a note that passes is a new row
    const { TravelCard } = await server.ssrLoadModule('/src/ui/case/StopCard.tsx');
    const cv = { v: { chapters: [{ from: 0, label: 'Early' }] }, notes: [{ day: 30, title: 'Fluid' }] };
    const travel = (day: number) => { useCase.setState({ phase: 'travel', id: 'x', stops, at: 0, to: 2, day, paused: false }); return renderToString(createElement(TravelCard, { cv, on: true, sheet: false, phone: false })); };
    const c1 = travel(10), c2 = travel(20), c3 = travel(35);
    assert.notEqual(digits(c1), digits(c2), 'the days left follow the days');
    assert.equal(skeleton(c1), skeleton(c2), 'a day running changes only the card\'s words');
    assert.notEqual(skeleton(c2), skeleton(c3), 'a note that passes is a new row');
    // the comparison line and the beat card's header: the printed numbers are slots, the labels are the layout
    const { CompareLine } = await server.ssrLoadModule('/src/ui/tests/CompareLine.tsx');
    const line = (n: number) => { eng.latest.frame = { metrics: m(n), P, params: {}, running: true }; return renderToString(createElement(CompareLine, { active: true })); };
    const l1 = line(1), l2 = line(3);
    assert.match(l1, /Since the start/); assert.notEqual(digits(l1), digits(l2), 'the line follows the model');
    assert.equal(skeleton(l1), skeleton(l2), 'a frame that moves only numbers leaves the line as it was');
    const { BeatCard } = await server.ssrLoadModule('/src/ui/tests/slide/BeatCard.tsx');
    const beat = (n: number) => { eng.latest.frame = { metrics: m(n), P, params: {}, running: true }; return renderToString(createElement(BeatCard, { fp: null })); };
    const h1 = beat(1), h2 = beat(3);
    assert.match(h1, /class="pt-num"/); assert.notEqual(digits(h1), digits(h2), 'the header follows the model');
    assert.equal(skeleton(h1), skeleton(h2), 'a frame that moves only numbers leaves the header as it was');
  });
});

test('every live surface the lint names exists, so the rule is not vacuous', async () => {
  const { LIVE_SURFACES } = await import('../scripts/lint-rules.mjs');
  const { existsSync } = await import('node:fs');
  for (const f of LIVE_SURFACES as string[]) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} is a live surface and exists`);
});
