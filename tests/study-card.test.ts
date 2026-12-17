// The paper card (tool kind 'study', docs/approved/study-card.md): a paper on a slide as seven plain facts written once on the slide's tool, drawn on the data card, put over the question that comes
// before it, and said again by the reveal. What the card must keep: one record and nothing typed twice; every fact drawn whole (never cut, never under 12 px, never outside the box) on every look at every
// width; one height for one width; a deck of your own that breaks the record plays without the card and says so; a guess can be set against a paper's number; and the real cards mount.
// (The paper below is test data: its words are read from the PubMed abstract of Garcia-Tsao 1985, PMID 3873388; the place is not in that abstract, so the record says so.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { studyProblems, studyOf, studyTitle, studyKicker, studyWords, placeStated, STUDY_ROWS, STUDY_WORDS, type Study } from '../src/decks/study.ts';
import { interactProblems, wasRight, type Interact } from '../src/decks/interact.ts';
import { authorDeck } from '../src/decks/author.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { CHART_TOOLS, hasToolChart } from '../src/decks/charts.ts';
import { studyLayout } from '../src/ui/charts/study/model.ts';
import { studyFrame } from '../src/ui/charts/study/frame.ts';
import { measure } from '../src/ui/charts/measure.ts';
import { toolTitle, cardTitle } from '../src/ui/talk/tool-title.ts';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { chartDone } from '../src/ui/charts/kinds.ts';
import { eachLook, ctxOf, judge } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const PAPER: Study = {
  authors: 'Garcia-Tsao', year: 1985, journal: 'Hepatology', pmid: '3873388',
  who: '93 patients with alcohol-associated cirrhosis, measured by hepatic vein catheterization: 49 had bled from varices and 44 had not.',
  counted: 'The hepatic venous pressure gradient, against whether varices were present, how large they were and whether they had bled.',
  found: 'None of the 49 who had bled had a gradient under 12 mmHg; the mean was 20.4 in those who had bled and 16.0 in those who had not.',
  limit: 'It sets pressure against bleeding that had already happened; it does not follow patients forward.',
  where: 'Not stated in the abstract.',
};
// (Lebrec 1981, N Engl J Med: the numbers are the history talk's, read from the PubMed abstract; a test fixture here, not a slide)
const PAPER_R: Study = {
  authors: 'Lebrec', year: 1981, journal: 'N Engl J Med',
  who: '74 patients with cirrhosis admitted with GI bleeding: propranolol (38) or placebo (36).',
  counted: 'Patients free of recurrent GI bleeding one year after inclusion.',
  found: 'Free of rebleeding at one year: 96% on propranolol, 50% on placebo.',
  limit: 'A small trial that counted any GI rebleeding. Propranolol was dosed to cut the heart rate by 25%.',
  where: 'Not given in the PubMed record.',
  result: { what: 'Free of rebleeding at one year', numbers: [{ value: '96%', label: 'on propranolol (38)' }, { value: '50%', label: 'on placebo (36)' }] },
};
const ASK: Interact = { prompt: 'What was the lowest gradient among those who had bled?', commit: { kind: 'predict', answer: 12, min: 4, max: 24, unit: 'mmHg' } };
const WIDTHS = [300, 330, 360, 402, 445, 640];

test('a paper is seven plain facts, and the rule says in plain words what is wrong', () => {
  assert.deepEqual(studyProblems(PAPER), []);
  assert.deepEqual(STUDY_ROWS.map(([k]) => k), ['who', 'counted', 'found', 'limit', 'where']);
  const has = (x: unknown, re: RegExp) => assert.ok(studyProblems(x).some((p) => re.test(p)), `${JSON.stringify(x).slice(0, 60)} → ${re}`);
  has(null, /a study is/);
  has({ ...PAPER, authors: ' ' }, /authors/);
  has({ ...PAPER, journal: '' }, /journal/);
  has({ ...PAPER, year: 85 }, /year/);
  has({ ...PAPER, year: '1985' }, /year/);
  for (const [k] of STUDY_ROWS) has({ ...PAPER, [k]: '' }, new RegExp(k));
  has({ ...PAPER, found: 'x'.repeat(STUDY_WORDS.max + 1) }, /holds 260/);
  has({ ...PAPER, pmid: 'abc' }, /pmid/);
  assert.deepEqual(studyProblems({ ...PAPER, pmid: 3873388 }), [], 'a PubMed number may be written as a number');
  // (the place is optional: a paper that does not say leaves it out)
  const { where: _w, ...noPlace } = PAPER;
  assert.deepEqual(studyProblems(noPlace), [], 'a paper may say no place');
  assert.deepEqual(studyProblems(PAPER_R), []);
  has({ ...PAPER_R, result: { what: 'x', numbers: [{ value: '96%', label: 'a' }] } }, /two or three/);
  has({ ...PAPER_R, result: { what: 'x', numbers: [{ value: '96% of them', label: 'a' }, { value: '50%', label: 'b' }] } }, /short number/);
  has({ ...PAPER_R, result: { what: '', numbers: PAPER_R.result!.numbers } }, /result\.what/);
  has({ ...PAPER_R, result: 'yes' }, /result/);
  assert.ok(!placeStated('Not given in the PubMed record.') && !placeStated('not stated in the abstract') && !placeStated(undefined) && placeStated('Hospital Clinic, Barcelona.'), 'a line that only says "not given" is not a place');
});

test('one record gives the title, the kicker and the spoken card; a tool that is not a study gives none', () => {
  const s = studyOf({ kind: 'study', ...PAPER })!;
  assert.equal(studyTitle(s), 'Garcia-Tsao 1985');
  assert.equal(studyKicker(s), '1985 · Hepatology');
  const said = studyWords(s);
  for (const [k] of STUDY_ROWS) if (k !== 'where') assert.ok(said.includes(String(PAPER[k]).replace(/[.!?]+$/, '')), `${k} is said`);
  assert.ok(!said.includes('Not stated'), 'a place the paper does not give is not said');
  assert.ok(studyWords(studyOf({ kind: 'study', ...PAPER, where: 'Barcelona, Spain.' })!).includes('Where: Barcelona, Spain'), 'a place the paper gives is said');
  assert.equal(studyOf({ kind: 'trial', ...PAPER }), null);
  assert.equal(studyOf({ kind: 'study', ...PAPER, who: '' }), null, 'a card that cannot be drawn is not drawn');
  assert.equal(studyOf(undefined), null);
  assert.equal(toolTitle({ kind: 'study', ...PAPER }), 'Garcia-Tsao 1985');
  assert.equal(cardTitle({ tool: { kind: 'study', ...PAPER } }, true), 'Garcia-Tsao 1985'.replace(/-/g, '\u2011'), 'a hyphen in a name never breaks the header');
  assert.equal(toolTitle({ kind: 'study', ...PAPER, title: 'The 12 mmHg line' }), 'The 12 mmHg line', 'a slide may name its own header');
});

test('the card is a chart kind of the data card, in every registry that lists one', () => {
  assert.ok((CHART_TOOLS as readonly string[]).includes('study'));
  assert.ok(hasToolChart({ tool: { kind: 'study' } } as never));
  assert.ok(chartDone('study'));
  assert.ok(CHARTS.some((c) => c.kind === 'study' && c.specimens.length > 0), 'the gallery has a specimen');
});

test('every fact is drawn whole on every look at every width: never cut, never under 12 px, never outside the box, one height for one width', () => {
  for (const paper of [PAPER, PAPER_R]) for (const w of WIDTHS) {
    const L = studyLayout(paper, w, 13, measure), again = studyLayout(paper, w, 13, measure);
    assert.equal(L.H, again.H, `${w}: one height for one width`);
    assert.deepEqual(L.texts, again.texts, `${w}: the same drawing`);
    const said = (look: string) => L.texts.filter((t) => t.look === look).map((t) => t.t).join(' ');
    // (the words of a fact are its lines in order, none lost to a cut, none repeated)
    const lab = (look: string, name: string) => L.texts.some((t) => t.look === 'study.lab' && t.t === name.toUpperCase()) && look;
    assert.ok(said('trial.lab').includes(paper.who) || said('trial.name').includes(paper.who) || L.texts.map((t) => t.t).join(' ').includes(paper.who), `${w}: who is whole`);
    const all = L.texts.map((t) => t.t).join(' ');
    for (const k of ['who', 'limit'] as const) assert.ok(all.includes(paper[k]), `${w}: ${k} is whole`);
    assert.ok(lab('', 'Who') !== false && lab('', 'Limit') !== false, `${w}: the labels Who and Limit stand`);
    if (paper.result) {
      assert.ok(all.includes(paper.result.what), `${w}: what the numbers count is whole`);
      for (const m of paper.result.numbers) assert.ok(L.texts.some((t) => t.t === m.value && t.look.startsWith('study.hero')) && all.includes(m.label), `${w}: ${m.value} is large with its words`);
      assert.equal(L.texts.filter((t) => t.look === 'study.hero').length, 1, `${w}: one number leads`);
      assert.ok(!all.includes(paper.found), `${w}: the sentence that repeats the numbers is not drawn`);
    } else {
      assert.ok(said('trial.name').includes(paper.found), `${w}: with no numbers the finding is drawn in words, large`);
      assert.ok(all.includes(paper.counted), `${w}: counted is whole`);
    }
    assert.ok(!all.includes('Not stated') && !all.toUpperCase().includes('WHERE'), `${w}: a place that is not given is not drawn`);
    assert.ok(L.texts.every((t) => !t.t.endsWith('…')), `${w}: nothing is cut with an ellipsis`);
    // the year is said once: in the one top line with the name and the journal
    assert.equal(L.texts.filter((t) => t.t.includes(String(paper.year))).length, 1, `${w}: the year is said once`);
    assert.ok(L.texts[0]!.t.includes(paper.authors.toUpperCase()) && L.texts[0]!.t.includes(paper.journal.toUpperCase()), `${w}: the top line names the paper`);
    // the heroes stand side by side when they fit a column each, one a row when they do not; never overlapping
    if (paper.result) {
      const hs = L.texts.filter((t) => t.look.startsWith('study.hero'));
      const sameRow = hs.every((t) => t.y === hs[0]!.y);
      assert.ok(sameRow || hs.every((t, i) => i === 0 || t.y > hs[i - 1]!.y), `${w}: numbers side by side or one under another`);
    }
  }
  // a place the paper gives is drawn, under a label
  const placed = studyLayout({ ...PAPER_R, where: 'Hospital Clinic, Barcelona.' }, 360, 13, measure);
  assert.ok(placed.texts.some((t) => t.t === 'WHERE') && placed.texts.some((t) => t.t === 'Hospital Clinic, Barcelona.'), 'a stated place is drawn');
  eachLook((look) => {
    for (const paper of [PAPER, PAPER_R]) for (const w of WIDTHS) {
      const f = studyFrame(paper, ctxOf(look, w));
      const { words } = judge(f, look);
      assert.ok(words.length > 8, `${look} ${w}: the words are in the frame`);
      assert.equal(f.label, studyWords(paper), 'the picture is said in words for a screen reader');
      const edge = Math.max(...words.map((t: TextShape) => t.x + (t.anchor === 'end' ? 0 : measure(t.s, t.size, t.weight ?? 500))));
      assert.ok(edge <= f.w + 1, `${look} ${w}: a word runs past the right edge (${edge.toFixed(1)} of ${f.w})`);
    }
  });
});

test('the card draws words, and one hairline under the numbers: no bar, no number of its own to move', () => {
  assert.ok(studyFrame(PAPER, ctxOf('light', 330)).shapes.every((x) => x.k === 'text'), 'a paper with no numbers is words alone');
  const r = studyFrame(PAPER_R, ctxOf('light', 330)).shapes;
  assert.ok(r.every((x) => x.k === 'text' || (x.k === 'rect' && x.h === 1)), 'with numbers: words and one hairline');
});

test('a guess can be set against a paper\'s number: one rule, and right means near the paper', () => {
  assert.deepEqual(interactProblems(ASK), []);
  const has = (x: unknown, re: RegExp) => assert.ok(interactProblems(x).some((p) => re.test(p)), `${JSON.stringify(x).slice(0, 90)} → ${re}`);
  has({ prompt: 'q', commit: { kind: 'predict', min: 0, max: 10 } }, /reading/);
  has({ prompt: 'q', commit: { kind: 'predict', answer: 40, min: 0, max: 10 } }, /inside the guess/);
  has({ prompt: 'q', commit: { kind: 'predict', answer: 'x', min: 0, max: 10 } }, /inside the guess/);
  has({ prompt: 'q', commit: { kind: 'predict', reading: 'bogus', min: 0, max: 10 } }, /reading/);
  assert.deepEqual(interactProblems({ prompt: 'q', commit: { kind: 'predict', reading: 'hvpg', min: 0, max: 10 } }), [], 'the model\'s own reading still works');
  assert.equal(wasRight(ASK.commit, 12), true);
  assert.equal(wasRight(ASK.commit, 8), false, '4 off on a range of 20 is past the default 15 percent');
  assert.equal(wasRight(ASK.commit, 10), true);
  assert.equal(wasRight({ kind: 'predict', answer: 12, min: 4, max: 24, tolerance: 0.5 }, 11), false);
});

test('a deck of your own can stand a question on a paper; a paper that cannot be drawn is named and left out', () => {
  const { deck, notices } = authorDeck('my-paper', 'Mine', {
    slides: [
      { id: 'a', title: 'A', line: 'a' },
      { id: 'b', title: 'The twelve line', line: 'b', tool: { kind: 'study', ...PAPER }, interact: ASK },
      { id: 'c', title: 'C', line: 'c', tool: { kind: 'study', ...PAPER, who: '' } },
    ],
  });
  assert.equal(notices.filter((n) => /Slide 2/.test(n)).length, 0, notices.join(' | '));
  assert.ok(notices.some((n) => /Slide 3/.test(n) && /who/.test(n) && /“tool” was left out/.test(n)), notices.join(' | '));
  const d = toDeck(deck);
  assert.equal(d.slides[1]!.tool?.kind, 'study');
  assert.ok(!d.slides[2]!.tool, 'the slide without a drawable paper plays with no card');
  assert.deepEqual(d.slides[1]!.interact, ASK);
});

// ---- the cards, rendered for real (no browser: Vite's own transform loads the components, react-dom/server renders them) ----
const stackNow: Plugin = {
  name: 'stack-now', enforce: 'pre',
  load(id) {
    if (!id.split('?')[0]!.endsWith('/src/ui/cards/useStack.ts')) return undefined;
    return "import { reconcile } from './stack.ts';\nexport function useStack(wanted) { return { entries: reconcile([], wanted ? { key: wanted.key, id: wanted.id } : null), gone() {} }; }";
  },
};

test('the question card carries the paper over the question and the reveal says the finding; the data card mounts on the beat after', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    // (the deck is made inside the same module graph the cards are loaded in, so the copied deck they read is the one it filled)
    const { authorDeck: author } = await server.ssrLoadModule('/src/decks/author.ts');
    const { toDeck: play } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { stopsOf: stopsIn } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const d = play(author('my-paper-m', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'The twelve line', line: 'The line.', tool: { kind: 'study', ...PAPER }, interact: ASK }] }).deck);
    const { InteractControls } = await server.ssrLoadModule('/src/ui/cards/InteractControls.tsx');
    const { useInteract } = await server.ssrLoadModule('/src/ui/deck/interact-state.ts');
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const controls = (s: { answer: number | null; committed: boolean }) => {
      useInteract.setState({ key: `${d.id}/b`, ...s });
      return renderToStaticMarkup(createElement(InteractControls, { slide: d.slides[1], deck: d }));
    };
    const before = controls({ answer: null, committed: false }), after = controls({ answer: 8, committed: true });
    // the room's side is drawn in one place before and after, the finding included, so the card never changes size when the room commits
    for (const html of [before, after]) { assert.equal((html.match(/pz-int-stack/g) ?? []).length, 1); assert.match(html, /pz-int-said/); assert.match(html, /pz-int-ask/); }
    assert.match(before, /pz-int-said"[^>]*aria-hidden="true"/, 'before: the finding is there but hidden');
    assert.ok(before.includes('None of the 49 who had bled'), 'the finding\'s room is kept from the start');
    assert.ok(before.includes('&nbsp;') || before.includes(' '), 'and so is the line the guess is said on');
    assert.match(after, /pz-int-ask"[^>]*aria-hidden="true"/);
    assert.match(after, /You said 8 mmHg\. The paper found 12 mmHg\./);
    assert.ok(after.includes('None of the 49 who had bled'));
    assert.doesNotMatch(after, /Press Next to see what the model gives/, 'a paper\'s number is not the model\'s');
    // a paper that gives its numbers: the reveal shows them large, in the same cell before and after, and does not say the sentence that repeats them
    const ASK_R: Interact = { prompt: 'What share on propranolol were free of rebleeding at one year?', commit: { kind: 'choose', options: [{ text: '65%', why: 'Too low.' }, { text: '96%', right: true, why: 'Nearly everyone on propranolol in this small trial stayed free of rebleeding.' }] } };
    const dR = play(author('my-paper-r', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'Propranolol', line: 'The line.', tool: { kind: 'study', ...PAPER_R }, interact: ASK_R }] }).deck);
    const controlsR = (st: { answer: number | null; committed: boolean }) => { useInteract.setState({ key: `${dR.id}/b`, ...st }); return renderToStaticMarkup(createElement(InteractControls, { slide: dR.slides[1], deck: dR })); };
    for (const html of [controlsR({ answer: null, committed: false }), controlsR({ answer: 1, committed: true })]) {
      assert.match(html, /pz-study-result/); assert.ok(html.includes('<b>96%</b>') && html.includes('<b>50%</b>') && html.includes('on propranolol (38)'), 'the numbers and their words');
      assert.ok(!html.includes(PAPER_R.found), 'the sentence that repeats the numbers is not said');
    }
    assert.match(controlsR({ answer: null, committed: false }), /pz-int-said"[^>]*aria-hidden="true"/, 'before the answer the numbers are in their place and not seen');
    // the cards as the presenter draws them: the question (beat 0), then the slide's own cards (beat 1)
    const stops = stopsIn(d);
    useUi.getState().setViewport({ w: 1440, h: 900, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
    useUi.getState().setStops(stops);
    for (const size of [{ w: 1440, h: 900 }, { w: 440, h: 836 }, { w: 844, h: 390 }]) {
      useUi.getState().setViewport({ ...size, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useInteract.setState({ key: `${d.id}/b`, answer: null, committed: false });
      useUi.setState({ pos: { stop: 2, beat: 0 } });
      const ask = renderToString(createElement(CardLayer, { deck: d }));
      assert.match(ask, /data-card="case"/);
      assert.match(ask, /1985 · Hepatology/, 'the kicker is the paper\'s year and journal');
      assert.match(ask, /pz-study-ask/);
      assert.ok(ask.replace(/<!-- -->/g, '').includes(PAPER.who) && ask.replace(/<!-- -->/g, '').includes('Counted: the hepatic venous pressure gradient'), 'who and what was counted stand over the question, as one paragraph');
      assert.ok(ask.includes(ASK.prompt));
      const aloft = ask.replace(/<div class="pz-int-said"[\s\S]*?<\/div>/, '');
      assert.ok(!aloft.includes(PAPER.limit) && !aloft.includes('mean was 20.4'), 'the finding and the limit are not on the question card outside the hidden reveal');
      useUi.setState({ pos: { stop: 2, beat: 1 } });
      const data = renderToString(createElement(CardLayer, { deck: d }));
      assert.match(data, /Garcia\u2011Tsao 1985/, `the data card is titled by the paper (${size.w})`);
      assert.match(data, /data-kind="study"/, 'and it is the paper card');
    }
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});
