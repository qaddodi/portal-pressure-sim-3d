// A slide that asks the room something before it shows the answer (src/decks/interact.ts): one field, one card, one rule. The general rules: every kind of ask is checked in plain words, a deck of
// your own can use it like any other field, the card draws the question and the answer in one place (so the card never changes size when the room commits), and a wrong choice can send the room back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { interactProblems, wasRight, COMMIT_KINDS, SAYS_VERDICT, type Interact } from '../src/decks/interact.ts';
import { authorDeck } from '../src/decks/author.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { caseOf } from '../src/decks/schema.ts';
import { OVERLAY } from '../src/decks/overlay.ts';
import { hpNumbers, withDepartures } from './engine-departures.ts';
import { DECKS as RW } from './decks-rw-helpers.ts';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';
import { stopsOf, goto, next, back } from '../src/ui/deck/presenter-machine.ts';

const choose: Interact = { prompt: 'Which of these raises the pressure?', commit: { kind: 'choose', options: [{ text: 'A', why: 'A falls.' }, { text: 'B', right: true, why: 'B raises it.' }] }, back: 'a' };
const predict: Interact = { prompt: 'Guess the HVPG.', commit: { kind: 'predict', reading: 'hvpg', min: 0, max: 30, unit: 'mmHg' }, reveal: 'Now see what the model gives.' };

test('every kind of ask has one rule that says in plain words what is wrong', () => {
  assert.deepEqual(COMMIT_KINDS, ['choose', 'predict']);
  for (const i of [choose, predict]) assert.deepEqual(interactProblems(i, ['a', 'b']), []);
  const has = (x: unknown, re: RegExp, ids: string[] = ['a']) => assert.ok(interactProblems(x, ids).some((p) => re.test(p)), `${JSON.stringify(x).slice(0, 80)} → ${re}`);
  has(null, /interact is/);
  has({ ...choose, prompt: ' ' }, /prompt/);
  has({ prompt: 'q', commit: { kind: 'shout' } }, /commit/);
  has({ prompt: 'q', commit: { kind: 'choose', options: [{ text: 'a', why: 'w', right: true }] } }, /two to four/);
  has({ prompt: 'q', commit: { kind: 'choose', options: [{ text: 'a', why: 'w' }, { text: 'b', why: 'w' }] } }, /exactly one option is right/);
  has({ prompt: 'q', commit: { kind: 'choose', options: [{ text: 'a', why: '', right: true }, { text: 'b', why: 'w' }] } }, /why/);
  // (the card writes "Right." or "Not quite." itself, so a reason may not open with a verdict of its own: the "Right. Right." the 13 Dec critique found, H5)
  for (const w of ['Right. b', 'Right, in the model. b', 'No. b', 'Yes: b', 'Not yet. b', 'Correct. b', 'Right (4.12). b']) {
    has({ prompt: 'q', commit: { kind: 'choose', options: [{ text: 'a', why: w, right: true }, { text: 'b', why: 'w' }] } }, /starts with a verdict/);
  }
  has({ ...choose, back: 'nowhere' }, /does not have/);
  has({ ...predict, back: 'a' }, /for a choice/);
  has({ prompt: 'q', commit: { kind: 'think' } }, /commit/);
  has({ prompt: 'q', commit: { kind: 'predict', reading: 'bogus', min: 0, max: 1 } }, /reading/);
  has({ prompt: 'q', commit: { kind: 'predict', reading: 'pv', min: 5, max: 5 } }, /minimum below/);
});

test('whether the room was right: a choice by its flag, a guess within the tolerance', () => {
  assert.equal(wasRight(choose.commit, 1), true);
  assert.equal(wasRight(choose.commit, 0), false);
  assert.equal(wasRight(predict.commit, 12, 13), true);
  assert.equal(wasRight(predict.commit, 5, 13), false);
  assert.equal(wasRight({ kind: 'predict', reading: 'hvpg', min: 0, max: 30, tolerance: 1 }, 12, 13.5), false);
});

test('a deck of your own can ask: the slide keeps the question, the first card is "Your turn", and a bad ask is named and left out', () => {
  const { deck, notices } = authorDeck('my-i', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'B', line: 'b', interact: choose }, { id: 'c', title: 'C', line: 'c', interact: { ...choose, back: 'zzz' } }] });
  const d = toDeck(deck);
  assert.deepEqual(d.slides[1]!.interact, choose);
  assert.equal(caseOf(d.slides[1]!)?.kicker, 'Your turn');
  assert.ok(!d.slides[2]!.interact && notices.some((n) => /zzz/.test(n) && /Slide 3/.test(n)));
  // the card is a beat of its own, met going forward and never on the way back, like a case
  const stops = stopsOf(d);
  assert.equal(stops[2]!.kind === 'slide' && stops[2]!.beats, 2);
  assert.deepEqual(goto(stops, 2, { case: true }), { stop: 2, beat: 0 });
  assert.deepEqual(next(stops, { stop: 2, beat: 0 }), { stop: 2, beat: 1 });
  assert.deepEqual(back(stops, { stop: 3, beat: 0 }), { stop: 2, beat: 1 });
});

test('every ask in a built-in deck can be played, and says which slide to go back to only if the deck has it', async () => {
  for (const [key, o] of Object.entries(OVERLAY)) {
    if (!o.interact) continue;
    const deck = await loadSource(key.split('/')[0]!);
    assert.deepEqual(interactProblems(o.interact, deck.slides.map((s) => s.id)), [], key);
  }
  assert.ok(SOURCE_IDS.length > 0);
});

test('a guess at the HVPG is keyed to what the model reads on that slide, so a re-pin that moves it is seen', () => {
  const sites = withDepartures<Record<string, number>[]>('rw-numbers.json', 'rw-numbers-3d.json').sites!;
  // (the rw fixture's first row is the outline, so slide i is row i + 1)
  const hvpg = (slide: string): number => sites[RW.sites!.slides.findIndex((x) => x.id === slide) + 1]!.hvpg!;
  const keyed = (key: string): string => (OVERLAY[key]!.interact!.commit as { options: { text: string; right?: boolean }[] }).options.find((o) => o.right)!.text;
  const clot = hpNumbers().prehepatic!.find((r) => r.id === 'cath')!.fp.hvpg!;
  assert.ok(Math.abs(clot - Number(/\d+/.exec(keyed('prehepatic/cath'))![0])) < 1, `portal clot: ${clot}`);
  for (const slide of ['presin', 'cardiac']) { assert.ok(hvpg(slide) < 5, `${slide}: ${hvpg(slide)}`); assert.match(keyed(`sites/${slide}`), /Normal/); }
  assert.ok(hvpg('postsin') >= 10, `postsin: ${hvpg('postsin')}`);
  assert.match(keyed('sites/postsin'), /Raised/);
});

test('no reason in any built-in deck starts with a verdict, so no card says "Right. Right." or "Not quite. The answer is B. No."', async () => {
  const bad: string[] = [];
  const scan = (where: string, it: Interact | null | undefined) => {
    if (it?.commit.kind !== 'choose') return;
    it.commit.options.forEach((o, k) => { if (SAYS_VERDICT.test(o.why.trim())) bad.push(`${where} option ${k + 1}: ${o.why.slice(0, 50)}`); });
  };
  for (const [key, o] of Object.entries(OVERLAY)) scan(`overlay ${key}`, o.interact);
  for (const id of SOURCE_IDS) for (const s of (await loadSource(id)).slides) scan(`${id}/${s.id}`, s.interact);
  assert.deepEqual(bad, []);
});

// ---- the card, rendered for real (no browser: Vite's own transform loads the components, react-dom/server renders them; a store read on the server returns its first state, so the live one is asked for) ----
import React from 'react';
import { createServer, type Plugin } from 'vite';

// (cards enter the stack in a layout effect, which a server render does not run, so `useStack` hands the wanted card over on the first render, as tests/card-layer-mounts.test.ts does)
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

const slide = () => toDeck(authorDeck('my-r', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'B', line: 'b', interact: choose }] }).deck);

test('the card draws the question and what it says after in the same place, so it never changes size when the room commits; a wrong choice says why and offers the way back', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { InteractControls } = await server.ssrLoadModule('/src/ui/cards/InteractControls.tsx');
    const { useInteract } = await server.ssrLoadModule('/src/ui/deck/interact-state.ts');
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const d = slide();
    const markup = (s: { answer: number | null; committed: boolean }) => {
      useInteract.setState({ key: `${d.id}/b`, ...s });
      return renderToStaticMarkup(createElement(InteractControls, { slide: d.slides[1], deck: d }));
    };
    const before = markup({ answer: null, committed: false }), wrong = markup({ answer: 0, committed: true }), ok = markup({ answer: 1, committed: true });
    for (const html of [before, wrong, ok]) { assert.match(html, /pz-int-ask/); assert.match(html, /pz-int-said/); assert.equal((html.match(/pz-int-stack/g) ?? []).length, 1); }
    assert.match(before, /pz-int-said"[^>]*aria-hidden="true"/, 'before: the answer is there but hidden');
    assert.match(wrong, /pz-int-ask"[^>]*aria-hidden="true"/, 'after: the ask is there but hidden');
    // (the answers stay on the card after the tap, inert: the pick and the right one marked; his pick "Fix as mocked", 12 Dec 2026)
    assert.match(wrong, /class="pz-ab pz-int-opts"[^>]*inert=""/, 'after: the answers stand, and cannot be pressed again');
    assert.doesNotMatch(before, /pz-int-opts"[^>]*inert/, 'before: the answers can be pressed');
    assert.match(wrong, /<button[^>]*data-on=""[^>]*>/, 'the pick is marked');
    assert.match(wrong, /<button[^>]*data-mark="right"[^>]*>/, 'and so is the right answer');
    assert.match(wrong, /<button[^>]*data-on=""[^>]*data-mark="pick"[^>]*>/, 'the wrong pick is marked as the pick');
    assert.doesNotMatch(before, /data-mark/, 'before: nothing is marked');
    const shown = (html: string) => html.match(/class="pz-int-fb" data-on=""[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    assert.match(shown(wrong).replace(/<[^>]+>/g, ''), /^Not quite\. The answer is B\. A falls\./, 'the verdict names the right answer, then the pick\'s own reason');
    assert.match(shown(wrong), /<button[^>]*pz-int-back[^>]*>[\s\S]*Back to “A”/, 'a wrong pick offers the way back');
    assert.match(shown(ok).replace(/<[^>]+>/g, ''), /^Right\. B raises it\./);
    assert.doesNotMatch(ok, /<button[^>]*pz-int-back/, 'a right pick has no way back');
    // (every option's reason is in the card from the start, in one cell, so the card is the longest one's size before and after: only the chosen one is seen)
    for (const html of [before, wrong, ok]) assert.equal((html.match(/class="pz-int-fb"/g) ?? []).length, 2);
    assert.equal((before.match(/class="pz-int-fb" data-on/g) ?? []).length, 0, 'before: no reason is seen');
    // and it is on the slide's first card in the layer the presenter draws
    const stops = stopsOf(d);
    useUi.getState().setViewport({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
    useUi.getState().setStops(stops);
    useUi.setState({ pos: { stop: 2, beat: 0 } });
    const layer = renderToString(createElement(CardLayer, { deck: d }));
    assert.match(layer, /data-card="case"/);
    assert.match(layer, /pz-int/);
    assert.match(layer, /Which of these raises the pressure\?/);
  } finally { await server.close(); }
});

test('a tap on the question\'s card does not move on until the room has answered (a near miss of an answer skipped the question; 12 Dec 2026)', async () => {
  const { useInteract, unanswered } = await import('../src/ui/deck/interact-state.ts');
  useInteract.setState({ key: 'd/b', answer: null, committed: false });
  assert.equal(unanswered({ interact: choose }), true, 'asking: the card tap waits');
  assert.equal(unanswered({}), false, 'a slide that asks nothing moves on');
  assert.equal(unanswered(null), false);
  useInteract.getState().commit('d/b', 1);
  assert.equal(unanswered({ interact: choose }), false, 'answered: the card tap moves on again');
});
