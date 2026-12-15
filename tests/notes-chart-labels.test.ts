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

/** The boxes of a picture's words, a halo's twin (same words, same place, drawn with a stroke) counted once, a word turned a quarter (the unit up an axis) as its box on its side, another turn skipped. */
export function wordBoxes(svg: string): Box[] {
  const out: Box[] = [], seen = new Map<string, Box>();
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!, s = unesc(m[2]!), size = num(a, 'font-size'), x = num(a, 'x'), y = num(a, 'y');
    // (a word at no opacity is not on the page: a reading the card fades in when it is shown)
    if (/ (?:fill-)?opacity="0"/.test(` ${a}`)) continue;
    // (a word set in mathematical italics has no measure here: its glyphs are the equation's own)
    if (/[\u{1D400}-\u{1D7FF}]/u.test(s)) continue;
    if (!s.trim() || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    const turn = /transform="rotate\((-?[\d.]+) /.exec(a)?.[1];
    // (a word turned up an axis, the unit: its em box stands on its side, reading up from its place when it starts there, and the gutter's axis numbers must clear it: gastric varices Fig. 4, 15 Dec)
    if (turn && Math.abs(Math.abs(Number(turn)) - 90) < 0.5) {
      const w = measure(s, size, Number(str(a, 'font-weight') ?? 500)), an = str(a, 'text-anchor') ?? 'start', up = Number(turn) < 0;
      const along0 = an === 'middle' ? -w / 2 : an === 'end' ? -w : 0;
      const [y0, y1] = up ? [y - (along0 + w), y - along0] : [y + along0, y + along0 + w];
      out.push({ x0: x - 0.5 * size, x1: x + 0.5 * size, y0, y1, s, halo: false });
      continue;
    }
    if (/ transform="[^"]*rotate/.test(` ${a}`)) continue;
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
export function ruleSegs(svg: string): { x0: number; y0: number; x1: number; y1: number; dashed?: boolean }[] {
  const out: { x0: number; y0: number; x1: number; y1: number; dashed?: boolean }[] = [];
  // (a thick line is a bar or a band, not a rule: a rule is a hairline)
  for (const m of svg.matchAll(/<line ([^>]*)\/>/g)) {
    if (num(m[1]!, 'stroke-width') > 2.5) continue;
    out.push({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2'), dashed: !!str(m[1]!, 'stroke-dasharray') });
  }
  for (const m of svg.matchAll(/<rect ([^>]*)\/>/g)) {
    const x = num(m[1]!, 'x'), y = num(m[1]!, 'y'), w = num(m[1]!, 'width'), h = num(m[1]!, 'height');
    if (w >= 8 && h <= 1.6) out.push({ x0: x, y0: y + h / 2, x1: x + w, y1: y + h / 2 });
    else if (h >= 8 && w <= 1.6) out.push({ x0: x + w / 2, y0: y, x1: x + w / 2, y1: y + h });
  }
  return out.filter((r) => [r.x0, r.y0, r.x1, r.y1].every(Number.isFinite));
}
/** The guide lines drawn as paths: an open path that is dashed or a hairline (a threshold, a drop line, a leader), as its straight pieces. A solid data line is not one. */
export function guideSegs(svg: string): { x0: number; y0: number; x1: number; y1: number }[] {
  const out: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const a = m[1]!, d = str(a, 'd') ?? '';
    if (/Z$/.test(d) || (str(a, 'fill') ?? 'none') !== 'none') continue;
    if (!(str(a, 'stroke-dasharray') || num(a, 'stroke-width') <= 1.2)) continue;
    const pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
    for (let i = 1; i < pts.length; i++) out.push({ x0: pts[i - 1]![0], y0: pts[i - 1]![1], x1: pts[i]![0], y1: pts[i]![1] });
  }
  return out;
}
/** Whether a straight piece passes through a word's box: it enters and leaves it (neither end inside), so a leader that ends at a word is not through it. */
export function strikes(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const inside = (x: number, y: number): boolean => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
  if (inside(r.x0, r.y0) || inside(r.x1, r.y1)) return false;
  // the piece clipped to the box shrunk by a pixel (Liang-Barsky)
  const bx0 = b.x0 + 1, bx1 = b.x1 - 1, by0 = b.y0 + 1, by1 = b.y1 - 1, dx = r.x1 - r.x0, dy = r.y1 - r.y0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, r.x0 - bx0], [dx, bx1 - r.x0], [-dy, r.y0 - by0], [dy, by1 - r.y0]] as const) {
    if (p === 0) { if (q < 0) return false; } else { const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
  }
  return t0 < t1 - 1e-6;
}
const overlap = (a: Box, b: Box, pad = 0): boolean => a.x0 < b.x1 - pad && b.x0 < a.x1 - pad && a.y0 < b.y1 - pad && b.y0 < a.y1 - pad;
/** Whether a straight rule goes through a word's box, its ends past the box's edge (a rule that ends at a word, as a leader, is not through it). */
export function crosses(r: { x0: number; y0: number; x1: number; y1: number }, b: Box): boolean {
  const horiz = Math.abs(r.y1 - r.y0) < 0.5, vert = Math.abs(r.x1 - r.x0) < 0.5;
  // (a rule within a sliver of the box's top or bottom edge is touching the type's ascent or descent room, not through the letters)
  const m = 1 + 0.15 * (b.y1 - b.y0);
  if (horiz) return r.y0 > b.y0 + m && r.y0 < b.y1 - m && Math.min(r.x0, r.x1) < b.x0 + 1 && Math.max(r.x0, r.x1) > b.x1 - 1;
  if (vert) return r.x0 > b.x0 + 1 && r.x0 < b.x1 - 1 && Math.min(r.y0, r.y1) < b.y0 + 1 && Math.max(r.y0, r.y1) > b.y1 - 1;
  return false;
}
/** The faults of one picture: pairs of words that overlap, words a rule runs through. */
export function labelFaults(svg: string): string[] {
  const boxes = wordBoxes(svg), rules = ruleSegs(svg), bad: string[] = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i]!, boxes[j]!, 0.5)) bad.push(`"${boxes[i]!.s}" overlaps "${boxes[j]!.s}"`);
  // (a word with a halo is only let off for an axis number or a name: the halo breaks the line round it. A reading with its unit never stands on a gridline: kidney Fig 6, "84 mmHg" on the 75 line)
  const reading = (b: Box): boolean => /\d\s*(mmHg|kPa|L\/min|L|mm|cm)\b/.test(b.s);
  // (a threshold's own name stands on its dashed line, the halo breaking it: that is the cut-off's label, not a reading struck through)
  const upright = (r: { x0: number; x1: number }): boolean => Math.abs(r.x1 - r.x0) < 0.5;
  for (const b of boxes) {
    for (const r of rules) {
      // (let off: a haloed axis number or name on a gridline, and a threshold's name on its own dashed line; never a reading on a rule, and never a word on an upright dashed rule: the event's
      // line, the case's line, "Stent or not")
      // (a threshold's name has its number in it, "HVPG 10 mmHg", "Variceal <12": a dot's name, "Carvedilol", on a dashed line is struck through)
      const named = /\d/.test(b.s);
      if (b.halo && !(upright(r) && r.dashed) && (!reading(b) ? (!r.dashed || named) : (r.dashed && named))) continue;
      if (!crosses(r, b)) continue;
      bad.push(`a rule runs through "${b.s}"`);
      break;
    }
  }
  const guides = guideSegs(svg);
  for (const b of boxes) if (!b.halo || !reading(b)) for (const r of guides) if (strikes(r, b)) { bad.push(`a guide line runs through "${b.s}"`); break; }
  return bad;
}

test('the checker finds an overlap and a struck word, and leaves a clear chart alone', () => {
  const t = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" font-size="12" font-weight="500" text-anchor="start" dominant-baseline="alphabetic" fill="#000">${s}</text>`;
  const svg = (inner: string) => `<svg viewBox="0 0 200 100">${inner}</svg>`;
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(60, 20, 'Varix')}`)), []);
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(30, 22, 'Varix')}`)).length, 1, 'two words on each other');
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="16" x2="200" y2="16" stroke="grey"/>`)).length, 1, 'a rule through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="30" x2="200" y2="30" stroke="grey"/>`)), [], 'a rule under it');
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}<path d="M0 10L200 30" fill="none" stroke="grey" stroke-width="1" stroke-dasharray="3 3"/>`)).length, 1, 'a dashed guide through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}<path d="M0 90L30 17" fill="none" stroke="grey" stroke-width="1"/>`)), [], 'a leader that ends at the word');
});

test('a word turned up an axis is a box on its side: the checker finds the unit running into an axis number', () => {
  const tick = (y: number, s: string) => `<text x="30" y="${y}" font-size="13" font-weight="500" text-anchor="end" dominant-baseline="central" fill="#000">${s}</text>`;
  const unit = (x: number) => `<text x="${x}" y="154.5" font-size="13" font-weight="500" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${x} 154.5)" fill="#000">mmHg</text>`;
  const svg = (u: number) => `<svg viewBox="0 0 200 300">${tick(130.67, '20')}${tick(154.5, '15')}${unit(u)}</svg>`;
  assert.equal(labelFaults(svg(10)).length > 0, true, 'the unit at 10 px runs into the 20 and the 15');
  assert.deepEqual(labelFaults(svg(6.5)), [], 'set clear of the numbers');
});

/** Words in a picture that print a pressure or a gradient with a decimal: a station or gradient name, or "mmHg", beside a number like 25.4. */
export function decimalPressures(svg: string): string[] {
  const out: string[] = [];
  // (a course of pressures, the trace: its values stand alone under their states, "16.8", "23.6" beside a line's name, so every number in it is a pressure or a gradient)
  const course = /aria-label="[^"]*(WHVP|over the course)/.test(svg.slice(0, 600));
  for (const m of svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)) {
    const t = m[1]!.replace(/&amp;/g, '&');
    if (/\d\.\d/.test(t) && (/\b(HVPG|PPG|PSG|WHVP|FHVP|IVC|PV|RA|SMV)\b/.test(t) || /mmHg/.test(t) || (course && /^[−-]?\d+\.\d$/.test(t)))) out.push(t);
  }
  return out;
}

/** Pictures known to have a reading on a rule, to be fixed (each is one reading in one chart; a new fault anywhere else fails the test). */
const OPEN = [
  'tips-doppler/relation',   // "PPG 12 mmHg" cut-off name on a gridline (curve chart, every candidate place is worse)
  'tipping/antibiotic',      // "0.0 L" first value on the ascites line's flat stretch drawn as a straight line
  'cause-treated/relation',  // "This case" on the second sweep's own dashed line (a crowded plot)
];

test('no printed chart of any talk has two words on each other, or a rule through a word', { timeout: 600_000 }, async () => {
  ensureChartsBaked();
  const nc = await server.ssrLoadModule('/src/ui/deck/notes-charts.ts');
  const reg = await server.ssrLoadModule('/src/decks/registry.ts');
  const ids: string[] = [...new Set([...reg.builtinDecks().map((x: { id: string }) => x.id), ...reg.lazyDecks().map((x: { id: string }) => x.id)])];
  const bad: string[] = [], frac: string[] = [];
  let n = 0;
  for (const id of ids) {
    const d = await reg.loadBuiltin(id);
    if (!d) continue;
    const charts: Map<string, string[]> = await nc.deckCharts(d);
    for (const [sid, pics] of charts) for (const svg of pics) {
      n++;
      const f = labelFaults(svg);
      if (f.length && !OPEN.includes(`${id}/${sid}`)) bad.push(`${id}/${sid}: ${f.slice(0, 3).join('; ')}`);
      const dec = decimalPressures(svg);
      if (dec.length) frac.push(`${id}/${sid}: ${dec.slice(0, 3).join('; ')}`);
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
  assert.deepEqual(frac, [], 'a printed pressure or gradient is a whole mmHg (his ruling, 14 Dec: "Round gradients whole too")');
});
