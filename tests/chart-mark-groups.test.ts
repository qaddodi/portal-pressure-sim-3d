// What to graph's marks are three ticked group rows, Medicines, Procedures and Disease changes (owner's pick B, 10 Dec 2026; docs/approved/chart-mark-groups.md).
// Root cause of the report ("those aren't obviously shown to be hide and show like the rest"): the marks were words with no tick and no colour, and a medicine's word was in
// text-2, almost the "off" grey, so Diuretics read as hidden while it was drawn. This test sorts every kind of change into its group, holds the action words equal to the
// labels History writes, and renders the list for real (Vite SSR + react-dom/server, as tests/ascites-pane-mounts.test.ts does).
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { marksOf, isDiseaseAction, isProcKey, type EntryIn } from '../src/ui/bigtime/marks.ts';
import { actionLabel } from '../src/ui/action/action-label.ts';
import { useBig } from '../src/ui/bigtime/store.ts';

const E = (id: number, kind: EntryIn['kind'], day: number, label: string, x: Partial<EntryIn> = {}): EntryIn => ({ id, kind, day, label, ...x });
const labelsOf = (p: unknown) => new Map(Object.entries((p ?? {}) as Record<string, string>));
// (a case like the one in his picture: a medicine, procedures by action and by setting, and changes to the disease, serum albumin among them)
const CASE: EntryIn[] = [
  E(1, 'start', 0, 'Patient', { params: {} }),
  E(2, 'change', 0, 'Cirrhosis 60%', { keys: ['cirrhosis'], params: { cirrhosis: 'Cirrhosis 60%' } }),
  E(3, 'change', 2, 'Diuretics', { keys: ['diuretics'], params: { cirrhosis: 'Cirrhosis 60%', diuretics: 'Diuretics' } }),
  E(4, 'change', 4, 'Portal vein thrombus 50%', { keys: ['thr:PV'], params: { cirrhosis: 'Cirrhosis 60%', diuretics: 'Diuretics', 'thr:PV': 'Portal vein thrombus 50%' } }),
  E(5, 'change', 6, 'Paracentesis 5.0 L + albumin', { action: true, params: {} }),
  E(6, 'change', 7, 'Albumin 2.8 g/dL', { keys: ['albumin'], params: { diuretics: 'Diuretics', albumin: 'Albumin 2.8 g/dL' } }),
  E(7, 'change', 12, 'Varix ruptured (manual)', { action: true }),
  E(8, 'change', 12, 'Band (EVL)', { action: true }),
  E(9, 'change', 15, 'TIPS 8 mm', { keys: ['tips'], params: { diuretics: 'Diuretics', tips: 'TIPS 8 mm' } }),
  E(10, 'change', 18, 'Left gastric (coronary) vein narrowed 70%', { keys: ['sten:LGV'], params: { diuretics: 'Diuretics', 'sten:LGV': 'Left gastric (coronary) vein narrowed 70%' } }),
  E(11, 'change', 21, 'TIPS with coils', { keys: ['occ:LGV'], params: { diuretics: 'Diuretics', 'occ:LGV': 'TIPS with coils' } }),
  E(12, 'event', 22, 'Ascites forming', { sev: 'caution' }),
];

test('every change line is in one group: procedures by action or key, the rest changes to the disease; a medicine is a bar, never a line', () => {
  const { lines, meds } = marksOf(CASE, labelsOf);
  const group = Object.fromEntries(lines.filter((l) => l.kind === 'change').map((l) => [l.label, l.group]));
  assert.deepEqual(group, {
    'Cirrhosis 60%': 'disease', 'Portal vein thrombus 50%': 'disease', 'Paracentesis 5.0 L + albumin': 'proc', 'Albumin 2.8 g/dL': 'disease',
    'Varix ruptured (manual)': 'disease', 'Band (EVL)': 'proc', 'TIPS 8 mm': 'proc', 'Left gastric (coronary) vein narrowed 70%': 'disease', 'TIPS with coils': 'proc',
  });
  assert.deepEqual(meds.map((m) => m.name), ['Diuretics']);
  assert.ok(lines.filter((l) => l.kind === 'event').every((l) => l.group === undefined), "the model's events are marks on the axis, in no group");
  for (const k of ['tips', 'dips', 'portocaval', 'dsrs', 'mesocaval', 'rex', 'balloonGas', 'balloonEso', 'splenicRx', 'occ:C5', 'cs:X']) assert.ok(isProcKey(k), k);
  for (const k of ['cirrhosis', 'fib:pre', 'sten:LGV', 'thr:PV', 'albumin', 'meal', 'tr', 'C6']) assert.ok(!isProcKey(k), k);
});

test('the action words the groups read are the words History writes (action-label.ts): a change there fails here', () => {
  const disease = [{ kind: 'rupture' }, { kind: 'hemorrhage', mL: 500 }, { kind: 'valsalva' }, { kind: 'stopBleed' }];
  const proc = [{ kind: 'band' }, { kind: 'paracentesis', mL: 4000, albumin: true }, { kind: 'paracentesis' }, { kind: 'infuse', fluid: 'albumin' }, { kind: 'infuse', fluid: 'prbc' }, { kind: 'infuse', fluid: 'crystalloid' }];
  for (const a of disease) assert.ok(isDiseaseAction(actionLabel(a)), `${actionLabel(a)} is a disease change`);
  for (const a of proc) assert.ok(!isDiseaseAction(actionLabel(a)), `${actionLabel(a)} is a procedure`);
});

test('a group row shows or hides its whole group: setMarks', () => {
  const st = useBig.getState();
  st.set({ hidden: new Set() });
  st.setMarks(['Cirrhosis', 'Portal vein thrombus'], false);
  assert.deepEqual([...useBig.getState().hidden].sort(), ['Cirrhosis', 'Portal vein thrombus']);
  st.setMarks(['Cirrhosis', 'Portal vein thrombus'], true);
  assert.equal(useBig.getState().hidden.size, 0);
});

test('What to graph renders: three ticked group rows with their names, Diuretics on, a group hidden reads off, and From the case is one sentence with no control', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { Chooser, markGroups } = await server.ssrLoadModule('/src/ui/bigtime/Chooser.tsx');
    const { buildData } = await server.ssrLoadModule('/src/ui/bigtime/data.ts');
    const store = await server.ssrLoadModule('/src/ui/bigtime/store.ts');
    const flat = (n: number, v: number) => ({ x: Array.from({ length: n }, (_, i) => i), mid: Array.from({ length: n }, () => v) });
    const data = buildData({ calm: (k: string) => (k === 'CONF' || k === 'hvpg' ? flat(23, 15) : null), entries: CASE, labelsOf, hidden: null });
    const groups = markGroups(data) as { id: string; names: string[] }[];
    assert.deepEqual(groups.map((g) => g.id), ['med', 'proc', 'disease']);
    assert.deepEqual(groups.find((g) => g.id === 'proc')!.names, ['Paracentesis', 'Band (EVL)', 'TIPS', 'TIPS with coils']);
    assert.deepEqual(groups.find((g) => g.id === 'disease')!.names, ['Cirrhosis', 'Portal vein thrombus', 'Albumin', 'Varix ruptured (manual)', 'Left gastric (coronary) vein narrowed']);
    store.useBig.getState().set({ hidden: new Set() });
    let html = renderToString(createElement(Chooser, { data }));
    assert.equal(html.split('class="bt-row bt-mrow"').length - 1, 3, 'three group rows');
    assert.match(html, /On the chart/);
    assert.match(html, /aria-pressed="true"[^>]*aria-label="Medicines: hide on the chart"[^>]*aria-describedby=/, 'Diuretics is drawn and its row says so');
    assert.match(html, /Paracentesis, Band \(EVL\), TIPS, TIPS with coils/);
    assert.match(html, /Sodium, creatinine, bilirubin, INR and MELD aren(&#x27;|')t made by the model\./);
    assert.doesNotMatch(html, /bt-inert|bt-words|data-kind=/, 'no word list that looks like buttons');
    store.useBig.getState().setMarks(groups.find((g) => g.id === 'disease')!.names, false);
    html = renderToString(createElement(Chooser, { data }));
    assert.match(html, /aria-pressed="false" data-off="true" aria-label="Disease changes: show on the chart"/, 'a hidden group reads off');
    store.useBig.getState().set({ hidden: new Set() });
  } finally { await server.close(); }
});

// ── the 10 Dec evening re-audit, batch 2 (B1, B1b) ──
import { loadRules, resolve } from '../scripts/css-cascade.mjs';
import { markHidden } from '../src/ui/bigtime/store.ts';
import { groupShown, graphedCount } from '../src/ui/bigtime/mark-count.ts';

const css = loadRules();
const inkOf = (...leaf: string[]) => (resolve(css, ['html', 'div.bt-choose', 'section.bt-grp', ...leaf], ['color']) as Record<string, string | null>).color?.trim();

test('an OFF group row takes the off ink and an ON one the text ink, by the computed cascade (re-audit B1: a longer layout rule had beaten the off rule)', () => {
  assert.equal(inkOf('button.bt-row.bt-mrow[aria-pressed=true]'), 'var(--text)', 'a group drawn: full ink');
  assert.equal(inkOf('button.bt-row.bt-mrow[aria-pressed=false][data-off=true]'), 'var(--text-3)', 'a group hidden: the off grey, as an off measure');
  assert.equal(inkOf('button.bt-row[aria-pressed=false][data-off=true]'), 'var(--text-3)', 'an off measure row is unchanged');
  // (the names line and the name under it follow the same switch)
  const name = resolve(css, ['html', 'div.bt-choose', 'section.bt-grp', 'button.bt-row.bt-mrow[data-off=true]', 'span.bt-mlist'], ['color']) as Record<string, string | null>;
  assert.equal(name.color?.trim(), 'var(--text-3)');
});

const st = (hidden: string[], cleared = false, shown: string[] = []) => ({ hidden: new Set(hidden), cleared, shown: new Set(shown) });
const G = [{ keys: ['Diuretics', 'Propranolol'] }, { keys: ['TIPS'] }];

test('the count is the rows the person sees ticked: a group is one row however many medicines it holds (re-audit B1b)', () => {
  const on = { a: true, b: true, c: false };
  assert.equal(graphedCount(['a', 'b', 'c'], on, G, st([])), 2 + 2, 'two measures and two groups');
  assert.equal(graphedCount(['a', 'b', 'c'], on, G, st(['Diuretics'])), 4, 'one medicine hidden: the group is still drawn');
  assert.equal(graphedCount(['a', 'b', 'c'], on, G, st(['Diuretics', 'Propranolol'])), 3, 'every medicine hidden: the group is off');
  assert.equal(groupShown(G[1]!, st(['TIPS'])), false);
});

test('Clear all holds for marks that arrive later; Show the usual puts everything back (re-audit B1b)', () => {
  const s = useBig.getState();
  s.usual();
  s.clearAll(['Diuretics']);
  assert.equal(markHidden(useBig.getState(), 'Diuretics'), true);
  assert.equal(markHidden(useBig.getState(), 'Carvedilol'), true, 'a medicine added after Clear all is hidden too');
  assert.equal(groupShown({ keys: ['Diuretics', 'Carvedilol'] }, useBig.getState()), false, 'the cleared chart shows no group');
  assert.equal(graphedCount([], {}, [{ keys: ['Diuretics', 'Carvedilol'] }], useBig.getState()), 0, 'Nothing graphed');
  s.setMarks(['Diuretics', 'Carvedilol'], true);
  assert.equal(markHidden(useBig.getState(), 'Carvedilol'), false, 'shown again by the group row');
  assert.equal(markHidden(useBig.getState(), 'Albumin'), true, 'a mark still unseen stays hidden');
  s.setMarks(['Carvedilol'], false);
  assert.equal(markHidden(useBig.getState(), 'Carvedilol'), true, 'and hides again');
  s.usual();
  assert.equal(markHidden(useBig.getState(), 'Albumin'), false, 'usual: every mark drawn');
  assert.equal(useBig.getState().cleared, false);
  // (without a Clear all a later mark is drawn, as before)
  assert.equal(markHidden(st([]), 'Anything'), false);
});
