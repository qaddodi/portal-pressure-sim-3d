// A teaching card's title sets in at most two lines, on every talk and every screen (owner, 3 Dec 2026: "titles at most 2 lines", "minimum font size"), at one of two sizes (owner, 3 Dec 2026,
// card "One second size, reword the rest"): the size the card gives it, or, when that runs past two lines, ONE second size, his floor (the body text x FLOORS.titleRatio; fitTitles in
// ui/cards/CardFrame.tsx), never a step in between. This test judges the same thing in node, from the display face's advance widths (tests/fixtures/display-widths.json) at each screen's card
// text width: a title that still needs three lines AT the second size is a title to word shorter. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, FLOORS, titleRatioFor, titleSecondPx, type Viewport } from '../src/ui/layout/device.ts';
import { readFileSync as read } from 'node:fs';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';

const WIDTHS = JSON.parse(readFileSync('tests/fixtures/display-widths.json', 'utf8')) as { opsz: Record<string, Record<string, number>> };
const SCREENS: [string, number, number, number, number][] = [
  ['mac', 1440, 900, 0, 0], ['mac-short', 1440, 780, 0, 0], ['mac-xl', 1913, 1188, 0, 0], ['ipad-landscape', 1180, 820, 24, 20], ['ipad-portrait', 820, 1180, 24, 20],
  ['iphone', 402, 874, 59, 34], ['iphone-max', 440, 956, 59, 34], ['iphone-landscape', 874, 402, 0, 0], ['iphone-max-landscape', 956, 440, 0, 0],
];
const runs = (t: string) => t.trim().split(/ +/).filter(Boolean).flatMap((w, i) => (w.match(/[^\-–—]+[\-–—]*|[\-–—]+/g) ?? [w]).map((p, j) => ({ s: p, sp: i > 0 && j === 0 })));

test('the second size is the owner\'s title floor for the screen, and there is no stepped shrink', () => {
  assert.equal(titleRatioFor(1440, 900), FLOORS.titleRatio.floating);
  assert.equal(titleRatioFor(402, 874), FLOORS.titleRatio.stacked);
  assert.equal(titleRatioFor(874, 402), FLOORS.titleRatio.sideways);
  assert.equal(titleSecondPx(20, 1.4), 28);
  assert.ok(Math.min(...Object.values(FLOORS.titleRatio)) >= 1.33, 'never under his floor');
  const cf = read('src/ui/cards/CardFrame.tsx', 'utf8');
  const fit = cf.slice(cf.indexOf('export function fitTitles'), cf.indexOf('/** Which edge of a card'));
  assert.doesNotMatch(fit, /for \(|while \(|0\.97/, 'one second size, set once: no loop of steps');
});

test('every title of the 40 talks sets in two lines or fewer at the second size on every screen', async () => {
  const titles: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) titles.push(`${id}\u0000${s.title}`);
  assert.ok(titles.length > 500);
  const over: string[] = [];
  for (const [name, w, h, top, bottom] of SCREENS) {
    const vp: Viewport = { w, h, safe: { top, right: 0, bottom, left: 0 } };
    const t = typeFor(w, h), pad = cardPad(w, h);
    const inner = widthOf(vp, false, 0) - 2 * pad.x - 2;
    const floor = Math.min(t.slideTitle, titleSecondPx(t.body, titleRatioFor(w, h)));
    const tbl = WIDTHS.opsz[String(floor < 30 ? 24 : floor < 43 ? 36 : 50)]!;
    const measure = (s: string): number => { let a = 0; for (const c of s) a += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST - 0.015) * floor; return a; };
    for (const key of titles) {
      const [id, title] = key.split('\u0000') as [string, string];
      let n = 1, line = '';
      for (const r of runs(title)) { const next = line + (r.sp && line ? ' ' : '') + r.s; if (line && measure(next) > inner) { n++; line = r.s; } else line = next; }
      if (n > 2) over.push(`${name} ${id}: ${n} lines: ${title}`);
    }
  }
  assert.deepEqual(over, [], `${over.length} titles still set in 3 or more lines at the second size:\n${over.slice(0, 12).join('\n')}`);
});
