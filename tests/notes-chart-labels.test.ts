// A printed chart's labels never collide (design lead, 14 Dec 2026, render review at 170e018e7): no two words of a printed chart overlap, and no gridline or rule is drawn through a word.
// Read off the picture's own markup: every text's box from its place, anchor, size and the measured width of its words, every straight line and every thin rule of the picture.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { measure } from '../src/ui/charts/measure.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

export interface Box { x0: number; y0: number; x1: number; y1: number; s: string; halo: boolean }
const num = (a: string, k: string): number => Number(new RegExp(`(?:^|\\s)${k}="([-\\d.]+)"`).exec(a)?.[1]);
const str = (a: string, k: string): string | undefined => new RegExp(`(?:^|\\s)${k}="([^"]*)"`).exec(a)?.[1];
const unesc = (s: string): string => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');

/** The boxes of a picture's words, a halo's twin (same words, same place, drawn with a stroke) counted once, a turned word (the unit up an axis) skipped. */
export function wordBoxes(svg: string): Box[] {
  const out: Box[] = [], seen = new Map<string, Box>();
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!, s = unesc(m[2]!), size = num(a, 'font-size'), x = num(a, 'x'), y = num(a, 'y');
    // (a word at no opacity is not on the page: a reading the card fades in when it is shown)
    if (/ (?:fill-)?opacity="0"/.test(` ${a}`)) continue;
    // (a word set in mathematical italics has no measure here: its glyphs are the equation's own)
    if (/[\u{1D400}-\u{1D7FF}]/u.test(s)) continue;
    if (!s.trim() || !Number.isFinite(x) || !Number.isFinite(y) || / transform="[^"]*rotate/.test(` ${a}`)) continue;
    const key = `${x}|${y}|${s}`;
    // (a word with a halo is two texts, the first drawn with a stroke in the ground's colour: the halo breaks any line behind the word, so a rule behind such a word does not strike it)
    if (seen.has(key)) { if (/ stroke="/.test(` ${a}`)) seen.get(key)!.halo = true; continue; }
    const w = measure(s, size, Number(str(a, 'font-weight') ?? 500)), an = str(a, 'text-anchor') ?? 'start', x0 = an === 'end' ? x - w : an === 'middle' ? x - w / 2 : x;
    const mid = str(a, 'dominant-baseline') === 'central' || str(a, 'dominant-baseline') === 'middle';
    // (the ink of a line of type: its cap height and its descender, not the em box: a line's box is 0.72 above its baseline and 0.2 below)
    const box: Box = { x0, x1: x0 + w, y0: mid ? y - 0.36 * size : y - 0.72 * size, y1: mid ? y + 0.36 * size : y + 0.2 * size, s, halo: / stroke="/.test(` ${a}`) };
    seen.set(key, box);
    out.push(box);
  }
  return out;
}
/** The straight rules of a picture: its lines, and its rects thin enough to be rules (a gridline drawn as a one-pixel box). */
export function ruleSegs(svg: string): { x0: number; y0: number; x1: number; y1: number }[] {
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  // (a thick line is a bar or a band, not a rule: a rule is a hairline)
  for (const m of svg.matchAll(/<line ([^>]*)\/>/g)) if (!(num(m[1]!, 'stroke-width') > 2.5)) out.push({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2') });
  for (const m of svg.matchAll(/<rect ([^>]*)\/>/g)) {
    const x = num(m[1]!, 'x'), y = num(m[1]!, 'y'), w = num(m[1]!, 'width'), h = num(m[1]!, 'height');
    if (w >= 8 && h <= 1.6) out.push({ x0: x, y0: y + h / 2, x1: x + w, y1: y + h / 2 });
    else if (h >= 8 && w <= 1.6) out.push({ x0: x + w / 2, y0: y, x1: x + w / 2, y1: y + h });
  }
  return out.filter((r) => [r.x0, r.y0, r.x1, r.y1].every(Number.isFinite));
}
const overlap = (a: Box, b: Box, pad = 0): boolean => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad;
/** Whether a straight rule goes through a word's box, its ends past the box's edge (a rule that ends at a word, as a leader, is not through it). */
export function crosses(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const horiz = Math.abs(r.y1 - r.y0) < 0.5, vert = Math.abs(r.x1 - r.x0) < 0.5;
  if (horiz) return r.y0 > b.y0 + 1 && r.y0 < b.y1 - 1 && Math.min(r.x0, r.x1) < b.x0 + 1 && Math.max(r.x0, r.x1) > b.x1 - 1;
  if (vert) return r.x0 > b.x0 + 1 && r.x0 < b.x1 - 1 && Math.min(r.y0, r.y1) < b.y0 + 1 && Math.max(r.y0, r.y1) > b.y1 - 1;
  return false;
}
/** The faults of one picture: pairs of words that overlap, words a rule runs through. */
export function labelFaults(svg: string): string[] {
  const boxes = wordBoxes(svg), rules = ruleSegs(svg), bad: string[] = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i]!, boxes[j]!, 0.5)) bad.push(`"${boxes[i]!.s}" overlaps "${boxes[j]!.s}"`);
  for (const b of boxes) if (!b.halo) for (const r of rules) if (crosses(r, b)) { bad.push(`a rule runs through "${b.s}"`); break; }
  return bad;
}

test('the checker finds an overlap and a struck word, and leaves a clear chart alone', () => {
  const t = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" font-size="12" font-weight="500" text-anchor="start" dominant-baseline="alphabetic" fill="#000">${s}</text>`;
  const svg = (inner: string) => `<svg viewBox="0 0 200 100">${inner}</svg>`;
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(60, 20, 'Varix')}`)), []);
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(30, 22, 'Varix')}`)).length, 1, 'two words on each other');
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="16" x2="200" y2="16" stroke="grey"/>`)).length, 1, 'a rule through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="30" x2="200" y2="30" stroke="grey"/>`)), [], 'a rule under it');
});

test('no printed chart of any talk has two words on each other, or a rule through a word', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) for (const svg of pics) {
      n++;
      const f = labelFaults(svg);
      if (f.length) bad.push(`${id}/${sid}: ${f.slice(0, 3).join('; ')}`);
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
});
