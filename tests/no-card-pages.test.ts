// Mohammad, 28 Nov (capture 3903f116, Variceal bleed 14: the teaching card changed size on Next, "1 of 2" / "2 of 2"): no slide's card pages and no instrument card scrolls. When the words do not fit,
// the slide is cut into a new slide with its own card (decks/overlay.ts); a card lands at its final size and keeps it.
// Node only: the rule is held where it is made. What the real text measures is the headless walk's (scripts/paging-probe.mjs, 28 Nov: iPhone, iPad and Mac, every slide of every talk).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React, { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { UI } from '../src/ui/strings.generated.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf, viewAt, lastSlideShot } from '../src/ui/deck/presenter-machine.ts';
import { maxPages, sentences } from '../src/ui/cards/pages.ts';
import { cardChars, overCeiling } from './card-words.ts';
import { SPLIT_PAGES, partId, amendSplitPages, splitExtra, SPLIT_TITLES, buttonsOnEveryPart } from '../src/decks/overlay.ts';
import { loadSource } from '../src/decks/source.ts';
import { AG_LOADERS } from '../src/decks/ag/raw.ts';
import { HP_LOADERS } from '../src/decks/hp/raw.ts';
import { RW_LOADERS } from '../src/decks/rw/copied/index.ts';

// (with the other talks' names filled in, as every load fills them: decks/talk-links.ts)
const uncut = async (id: string): Promise<CopiedDeck> => expandTalksIn(await (({ ...AG_LOADERS, ...HP_LOADERS, ...RW_LOADERS } as Record<string, () => Promise<unknown>>)[id]!() as Promise<CopiedDeck>));
import { expandTalksIn } from '../src/decks/talk-links.ts';
import type { CopiedDeck } from '../src/decks/hp/types.ts';

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('no card of any slide of any talk can page: only the title card and the quick check have more than one page (the function that says so)', () => {
  assert.equal(maxPages('title'), 2);
  assert.equal(maxPages('check', 4), 4);
  for (const id of ['teach', 'visual', 'case', 'ladder', 'table']) assert.equal(maxPages(id, 9), 1, `${id}: a slide's card never pages`);
});

// (16 Dec review TEST-01: this test used to assert `maxPages(...) === 1` for every beat of every deck, but maxPages returns 1 for every card that is not the title or the check, so no card of any length could fail it.
// Node cannot measure a card; what it can hold is the length: no slide carries more running words than the longest card the headless paging walk has found fitting, and the cut table names real slides.)
test('no slide of any talk carries more running words than the longest card a headless paging walk found fitting, and every cut names a slide that exists and is cut', async () => {
  const ceiling = JSON.parse(src('tests/card-words-ceiling.json')).chars as number;
  const rows: { where: string; chars: number }[] = [];
  for (const { id } of UI.decks) {
    const deck = (await loadBuiltin(id))!;
    for (const st of stopsOf(deck)) if (st.kind === 'slide') rows.push({ where: `${id}/${st.slide.id}`, chars: cardChars(st.slide) });
  }
  assert.ok(rows.length > 500, `${rows.length} slides looked at`);
  assert.deepEqual(overCeiling(rows, ceiling).slice(0, 8), [], 'a slide whose card carries more words than any card the paging probe has passed: run scripts/paging-probe.mjs on it and cut it into slides (decks/overlay.ts SPLIT_PAGES), do not raise the ceiling');
  assert.ok(Math.max(...rows.map((r) => r.chars)) > ceiling - 40, 'the ceiling is within 40 characters of the longest card (a ceiling far above every card is no ceiling: lower tests/card-words-ceiling.json)');
  const names = new Set(rows.map((r) => r.where));
  for (const key of Object.keys(SPLIT_PAGES)) assert.ok(names.has(key), `SPLIT_PAGES names ${key}, which is no slide of any talk`);
});

test('the slide cards carry no page counter, and the layer asks for no page of them', () => {
  const teach = src('src/ui/cards/TeachingCard.tsx'), vis = src('src/ui/cards/VisualCard.tsx'), table = src('src/ui/cards/TableCard.tsx');
  assert.doesNotMatch(teach, /pz-pageno/);
  assert.doesNotMatch(vis, /pz-pageno/);
  assert.doesNotMatch(table, /pz-pageno/);
});

test('the title card and the quick check are cut into cards of their own, never paged: no counter, each part its own heading and its own key (review 3 Dec Q8 (a))', () => {
  const title = src('src/ui/cards/TitleCard.tsx'), check = src('src/ui/cards/CheckCard.tsx'), layer = src('src/ui/cards/CardLayer.tsx');
  assert.doesNotMatch(title, /pageno| of \{pages\}/);
  assert.doesNotMatch(check, /pageno| of \{pages\}/);
  assert.match(title, /whole \? OUTLINE_TITLE : head \? OUTLINE_HEAD : OBJECTIVES_TITLE/, 'each part of the title card has its own heading');
  assert.match(layer, /const parted = !!view && \(view\.words === 'title' \|\| view\.words === 'check'\) && pages > 1 && !surveying;/);
  assert.match(layer, /const wordsBase = parted \? `\$\{partsBase\}#\$\{at\}` : partsBase;/, 'each part is a card of its own (its own key)');
});

test('no card of a slide scrolls: no card rule of the slides makes a box scroll (the quick check\'s list and the Tests pane\'s own exception excepted)', () => {
  const allowed = [/^\.pz-check\b/, /^\.tcp?-body\b/, /^\.pzj-list\b/];   // (the quick check's list, the Tests pane, the slide jump list: none is a slide's instrument card)
  for (const f of ['src/ui/styles/app-05-presenter-cards.css', 'src/ui/styles/app-08-cards.css', 'src/ui/deck-ui.css']) {
    for (const m of src(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      if (!/overflow(-y)?:\s*(auto|scroll)/.test(m[2]!)) continue;
      const sel = m[1]!.trim().split(',').map((x) => x.trim().replace(/^.*\*\//, '').trim());
      for (const s of sel) assert.ok(allowed.some((a) => a.test(s)), `${f}: "${s}" scrolls`);
    }
  }
});

test('a slide cut by split-pages keeps every word: the parts say, in order, exactly what the one slide said; the patient stays on the first and the foot and the buttons on the last', async () => {
  let cut = 0;
  for (const [key, n] of Object.entries(SPLIT_PAGES)) {
    const deckId = key.slice(0, key.indexOf('/')), slideId = key.slice(key.indexOf('/') + 1);
    const was = (await uncut(deckId)).slides.find((s) => s.id === slideId)!, now = ((await loadSource(deckId)) as CopiedDeck).slides;
    const parts = Array.from({ length: n }, (_, i) => now.find((s) => s.id === partId(slideId, i))!);
    parts.forEach((p, i) => assert.ok(p, `${key}: part ${i + 1} is missing`));
    // the parts stand in a row, where the one slide stood
    const at = now.findIndex((s) => s.id === slideId);
    assert.deepEqual(now.slice(at, at + n).map((s) => s.id), parts.map((p) => p.id), `${key}: the parts are not in a row`);
    for (const [i, p] of parts.entries()) {
      for (const k of ['preset', 'params', 'action', 'days', 'lapse', 'procedure', 'question', 'vignette', 'eq']) if (i > 0) assert.equal(p[k] ?? undefined, undefined, `${key}: ${k} on part ${i + 1}`);
      for (const k of buttonsOnEveryPart(was) ? ['caveat', 'cite', 'controls', 'whatIf'] : ['caveat', 'cite', 'controls', 'whatIf', 'compare']) if (i < n - 1) assert.equal(p[k] ?? undefined, undefined, `${key}: ${k} before the last part`);
      // (the buttons stand on every part, each part saying its share of each button's words: his pick of 17 Dec)
      if (buttonsOnEveryPart(was)) assert.deepEqual((p.compare as { label: string }[]).map((o) => o.label), (was.compare as { label: string }[]).map((o) => o.label), `${key}: the buttons on part ${i + 1}`);
      assert.equal(p.title, SPLIT_TITLES[`${deckId}/${p.id}`] ?? was.title, `${key}: one title, unless the part has its own (SPLIT_TITLES, C6)`);
      assert.equal(p.notes, was.notes, `${key}: the same notes`);
      assert.deepEqual(p.tool, parts[0]!.tool, `${key}: the same instrument`);
    }
    for (const k of ['preset', 'params', 'action', 'days', 'lapse', 'procedure', 'question', 'vignette', 'eq']) assert.deepEqual(parts[0]![k], was[k], `${key}: ${k} stays on the first`);
    for (const k of ['caveat', 'cite']) assert.deepEqual(parts[n - 1]![k], was[k], `${key}: ${k} stands on the last`);
    if (was.visual === 'table') {
      const rows = (was.of as unknown[]).length, seen = parts.flatMap((p) => { const w = p.window as [number, number]; return Array.from({ length: w[1] - w[0] }, (_, k) => w[0] + k); });
      assert.deepEqual(seen, Array.from({ length: rows }, (_, i) => i), `${key}: every row on one slide`);
      for (const p of parts) assert.equal(p.line, was.line, `${key}: the words stand on every slide`);
    } else {
      assert.deepEqual(parts.flatMap((p) => sentences(p.line ?? '')), sentences(was.line ?? ''), `${key}: the sentences, in order, none lost`);
      for (const [i, p] of parts.entries()) assert.ok(sentences(p.line ?? '').length >= 1, `${key}: part ${i + 1} has words`);
      // (each button says its words across the parts, in order, none lost, when it has as many sentences as the slide has parts)
      for (const [k, o] of ((was.compare ?? []) as { line?: string }[]).entries()) {
        if (typeof o.line !== 'string' || sentences(o.line).length < n) continue;
        assert.deepEqual(parts.flatMap((p) => sentences((p.compare as { line?: string }[])[k]!.line ?? '')), sentences(o.line), `${key}: button ${k + 1}'s words, in order`);
      }
    }
    cut++;
  }
  assert.equal(cut, Object.keys(SPLIT_PAGES).length);
});

test('laying the cut on twice changes nothing, a key that names no slide is an error, and the menu count adds the new slides', async () => {
  const d = (await loadSource('variceal-bleed')) as CopiedDeck;
  assert.deepEqual(amendSplitPages(d).slides.map((s) => s.id), d.slides.map((s) => s.id));
  assert.throws(() => amendSplitPages(d, { 'variceal-bleed/nope': 2 }), /no such slide/);
  assert.equal(splitExtra('variceal-bleed'), 3);   // (path, path2, summary: bridge folded back 3 Dec 2026, the summary cut 5 Dec)
  assert.equal(splitExtra('gastric-varices'), 4);   // (brto 1, summary 3: each part shows the rows it reads against, tests/table-parts.test.ts)
});

test('the title card pages as far as its outline is long: two with no outline, up to four outline parts and the objectives with one', () => {
  assert.equal(maxPages('title'), 2, 'the name and outline, then the objectives');
  assert.equal(maxPages('title', 1), 2);
  assert.equal(maxPages('title', 3), 4);
  assert.equal(maxPages('title', 12), 5, 'four parts of the outline and the objectives, never more');
});

test('a card that can still take a page is never zoomed by its frame: the layer pages it first (the zoom is only the last page\'s last resort)', () => {
  const frame = src('src/ui/cards/CardFrame.tsx'), layer = src('src/ui/cards/CardLayer.tsx');
  assert.match(frame, /\(visual === 'table' && paged\) \|\| canPage \? 1 :/, 'the frame\'s fit floor is 1 while a page is left');
  assert.match(layer, /canPage=\{slot === 'words' && !!view && pages < capOf\(view\)\}/, 'the layer says whether a page is left');
  assert.match(layer, /v\.words === 'title' \? outlineOf\(deck\)\.length/, 'the title card is given its outline length, so it can take the parts');
});

test('the title card cut over three parts: the sections in order with the numbers going on, each section once, the objectives last, the name on the first', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { TitleCard } = await server.ssrLoadModule('/src/ui/cards/TitleCard.tsx');
    const { loadBuiltin } = await server.ssrLoadModule('/src/decks/registry.ts');
    const { outlineOf } = await server.ssrLoadModule('/src/decks/outline.ts');
    const deck = await loadBuiltin('kidney');
    const all: string[] = outlineOf(deck);
    assert.ok(all.length >= 10, `${all.length} sections`);
    const parts = 3, htmls = [0, 1, 2].map((page) => renderToStaticMarkup(createElement(TitleCard, { deck, page, pages: parts })));
    const rows = htmls.map((h) => [...h.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]!.replace(/&#x27;/g, "'")));
    const text = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;/g, "'");
    assert.deepEqual([...rows[0]!, ...rows[1]!].map(text), all.map(text), 'the two outline parts hold every section once, in order');
    assert.equal(rows[2]!.length, deck.objectives.length, 'the last part is the objectives');
    assert.match(htmls[0]!, /pz-dtitle/, 'the name stands on the first part'); assert.doesNotMatch(htmls[1]!, /pz-dtitle/); assert.doesNotMatch(htmls[2]!, /pz-dtitle/);
    assert.doesNotMatch(htmls[0]!, /counter-reset/); assert.match(htmls[1]!, new RegExp(`counter-reset:pzo ${rows[0]!.length}`), 'the second part goes on counting');
    // (whole it is the one card it was: both, no counter)
    const whole = renderToStaticMarkup(createElement(TitleCard, { deck, page: 0, pages: 1 }));
    assert.equal([...whole.matchAll(/<li>/g)].length, all.length + deck.objectives.length);
    // (two pages are the old two: the outline whole, then the objectives)
    assert.equal([...renderToStaticMarkup(createElement(TitleCard, { deck, page: 0, pages: 2 })).matchAll(/<li>/g)].length, all.length);
  } finally { await server.close(); }
});

test('a paper\'s question card takes its tighten steps whether or not the paper has a picture, before the words ease (the dogs of Kidney injury 3 and four History papers stood past their room, their foot cut)', () => {
  const card = src('src/ui/cards/CaseCard.tsx');
  assert.match(card, /if \(over\(\)\) for \(const step of \['', 'compact', 'brief', 'bare'\]\)/, 'every paper takes the steps');
  assert.doesNotMatch(card, /hasAttribute\('data-draw'\) && over\(\)/, 'no longer only a paper with a drawing');
  assert.ok(card.indexOf("'compact', 'brief'") < card.indexOf('for (let k = '), 'the steps come before the ease');
  // (17 Dec, History 6, 8, 9 on a 440 x 736 phone: the last step takes the numbers off the reveal, the finding stands on the data card at the next stop, so the question keeps its size)
  const css = src('src/ui/styles/app-11-deck-visuals.css');
  assert.match(css, /\.pz-study-card\[data-tight="bare"\] \.pz-study-result\[data-n\] \{ display: none; \}/, 'the bare step hides the numbers');
});
