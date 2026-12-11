// Predict, then answer (owner, 2 Dec 2026). A slide that asks has two beats, its question and its answer. The general rules, for every slide of every talk and every screen:
//   1. the answer is not on the figure while the question is up: the figure holds the state the answer starts from, and the slide's own state comes with the answer (decks/hp/answer-hold.ts);
//   2. a question has no Show answer button: the next slide is its answer (8 Dec 2026), and no card, state or style for one exists (guard test below);
//   3. a slide that has its own controls (`interact`) keeps them.
import { test } from 'node:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import React from 'react';
import { createServer } from 'vite';
import { holdOf } from '../src/decks/hp/answer-hold.ts';
import { asksFirst, type Slide } from '../src/decks/schema.ts';
import { loadSource, SOURCE_IDS } from '../src/decks/source.ts';

const q = { caseQ: 'Will it?' } as Pick<Slide, 'caseQ' | 'question' | 'interact'>;

test('what the figure holds on a question: the slide before for the same patient, the patient as it starts for a new one, nothing for a beat that is not a question', () => {
  assert.equal(holdOf(q, {}, 'case', 3), 'before');
  assert.equal(holdOf(q, { preset: 'csph' }, 'case', 3), 'patient');
  assert.equal(holdOf(q, { preset: 'csph' }, 'case', 0), 'patient');
  assert.equal(holdOf(q, {}, 'case', 0), null, 'the talk\'s first slide with no patient of its own has no slide before');
  assert.equal(holdOf(q, {}, 'teach', 3), null, 'the answer\'s own beat shows the slide\'s own state');
  assert.equal(holdOf({}, { preset: 'csph' }, 'case', 3), null, 'a plain case is not a question');
  assert.equal(holdOf({ question: 'Which?' }, {}, 'case', 2), 'before');
  assert.equal(holdOf(q, { lapse: true }, 'case', 3), null, 'a time-lapse opens on the state its days start from already');
  assert.equal(holdOf(q, { procedure: {} }, 'case', 3), null, 'a procedure opens on the state before it already');
  assert.equal(holdOf(q, undefined, 'case', 3), null);
});

test('every question of every talk holds its answer back, but for the ones whose own opening is already the state before', async () => {
  let asking = 0, held = 0;
  const open: string[] = [];
  for (const id of SOURCE_IDS) {
    const d = await loadSource(id);
    d.slides.forEach((s, i) => {
      if (!asksFirst(s as never)) return;
      asking++;
      if (holdOf(s as never, s as never, 'case', i)) held++; else open.push(`${id}#${i + 1}`);
    });
  }
  // (59 since 11 Dec: TIPS complete's five candidacy questions are asked once, in TIPS candidacy, which gained the late-TIPS one)
  assert.ok(asking >= 59, `${asking} slides ask`);
  // (what is left opens on the state before by its own rule, a time-lapse or a procedure, or is a talk's first slide: say each one, so a new one is a decision)
  for (const k of open) {
    const [id, n] = k.split('#') as [string, string];
    const s = (await loadSource(id)).slides[+n - 1] as { lapse?: unknown; procedure?: unknown; preset?: unknown };
    assert.ok(s.lapse || s.procedure || (+n === 1 && !s.preset), `${k} asks but its answer is not held back`);
  }
  assert.equal(held + open.length, asking);
});

test('no Show answer button: a question\'s answer is the next slide; none in the code, the styles or the notes', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
  try {
    const { CaseCard } = await server.ssrLoadModule('/src/ui/cards/CaseCard.tsx');
    const html = (slide: object) => renderToStaticMarkup(createElement(CaseCard, { slide: { id: 's', title: 'T', line: 'l', notes: '', ...slide }, deck: { id: 'd', slides: [] }, page: 0, pages: 1 }));
    for (const slide of [{ vignette: 'A man.', caseQ: 'Will it?' }, { question: 'Which one?' }, { vignette: 'A man.' }]) {
      const h = html(slide);
      assert.doesNotMatch(h, /<button|pz-act|Show answer/i, JSON.stringify(slide));
    }
  } finally { await server.close(); }
  const here = new URL('..', import.meta.url).pathname;
  const hits: string[] = [];
  const walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(tsx?|css|js|mjs)$/.test(e.name) && /show[ -]?answer|showAnswer|CardAction|pz-act\b/i.test(readFileSync(p, 'utf8'))) hits.push(p.slice(here.length)); } };
  walk(join(here, 'src'));
  assert.deepEqual(hits, [], 'the Show answer button is gone for good');
});
