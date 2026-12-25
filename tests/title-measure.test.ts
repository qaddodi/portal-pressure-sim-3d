// A title keeps the room it was laid out for, and its width IS the card's text width, as the body's is (owner, 2 Dec 2026: "wasted space in the teaching card title", then "long titles: yes").
// Two root causes. (1) The display face is 5 to 9% wider than the one every title size and card width was tuned on, so long titles took a line more: the face is drawn at its `size-adjust`
// (DISPLAY_SIZE_ADJUST, fonts.css). (2) A title planner held every long title to the narrowest width whose breaks scored best (a 4-line title at 66% of the card): it is gone, and nothing gives a title a
// width of its own. This test pins both on all 555 slide titles at the Mac, iPad and iPhone card widths, measured in the face's own advance widths (tests/fixtures/display-widths.json): no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, type Viewport } from '../src/ui/layout/device.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { DISPLAY_FAMILY, DISPLAY_GREEK_ADJUST, DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';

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
  // (the lowercase Greek Inter lends the display face has its own, DISPLAY_GREEK_ADJUST: its x-height on the serif's, tests/font-coverage.test.ts)
  for (const b of blocks) {
    const lowerGreek = b.includes('url(inter-greek-ext.woff2)') || (b.includes('url(inter-greek.woff2)') && /unicode-range:\s*U\+0370/.test(b)), adj = lowerGreek ? DISPLAY_GREEK_ADJUST : DISPLAY_SIZE_ADJUST;
    assert.match(b, new RegExp(`size-adjust:\\s*${Math.round(adj * 100)}%`), 'every display @font-face carries its size-adjust');
  }
});

const SCREENS: Record<string, Viewport> = {
  mac: { w: 1280, h: 800, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
  'ipad-portrait': { w: 820, h: 1180, safe: { top: 24, right: 0, bottom: 20, left: 0 } },
  'iphone-portrait': { w: 393, h: 852, safe: { top: 59, right: 0, bottom: 34, left: 0 } },
};
/** The runs of a title a browser may break after: a word, or the part of a hyphenated or dashed word up to its dash. */
const runs = (text: string): { s: string; sp: boolean }[] => text.trim().split(/ +/).filter(Boolean).flatMap((w, i) => (w.match(/[^\-–—]+[\-–—]*|[\-–—]+/g) ?? [w]).map((p, j) => ({ s: p, sp: i > 0 && j === 0 })));
/** The lines a browser's greedy wrap sets at `avail` px: the title's width is the card's text width, with nothing held narrower. */
function linesAt(text: string, measure: (s: string) => number, avail: number): number {
  let n = 1, line = '';
  for (const r of runs(text)) {
    const next = line + (r.sp && line ? ' ' : '') + r.s;
    if (line && measure(next) > avail) { n++; line = r.s; } else line = next;
  }
  return n;
}
/** The share of slide titles that set in at least `from` lines at one screen's card width. */
async function share(screen: keyof typeof SCREENS, from: number) {
  const vp = SCREENS[screen]!;
  const t = typeFor(vp.w, vp.h), pad = cardPad(vp.w, vp.h);
  const inner = widthOf(vp, false, 0) - 2 * pad.x - 2;
  const tbl = WIDTHS.opsz[String(t.slideTitle < 30 ? 24 : t.slideTitle < 43 ? 36 : 50)]!;
  const measure = (s: string): number => { let w = 0; for (const c of s) w += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST + TITLE_LS) * t.slideTitle; return w; };
  const titles: string[] = [];
  for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) titles.push(s.title);
  return titles.filter((ti) => linesAt(ti, measure, inner) >= from).length / titles.length;
}

test('long titles are as rare as they were: no more than the share that set in that many lines before the face changed', async () => {
  // (the shares are those of the Source Serif 4 titles: 5+ lines 12.4 % on a Mac, 3+ lines 4.9 % on an upright iPad, 4+ lines 1.4 % on an iPhone; each with a little room)
  assert.ok((await share('mac', 5)) <= 0.145, 'Mac: too many titles of 5 or more lines');
  assert.ok((await share('ipad-portrait', 3)) <= 0.055, 'iPad: too many titles of 3 or more lines');
  assert.ok((await share('iphone-portrait', 4)) <= 0.02, 'iPhone: too many titles of 4 or more lines');
});

const css = (): string => ['src/ui/styles/app-04-presenter.css', 'src/ui/styles/app-05-presenter-cards.css', 'src/ui/styles/app-11-deck-visuals.css', 'src/ui/deck-ui.css'].map(read).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');

test('a slide title\'s width is the card\'s text width: no stylesheet gives it a width, a max-width or a balanced (narrowed) wrap', () => {
  const rules = [...css().matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) => /(^|[\s,>])\.pz-h\b/.test(m[1]!) && !/\.pz-dtitle/.test(m[1]!));
  assert.ok(rules.length > 0);
  for (const m of rules) {
    assert.doesNotMatch(m[2]!, /max-width|min-width|(?:^|[;\s])width\s*:/, `${m[1]!.trim()} sets a width`);
    assert.doesNotMatch(m[2]!, /text-wrap:\s*(balance|pretty|stable)/, `${m[1]!.trim()} re-breaks the title (balance or pretty evens the rag and narrows its lines; only wrap fills the card)`);
    if (m[1]!.trim() === '.pz-h') assert.match(m[2]!, /text-wrap:\s*wrap/, 'the base title rule sets text-wrap: wrap');
  }
});

test('nothing holds a title narrower in script: the title planner and its max-width are gone', () => {
  assert.ok(!existsSync('src/ui/cards/title-balance.ts'), 'title-balance.ts (the DOM half of the planner) is back');
  const planner = read('src/ui/cards/title-breaks.ts').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  assert.doesNotMatch(planner, /planTitle|MAX_LOSS|WASTE|max-width/, 'title-breaks.ts holds only the no-width break rule');
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  for (const f of walk('src/ui')) {
    const code = read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    if (/\.pz-h\b|pz-h['"]|TITLE_SELECTOR/.test(code)) assert.doesNotMatch(code, /style\.(maxWidth|width)\s*=|setProperty\('(max-)?width'/, `${f} sets a width on a title`);
  }
});

/** The widest line of a greedy wrap at `avail` px. */
function widest(text: string, measure: (s: string) => number, avail: number): number {
  let best = 0, line = '';
  for (const r of runs(text)) {
    const next = line + (r.sp && line ? ' ' : '') + r.s;
    if (line && measure(next) > avail) { best = Math.max(best, measure(line)); line = r.s; } else line = next;
  }
  return Math.max(best, measure(line));
}
test('the 3 Dec capture\'s title (Gastric varices ... but harder), drawn at the 48 px it had there, sets in no more lines than greedy wrapping needs (4) with its widest line at 80 %+ of the card width (a pretty-evened wrap stood at 76 %)', () => {
  const vp: Viewport = { w: 1654, h: 1033, safe: { top: 0, right: 0, bottom: 0, left: 0 } };   // (the capture's Mac window)
  const t = typeFor(vp.w, vp.h), pad = cardPad(vp.w, vp.h);
  const inner = widthOf(vp, false, 0) - 2 * pad.x - 2;
  const tbl = WIDTHS.opsz[String(t.slideTitle < 30 ? 24 : t.slideTitle < 43 ? 36 : 50)]!;
  const measure = (s: string): number => { let w = 0; for (const c of s) w += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST + TITLE_LS) * 48; return w; };
  const demo = 'Gastric varices bleed less often than esophageal ones, but harder';
  assert.ok(linesAt(demo, measure, inner) <= 4);
  assert.ok(widest(demo, measure, inner) / inner >= 0.8, 'the widest line fills the card');
});
