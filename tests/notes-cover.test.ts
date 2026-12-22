// A talk's printed notes (./?notes=<id>) is not the app, so it never paints the app's loading cover (14 Dec 2026, Mohammad: "it seems that it runs the loading splash screen for the app then does loading for
// the note; I want just loading for the note in a new tab"). index.html marks the page from its address before the first paint (html[data-page="notes"]) and the cover then IS the notes' loading sheet
// (the one deck/figures/run.ts draws): the same words, column and bar, no mark, no app name, no "Getting ready". The rule is general: the address decides the cover, so a page that is not the app says
// so from the first frame. This pins that the marking, the words and the widths stay the sheet's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script, createContext } from 'node:vm';
import { FIG_WORDS, GRID, NARROW, shareAt } from '../src/ui/deck/figures/run.ts';

const html = readFileSync('index.html', 'utf8');
const rules = [...html.matchAll(/^\s*(html\[data-page="notes"\][^{]*)\{([^}]*)\}/gm)].map((m) => ({ sel: m[1]!.trim(), body: m[2]!.trim() }));
const rule = (sel: string) => rules.find((r) => r.sel === sel)?.body ?? '';
const q = (s: string) => s.replace(/"/g, '\\"');

/** the page's own marking script, run against a stand-in address */
function mark(search: string): string | null {
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]!).find((c) => c.includes('data-page'))!;
  let at: string | null = null;
  new Script(code).runInContext(createContext({ location: { search }, document: { documentElement: { setAttribute: (k: string, v: string) => { if (k === 'data-page') at = v; } } } }));
  return at;
}

test('the address marks the page before the first paint: ?notes=<talk> is the notes page, nothing else is', () => {
  assert.equal(mark('?notes=ncph'), 'notes');
  assert.equal(mark('?notes=ncph&tab'), 'notes');
  assert.equal(mark('?deck=ncph&notes=ncph'), 'notes');
  assert.equal(mark(''), null);
  assert.equal(mark('?notes='), null, 'an empty ?notes= is the app (src/entry.ts reads it as no talk)');
  assert.equal(mark('?audit'), null);
});

const COVER = 'html[data-page="notes"] #boot', wears = (sel: string, css: string, what: string): void => {
  assert.ok(rule(`${COVER}${sel}`).includes(css), `${what}: "${sel}" does not carry the sheet's "${css}"`);
};

test('on the notes page the cover is the notes\' own loading sheet: its words are the sheet\'s, never the app\'s', () => {
  wears(' .boot-name::after', `content: "${q(FIG_WORDS.eyebrow)}"`, 'the line under the talk\'s name');
  wears(' .boot-in::after', `content: "${q(FIG_WORDS.opening.replace('…', ''))}\\2026"`, 'the line under the bar, as the sheet opens');
  assert.match(rule('html[data-page="notes"] #boot .boot-mark, html[data-page="notes"] #boot .boot-row, html[data-page="notes"] #boot-late'), /display: none/, 'no app mark, no "Getting ready", no late hint');
  assert.match(rule('html[data-page="notes"] #boot .boot-bar u'), /display: none/, 'the app cover\'s creep is not run');
});

test('the cover\'s page, column and bar are the sheet\'s: every part stands where the sheet puts it, so the sheet takes over without a jump', () => {
  wears('', GRID.box, 'the box');
  wears(' .boot-in', GRID.col, 'the grid');
  wears(' .boot-in::before', GRID.page, 'the white page');
  wears(' .boot-name::before', GRID.title, 'the room for the talk\'s name');
  wears(' .boot-name::after', GRID.sub, 'the line under it');
  wears(' .boot-prog', GRID.stage, 'the bar');
  wears(' .boot-in::after', GRID.foot, 'the foot');
  const narrow = html.split('\n').find((l) => l.includes(`@container ${NARROW}`) && l.includes('data-page="notes"')) ?? '';
  assert.ok(narrow.includes(GRID.narrow) && narrow.includes(GRID.titleNarrow), 'and on a phone held upright');
  assert.match(rule('html[data-page="notes"] #boot .boot-bar'), /height: 4px/);
  assert.match(rule('html[data-page="notes"] #boot .boot-bar b'), new RegExp(`scaleX\\(${String(shareAt(0, 1) / 2).replace(/^0/, '').replace('.', '\\.')}\\)`), 'it stands where the sheet\'s bar starts');
  assert.match(rule('html[data-page="notes"] #boot.done'), /transition: none/, 'the cover hands off to the sheet without a fade that shows two bars at once');
  assert.match(rule('html[data-page="notes"] #boot.done .boot-in'), /transform: none/, 'the cover does not slide off the sheet while handing over');
  assert.match(rule('html[data-page="notes"] .nf-sheet'), /animation: none/, 'the sheet does not fade in under a cover of its own look');
});
