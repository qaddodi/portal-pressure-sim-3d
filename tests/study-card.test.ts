// The paper card (tool kind 'study', docs/approved/study-card.md): a paper on a slide as seven plain facts written once on the slide's tool, drawn on the data card, put over the question that comes
// before it, and said again by the reveal. What the card must keep: one record and nothing typed twice; every fact drawn whole (never cut, never under 12 px, never outside the box) on every look at every
// width; one height for one width; a deck of your own that breaks the record plays without the card and says so; a guess can be set against a paper's number; and the real cards mount.
// (The paper below is test data: its words are read from the PubMed abstract of Garcia-Tsao 1985, PMID 3873388; the place is not in that abstract, so the record says so.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { createServer, type Plugin } from 'vite';
import { studyProblems, drawProblems, drawTotal, studyOf, studyTitle, studySource, studyWords, placeStated, STUDY_ROWS, STUDY_WORDS, type Study } from '../src/decks/study.ts';
import { DRAWS } from '../src/decks/study-draws.ts';
import { interactProblems, wasRight, type Interact } from '../src/decks/interact.ts';
import { authorDeck } from '../src/decks/author.ts';
import { toDeck } from '../src/decks/hp/deck.ts';
import { CHART_TOOLS, hasToolChart } from '../src/decks/charts.ts';
import { splitAnswer, wires, lettered } from '../src/ui/cards/study-scale.ts';
import { studyLayout } from '../src/ui/charts/study/model.ts';
import { studyFrame } from '../src/ui/charts/study/frame.ts';
import { frameSvg } from '../src/ui/charts/svg.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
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
  assert.deepEqual(studySource(s), { who: 'Garcia-Tsao et al.', where: 'Hepatology · 1985' });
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
      assert.ok(ask.includes('Garcia-Tsao et al.') && ask.includes('Hepatology · 1985'), 'the source line is who, the journal and the year (his pick B, 17 Dec 2026)');
      assert.match(ask, /pz-study-card/);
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

// ---- the picture on the question card (his pick B, 17 Dec 2026, /mnt/project-files/question-card-mocks/) ----
test('answers that are numbers on the scale split for their tiles and wire to their places without two wires sharing a run', () => {
  assert.deepEqual(splitAnswer('12 mmHg'), { num: '12', unit: 'mmHg' });
  assert.deepEqual(splitAnswer('About 12 mmHg'), { num: 'About 12', unit: 'mmHg' });
  assert.deepEqual(splitAnswer('A 20% fall'), { num: 'A 20% fall', unit: '' });
  const sc = DRAWS.hvpg.scale, w = wires([8, 10, 12, 16], sc.min, sc.max);
  assert.deepEqual(w.map((x) => x.dir), ['r', 'l', 'l', 'l'], 'A runs right, B C D run left');
  const left = w.filter((x) => x.dir === 'l').map((x) => x.m);
  assert.ok(left.every((m, i) => i === 0 || m > left[i - 1]!), 'the further right a left-running wire starts, the lower it turns');
  assert.equal(lettered(DRAWS.hvpg, ['8 mmHg', '10 mmHg', '12 mmHg', '16 mmHg'])?.length, 4);
  assert.equal(lettered(DRAWS.feu, ['A 10% fall', 'A 20% fall']), null, 'a share scale or words are no tiles');
});

test('a picture is the paper\'s own two groups and two numbers, and the rule says in plain words what is wrong', () => {
  assert.deepEqual(drawProblems(DRAWS.hvpg), []);
  const has = (x: unknown, re: RegExp) => assert.ok(drawProblems(x).some((p) => re.test(p)), `${JSON.stringify(x).slice(0, 70)} → ${re}`);
  has(null, /draw/);
  has({ ...DRAWS.hvpg, of: '' }, /draw\.of/);
  has({ ...DRAWS.hvpg, groups: [DRAWS.hvpg.groups[0]] }, /two groups/);
  has({ ...DRAWS.hvpg, groups: [{ label: 'a', n: 0 }, { label: 'b', n: 3 }] }, /whole number of people/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, kind: 'bars' } }, /kind/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, max: 0 } }, /max above min/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, ticks: [0, 90] } }, /ticks/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, mark: { at: 99, label: 'x' } } }, /mark/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, rows: [DRAWS.hvpg.scale.rows[0]] } }, /two rows/);
  has({ ...DRAWS.hvpg, scale: { ...DRAWS.hvpg.scale, rows: [DRAWS.hvpg.scale.rows[0], { ...DRAWS.hvpg.scale.rows[1], value: 400 }] } }, /two rows/);
  assert.deepEqual(studyProblems({ ...PAPER, draw: { ...DRAWS.hvpg, of: '' } }).length, 1, 'a study with a broken picture is not drawn');
  assert.equal(studyOf({ kind: 'study', ...PAPER, draw: DRAWS.hvpg })!.draw!.groups[0].n, 49);
  assert.equal(drawTotal(DRAWS.hvpg), 93);
});

/** Every slide of the decks that stand on a paper, by the paper's PMID, with its picture. */
async function pictured(): Promise<{ deck: string; id: string; tool: Study & { draw: NonNullable<Study['draw']> }; said: string }[]> {
  const mods = await Promise.all([
    import('../src/decks/hp/data/hvpg.ts'), import('../src/decks/hp/data/next-bleed.ts'), import('../src/decks/ag/albumin.ts'),
    import('../src/decks/rw/kit/variceal-bleed.ts'), import('../src/decks/rw/kit/tips-complete.ts'), import('../src/decks/nw/history.ts'),
  ]);
  const out: { deck: string; id: string; tool: Study & { draw: NonNullable<Study['draw']> }; said: string }[] = [];
  for (const m of mods) for (const v of Object.values(m) as { id?: string; slides?: { id: string; tool?: Study & { kind?: string }; interact?: { commit?: { options?: { why?: string }[] } } }[] }[]) {
    if (!v || !Array.isArray(v.slides)) continue;
    for (const sl of v.slides) if (sl.tool?.kind === 'study' && sl.tool.draw) out.push({ deck: v.id ?? '?', id: sl.id, tool: sl.tool as never, said: (sl.interact?.commit?.options ?? []).map((o) => o.why ?? '').join(' ') });
  }
  return out;
}

test('every picture is the record\'s own numbers: groups add to the people, rows are the paper\'s words, a share bar is its share', async () => {
  const all = await pictured();
  const seen = new Set<string>();
  for (const { deck, id, tool, said } of all) {
    const at = `${deck}/${id}`, d = tool.draw;
    assert.deepEqual(studyProblems(tool), [], at);
    const words = [tool.who, tool.found, said, ...(tool.result ? tool.result.numbers.map((n) => `${n.value} ${n.label}`) : [])].join(' ');
    for (const n of [drawTotal(d), d.groups[0].n, d.groups[1].n]) assert.match(words, new RegExp(`\\b${n}\\b`), `${at}: ${n} people are in the record's own sentences`);
    for (const r of d.scale.rows) {
      const m = /^(\d+) of (\d+)$/.exec(r.text);
      if (m) { assert.ok(words.includes(r.text) || new RegExp(`\\b${m[1]} (?:with|without|of)\\b|\\b${m[1]} of ${m[2]}`).test(words), `${at}: “${r.text}” is in the record`); assert.ok(Math.abs(r.value - (Number(m[1]) / Number(m[2])) * 100) < 0.06, `${at}: ${r.text} is ${r.value}%`); }
      else if (d.scale.kind === 'share') { assert.match(r.text, /^\d+%$/); assert.equal(r.value, parseInt(r.text, 10), `${at}: ${r.text}`); assert.ok(words.includes(r.text), `${at}: ${r.text} is in the record`); }
      else { assert.equal(r.text, r.value.toFixed(1), at); assert.ok(words.includes(r.text), `${at}: ${r.text} is in the record`); }
    }
    for (const [k, v] of Object.entries(DRAWS)) if (v.scale.title === d.scale.title && v.of === d.of) seen.add(k);
  }
  assert.deepEqual([...seen].sort(), Object.keys(DRAWS).sort(), 'every paper\'s picture is used by a slide');
  assert.ok(all.length >= 6, 'the six papers are pictured');
});

// (his 23 Dec words "the question doesn't make any sense": History asked which fall mattered under a bar captioned "fell 20% or more", and HVPG asked for a cut-off over tiles named "Mean HVPG")
test('a pictured question is not answered by its own card, and the picture shows the answer it asks for', async () => {
  const mods = await Promise.all([import('../src/decks/source.ts'), import('../src/ui/cards/study-scale.ts')]);
  const { loadSource, SOURCE_IDS } = mods[0], { lettered, optionNumber } = mods[1];
  let seen = 0;
  for (const id of SOURCE_IDS) for (const sl of (await loadSource(id)).slides) {
    const st = studyOf(sl.tool), c = sl.interact?.commit;
    if (!st?.draw || !sl.interact || c?.kind !== 'choose') continue;
    seen++;
    const at = `${id}/${sl.id}`, right = c.options.find((o) => o.right)!, d = st.draw;
    const shown = [d.of, d.groups[0].label, d.groups[1].label].join(' ');
    for (const n of right.text.match(/\d+(?:\.\d+)?\s?(?:%|mmHg)/g) ?? []) {
      assert.ok(!shown.includes(n) || sl.interact.prompt.includes(n), `${at}: the people's line says "${n}", which is the answer the room is asked for`);
    }
    if (!lettered(d, c.options.map((o) => o.text))) continue;
    const v = optionNumber(right.text)!, drawn = [d.scale.mark?.at, ...d.scale.rows.map((r) => r.value)];
    assert.ok(drawn.includes(v), `${at}: the right answer (${v}) is the cut-off or a mean the picture draws`);
    if (d.scale.mark?.at === v) {
      assert.doesNotMatch(d.scale.title, /^mean\b/i, `${at}: the answers are cut-offs, so the scale over the tiles is not named a mean`);
      assert.match(d.scale.mark.label, new RegExp(`\\b${v}\\b`), `${at}: the line that is the answer says its number`);
      for (const r of d.scale.rows) assert.match(r.label, /\bmean\b/, `${at}: a row that draws a mean says so`);
    }
  }
  assert.ok(seen >= 9, 'every pictured question is read');
});

test('the question card draws the picture asked and answered in one place, the axis empty before and filled after', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { authorDeck: author } = await server.ssrLoadModule('/src/decks/author.ts');
    const { toDeck: play } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { stopsOf: stopsIn } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const { useInteract } = await server.ssrLoadModule('/src/ui/deck/interact-state.ts');
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const ASK_D: Interact = { prompt: 'No patient who had bled had an HVPG below which value?', commit: { kind: 'choose', options: [
      { text: '8 mmHg', why: 'Higher than that.' }, { text: '10 mmHg', why: 'Higher than that.' }, { text: '12 mmHg', right: true, why: 'None of the 49 who bled had an HVPG less than 12 mmHg.' }, { text: '16 mmHg', why: 'Lower than that.' }] } };
    const tool = { kind: 'study', ...PAPER, draw: DRAWS.hvpg, result: { what: 'Mean HVPG, mmHg', numbers: [{ value: '20.4', label: 'in the 49 who bled' }, { value: '16.0', label: 'in the 44 who had not' }] } };
    const d = play(author('my-paper-d', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'The twelve line', line: 'The line.', tool, interact: ASK_D }] }).deck);
    useUi.getState().setStops(stopsIn(d));
    const clean = (h: string) => h.replace(/<!-- -->/g, '');
    for (const size of [{ w: 1440, h: 900 }, { w: 402, h: 874 }, { w: 440, h: 736 }]) {
      useUi.getState().setViewport({ ...size, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useUi.setState({ pos: { stop: 2, beat: 0 } });
      useInteract.setState({ key: `${d.id}/b`, answer: null, committed: false });
      const asked = clean(renderToString(createElement(CardLayer, { deck: d })));
      useInteract.setState({ key: `${d.id}/b`, answer: 2, committed: true });
      const done = clean(renderToString(createElement(CardLayer, { deck: d })));
      const at = `${size.w}x${size.h}`;
      for (const html of [asked, done]) {
        assert.match(html, /pz-study-card" data-draw/, at);
        assert.ok(html.includes('<b class="pz-study-who">Garcia-Tsao et al.</b><span class="pz-study-where">Hepatology · 1985</span>'), `${at}: the source line`);
        assert.ok(html.includes('<b>93</b> patients with alcohol-associated cirrhosis'), `${at}: the total and who they were`);
        assert.ok(html.includes('<b>49</b> had bled from varices') && html.includes('<b>44</b> had not'), `${at}: the two groups under the bar`);
        assert.match(html, /pz-study-split/); assert.match(html, /pz-study-scale/);
        assert.ok(html.includes('<b>20.4</b> mean, 49 who had bled') && html.includes('<b>16.0</b> mean, 44 who had not'), `${at}: the numbers are in their place before and after, so the card keeps its size`);
        assert.ok(html.includes(ASK_D.prompt), `${at}: the question's words are kept as they were`);
      }
      assert.doesNotMatch(asked, /pz-study-scale"[^>]*data-done/, `${at}: the axis is empty while asked`);
      assert.match(done, /pz-study-scale"[^>]*data-done/, `${at}: and filled once answered`);
      assert.ok(asked.includes('class="pz-study-let"') && asked.includes('>A</span>'), `${at}: the answers are lettered on the axis while asked`);
      // (answers that are numbers on the scale stand as tiles in one row, each tied to its place: same boxes asked and answered, the button's text still the option's whole text)
      for (const html of [asked, done]) {
        assert.match(html, /pz-study-card" data-draw="" data-tiles=""/, `${at}: the card knows its answers are tiles`);
        assert.equal((html.match(/class="pz-study-wire"/g) ?? []).length, 4, `${at}: one wire to each answer's place`);
        assert.ok(html.includes('<b class="pz-int-n">12</b> <span class="pz-int-u">mmHg</span>'), `${at}: the number large, its unit small, a space between so the text stays "12 mmHg"`);
        assert.ok(html.includes('class="pz-study-over"'), `${at}: the scale's name stands over the tiles for a narrow card`);
      }
      assert.ok(asked.includes('<span class="pz-study-cap">Counted</span>The hepatic venous pressure gradient'), `${at}: what was counted stands in the verdict's place while asked`);
    }
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});

test('a trial question card whose words are said on the part before it says the trial\'s lesson, and on a wide tall screen holds its trial itself (mock 45, 65)', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', plugins: [stackNow], server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { authorDeck: author } = await server.ssrLoadModule('/src/decks/author.ts');
    const { toDeck: play } = await server.ssrLoadModule('/src/decks/hp/deck.ts');
    const { stopsOf: stopsIn } = await server.ssrLoadModule('/src/ui/deck/presenter-machine.ts');
    const { CardLayer } = await server.ssrLoadModule('/src/ui/cards/CardLayer.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const d = play(author('my-trial-q', 'Mine', { slides: [{ id: 'a', title: 'A', line: 'a' }, { id: 'b', title: 'In CSPH, did a beta-blocker prevent decompensation?', line: '', tool: { kind: 'trial', id: 'predesci' } }] }).deck);
    useUi.getState().setStops(stopsIn(d));
    const clean = (h: string) => h.replace(/<!-- -->/g, '');
    const lesson = 'In compensated cirrhosis with CSPH, a beta-blocker lowered decompensation or death, mostly by preventing ascites.';
    for (const [size, merged] of [[{ w: 1440, h: 900 }, true], [{ w: 1366, h: 768 }, false], [{ w: 402, h: 874 }, false]] as const) {
      useUi.getState().setViewport({ ...size, safe: { top: 0, right: 0, bottom: 0, left: 0 } });
      useUi.setState({ pos: { stop: 2, beat: 0 } });
      const html = clean(renderToString(createElement(CardLayer, { deck: d })));
      const at = `${size.w}x${size.h}`;
      assert.ok(html.replace(/<[^>]+>/g, '').includes(lesson), `${at}: the lesson fills the card's empty middle`);
      assert.equal(html.includes('pz-tm-arms'), merged, `${at}: the trial stands inside the words card only on a wide tall screen`);
      assert.equal(html.includes('data-card="ladder"'), !merged, `${at}: the data card is folded in exactly when the trial is inside the words card`);
      if (merged) for (const w of ['16 of 100', '27 of 101', 'Lancet 2019 · 201 patients', 'Fewer decompensated, mostly less ascites (hazard ratio 0.51)']) assert.ok(html.includes(w), `${at}: ${w}`);
    }
  } finally {
    (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = live;
    await server.close();
  }
});

// The notes tell a study's card from any other chart by the sentence it speaks (handout.ts isStudyCard): a reworded sentence would quietly print the table as a figure.
test('the lecture notes number a study\'s card as a table, known by the sentence the card itself speaks', async () => {
  const deck = (await loadBuiltin('hvpg'))!;
  eachLook((c) => {
    for (const paper of [PAPER, PAPER_R]) {
      const picture = frameSvg(studyFrame(paper, { ...ctxOf(c, 360), paper: true }));
      const html = handoutHTML(deck, [], '', new Map([['presin', [picture]]]), undefined, new Map());
      assert.match(html, /class="tk-no">Table /, `${paper.authors} prints as a numbered table`);
    }
  });
});

