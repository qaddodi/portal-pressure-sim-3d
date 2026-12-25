// A title a little over one line is set smaller to fit ONE line, on a narrow line (Mohammad's pick B, 12 Dec 2026, "text smaller to fit one line in those situations"; mock title-fit-12dec).
// The size is measured in the card (CardFrame fitTitles -> nearOneLine) from the title's own unbroken width, and decided by title-breaks.ts oneLineSize. Judged here three ways, no browser:
// the rule on every title of every talk from the display face's advance widths, the card's pass run on a stand-in title that wraps like a browser's, and every screen's choice of narrow or not.
import test from 'node:test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadBuiltin } from '../src/decks/registry.ts';
import { ALL_TALKS } from './core-walk.ts';
import { typeFor, titleSecondPx, titleRatioFor, type Viewport } from '../src/ui/layout/device.ts';
import { widthOf } from '../src/ui/layout/plan.ts';
import { cardPad } from '../src/ui/layout/card-rules.ts';
import { DISPLAY_SIZE_ADJUST } from '../src/ui/type-faces.ts';
import { oneLineSize, NEAR_ONE_LINE, MIN_SHRINK, titleEms, glueFits } from '../src/ui/cards/title-breaks.ts';

const WIDTHS = JSON.parse(readFileSync('tests/fixtures/display-widths.json', 'utf8')) as { opsz: Record<string, Record<string, number>> };
const measureAt = (px: number) => { const tbl = WIDTHS.opsz[String(px < 30 ? 24 : px < 43 ? 36 : 50)]!; return (s: string): number => { let a = 0; for (const c of s) a += ((tbl[c] ?? 0.5) * DISPLAY_SIZE_ADJUST - 0.015) * px; return a; }; };
const MACS: [string, number, number][] = [['mac', 1440, 900], ['mac short', 1440, 780], ['mac xl', 1913, 1188], ['mac 1728', 1728, 1117], ['ipad landscape', 1180, 820]];
const titlesOf = async (): Promise<string[]> => { const o: string[] = []; for (const id of ALL_TALKS) for (const s of (await loadBuiltin(id))?.slides ?? []) if (s.title) o.push(s.title); return o; };

test('oneLineSize: a title up to 1.3 lines wide fits one line a hair under exact; wider, narrower or under the floor, it is left alone', () => {
  const at = (k: number) => (px: number) => k * px;   // (a face drawn the same width at every size)
  const px = oneLineSize(at(612 / 65.9), 562, 65.9, 38.4)!;
  assert.ok(px < 65.9 && px > 58 && at(612 / 65.9)(px) <= 562, `${px}: smaller than full, and its width fits the line`);
  assert.equal(oneLineSize(at(500 / 65.9), 562, 65.9, 38.4), null, 'already one line');
  assert.equal(oneLineSize(at(562 * (NEAR_ONE_LINE + 0.01) / 65.9), 562, 65.9, 38.4), null, 'over 1.3 lines: stays at two');
  assert.equal(oneLineSize(at(562 * 1.3 / 65.9), 562, 65.9, 60), null, 'never under the second size');
  assert.equal(oneLineSize(at(612 / 65.9), 0, 65.9, 38.4), null);
  // (a face drawn 8 % wider at its smallest: the size is found by measuring again, not by the first ratio)
  const wide = (px: number) => (612 / 65.9) * px * (1 + 0.08 * (1 - px / 65.9) / 0.25);
  const p2 = oneLineSize(wide, 562, 65.9, 38.4)!;
  assert.ok(p2 < px && wide(p2) <= 562, `${p2} fits although the letters widen as the size falls`);
});

test('on every title of every talk at the Mac sizes: those up to 1.3 lines wide take one line, never under 70 % of full or the second size, all others are untouched', async () => {
  const titles = await titlesOf();
  for (const [name, w, h] of MACS) {
    const vp: Viewport = { w, h, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
    assert.ok(!glueFits(titleEms(vp)), `${name} is a narrow line`);
    const t = typeFor(w, h), full = t.slideTitle, inner = widthOf(vp, false, 0) - 2 * cardPad(w, h).x - 2, second = titleSecondPx(t.body, titleRatioFor(w, h));
    let shrunk = 0, over = 0, lowest = 1;
    for (const title of titles) {
      const widthAt = (px: number) => measureAt(px)(title), natural = widthAt(full), px = oneLineSize(widthAt, inner, full, second);
      if (natural <= inner) { assert.equal(px, null, `${name}: "${title}" is one line already`); continue; }
      if (natural / inner > NEAR_ONE_LINE) { assert.equal(px, null, `${name}: "${title}" stays`); over++; continue; }
      if (px === null) continue;   // (the face widens so much at the smaller size that the floor stops it: it stays at two lines)
      shrunk++; lowest = Math.min(lowest, px / full);
      assert.ok(widthAt(px) <= inner, `${name}: "${title}" at ${px} px fits ${inner.toFixed(0)}`);
      assert.ok(px >= second && px / full >= MIN_SHRINK && px < full, `${name}: "${title}" ${px} px of ${full}`);
    }
    assert.ok(shrunk > 40 && shrunk < 100, `${name}: ${shrunk} titles take one line (of ${titles.length}), ${over} stay at two or more`);
    assert.ok(lowest >= 0.7);
  }
});

// A stand-in title that wraps like a browser: the unbroken width is k x the size (a little wider at smaller sizes, as the face is), one line per line width of it unless it may not wrap.
class Style {
  private m = new Map<string, string>(); display = ''; whiteSpace = '';
  get cssText(): string { return JSON.stringify({ m: [...this.m], d: this.display, w: this.whiteSpace }); }
  set cssText(v: string) { const o = JSON.parse(v) as { m: [string, string][]; d: string; w: string }; this.m = new Map(o.m); this.display = o.d; this.whiteSpace = o.w; }
  setProperty(k: string, v: string): void { this.m.set(k, v); }
  removeProperty(k: string): void { this.m.delete(k); }
  get fit(): number { return parseFloat(this.m.get('--pz-tfit') ?? ''); }
}
const FULL = 65.9, AVAIL = 562;
function stand(lines: number) {
  const style = new Style(), dataset: Record<string, string> = {};
  const size = (): number => (Number.isFinite(style.fit) ? style.fit : FULL);
  const nat = (): number => (lines * AVAIL / FULL) * size() * (1 + 0.1 * (1 - size() / FULL));
  // (unbroken while the card's measuring mark is on it: the sheet's [data-measure] rule, app-05-presenter-cards.css)
  const unbroken = (): boolean => dataset.measure === '1';
  const rows = (): number => (unbroken() ? 1 : Math.max(1, Math.ceil(nat() / AVAIL - 1e-9)));
  return { style, dataset, classList: { contains: () => false, add: () => undefined, remove: () => undefined }, rows,
    getBoundingClientRect: () => ({ width: unbroken() ? nat() : AVAIL, height: rows() * size() * 1.06 + size() * 0.3 + 2 }) };
}
test('the card\'s pass: a title a little over one line takes one line and the style is put back; a longer one keeps two lines; a phone is left alone', { timeout: 120_000 }, async () => {
  const g = globalThis as unknown as { getComputedStyle: (e: unknown) => unknown };
  const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  try {
  const { fitTitles } = await server.ssrLoadModule('/src/ui/cards/CardFrame.tsx') as { fitTitles: (root: unknown, ratio: number, narrow?: boolean) => void };
  // (the pass asks whether the words are a teaching card's, for Settings › Text size: these are not)
  const body = { closest: () => null, hasAttribute: () => false };
  g.getComputedStyle = (e) => { if (e === body) return { fontSize: '27.45px' }; const t = e as ReturnType<typeof stand>, f = Number.isFinite(t.style.fit) ? t.style.fit : FULL; return { fontSize: `${f}px`, lineHeight: `${f * 1.06}px`, paddingBottom: `${f * 0.3 + 2}px` }; };
  const run = (lines: number, narrow: boolean) => { const t = stand(lines); fitTitles({ querySelector: () => body, querySelectorAll: () => [t] }, 1.4, narrow); return t; };
  const near = run(1.2, true);
  assert.equal(near.dataset.fit, '1');
  assert.ok(near.style.fit < FULL * 0.85 && near.style.fit >= FULL * MIN_SHRINK, `a 1.2 line title is set at ${near.style.fit} px`);
  assert.equal(near.rows(), 1, 'and stands in one line');
  assert.equal(near.dataset.measure, undefined, 'the measuring mark is taken off'); assert.equal(near.style.display, ''); assert.equal(near.style.whiteSpace, '');
  const two = run(1.6, true);
  assert.equal(two.dataset.fit, undefined, 'a 1.6 line title keeps its full size');
  assert.equal(two.rows(), 2);
  const phone = run(1.2, false);
  assert.equal(phone.dataset.fit, undefined, 'a line that is not narrow is not touched');
  const three = run(2.4, true);
  assert.equal(three.dataset.fit, '1', 'a title of three lines still takes the second size');
  assert.ok(Math.abs(three.style.fit - 27.45 * 1.4) < 0.01);
  } finally { await server.close(); }
});
