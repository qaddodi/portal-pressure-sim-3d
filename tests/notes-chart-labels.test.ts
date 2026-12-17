// A printed chart's labels never collide (design lead, 14 Dec 2026, render review at 170e018e7): no two words of a printed chart overlap, and no gridline or rule is drawn through a word.
// Read off the picture's own markup: every text's box from its place, anchor, size and the measured width of its words, every straight line and every thin rule of the picture.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { wordBoxes, ruleSegs, guideSegs, dataSegs, touches, strikes, crosses, overlap, str, num, withTall, type Box } from './helpers-chart-svg.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

/** The faults of one picture: pairs of words that overlap, words a rule runs through. */
export function labelFaults(svg: string, air = 0): string[] {
  // (`air`: each word's box grown this many px, so a line or an overlap that stops short of its ink still counts: a word is judged with room round it)
  const boxes = wordBoxes(svg).map((b) => (air ? { ...b, x0: b.x0 - air, x1: b.x1 + air, y0: b.y0 - air, y1: b.y1 + air } : b)), rules = ruleSegs(svg), bad: string[] = [];
  // (a curve card's picture says so in its label: "A and B against x, 0 to 20 mmHg"; an axis number alone is let off on a gridline)
  const curve = /aria-label="[^"]* against [^"]*, [-\d.]+ to [-\d.]+ /.test(svg);
  if (!air) for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i]!, boxes[j]!, 0.5)) bad.push(`"${boxes[i]!.s}" overlaps "${boxes[j]!.s}"`);
  // (a word with a halo is only let off for an axis number or a name: the halo breaks the line round it. A reading with its unit never stands on a gridline: kidney Fig 6, "84 mmHg" on the 75 line)
  const reading = (b: Box): boolean => /\d\s*(mmHg|kPa|L\/min|L|mm|cm)\b/.test(b.s);
  // (a threshold's own name stands on its dashed line, the halo breaking it: that is the cut-off's label, not a reading struck through)
  const upright = (r: { x0: number; x1: number }): boolean => Math.abs(r.x1 - r.x0) < 0.5;
  for (const b of boxes) {
    for (const r of rules) {
      // (let off: a haloed axis number or name on a gridline, and a threshold's name on its own dashed line; never a reading on a rule, and never a word on an upright dashed rule: the event's
      // line, the case's line, "Stent or not")
      // (a threshold's name has its number in it, "HVPG 10 mmHg", "Variceal <12": a dot's name, "Carvedilol", on a dashed line is struck through)
      // (a bare reading, "58%" or "6 mmHg", starts with its number: it is a dot's value, not a cut-off's name, so a dashed rule through it is a fault)
      const named = /\d/.test(b.s) && !/^[−-]?[\d.]+/.test(b.s);
      // (in a curve chart no word at all stands on a rule, whatever its halo: next-bleed 13 "57%", tips-doppler "PPG 12 mmHg", pregnancy's tags)
      if (!curve && b.halo && !(upright(r) && r.dashed) && (!reading(b) ? (!r.dashed || named) : (r.dashed && named))) continue;
      if (!crosses(r, b) || (curve && /^[−-]?[\d.,]+$/.test(b.s))) continue;
      bad.push(`a rule runs through "${b.s}"`);
      break;
    }
  }
  const guides = guideSegs(svg);
  // (a guide of 60 px or more is a threshold or an event's line, never a leader: it runs through a word it starts in, Treatment's "10" at the plot's edge)
  for (const b of boxes) if (!b.halo || !reading(b)) for (const r of guides) if (strikes(r, b) || (Math.hypot(r.x1 - r.x0, r.y1 - r.y0) >= 60 && touches(r, b))) { bad.push(`a guide line runs through "${b.s}"`); break; }
  // (a data line through a word: the curve is drawn over the name, or the name stands on the curve: pregnancy 2/4/11, varices 12 "HVPG 17")
  const data = dataSegs(svg);
  for (const b of boxes) if (data.some((r) => touches(r, b))) bad.push(`a data line runs through "${b.s}"`);
  return bad;
}

/** Words with a dot, ring or arrowhead on them (or within `air` px): a marker (a circle of 12 px or less, a small filled triangle) a word is set against. */
export function wordOnMarker(svg: string, air = 0): string[] {
  const marks: { cx: number; cy: number; r: number; box: boolean; x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const m of svg.matchAll(/<circle ([^>]*)\/>/g)) {
    const r = num(m[1]!, 'r') + (num(m[1]!, 'stroke-width') || 0) / 2;
    if (r >= 1.2 && r <= 12) marks.push({ cx: num(m[1]!, 'cx'), cy: num(m[1]!, 'cy'), r, box: false, x0: 0, y0: 0, x1: 0, y1: 0 });
  }
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const d = str(m[1]!, 'd') ?? '', pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
    if (!/Z$/.test(d) || (str(m[1]!, 'fill') ?? 'none') === 'none' || pts.length !== 3) continue;
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (x1 - x0 <= 14 && y1 - y0 <= 14) marks.push({ cx: 0, cy: 0, r: 0, box: true, x0, y0, x1, y1 });
  }
  return wordBoxes(svg).filter((b) => marks.some((k) => (k.box ? k.x0 < b.x1 + air && b.x0 - air < k.x1 && k.y0 < b.y1 + air && b.y0 - air < k.y1
    : Math.hypot(Math.max(b.x0 - k.cx, 0, k.cx - b.x1), Math.max(b.y0 - k.cy, 0, k.cy - b.y1)) < k.r + air))).map((b) => `"${b.s}" stands on a dot or arrow`);
}

/** A curve chart's axis is its lowest solid, opaque rule of 100 px or more; a word that touches it (a zone's name parted off a cut-off's name by a step down: Treatment 18) is a fault. */
export function wordOnAxis(svg: string): string[] {
  if (!/aria-label="[^"]* against [^"]*, [-\d.]+ to [-\d.]+ /.test(svg)) return [];
  const axes = [...svg.matchAll(/<line ([^>]*)\/>/g)].filter((m) => !str(m[1]!, 'stroke-dasharray') && !/,0?\.[0-8]\d*\)$/.test(str(m[1]!, 'stroke') ?? ''))
    .map((m) => ({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2') })).filter((r) => r.y0 === r.y1 && r.x1 - r.x0 >= 100).sort((a, b) => b.y0 - a.y0);
  const axis = axes[0];
  return axis ? wordBoxes(svg).filter((b) => touches(axis, b)).map((b) => `"${b.s}" stands on the axis`) : [];
}

test('the checker finds a name standing on a curve chart\'s axis', () => {
  const t = (y: number) => `<text x="20" y="${y}" font-size="12" font-weight="500" text-anchor="start" dominant-baseline="alphabetic" fill="#000">Response</text>`;
  const svg = (y: number) => `<svg viewBox="0 0 300 120" aria-label="A against B, 0 to 20 mmHg"><line x1="0" y1="100" x2="300" y2="100" stroke="rgba(90,83,71,1)" stroke-width="1.5"/>${t(y)}</svg>`;
  assert.equal(wordOnAxis(svg(101)).length, 1);
  assert.deepEqual(wordOnAxis(svg(90)), []);
});

test('the checker finds an overlap and a struck word, and leaves a clear chart alone', () => {
  const t = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" font-size="12" font-weight="500" text-anchor="start" dominant-baseline="alphabetic" fill="#000">${s}</text>`;
  const svg = (inner: string) => `<svg viewBox="0 0 200 100">${inner}</svg>`;
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(60, 20, 'Varix')}`)), []);
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}${t(30, 22, 'Varix')}`)).length, 1, 'two words on each other');
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="16" x2="200" y2="16" stroke="grey"/>`)).length, 1, 'a rule through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}<line x1="0" y1="30" x2="200" y2="30" stroke="grey"/>`)), [], 'a rule under it');
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}<path d="M0 10L200 30" fill="none" stroke="grey" stroke-width="1" stroke-dasharray="3 3"/>`)).length, 1, 'a dashed guide through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}<path d="M25 60L30 17" fill="none" stroke="grey" stroke-width="1"/>`)), [], 'a leader that ends at the word');
  const curve = (y: number) => `<path d="M0 ${y}L40 ${y}L80 ${y}" fill="none" stroke="red" stroke-width="2.5"/>`;
  assert.equal(labelFaults(svg(`${t(10, 20, 'Fundal')}${curve(16)}`)).length, 1, 'a data line through a word');
  assert.deepEqual(labelFaults(svg(`${t(10, 20, 'Fundal')}${curve(40)}`)), [], 'a data line under it');
});

test('a word turned up an axis is a box on its side: the checker finds the unit running into an axis number', () => {
  const tick = (y: number, s: string) => `<text x="30" y="${y}" font-size="13" font-weight="500" text-anchor="end" dominant-baseline="central" fill="#000">${s}</text>`;
  const unit = (x: number) => `<text x="${x}" y="154.5" font-size="13" font-weight="500" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${x} 154.5)" fill="#000">mmHg</text>`;
  const svg = (u: number) => `<svg viewBox="0 0 200 300">${tick(130.67, '20')}${tick(154.5, '15')}${unit(u)}</svg>`;
  assert.equal(labelFaults(svg(10)).length > 0, true, 'the unit at 10 px runs into the 20 and the 15');
  assert.deepEqual(labelFaults(svg(6.5)), [], 'set clear of the numbers');
});

test('the checker finds a name standing on a dashed line, and leaves one beside it alone', () => {
  const t = (y: number) => `<text x="20" y="${y}" font-size="12" font-weight="500" text-anchor="start" dominant-baseline="alphabetic" fill="#000">Healthy</text>`;
  const dash = '<path d="M0 50L60 50L120 52" fill="none" stroke="grey" stroke-width="1" stroke-dasharray="3 3"/>';
  assert.equal(nameOnDashedLine(`<svg viewBox="0 0 200 100">${t(54)}${dash}</svg>`).length, 1);
  assert.deepEqual(nameOnDashedLine(`<svg viewBox="0 0 200 100">${t(72)}${dash}</svg>`), []);
});

test('the checker finds a hatch stripe behind a number', () => {
  const n = '<text x="50" y="50" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="alphabetic" fill="#000">29</text>';
  const stripe = (x: number) => `<line x1="${x}" y1="80" x2="${x + 40}" y2="20" stroke="grey" stroke-width="1.6"/>`;
  assert.equal(hatchUnderNumbers(`<svg viewBox="0 0 200 100">${n}${stripe(20)}${stripe(40)}${stripe(60)}</svg>`).length, 1);
  assert.deepEqual(hatchUnderNumbers(`<svg viewBox="0 0 200 100">${n}${stripe(120)}${stripe(140)}${stripe(160)}</svg>`), []);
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

/**
 * Numbers a hatched block's stripes run behind (design lead, 15 Dec, K4: carvedilol 15, tips-candidacy 13/15): the profile's red block is drawn with 1.6 px stripes on paper, three or more parallel
 * hairlines; a whole number of the picture (a reading) with a stripe through its box is a fault.
 */
export function hatchUnderNumbers(svg: string): string[] {
  const stripes = [...svg.matchAll(/<line ([^>]*)\/>/g)].filter((m) => num(m[1]!, 'stroke-width') === 1.6)
    .map((m) => ({ x0: num(m[1]!, 'x1'), y0: num(m[1]!, 'y1'), x1: num(m[1]!, 'x2'), y1: num(m[1]!, 'y2') })).filter((q) => [q.x0, q.y0, q.x1, q.y1].every(Number.isFinite));
  if (stripes.length < 3) return [];
  return wordBoxes(svg).filter((b) => /^\d+$/.test(b.s) && stripes.some((q) => touches(q, b))).map((b) => `a hatch stripe runs behind "${b.s}"`);
}

/**
 * Names that stand on a dashed line (design lead, 15 Dec, K4: "Healthy" and "Before" on their own dashed lines in the profile): a word of three letters or more whose box, grown 1.5 px, a dashed path of
 * three points or more enters. (A dashed leader has two points and ends at its word.)
 */
export function nameOnDashedLine(svg: string): string[] {
  const segs: { x0: number; y0: number; x1: number; y1: number }[] = [];
  for (const m of svg.matchAll(/<path ([^>]*)\/>/g)) {
    const a = m[1]!, d = str(a, 'd') ?? '';
    if (!str(a, 'stroke-dasharray') || /Z$/.test(d)) continue;
    const pts = [...d.matchAll(/[ML]([-\d.]+) ([-\d.]+)/g)].map((q) => [Number(q[1]), Number(q[2])] as const);
    if (pts.length < 3) continue;
    for (let i = 1; i < pts.length; i++) segs.push({ x0: pts[i - 1]![0], y0: pts[i - 1]![1], x1: pts[i]![0], y1: pts[i]![1] });
  }
  return wordBoxes(svg).filter((b) => /[A-Za-z]{3}/.test(b.s))
    .filter((b) => segs.some((q) => touches(q, { ...b, x0: b.x0 - 1.5, x1: b.x1 + 1.5, y0: b.y0 - 1.5, y1: b.y1 + 1.5 }))).map((b) => `"${b.s}" stands on a dashed line`);
}

/** Pictures known to have a word touching a line or marker, to be fixed (a new fault anywhere else fails the test). None. */
const OPEN: string[] = [];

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
    for (const [sid, pics] of charts) for (const svg of pics.flatMap(withTall)) {
      n++;
      // the taller drawings the page may pick (data-tall) are judged for every fault: words-apart.ts and words-off-strokes.ts part them
      const tall = !pics.includes(svg);
      const f = [...labelFaults(svg), ...labelFaults(svg, 1.5).filter((m) => !/ overlaps /.test(m)).map((m) => `${m} (within 1.5 px)`), ...wordOnMarker(svg), ...(tall ? [] : [...hatchUnderNumbers(svg), ...nameOnDashedLine(svg)])];
      if (f.length && !OPEN.includes(`${id}/${sid}`)) bad.push(`${id}/${sid}: ${f.slice(0, 3).join('; ')}`);
      const onAxis = wordOnAxis(svg);
      if (onAxis.length) bad.push(`${id}/${sid}: ${onAxis.join('; ')}`);
      const dec = decimalPressures(svg);
      if (dec.length) frac.push(`${id}/${sid}: ${dec.slice(0, 3).join('; ')}`);
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
  assert.deepEqual(frac, [], 'a printed pressure or gradient is a whole mmHg (his ruling, 14 Dec: "Round gradients whole too")');
});
