// A printed chart's names stand by their own marks (design lead, 15 Dec 2026, render review at 6b1eeecc4): a name has a leader only when it is away from its mark, and the leader ends ON
// the mark (a ring or a dot), never in the air; a name is one line, never wrapped onto two; a ring is never on the plot's floor or edge (the axis always holds every marked point).
// Read off the picture's own markup, as tests/notes-chart-labels.test.ts does.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { ensureChartsBaked } from './baked-decks.ts';
import { wordBoxes, ruleSegs, num, str, type Box } from './helpers-chart-svg.ts';
import { marksOf, strokes, leaderFaults, type Mark } from './helpers-chart-leaders.ts';

const server = await createServer({ configFile: false, root: new URL('..', import.meta.url).pathname, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, ws: false } });
after(() => server.close());

const near = (x: number, y: number, b: Box, pad: number): boolean => x > b.x0 - pad && x < b.x1 + pad && y > b.y0 - pad && y < b.y1 + pad;
/** Leaders that end in the air: a stroke with one end on a word and a length of 6 px or more whose other end is on no mark, no word and no rule. */
export function looseLeaders(svg: string, W: number): string[] {
  const words = wordBoxes(svg), marks = marksOf(svg), rules = ruleSegs(svg), bad: string[] = [];
  for (const s of strokes(svg)) {
    const len = Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    if (len < 6 || ((Math.abs(s.y1 - s.y0) < 0.5 || Math.abs(s.x1 - s.x0) < 0.5) && len > 0.35 * W)) continue;
    for (const [ax, ay, bx, by] of [[s.x0, s.y0, s.x1, s.y1], [s.x1, s.y1, s.x0, s.y0]] as const) {
      const w = words.find((q) => near(ax, ay, q, 5));
      if (!w) continue;
      const onMark = marks.some((m) => Math.hypot(bx - m.cx, by - m.cy) <= m.r + 3);
      const onWord = words.some((q) => q !== w && near(bx, by, q, 4));
      const onRule = rules.some((r) => {
        const flat = Math.abs(r.y1 - r.y0) < 0.5;
        if (flat) return Math.abs(by - r.y0) < 2 && bx >= Math.min(r.x0, r.x1) - 2 && bx <= Math.max(r.x0, r.x1) + 2;
        return Math.abs(bx - r.x0) < 2 && by >= Math.min(r.y0, r.y1) - 2 && by <= Math.max(r.y0, r.y1) + 2;
      });
      if (!onMark && !onWord && !onRule) bad.push(`"${w.s}": its leader ends in the air at ${Math.round(bx)},${Math.round(by)}`);
      break;
    }
  }
  return bad;
}
/** Names wrapped onto two lines: two words of one size, weight and colour stacked a line apart from one left edge (or one centre), the lower a name's tail. */
export function wrapped(svg: string): string[] {
  const marks = marksOf(svg);
  const out: string[] = [], ts: { s: string; x: number; y: number; size: number; wt: number; fill: string; an: string }[] = [];
  for (const m of svg.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) {
    const a = m[1]!;
    if (/ stroke="/.test(` ${a}`) || / (?:fill-)?opacity="0"/.test(` ${a}`)) continue;
    ts.push({ s: m[2]!, x: num(a, 'x'), y: num(a, 'y'), size: num(a, 'font-size'), wt: Number(str(a, 'font-weight') ?? 500), fill: str(a, 'fill') ?? '', an: str(a, 'text-anchor') ?? 'start' });
  }
  for (const a of ts) for (const b of ts) {
    if (a === b || a.wt < 600 || a.size !== b.size || a.wt !== b.wt || a.fill !== b.fill || a.an !== b.an || Math.abs(a.x - b.x) > 0.6) continue;
    const dy = b.y - a.y;
    // (a name is one that stands by a mark: a ring or a dot within 3 lines of its box; the words of a key, a table or a scale are not names)
    const by = (t: typeof a) => marks.some((m) => Math.abs(m.cx - t.x) < 6 * a.size && Math.abs(m.cy - t.y) < 3 * a.size);
    if (dy > 0.95 * a.size && dy < 1.5 * a.size && /^[a-z]/.test(b.s) && (by(a) || by(b))) out.push(`"${a.s}" over "${b.s}"`);
  }
  return out;
}
/** A name with no leader, two marks as near: a bold word of letters standing by a mark with no stroke to it, whose nearest mark is not clearly nearer than the next (by 5 px), reads as the other's. */
export function ambiguous(svg: string): string[] {
  const words = wordBoxes(svg).filter((w) => /^[A-Za-z][A-Za-z .+–-]{3,}$/.test(w.s) && w.s !== 'This case'), marks = marksOf(svg), leads = strokes(svg), out: string[] = [];
  const places: Mark[] = [];
  // (marks in a row or a column of three or more are an axis's own states, a scale: their names are their positions)
  const aligned = (m: Mark) => marks.filter((q) => q !== m && (Math.abs(q.cx - m.cx) < 1 || Math.abs(q.cy - m.cy) < 1)).length >= 2;
  for (const m of marks) if (!aligned(m) && !places.some((q) => Math.hypot(q.cx - m.cx, q.cy - m.cy) < 3)) places.push(m);
  for (const w of words) {
    if (leads.some((s) => near(s.x0, s.y0, w, 5) || near(s.x1, s.y1, w, 5))) continue;
    const gap = (m: Mark) => Math.max(0, Math.hypot(Math.max(w.x0 - m.cx, 0, m.cx - w.x1), Math.max(w.y0 - m.cy, 0, m.cy - w.y1)) - m.r);
    const gs = places.map(gap).sort((a, b) => a - b);
    if (gs.length > 1 && gs[0]! > 2 && gs[0]! < 24 && gs[1]! - gs[0]! < 5) out.push(`"${w.s}" stands by two marks and has no leader`);
  }
  return out;
}
/** Rings on the plot's floor: a ring whose centre is within 2.5 px of the lowest long horizontal rule of the picture (the axis starts at the ring's own value, so it reads as zero). */
export function ringsOnFloor(svg: string, W: number): string[] {
  const long = ruleSegs(svg).filter((r) => Math.abs(r.y1 - r.y0) < 0.5 && Math.abs(r.x1 - r.x0) > 0.4 * W);
  if (long.length < 2) return [];
  const floor = Math.max(...long.map((r) => r.y0));
  return marksOf(svg).filter((m) => m.ring && m.r >= 5 && Math.abs(m.cy - floor) < 2.5).map((m) => `a ring at ${Math.round(m.cx)},${Math.round(m.cy)} on the floor at ${Math.round(floor)}`);
}

/** Tinted rounded grounds left in a picture: a filled, rounded rect as wide as the picture and 24 px tall or more (a card's plate, or a plot's own panel). The paper has none (design lead, C1). */
export function grounds(svg: string, W: number): string[] {
  const out: string[] = [];
  // (a rect inside a group is a part of the plot, as onThePage reads it since f30f69c4e, 18 Dec: a flow bar, a zone band, the sinusoid's tissue bands are drawn inside their clip and are the data; the card's plate and a plot's panel stand outside any group)
  let open = 0;
  for (const m of svg.matchAll(/<g [^>]*>|<\/g>|<rect ([^>]*?)\/>/g)) {
    if (m[1] === undefined) { open += m[0].startsWith('</') ? -1 : 1; continue; }
    if (open > 0) continue;
    const a = m[1], fill = str(a, 'fill');
    // (a plane's zone tint is data, named by its key: only the card's plate and a plot's panel are grounds)
    if (/data-zone=/.test(a)) continue;
    const round = num(a, 'rx') > 0 && num(a, 'x') <= 0.5 && num(a, 'width') >= W - 1 && num(a, 'height') >= 24;
    if (round && fill && fill !== 'none' && (str(a, 'stroke') ?? 'none') === 'none') out.push(`a tinted rounded ground ${Math.round(num(a, 'width'))} by ${Math.round(num(a, 'height'))}`);
  }
  return out;
}

/** The EKG graph paper of the beat strip: three or more hairlines in the danger red at the paper's low alpha. A journal figure carries none (owner, 15 Dec, K4: "no card grounds or pink ECG grid in print"). */
export function pinkGrid(svg: string): string[] {
  const n = [...svg.matchAll(/<line [^>]*stroke="rgba\(194,\s*63,\s*42,\s*0\.(?:11|26)\)"/g)].length;
  return n >= 3 ? [`pink ECG graph paper, ${n} lines`] : [];
}

test('the checks find a leader in the air, a wrapped name and a ring on the floor, and leave a clear chart alone', () => {
  const t = (x: number, y: number, s: string, wt = 600) => `<text x="${x}" y="${y}" font-size="12" font-weight="${wt}" text-anchor="start" fill="black">${s}</text>`;
  const svg = (inner: string) => `<svg viewBox="0 0 400 200">${inner}</svg>`;
  const dot = '<circle cx="100" cy="100" r="4" fill="black"/>';
  assert.deepEqual(looseLeaders(svg(`${t(10, 20, 'Cirrhosis')}${dot}<line x1="30" y1="24" x2="98" y2="97" stroke="black" stroke-width="1"/>`), 400), []);
  assert.equal(looseLeaders(svg(`${t(10, 20, 'Cirrhosis')}${dot}<line x1="30" y1="24" x2="60" y2="60" stroke="black" stroke-width="1"/>`), 400).length, 1);
  const by = '<circle cx="60" cy="26" r="4" fill="black"/>';
  assert.equal(wrapped(svg(`${t(10, 20, 'Advanced')}${t(10, 34, 'cirrhosis')}${by}`)).length, 1);
  assert.deepEqual(wrapped(svg(`${t(10, 20, 'Advanced')}${t(80, 34, 'cirrhosis')}${by}`)), []);
  const axis = '<line x1="30" y1="150" x2="390" y2="150" stroke="grey" stroke-width="1"/><line x1="30" y1="50" x2="390" y2="50" stroke="grey" stroke-width="1"/>';
  const pink = (n: number) => Array.from({ length: n }, (_, i) => `<line x1="${i}" y1="0" x2="${i}" y2="9" stroke="rgba(194,63,42,0.11)" stroke-width="1"/>`).join('');
  assert.equal(pinkGrid(svg(pink(5))).length, 1);
  assert.deepEqual(pinkGrid(svg(pink(1))), []);
  // (a leader ends on its own dot and crosses no other leader, and passes through no other dot: tips-complete Fig 10, "TIPS, 8 mm" over "TIPS, 10 mm" with their leaders crossed)
  const lead = (x0: number, y0: number, x1: number, y1: number) => `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="black" stroke-width="1"/>`;
  const dots = (...p: number[][]) => p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="black"/>`).join('');
  const names = `${t(10, 20, 'TIPS 10')}${t(10, 60, 'TIPS 8')}`;
  assert.deepEqual(leaderFaults(svg(`${names}${dots([200, 30], [200, 80])}${lead(50, 18, 197, 30)}${lead(50, 58, 197, 80)}`), 400), [], 'leaders side by side');
  assert.equal(leaderFaults(svg(`${names}${dots([200, 30], [200, 80])}${lead(50, 18, 197, 80)}${lead(50, 58, 197, 30)}`), 400).filter((q) => /cross/.test(q)).length, 1, 'crossed leaders');
  assert.equal(leaderFaults(svg(`${names}${dots([200, 80], [120, 47])}${lead(50, 18, 197, 80)}`), 400).filter((q) => /runs through/.test(q)).length, 1, 'a leader through another dot');
  assert.equal(ringsOnFloor(svg(`${axis}<circle cx="200" cy="150" r="6" fill="none" stroke="black"/>`), 400).length, 1);
  assert.deepEqual(ringsOnFloor(svg(`${axis}<circle cx="200" cy="120" r="6" fill="none" stroke="black"/>`), 400), []);
});

/** Pictures known to break one of these rules, to be fixed: each key is `talk/slide`. A new fault anywhere else fails the test. (None: the course chart's "Tense ascites" stands on one row and a name off its dot has a leader.) */
const OPEN: string[] = [];

test('every name in a printed chart of any talk is one line by its own mark, its leader ends on the mark, and no ring is on the floor', { timeout: 900_000 }, async () => {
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
    for (const [sid, pics] of charts) {
      if (!process.env.NAMES_ALL && OPEN.includes(`${id}/${sid}`)) continue;
      for (const svg of pics) {
        n++;
        const W = Number(/viewBox="0 0 ([\d.]+)/.exec(svg)?.[1] ?? 420);
        const f = [...looseLeaders(svg, W), ...wrapped(svg).map((q) => `wrapped: ${q}`), ...ambiguous(svg).map((q) => `ambiguous: ${q}`), ...ringsOnFloor(svg, W), ...grounds(svg, W), ...pinkGrid(svg), ...leaderFaults(svg, W)];
        if (f.length) bad.push(`${id}/${sid}: ${f.slice(0, 3).join('; ')}`);
      }
    }
  }
  assert.ok(n >= 200, `${n} pictures walked`);
  assert.deepEqual(bad, []);
});
