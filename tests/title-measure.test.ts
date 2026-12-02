// A title keeps the room it was laid out for, and its measure follows the card's text width as the body does (owner, 2 Dec 2026: with Fraunces "wasted space in the teaching card title": a 4-line title
// left a third of the card empty). Root cause: the display face is 5 to 9% wider than the one every title size and card width was tuned on, so long titles took a line more and the title planner
// (title-breaks.ts) then held them narrower to break well. The face is drawn at its `size-adjust` (DISPLAY_SIZE_ADJUST, fonts.css), and this test pins the general rule on all 555 slide titles at the Mac,
// iPad and iPhone card widths, measured in the face's own advance widths (tests/fixtures/display-widths.json, from scripts/display-widths.py): no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, type Viewport } from '../src/ui/layout/device.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/rules2d.ts';
import { planTitle, wrapAt, tokensOf, MAX_LOSS } from '../src/ui/cards/title-breaks.ts';
import { DISPLAY_FAMILY, DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';

const read = (f: string) => readFileSync(f, 'utf8');
const WIDTHS = JSON.parse(read('tests/fixtures/display-widths.json')) as { face: string; opsz: Record<string, Record<string, number>> };
const TITLE_LS = -0.015;   // (.pz-h letter-spacing, em)

const latinFile = (): string => {
  const css = read('public/fonts/fonts.css');
  for (const b of [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!)) if (b.includes(`font-family: '${DISPLAY_FAMILY}'`) && /unicode-range:\s*U\+0000-00FF/.test(b)) return b.match(/url\(([\w.-]+\.woff2)\)/)![1]!;
  throw new Error('no Latin face');
};

test('the width fixture was made from the app\'s display face, and fonts.css draws every face of it at the one size-adjust', () => {
  const hash = createHash('sha256').update(DISPLAY_FAMILY).update(readFileSync(`public/fonts/${latinFile()}`)).update(String(DISPLAY_SIZE_ADJUST)).digest('hex').slice(0, 16);
  assert.equal(WIDTHS.face, hash, 'tests/fixtures/display-widths.json is for another face: python3 scripts/display-widths.py');
  const css = read('public/fonts/fonts.css');
  const blocks = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]!).filter((b) => b.includes(`font-family: '${DISPLAY_FAMILY}'`));
  assert.ok(blocks.length >= 3);
  for (const b of blocks) assert.match(b, new RegExp(`size-adjust:\\s*${Math.round(DISPLAY_SIZE_ADJUST * 100)}%`), 'every display @font-face carries the size-adjust');
});

const SCREENS: Record<string, Viewport> = {
  mac: { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  'ipad-portrait': { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iphone-portrait': { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } },
};
/** The share of slide titles that set in at least `from` lines, and the share a plan holds under `narrow` of the card's text width, at one screen. */
async function shares(screen: keyof typeof SCREENS, from: number, narrow: number) {
  const vp = SCREENS[screen]!;
  const t = typeFor(vp.w, vp.h), pad = cardPad(vp.w, vp.h);
  const inner = widthOf(vp, false, 0) - 2 * pad.x - 2;
  const tbl = WIDTHS.opsz[String(t.slideTitle < 30 ? 24 : t.slideTitle < 43 ? 36 : 50)]!;
  const measure = (s: string): number => { let w = 0; for (const c of s) w += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST + TITLE_LS) * t.slideTitle; return w; };
  const titles: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) titles.push(s.title);
  let long = 0, held = 0, planned = 0;
  for (const ti of titles) {
    if (wrapAt(tokensOf(ti), measure, inner).length >= from) long++;
    const p = planTitle(ti, measure, inner);
    if (p) { planned++; if (p.width < narrow * inner) held++; }
  }
  return { n: titles.length, long: long / titles.length, held: held / Math.max(1, planned) };
}

test('long titles are as rare as they were: no more than the share that set in that many lines before the face changed', async () => {
  // (the shares are those of the Source Serif 4 titles: 5+ lines 12.4 % on a Mac, 3+ lines 4.9 % on an upright iPad, 4+ lines 1.4 % on an iPhone; each with a little room)
  assert.ok((await shares('mac', 5, 0.7)).long <= 0.145, 'Mac: too many titles of 5 or more lines');
  assert.ok((await shares('ipad-portrait', 3, 0.7)).long <= 0.055, 'iPad: too many titles of 3 or more lines');
  assert.ok((await shares('iphone-portrait', 4, 0.7)).long <= 0.02, 'iPhone: too many titles of 4 or more lines');
});

test('a held title keeps most of the card\'s text width: few plans give up more than a third of it', async () => {
  for (const s of Object.keys(SCREENS)) assert.ok((await shares(s, 99, 0.67)).held <= 0.06, `${s}: too many titles held under two thirds of the card's width`);
  assert.ok(MAX_LOSS <= 0.2, 'the planner may give up at most a fifth of the card\'s width for better breaks');
});

test('no stylesheet gives a slide title a width of its own: the planner holds it, within the card\'s text width, as the body\'s lines fill it', () => {
  const css = ['src/ui/styles/app-04-presenter.css', 'src/ui/styles/app-05-presenter-cards.css', 'src/ui/styles/app-11-deck-visuals.css', 'src/ui/deck-ui.css'].map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => /\.pz-h\b/.test(m[1]!));
  assert.ok(rules.length > 0);
  for (const m of rules) assert.doesNotMatch(m[2]!, /max-width|(?:^|[;\s])width\s*:/, `${m[1]!.trim()} sets a width`);
  // (the opening card's deck title keeps its one measure, 20ch, the same in every font: the title's own ch)
  const dt = css.match(/\.pz-panel \.pz-dtitle\s*\{[^}]*max-width:\s*([^;]+);/);
  assert.equal(dt?.[1], '20ch');
});
