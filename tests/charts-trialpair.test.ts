import { test } from 'node:test';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { TRIALS } from '../src/ui/charts/trial/trials.generated.ts';
import { pairOf, pairLayout, pairRows, pairTitle, pairWords } from '../src/ui/charts/trial/pair.ts';
import { pairFrame } from '../src/ui/charts/trial/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { toolTitle } from '../src/ui/talk/tool-title.ts';
import { CHART_TOOLS } from '../src/decks/charts.ts';
import { ctxOf, eachLook, judge } from './charts-helpers.ts';

// The two-trial card (tool kind 'trialpair'): two trials in the same rows. It reads each trial's own record, so a result is typed once.
const ids = Object.keys(TRIALS);
const pairs: [string, string][] = [['answer', 'attire'], ['predesci', 'macht'], ['earlytips', 'lvtips'], ['covered', 'confirm']];

test('a pair is two known, different trials; anything else finds none', () => {
  assert.equal(pairOf(['answer', 'attire'])![1].id, 'attire');
  for (const bad of [null, 'answer', ['answer'], ['answer', 'answer'], ['answer', 'nope'], ['__proto__', 'answer'], ['answer', 'attire', 'macht']]) assert.equal(pairOf(bad), null, JSON.stringify(bad));
  assert.equal(pairTitle(['answer', 'attire']), 'ANSWER and ATTIRE');
  assert.equal(pairTitle(['x', 'y']), 'Two trials');
  assert.equal(toolTitle({ kind: 'trialpair', ids: ['answer', 'attire'] }), 'ANSWER and ATTIRE');
  assert.ok((CHART_TOOLS as readonly string[]).includes('trialpair'));
});

test('every pair of known trials fits at 300 to 445 px on every look and device: words at least 12 px, nothing outside, readable', () => {
  const all = [...pairs, [ids[0]!, ids[ids.length - 1]!] as [string, string]];
  eachLook((look) => {
    for (const w of [300, 330, 376, 430, 445, 520]) for (const [a, b] of all) {
      for (const dev of ['desktop', 'phone-portrait', 'phone-landscape', 'tablet-portrait'] as const) {
        judge(pairFrame(TRIALS[a]!, TRIALS[b]!, ctxOf(look, w, dev), { ask: 'Why did the two disagree?', rows: [{ label: 'Where', a: 'Hospitals in one country, open label', b: 'Hospitals in another country' }] }), look);
      }
    }
  });
});

test('the results lead, then the two columns hold the same rows: each row label once, and each trial\'s own words and shares', () => {
  for (const [a, b] of pairs) {
    const A = TRIALS[a]!, B = TRIALS[b]!;
    const labels = pairRows(A, B).map((r) => r.label);
    assert.deepEqual(labels, ['Who', 'Treatment', 'Counted']);
    for (const w of [300, 445]) {
      const L = pairLayout(A, B, w, 13, measure), words = L.texts.map((s) => s.t).join(' ');
      for (const l of labels) assert.equal(L.texts.filter((s) => s.t === l).length, 1, `${a}/${b} at ${w}: ${l} once`);
      for (const t of [A, B]) {
        for (const x of t.card.patients.split(' ')) assert.ok(words.includes(x), `${t.id} at ${w}: "${x}" of Who is missing`);
        for (const arm of t.arms) assert.ok(words.includes(`${arm.rate}%`), `${t.id} at ${w}: ${arm.rate}% missing`);
        assert.ok(words.includes(t.journal) && (words.includes(String(t.year))), `${t.id}: the source`);
        assert.ok(words.includes(`${t.n} patients`), `${t.id}: how many`);
      }
      // the results lead: every share and the result stand above the first label
      const first = L.texts.find((s) => s.t === 'Who')!;
      for (const t of [A, B]) for (const arm of t.arms) assert.ok(L.texts.find((s) => s.t === `${arm.rate}%`)!.y < first.y, `${t.id} at ${w}: ${arm.rate}% leads`);
      assert.ok(!/\bmodel/i.test(words), 'the card never says "the model"');
    }
  }
});

test('the labels stand over their rows, the two columns never overlap, and one hairline crosses both between rows', () => {
  const [A, B] = [TRIALS.answer!, TRIALS.attire!];
  const xs = (w: number) => [...new Set(pairLayout(A, B, w, 13, measure).texts.filter((t) => t.look === 'trial.name').map((t) => t.x))];
  for (const w of [300, 445, 520]) {
    const L = pairLayout(A, B, w, 13, measure), cols = xs(w);
    assert.equal(cols[0], 0, 'the first column starts at the left edge');
    assert.equal(cols.length, 2);
    assert.ok(L.rects.filter((r) => r.w === w).length >= 3, 'rules run the whole card');
    for (const l of ['Who', 'Treatment', 'Counted']) assert.equal(L.texts.find((t) => t.t === l)!.x, 0);
    for (const t of L.texts.filter((t) => t.x === cols[0] && ['trial.v', 'trial.name'].includes(t.look))) assert.ok(t.x + measure(t.t, 13 * (t.look === 'trial.name' ? 1.25 : 1), t.look === 'trial.name' ? 600 : 500) <= cols[1]! + 1, `"${t.t}" runs into the second column at ${w}`);
  }
});

test('the same pair at the same width is the same drawing, and the question adds height only under the rows', () => {
  const [A, B] = [TRIALS.answer!, TRIALS.attire!];
  assert.deepEqual(pairLayout(A, B, 330, 13, measure), pairLayout(A, B, 330, 13, measure));
  const plain = pairLayout(A, B, 330, 13, measure), asked = pairLayout(A, B, 330, 13, measure, { ask: 'Why did two albumin trials disagree?' });
  assert.ok(asked.H > plain.H);
  assert.deepEqual(asked.rects, plain.rects, 'the question does not move a row or a rule');
  assert.ok(pairWords(A, B, { ask: 'Why?' }).includes('Why?'));
});

test('an unchecked record says so under its own column, and MACHT\'s big words stand in its Result', () => {
  const unchecked = Object.values(TRIALS).find((t) => t.status !== 'checked');
  if (unchecked) assert.ok(pairFrame(unchecked, TRIALS.answer!, ctxOf('dark', 330)).shapes.some((s) => s.k === 'text' && /Not yet checked/.test(s.s)));
  assert.ok(pairFrame(TRIALS.predesci!, TRIALS.macht!, ctxOf('dark', 330)).shapes.some((s) => s.k === 'text' && s.s === 'No difference'));
});

test('the card mounts for real (Vite SSR + react-dom/server, as tests/ascites-pane-mounts.test.ts does): a pair draws its chart, an unknown pair draws nothing', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TrialPairCard } = await server.ssrLoadModule('/src/ui/charts/trial/TrialCard.tsx');
    const html = renderToString(createElement(TrialPairCard, { ids: ['answer', 'attire'], ask: 'Why did two albumin trials disagree?' }));
    assert.match(html, /class="pz-trial"/, 'the card is drawn');
    assert.match(html, /ANSWER and ATTIRE, side by side/, 'its spoken form is the pair, row by row');
    assert.match(html, /Why did two albumin trials disagree\?/);
    assert.equal(renderToString(createElement(TrialPairCard, { ids: ['answer', 'nope'] })), '');
    // the data card's body names it too (the tool kind is a chart the card draws)
    const { hasToolChart } = await server.ssrLoadModule('/src/decks/charts.ts');
    assert.equal(hasToolChart({ tool: { kind: 'trialpair', ids: ['answer', 'attire'] } }), true);
  } finally { await server.close(); }
});

test('Mohammad, 11 Dec: a share is one text and a parenthesis stays whole where it fits, its number never alone; 21 Dec: shares side by side where they fit a column, else one under the other', () => {
  for (const [a, b] of [...pairs, ['answer', 'cavarly'], ['tripathi', 'shah']] as [string, string][]) for (const w of [300, 330, 372, 440, 520]) {
    const A = TRIALS[a]!, B = TRIALS[b]!, L = pairLayout(A, B, w, 13, measure);
    for (const t of [A, B]) {
      const paren = /\([^)]*\)/.exec(t.card.result)?.[0];
      if (paren) assert.ok(L.texts.some((x) => x.t.includes(paren)) || L.texts.some((x) => x.t.includes(paren.split(' ').slice(-2).join(' '))), `${t.id} at ${w}: "${paren}" has its number on a line of its own`);
      const ys = t.arms.map((m) => L.texts.find((x) => x.t === `${m.rate}%`)!.y);
      if (ys.length === 2) assert.ok(ys[0] === ys[1] || ys[1]! > ys[0]!, `${t.id} at ${w}: the second share is beside or under the first`);
    }
  }
  const side = pairLayout(TRIALS.groszmann!, TRIALS.predesci!, 450, 13, measure).texts.filter((x) => ['39%', '40%'].includes(x.t));
  assert.equal(side[0]!.y, side[1]!.y, 'at a Mac card width 39% and 40% share a line');
});
