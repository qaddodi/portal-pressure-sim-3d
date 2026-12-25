// One blank measure for the page maker's versions and the model (src/ui/deck/notes-blank.ts, layout round 4, 15 Dec 2026): the page maker's own score had counted columns short of
// their region, paper beside a plate's figure and the page's foot, never the air beside a figure or table set narrower than its column, so two versions the eye tells apart scored alike.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sheetBlank, type Metric } from '../src/ui/deck/notes-blank.ts';
import { sheetBox } from '../src/ui/deck/notes-pages.ts';
import { colOf, roomOf } from '../src/ui/deck/notes-wrap.ts';

interface Box { tagName: string; className: string; children: Box[]; attrs: Record<string, string>; h: number; w: number;
  getAttribute(n: string): string | null; style: { getPropertyValue(k: string): string } }
const PX = 96 / 25.4;
const box = (tag: string, cls: string, h: number, w: number, children: Box[] = [], attrs: Record<string, string> = {}): Box =>
  ({ tagName: tag, className: cls, children, attrs, h: h * PX, w: w * PX, getAttribute: (n) => attrs[n] ?? null, style: { getPropertyValue: () => '' } });
const px: Metric = (e, k) => { const b = e as unknown as Box; return k === 'clientWidth' ? b.w : b.h; };
const paper = sheetBox(), page = roomOf(paper), col = colOf(page.w);
/** A sheet of one region filling the page: the first column holds a figure `figW` mm wide and 80 mm tall and words to the foot; the second, words to the foot. */
const sheetWith = (figW: number, inner: string | null = null): HTMLElement => {
  const svg = box('svg', '', 80, figW, [], inner ? { 'data-wrap': inner, 'data-wrap-l': inner } : {});
  const c1 = box('div', 'col', page.h, col, [box('figure', 'fig', 80, col, [svg]), box('div', 'say', page.h - 80, col)]);
  const c2 = box('div', 'col', page.h, col, [box('div', 'say', page.h, col)]);
  return box('div', 'sheet', page.h, page.w, [box('div', 'cols', page.h, page.w, [c1, c2])]) as unknown as HTMLElement;
};

test('a figure set narrower than its column leaves blank the score counts, so a version with the figure at the column\'s width wins', () => {
  const narrow = sheetBlank(sheetWith(col * 0.6), paper, false, px), full = sheetBlank(sheetWith(col), paper, false, px);
  assert.ok(full.blank < 0.001, `full columns, figure at measure: ${full.blank}`);
  assert.ok(Math.abs(narrow.blank - (col * 0.4 * 80) / (page.w * page.h)) < 1e-3, `the side air by its area: ${narrow.blank}`);
});

test('the air inside a drawing\'s own box is the model\'s and the eye\'s, and left out of the page maker\'s choice (inner false)', () => {
  const s = sheetWith(col, '0.5,0.5,1,1');
  assert.ok(sheetBlank(s, paper, false, px).blank > 0.01);
  assert.ok(sheetBlank(s, paper, false, px, false).blank < 0.001);
});

test('columns short of their region and the page\'s foot count by their area; the notes\' last sheet ends where they do', () => {
  const c1 = box('div', 'col', 200, col, [box('div', 'say', 200, col)]), c2 = box('div', 'col', 200, col, [box('div', 'say', 150, col)]);
  const sh = box('div', 'sheet', page.h, page.w, [box('div', 'cols', 200, page.w, [c1, c2])]) as unknown as HTMLElement;
  const b = sheetBlank(sh, paper, false, px);
  assert.ok(Math.abs(b.blank - (50 * col + (page.h - 200) * page.w) / (page.w * page.h)) < 1e-3, String(b.blank));
  assert.deepEqual(b.feet.map((f) => Math.round(f.mm)), [0, 50]);
  const end = sheetBlank(sh, paper, true, px);
  assert.ok(Math.abs(end.blank - (50 * col) / (page.w * 200)) < 1e-3, String(end.blank));
});

test('a talk the first laying leaves a page over the blank limit is laid again: Resuscitating a variceal bleed stands with no page over, and a key line breaks at a column foot as the app breaks it (Bleed in 72 hours)', async () => {
  const { layTalk } = await import('./notes-model-dom.ts');
  const { pagesOver } = await import('./notes-journal-rules.ts');
  const t = await layTalk('variceal-bleed', 'letter');
  assert.deepEqual(pagesOver(t), []);
  const other = await layTalk('bleed-72h', 'letter');
  const broken = other.sheets.some((s) => allClasses(s as never).some((c) => c.includes('line-say') && c.includes('cont')));
  assert.ok(broken, 'a key line goes on at the head of the next column');
});
const allClasses = (e: { className: string; children: unknown[] }): string[] => [e.className, ...e.children.flatMap((k) => allClasses(k as never))];
