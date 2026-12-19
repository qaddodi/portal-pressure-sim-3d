// A teaching card's title uses the card's width (Mohammad, 12 Dec 2026, the Where does ascites start? card: "not using the space well (the titles I mean)"; 2 Dec: "wasted space in the teaching card title").
// Root cause: glueLastWord (4 Dec review T-05) moved a short last word to the next line together with the word before it on EVERY screen, whatever that cost the first line. A Mac's card holds
// 8.6 em of title per line, so "Where does ascites start?" set as "Where does" (57 % of the line) and "ascites start?" (63 %): the right half of the card empty. An iPhone's or an upright iPad's
// card holds 15 em or more, where the glued pair is a small part of the line and the glue keeps its job. The glue is now taken only where a line holds GLUE_MIN_EMS (title-breaks.ts).
// Judged in node from the display face's advance widths (tests/fixtures/display-widths.json) on every title of every talk at every screen; and the card is rendered, for real, to check what it prints.
import test from 'node:test';
import assert from 'node:assert/strict';
import React, { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, type Viewport } from '../src/ui/layout/device.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';
import { titleText, titleEms, glueFits, GLUE_MIN_EMS, glueLastWord, tieAbbreviations } from '../src/ui/cards/title-breaks.ts';

const WIDTHS = JSON.parse(readFileSync('tests/fixtures/display-widths.json', 'utf8')) as { opsz: Record<string, Record<string, number>> };
const NB = ' ';
const SCREENS: [string, number, number, number, number][] = [
  ['mac 1280', 1280, 800, 0, 0], ['mac short', 1440, 780, 0, 0], ['mac', 1440, 900, 0, 0], ['mac 1728', 1728, 1117, 0, 0], ['mac xl', 1913, 1188, 0, 0], ['mac 2560', 2560, 1440, 0, 0],
  ['ipad landscape', 1180, 820, 24, 20], ['ipad portrait', 820, 1180, 24, 20], ['ipad mini', 744, 1133, 24, 20],
  ['iphone', 402, 874, 59, 34], ['iphone max', 440, 956, 59, 34], ['iphone safari short', 440, 736, 59, 34], ['iphone landscape', 874, 402, 0, 0], ['iphone max landscape', 956, 440, 0, 0],
];
const vpOf = (w: number, h: number, top: number, bottom: number): Viewport => ({ w, h, safe: { top, right: 0, bottom, left: 0 } });
const measureAt = (px: number) => {
  const tbl = WIDTHS.opsz[String(px < 30 ? 24 : px < 43 ? 36 : 50)]!;
  return (s: string): number => { let a = 0; for (const c of s.replace(new RegExp(NB, 'g'), ' ')) a += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST - 0.015) * px; return a; };
};
/** A browser's greedy wrap: a no-break space does not break. Returns each line's share of the line. */
function wrap(text: string, px: number, inner: number): number[] {
  const m = measureAt(px), fills: number[] = [];
  let line = '';
  for (const word of text.split(' ')) { const next = line ? `${line} ${word}` : word; if (line && m(next) > inner) { fills.push(m(line) / inner); line = word; } else line = next; }
  fills.push(m(line) / inner);
  return fills;
}
const titlesOf = async (): Promise<string[]> => {
  const out: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) out.push(s.title);
  return out;
};

test('the line holds about 8.6 em on a Mac and 15 em or more on a phone or an upright iPad, nowhere near the glue threshold', () => {
  for (const [name, w, h, top, bottom] of SCREENS) {
    const ems = titleEms(vpOf(w, h, top, bottom));
    const mac = name.startsWith('mac') || name === 'ipad landscape';
    assert.ok(mac ? ems < 10 : ems > 14, `${name}: ${ems.toFixed(1)} em`);
    assert.equal(glueFits(ems), !mac, `${name}: glue ${mac ? 'off' : 'on'}`);
  }
  assert.ok(GLUE_MIN_EMS > 10 && GLUE_MIN_EMS < 14);
});

test('where the line is long the last word is glued as it was; where it is short only the abbreviations are tied', () => {
  assert.equal(titleText('Where does ascites start?', 15.2), glueLastWord(tieAbbreviations('Where does ascites start?')));
  assert.equal(titleText('Where does ascites start?', 15.2), `Where does ascites${NB}start?`);
  assert.equal(titleText('Where does ascites start?', 8.6), 'Where does ascites start?');
  assert.equal(titleText('Where does ascites start?'), `Where does ascites${NB}start?`, 'no screen given: the glue, as before');
});

test('Where does ascites start? fills the first line on a Mac and no title of any talk is held back by a glue that costs more than it saves', async () => {
  const titles = await titlesOf();
  assert.ok(titles.length > 500);
  for (const [name, w, h, top, bottom] of SCREENS) {
    const vp = vpOf(w, h, top, bottom), ems = titleEms(vp);
    if (glueFits(ems)) continue;
    const px = typeFor(w, h).slideTitle, inner = widthOf(vp, false, 0) - 2 * cardPad(w, h).x - 2;
    // the screenshot's card: the first line carries "ascites" and is nearly full; the old glue left it at about 57 %
    const now = wrap(titleText('Where does ascites start?', ems), px, inner), was = wrap(glueLastWord('Where does ascites start?'), px, inner);
    assert.ok(now[0]! >= 0.85, `${name}: line 1 is ${(now[0]! * 100) | 0} %`);
    if (name === 'mac xl') assert.ok(was[0]! < 0.6, 'the old glue left the first line under 60 %, so this test would have failed on it');
    // every title: greedy fill, nothing left behind that the first line had room for
    let short = 0, two = 0;
    for (const t of titles) {
      const fills = wrap(titleText(t, ems), px, inner), old = wrap(glueLastWord(tieAbbreviations(t)), px, inner);
      if (fills.length === 2) { two++; if (fills[0]! < 0.7) short++; }
      assert.ok(fills.length <= old.length, `${name}: "${t}" took a line more than before`);
    }
    assert.ok(short / two < 0.15, `${name}: ${short} of ${two} two-line titles start under 70 % (was about 28 %)`);
  }
});

test('where the glue stays, every title prints as before', async () => {
  for (const t of await titlesOf()) assert.equal(titleText(t, 15.2), glueLastWord(tieAbbreviations(t)));
});

test('the teaching card is rendered and prints the title the screen asks for, on a Mac and on an iPhone', { timeout: 120_000 }, async () => {
  const live = React.useSyncExternalStore;
  (React as { useSyncExternalStore: typeof live }).useSyncExternalStore = (sub, get) => live(sub, get, get);
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
    const { TeachingCard } = await server.ssrLoadModule('/src/ui/cards/TeachingCard.tsx');
    const { useUi } = await server.ssrLoadModule('/src/ui/ui-store.ts');
    const slide = { id: 'where-start', title: 'Where does ascites start?', line: 'Sinusoidal pressure drives plasma into the space of Disse.' };
    const h1 = (html: string): string => html.match(/<h[12] class="pz-h"[^>]*>([^<]*)</)?.[1] ?? '';
    for (const [w, h, top, bottom, glued] of [[1913, 1188, 0, 0, false], [1440, 900, 0, 0, false], [402, 874, 59, 34, true], [440, 956, 59, 34, true], [820, 1180, 24, 20, true]] as const) {
      useUi.setState({ vp: vpOf(w, h, top, bottom) });
      for (const panel of [false, true]) {
        const html = renderToString(createElement(TeachingCard, { slide, read: () => null, panel }));
        assert.equal(h1(html), glued ? `Where does ascites${NB}start?` : 'Where does ascites start?', `${w}x${h}${panel ? ' panel' : ''}`);
      }
    }
  } finally { await server.close(); }
});
