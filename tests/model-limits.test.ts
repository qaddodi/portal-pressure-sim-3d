// The model-limit notes are laid on every place that shows the behaviour, and each place renders its line (13 Dec 2026, outside review item 4; src/clinical/model-limits.ts).
// No browser: the slide notes are read off the loaded decks (the overlay's work) and the cards are rendered by react-dom/server through Vite's transform, as tests/ascites-pane-mounts.test.ts does.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { loadBuiltin } from '../src/decks/registry.ts';
import { SLIDE_LIMITS } from '../src/decks/overlay/limits.ts';
import { COURSES } from '../src/ui/histories/courses.ts';
import { HISTORIES } from '../src/ui/histories/index.generated.ts';
import { LIMIT_WORDS, HISTORY_LIMITS, ORDER_LIMITS, limitLine, historyLimits, chapterLimits, isAscites, type LimitId } from '../src/clinical/model-limits.ts';
import { factText } from '../src/clinical/facts.ts';
import { loadSource } from '../src/decks/source.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { chainResults } from './chain-results.ts';

const IDS = Object.keys(LIMIT_WORDS) as LimitId[];

test('trace fluid is not ascites: the lines about it start at the engine\'s Grade 1', () => {
  assert.deepEqual([undefined, 0, 0.1, 0.2, 2].map(isAscites), [false, false, false, true, true]);
});

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;');

test('a limit is one plain line: no number (a figure is typed once, in facts.ts), no guideline name, short enough for a card', () => {
  for (const id of IDS) {
    const line = limitLine(id);
    assert.match(line, /^Model limit: /, id);
    // (a figure read from the facts table is not typed here: the trials' mean HVPG, his card of 25 Dec 2026)
    assert.doesNotMatch(line.split(factText('csph.trials.hvpg')).join(''), /\d/, `${id}: a number in a caption is a clinical figure`);
    assert.doesNotMatch(line, /AASLD|EASL|Baveno/, id);
    assert.ok(line.length <= 110, `${id}: ${line.length} characters`);
  }
});

test('every slide named by the table carries its line, on the last part of a cut slide, and no slide carries one the table does not name', async () => {
  const seen = new Map<string, Set<string>>();
  for (const [key, ids] of Object.entries(SLIDE_LIMITS)) {
    const [deckId, slideId] = key.split('/') as [string, string];
    const deck = (await loadBuiltin(deckId))!;
    assert.ok(deck, `deck ${deckId}`);
    const parts = deck.slides.filter((s) => s.id === slideId || new RegExp(`^${slideId}-\\d+$`).test(s.id));
    assert.ok(parts.length, `${key}: the slide is in the deck`);
    const last = parts[parts.length - 1]!;
    for (const id of ids) {
      assert.ok(String(last.caveat ?? '').includes(limitLine(id)), `${key}: the line "${id}" stands on ${last.id}`);
      for (const p of parts.slice(0, -1)) assert.ok(!String(p.caveat ?? '').includes(limitLine(id)), `${key}: ${p.id} is not the last part`);
    }
    seen.set(deckId, new Set([...(seen.get(deckId) ?? []), slideId]));
  }
  assert.ok(Object.keys(SLIDE_LIMITS).length > 9, `${Object.keys(SLIDE_LIMITS).length} slides named by the table`);
  for (const [deckId, named] of seen) {
    const deck = (await loadBuiltin(deckId))!;
    for (const s of deck.slides) {
      const base = s.id.replace(/-\d+$/, '');
      if (named.has(s.id) || named.has(base)) continue;
      assert.ok(!IDS.some((id) => String(s.caveat ?? '').includes(limitLine(id))), `${deckId}/${s.id} carries a limit the table does not name`);
    }
  }
  // the terlipressin slide of the treatment talk carries it in its own copied words, and it is cut: the line stands on the part that holds the caveat
  const t = (await loadBuiltin('treatment'))!.slides.filter((s) => /^terli(-\d+)?$/.test(s.id));
  assert.ok(t.some((s) => String(s.caveat ?? '').includes(limitLine('terli-days'))), 'treatment/terli carries the terlipressin line');
});

test('the patient with CSPH: each talk that names the line says it once, on a slide whose patient reads the HVPG the line is about', async () => {
  const line = limitLine('csph-milder');
  assert.ok(line.includes(factText('csph.trials.hvpg')), 'the trials\' mean is the fact, not a typed number');
  const keys = Object.entries(SLIDE_LIMITS).filter(([, ids]) => ids.includes('csph-milder')).map(([k]) => k);
  assert.ok(keys.length >= 12, `${keys.length} talks carry it`);
  assert.equal(new Set(keys.map((k) => k.split('/')[0])).size, keys.length, 'once a talk');
  const mean = Number.parseFloat(factText('csph.trials.hvpg'));
  for (const key of keys) {
    const [deckId, slideId] = key.split('/') as [string, string];
    const deck = (await loadBuiltin(deckId))!;
    assert.equal(deck.slides.filter((s) => String(s.caveat ?? '').includes(line)).length, 1, `${key}: the line stands on one slide of the talk`);
    const slides = (await loadSource(deckId)).slides as CopiedSlide[], at = slides.findIndex((s) => s.id === slideId);
    const res = await chainResults(slides, at);
    const here = res.slice(0, at + 1).map((r) => Number(r?.fp?.hvpg)).filter((h) => h >= 10 && h < mean);
    assert.ok(here.length > 0, `${key}: by this slide the talk has shown a patient with CSPH whose HVPG is below ${mean}`);
  }
});

test('every history chapter the table names is a chapter of that history, and every order key is one a change can have', () => {
  for (const [hid, rows] of Object.entries(HISTORY_LIMITS)) {
    const course = COURSES.find((c) => c.id === hid);
    assert.ok(course, `${hid} is a course`);
    assert.ok(HISTORIES.some((h) => h.id === hid), `${hid} is in the menu`);
    for (const r of rows) assert.ok(course!.chapters.some((c) => c.label === r.chapter), `${hid}: chapter "${r.chapter}"`);
  }
  assert.deepEqual(historyLimits('hist-alcohol'), ['bb-ascites']);
  assert.deepEqual(chapterLimits('hist-ascites', 'After the TIPS'), ['tips-ascites']);
  assert.deepEqual(chapterLimits('hist-ascites', 'On diuretics'), []);
  assert.deepEqual(chapterLimits('healthy', 'After the TIPS'), []);
  for (const k of Object.keys(ORDER_LIMITS)) assert.match(k, /^(drug:(propranolol|carvedilol|terlipressin)|tips)$/, k);
});

test('the History card, the Story chapter, the Changes list and a teaching card each render their line', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { HistoryPv } = await server.ssrLoadModule('/src/ui/histories/HistoryPv.tsx');
    const { ChapterBlock } = await server.ssrLoadModule('/src/ui/bigtime/Story.tsx');
    const { ChangesBody } = await server.ssrLoadModule('/src/ui/treat/TreatCard.tsx');
    const { TeachingCard } = await server.ssrLoadModule('/src/ui/cards/TeachingCard.tsx');

    // the menu card of each model patient that shows a limit says it; one that shows none does not
    for (const h of HISTORIES) {
      const html = renderToString(createElement(HistoryPv, { h }));
      const want = historyLimits(h.id);
      for (const id of IDS) assert.equal(html.includes(esc(limitLine(id))), want.includes(id), `${h.id}: menu card, ${id}`);
    }

    // the chapter's note stands under its heading and only there
    for (const [hid, rows] of Object.entries(HISTORY_LIMITS)) {
      for (const r of rows) {
        const c = { from: 0, to: 10, label: r.chapter, moments: [] };
        const html = renderToString(createElement(ChapterBlock, { c, v: {}, first: true, n0: 0, aheadAt: null, limits: chapterLimits(hid, r.chapter) }));
        assert.ok(html.includes(esc(limitLine(r.limit))), `${hid}: chapter "${r.chapter}" says ${r.limit}`);
        assert.ok(html.indexOf('hs-ch-lim') > html.indexOf('hs-ch-h'), 'the note is under the heading');
      }
    }
    const plain = renderToString(createElement(ChapterBlock, { c: { from: 0, to: 10, label: 'Decompensated', moments: [] }, v: {}, first: true, n0: 0, aheadAt: null, limits: [] }));
    assert.doesNotMatch(plain, /Model limit/);

    // the Changes list: an order with a limit has its line inside its own row; one without has none
    const row = (key: string, label: string) => ({ key, label, remove() {} });
    const orders: [string, string, LimitId | null][] = [['drug:carvedilol', 'Carvedilol', 'bb-ascites'], ['drug:propranolol', 'Propranolol', 'bb-ascites'], ['drug:terlipressin', 'Terlipressin', 'terli-days'], ['tips', 'TIPS 8 mm', 'tips-ascites'], ['drug:octreotide', 'Octreotide', null]];
    for (const [key, label, lim] of orders) {
      const html = renderToString(createElement(ChangesBody, { about: [], mine: [row(key, label)], hadAscites: true }));
      for (const id of IDS) assert.equal(html.includes(esc(limitLine(id))), id === lim, `${key}: ${id}`);
      if (lim) assert.ok(html.indexOf('chg-lim') > html.indexOf('chg-n'), `${key}: the line is in the row, after the name`);
    }

    // (a line about ascites is hidden in a patient who never had any; the others stay)
    const hidden = (key: string, hadAscites: boolean) => /chg-lim[^>]*data-fade="off"/.test(renderToString(createElement(ChangesBody, { about: [], mine: [row(key, key)], hadAscites })));
    for (const [key, , lim] of orders) if (lim) {
      assert.equal(hidden(key, true), false, `${key}: with ascites`);
      assert.equal(hidden(key, false), lim === 'bb-ascites' || lim === 'tips-ascites', `${key}: no ascites`);
    }

    // a teaching card prints the caveat of its slide (the last part of a cut one)
    for (const [key, ids] of Object.entries(SLIDE_LIMITS)) {
      const [deckId, slideId] = key.split('/') as [string, string];
      const deck = (await loadBuiltin(deckId))!;
      const parts = deck.slides.filter((s) => s.id === slideId || new RegExp(`^${slideId}-\\d+$`).test(s.id));
      const last = parts[parts.length - 1]!;
      const html = renderToString(createElement(TeachingCard, { slide: last, deck, read: () => null }));
      for (const id of ids) assert.ok(html.includes(esc(limitLine(id))), `${key}: the card of ${last.id} prints "${id}"`);
    }
  } finally { await server.close(); }
});
