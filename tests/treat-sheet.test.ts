// The Treat sheet (treat-page.js, dock-sheet.js, card-glide.js, seg-glide.js, chart.js): its stops (sheet-stops.ts), height and tab glides, the Changes memory, the page's slide, its markup.
// Pure parts run here without a browser; the markup is read as text (a .tsx cannot load in node).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { sheetStops, halfCap, wordsFit, releaseTo, TABLET_HALF, TABLET_FULL } from '../src/ui/surface/sheet-stops.ts';
import { glideFrames, cutFrames, rideFrames } from '../src/ui/treat/card-glide.ts';
import { readOpen, writeOpen, startsOpen, toggled, KEPT_KEY } from '../src/ui/treat/keep.ts';
import { parseCss } from './css-parse.ts';
import { slideMs, PAGE_AWAY } from '../src/ui/surface/page-push.ts';

const mem = (init?: string) => { const m = new Map<string, string>(); if (init != null) m.set(KEPT_KEY, init); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };

test('the Treat sheet stands on the one set of stops every sheet uses (surface/sheet-stops.ts): Half as tall as its words up to the cap under Full, the upright tablet at 45 % and 62 %', () => {
  assert.deepEqual([TABLET_HALF, TABLET_FULL], [0.45, 0.62]);
  const s = sheetStops({ H: 874, R: 700, tablet: false, fit: { kind: 'words', h: 300 } });
  assert.ok(s.peek < s.half && s.half <= s.full, 'peek under half under full');
  assert.ok(s.half <= halfCap(s.half, s.full));
});

test('the sheet is as tall as its words: no rule gives it a set share of the screen, and words under Half are one stop', () => {
  // (21 Dec: the old sheets' `height: 55%` outlived them and left a blank band under the orders on an iPhone)
  const rules = readdirSync('src/ui/styles').filter((n) => n.endsWith('.css')).flatMap((n) => parseCss(n, readFileSync(`src/ui/styles/${n}`, 'utf8')));
  const sized = rules.filter((r) => /\.treat-card(?![\w-])[^ >+~]*(,|$)/.test(r.sel) && r.decls.some((d) => d.prop === 'height'));
  assert.deepEqual(sized.map((r) => `${r.file}: ${r.sel}`), []);
  const s = sheetStops({ H: 874, R: 677, tablet: false, fit: { kind: 'words', h: Infinity } });
  assert.equal(wordsFit(s, 306), true);
  assert.equal(wordsFit(s, s.half), false, 'words that fill Half can still be pulled to Full');
  assert.equal(wordsFit(s, 0), false, 'not measured yet');
  assert.equal(releaseTo({ from: 'half', dy: 400, speed: 1, avg: 1, h0: 306, peek: s.peek, closable: true }), 'close');
});

test('the card-height glide: the plate scales from the old height, a card on its foot rides its words, parts below the change ride and parts opening are cut', () => {
  const up = glideFrames(300, 400, false), foot = glideFrames(300, 400, true);
  assert.equal(up.origin, '50% 0');
  assert.equal(up.words, null);
  assert.deepEqual(up.plate, [{ transform: 'scaleY(0.7500)' }, { transform: 'none' }]);
  assert.equal(foot.origin, '50% 100%');
  assert.deepEqual(foot.words, [{ transform: 'translateY(100.0px)' }, { transform: 'none' }]);
  assert.deepEqual(rideFrames(300, 400), [{ transform: 'translateY(-100.0px)' }, { transform: 'none' }]);
  assert.deepEqual(cutFrames(300, 400), [{ clipPath: 'inset(-6px -6px 94.0px -6px)' }, { clipPath: 'inset(-6px)' }]);
});

test('Changes is remembered: it starts closed, stays open after a visit, a damaged value starts closed, Advanced physiology is the other way round', () => {
  const s = mem();
  assert.equal(startsOpen('changes', readOpen(s)), false, 'starts closed');
  const set = readOpen(s);
  toggled('changes', true, set); writeOpen(set, s);
  assert.equal(s.getItem(KEPT_KEY), '["changes"]');
  assert.equal(startsOpen('changes', readOpen(s)), true, 'open again the next time');
  toggled('changes', false, set); writeOpen(set, s);
  assert.equal(startsOpen('changes', readOpen(s)), false);
  for (const bad of ['not json', '{"a":1}', '[1,2]', 'null']) assert.equal(startsOpen('changes', readOpen(mem(bad))), false, `damaged: ${bad}`);
  assert.equal(startsOpen('adv-x', new Set()), true, 'the Advanced sections start open');
  assert.equal(startsOpen('adv-x', new Set(['adv-x'])), false, 'and the saved set holds the ones shut');
  assert.equal(startsOpen('changes', readOpen(null)), false, 'no storage: closed, no throw');
});

test('the Changes page slides for as long as the distance asks, the rest of the sheet stands back', () => {
  assert.equal(slideMs(390, 390), 240);
  assert.equal(slideMs(0, 390), 120);
  assert.equal(slideMs(-195, 390), 180);
  assert.equal(PAGE_AWAY, 0.3);
});

test('the sheet\'s markup holds, class for class, glued to the base stylesheets and the one clock', () => {
  // (the head and the tab strip are the one panel head's, surface/PanelHead.tsx and Tabs.tsx: their classes are the card's still)
  const card = readFileSync('src/ui/treat/TreatCard.tsx', 'utf8');
  assert.match(card, /<PanelHead className="tc-head"/, 'Treat\'s head is the one panel head');
  assert.match(card, /variant: 'text', className: 'treat-tabs'/, 'its tabs are the one strip, text variant');
  const src = [card, readFileSync('src/ui/surface/PanelHead.tsx', 'utf8'), readFileSync('src/ui/surface/Tabs.tsx', 'utf8')].join('\n');
  const baseCss = readdirSync('src/ui/styles').filter((n) => n.endsWith('.css')).map((n) => readFileSync(`src/ui/styles/${n}`, 'utf8')).join('\n');
  assert.ok(baseCss.length > 1000, 'the base stylesheets are there');
  for (const c of ['treat-card', 'tr-card', 'has-plate', 'sheet-plate', 'tr-in', 'tc-head', 'card-head', 'card-title', 'card-meta', 'card-close', 'instr-tabs', 'treat-tabs', 'instr-tab', 'tt-l', 'tt-n',
    'tc-body', 'treat-pane', 'order-chips', 'order-chip', 'oc-t', 'oc-dot', 'order-grid', 'order-btn', 'fluid-btn', 'ob-t', 'ob-on', 'section', 'chart-sec', 'tc-page', 'tcp-head', 'tcp-back', 'tcp-title', 'tcp-body', 'tcp-row', 'tp-off', 'tp-gone']) {
    assert.ok(src.includes(c), `Treat's card (or its panel head) uses .${c}`);
    if (!['has-plate', 'tr-in', 'oc-t', 'oc-dot', 'ob-t', 'ob-on', 'tt-l', 'tt-n', 'tp-off', 'tp-gone', 'fluid-btn'].includes(c)) assert.ok(baseCss.includes(`.${c}`) || readFileSync('src/ui/treat/treat.css', 'utf8').includes(`.${c}`), `.${c} is styled`);
  }
  for (const t of ['glideHeight', 'startSegGlideOn', 'pushPage', 'remember', 'stopsFor']) assert.ok(card.includes(t), `TreatCard.tsx: ${t}`);
  assert.ok(!/requestAnimationFrame/.test(src), 'one clock');
});

