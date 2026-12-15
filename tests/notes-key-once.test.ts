// A lens's colour key prints once on a page, and no two figures of a talk read the same (design lead, 15 Dec 2026, circuit Figs 1, 3, 6, 9, 11 and hyperdynamic Figs 2 and 3).
//   keysOnce (figures/key-once.ts) takes a key out of every figure after the first on its page that prints it, and the figure says "Colors as in Fig. N";
//   over every talk, every single-lens key carries the mark it is found by, every figure caption has the place for those words, and no two figure captions of a talk are the same.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import { figureAsks } from '../src/ui/deck/figures/blocks.ts';
import { stampState } from '../src/ui/deck/figures/states.ts';
import { tagPanel } from '../src/ui/deck/figures/group.ts';
import { colorsAs, keysOnce } from '../src/ui/deck/figures/key-once.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { Doc, el, all, type El } from './notes-wrap-dom.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];

test('a key is printed once on a page: the figures after it say where the colours are, and a new page prints it again', () => {
  const doc = new Doc();
  const key = (id: string | null) => { const k = el(doc, 'p', 'fig-key fig-scale', 0); if (id) k.setAttribute('data-key', id); return k; };
  const fig = (no: number, ...keys: El[]) => {
    const n = el(doc, 'b', 'fk-no', 0); n.text = `Fig. ${no}`;
    const same = el(doc, 'span', 'fk-same', 0);
    return { f: el(doc, 'figure', 'fig', 0, el(doc, 'p', 'fig-key', 0, n, el(doc, 'span', 'fk-name', 0, same)), ...keys), same };
  };
  const a = fig(1, key('pressure'), key('arteryA')), b = fig(2, key('pressure')), c = fig(3, key('flow')), d = fig(4, key('pressure'), key('flow')), e = fig(5, key('pressure'));
  const sheet = (...f: El[]) => el(doc, 'div', 'sheet', 0, el(doc, 'div', 'cols', 0, el(doc, 'div', 'col', 0, ...f)));
  const host = el(doc, 'div', 'sheets', 0, sheet(a.f, b.f, c.f, d.f), sheet(e.f));
  keysOnce(host as unknown as Element);
  const keys = (f: El) => f.children.filter((k) => k.classList.contains('fig-scale')).map((k) => k.getAttribute('data-key'));
  assert.deepEqual(keys(a.f), ['pressure', 'arteryA'], 'the first figure prints its keys');
  assert.deepEqual(keys(b.f), [], 'the second prints none of its own');
  assert.equal(b.same.textContent, ' Colors as in Fig. 1.');
  assert.deepEqual(keys(c.f), ['flow'], 'a lens not yet on the page is printed');
  assert.deepEqual(keys(d.f), [], 'both of its keys are on the page already');
  assert.equal(d.same.textContent, ' Colors as in Figs. 1 and 3.');
  assert.deepEqual(keys(e.f), ['pressure'], 'a new page prints the key again');
  assert.equal(e.same.textContent, '');
  assert.equal(colorsAs([3, 1, 3]), 'Colors as in Figs. 1 and 3.');
  assert.ok(all(host).length > 0);
});

test('a key with no mark (a lens group\'s lettered key) stays, and a figure with nowhere to say it keeps its key', () => {
  const doc = new Doc();
  const n = (t: string) => { const b = el(doc, 'b', 'fk-no', 0); b.text = t; return b; };
  const lettered = el(doc, 'p', 'fig-key fig-scale', 0);
  const bare = el(doc, 'p', 'fig-key fig-scale', 0); bare.setAttribute('data-key', 'pressure');
  const first = el(doc, 'figure', 'fig', 0, el(doc, 'p', 'fig-key', 0, n('Fig. 1'), el(doc, 'span', 'fk-same', 0)), (() => { const k = el(doc, 'p', 'fig-key fig-scale', 0); k.setAttribute('data-key', 'pressure'); return k; })());
  const second = el(doc, 'figure', 'fig', 0, el(doc, 'p', 'fig-key', 0, n('Fig. 2')), lettered, bare);
  keysOnce(el(doc, 'div', 'sheets', 0, el(doc, 'div', 'sheet', 0, first, second)) as unknown as Element);
  assert.ok(second.children.includes(lettered), 'a key without the mark stays');
  assert.ok(second.children.includes(bare), 'no place for the words: the key stays');
});

test('over every talk: each single-lens key carries its mark, every figure caption has the place for "Colors as in", and no two figure captions of a talk read the same', { timeout: 600_000 }, async () => {
  let figs = 0, keys = 0;
  const same: string[] = [], bare: string[] = [], nowhere: string[] = [];
  for (const id of IDS) {
    const d = (await loadBuiltin(id))!;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 80" width="100" height="80" role="img" aria-label="PV 21 mmHg"><text x="1" y="1">21</text></svg>';
    const figures = new Map<string, string>();
    for (const a of figureAsks(d)) figures.set(a.block, a.button ? stampState(tagPanel(svg, { label: a.button.label, lens: a.lens }), a) : a.label ? tagPanel(svg, { label: a.label, lens: a.lens }) : svg);
    const html = handoutHTML(d, [], '', undefined, figures);
    const caps = [...html.matchAll(/<p class="fig-key[^"]*"><b class="fk-no">Fig\. \d+<\/b>(?:<span class="fk-name">([\s\S]*?)<\/span>)?<\/p>/g)];
    figs += caps.length;
    const seen = new Set<string>();
    for (const m of caps) {
      const text = (m[1] ?? '').replace(/<[^>]+>/g, '').trim();
      // (C2: no machine string: "Section 6.", "(model)", "the patient's path lit")
      if (/\bSection \d|path lit|\(model\)/.test(text)) same.push(`${id}: machine words: ${text}`);
      if (!/class="fk-same"/.test(m[1] ?? '')) nowhere.push(`${id}: ${text.slice(0, 60)}`);
      if (text && seen.has(text)) same.push(`${id}: ${text}`);
      seen.add(text);
    }
    for (const m of html.matchAll(/<p class="fig-key fig-scale"([^>]*)>(?!<b class="gp-for")/g)) { keys++; if (!/data-key="[^"]+"/.test(m[1]!) && !/gp-legend-row/.test(m[0])) bare.push(`${id}: ${m[0]}`); }
  }
  assert.ok(figs > 100, `${figs} figure captions read`);
  assert.deepEqual(nowhere, [], 'a figure caption holds the place for the words that say where the colours are');
  assert.deepEqual(bare, [], 'a single-lens key carries data-key, which the page finds it by');
  assert.deepEqual(same, [], 'two figures of one talk print the same caption (handout.ts figureTells)');
  assert.ok(keys >= 0);
});

test('a slide that follows a time-lapse on the same patient, drawn the same way, prints no figure of its own (hyperdynamic "Is the heart failing?" repeated Fig. 2b)', async () => {
  const d = (await loadBuiltin('hyperdynamic'))!;
  const asks = figureAsks(d);
  const ids = d.slides.map((s) => s.id);
  assert.ok(ids.indexOf('resist') === ids.indexOf('dilate') + 1, 'the slides still follow one another');
  assert.ok(asks.some((a) => a.of === 'dilate' && a.at.k === 'rest'), 'the lapse slide prints its day 0 and its days done');
  assert.ok(!asks.some((a) => a.of === 'resist'), 'the slide after it ends on the same picture as the lapse: no figure');
});
