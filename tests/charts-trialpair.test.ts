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

test('the two columns hold the same rows: each row label once, and each trial\'s own words and shares', () => {
  for (const [a, b] of pairs) {
    const A = TRIALS[a]!, B = TRIALS[b]!;
    const labels = pairRows(A, B).map((r) => r.label);
    assert.deepEqual(labels, ['Patients', 'Treatment', 'Outcome', 'Result']);
    for (const w of [300, 445]) {
      const words = pairFrame(A, B, ctxOf('dark', w), {}).shapes.filter((s) => s.k === 'text').map((s) => (s as { s: string }).s).join(' ');
      for (const l of labels) assert.equal(words.split(l).length - 1 >= 1, true, `${a}/${b} at ${w}: ${l}`);
      for (const t of [A, B]) {
        for (const x of t.card.patients.split(' ')) assert.ok(words.includes(x), `${t.id} at ${w}: "${x}" of Patients is missing`);
        for (const arm of t.arms) assert.ok(words.includes(`${arm.rate}%`), `${t.id} at ${w}: ${arm.rate}% missing`);
        if (t.arms.length === 2) assert.ok(words.includes(t.arms.map((x) => `${x.rate}%`).join(' vs ')) || t.arms.every((x) => words.includes(`${x.rate}%`)), t.id);
        assert.ok(words.includes(`${t.journal} ${t.year}`), `${t.id}: the source`);
      }
      assert.ok(!/\bmodel/i.test(words), 'the card never says "the model"');
    }
  }
});

test('the label column stands beside the two columns where they keep room, and over each row on a narrower card; the columns never overlap', () => {
  const [A, B] = [TRIALS.answer!, TRIALS.attire!];
  const xs = (w: number) => [...new Set(pairLayout(A, B, w, 13, measure).texts.filter((t) => t.look === 'trial.name').map((t) => t.x))];
  assert.equal(xs(300)[0], 0, 'narrow: the first column starts at the left edge, labels over their rows');
  assert.ok(xs(520)[0]! > 0, 'wide: the label column takes the left');
  for (const w of [300, 445, 520]) {
    const L = pairLayout(A, B, w, 13, measure), cols = xs(w);
    assert.equal(cols.length, 2);
    const right = L.texts.filter((t) => t.x >= cols[1]! && t.anchor === 'start');
    assert.ok(right.length > 0);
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

test('Mohammad, 11 Dec: the shares and the ratio never go to a new line: "77% vs 66%" is one text, a parenthesis stays whole where it fits, and its number never stands alone', () => {
  const { measure: m } = { measure };
  for (const [a, b] of [...pairs, ['answer', 'cavarly'], ['tripathi', 'shah']] as [string, string][]) for (const w of [300, 330, 372, 440, 520]) {
    const A = TRIALS[a]!, B = TRIALS[b]!, L = pairLayout(A, B, w, 13, m);
    for (const t of [A, B]) {
      if (t.arms.length !== 2) continue;
      const line = t.arms.map((x) => `${x.rate}%`).join(' vs ');
      assert.equal(L.texts.filter((x) => x.t === line).length >= 1, true, `${t.id} at ${w}: "${line}" is not on one line`);
    }
    // (a parenthesis in a result is on one line wherever it fits its column on its own)
    for (const t of [A, B]) {
      const paren = /\([^)]*\)/.exec(t.card.result)?.[0];
      if (paren) assert.ok(L.texts.some((x) => x.t.includes(paren)) || L.texts.some((x) => x.t.includes(paren.split(' ').slice(-2).join(' '))), `${t.id} at ${w}: "${paren}" has its number on a line of its own`);
    }
  }
});
