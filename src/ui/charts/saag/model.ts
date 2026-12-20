// The SAAG and ascitic protein plane (the original: tool-saag.js, host 'saag'; AASLD 2021 Table 4). Cut-offs from the engine copy (ascites-cuts.js), words from the original file.
import { tickDecimals, axisNumber } from '../axes.ts';
import { SAAG_PORTAL, TP_HIGH, saagPortal, tpHigh } from '../../../engine/hales/portal/ascites-cuts.js';
import { NO_ASC } from '../tiles.generated.ts';
import { fmt } from '../fmt.ts';
import { wrapWords } from '../trial/model.ts';
import { leadHitsBox, segDisc } from '../dot-labels.ts';
import type { Measure } from '../flows/layout.ts';

export { SAAG_PORTAL, TP_HIGH };
export const SAAG_MAX = 3, TP_MAX = 5;
/** AASLD 2021 ascites guidance, Table 4. Not drawn by default: Baveno VIII is the only guideline a talk names on screen (the source is in the speaker notes). */
export const SOURCE = 'AASLD 2021 ascites guidance, Table 4.';
export const ZONE_WORDS = { portal: 'Portal hypertension', none: 'No portal hypertension' };
export const FLOOR = 12;
/** One line of why for each region of the plane, under a plane that has no patient of its own (slide "SAAG and total protein locate the cause", Ascites 11): where a point falls, and what it says about the sinusoids. */
export const WHYS: readonly string[] = [
  'High SAAG, low protein: cirrhosis. Capillarized sinusoids keep protein in.',
  'High SAAG, high protein: heart failure or Budd–Chiari. Open sinusoids let protein through.',
  'Low SAAG: peritoneal disease, not portal hypertension.',
];

export const TYPE: Record<string, readonly [number, number]> = {
  'saag.ql': [600, 0.85], 'saag.ax': [500, 0.92], 'saag.axl': [600, 0.92], 'saag.pl': [600, 1], 'saag.pls': [500, 0.85], 'saag.read': [500, 1], 'saag.src': [500, 0.85],
};
export const sizeOf = (look: string, f: number) => Math.max(FLOOR, TYPE[look]![1] * f);

// (short: the cause's short name from src/decks/names.ts, for where the long one would not fit the plot)
export interface Pt { id?: string; name: string; short?: string; saag: number; tp: number; own: boolean; modeled: boolean }
export const readingOf = (saag: number, tp: number): string => {
  const a = fmt(saag, 1), b = fmt(tp, 1);
  if (!saagPortal(+a)) return `SAAG ${a} is under ${SAAG_PORTAL}: portal hypertension is not the cause. Look for peritoneal disease.`;
  return tpHigh(+b) ? `SAAG ${a} with protein ${b}, over ${TP_HIGH}: portal hypertension with a protein-rich fluid points to the heart or the hepatic veins.`
    : `SAAG ${a} with protein ${b}: portal hypertension with a low-protein fluid, the pattern of cirrhosis.`;
};

export interface Row { id?: string; name: string; short?: string; f: { saag?: number | null; tp?: number | null; asc?: number | null } | null }
export function pointsOf(rows: readonly Row[], extra: readonly { id?: string; name: string; saag: number; tp: number }[] = [], own: string | null = null): Pt[] {
  const out: Pt[] = [];
  for (const r of rows) {
    const f = r.f;
    if (!f || !Number.isFinite(f.saag) || !Number.isFinite(f.tp) || !(f.asc! >= NO_ASC)) continue;
    out.push({ id: r.id, name: r.name, ...(r.short ? { short: r.short } : {}), saag: f.saag!, tp: f.tp!, own: !!own && r.id === own, modeled: true });
  }
  for (const x of extra) if (Number.isFinite(x?.saag) && Number.isFinite(x?.tp)) out.push({ id: x.id || x.name, name: x.name, saag: x.saag, tp: x.tp, own: false, modeled: false });
  return out;
}
/** The plane in a sentence: the title, then each cause with its two readings ("…, g/dL: Cirrhosis: SAAG 2.2, protein 1.1; …"). The colon after the title keeps a printed caption to the title alone. */
export const saagWords = (pts: readonly Pt[]) => {
  const said = (p: Pt) => `${p.name}${p.modeled ? '' : ' (not modeled)'}: SAAG ${fmt(p.saag, 1)}, protein ${fmt(p.tp, 1)}`;
  return `SAAG against ascitic fluid protein, g/dL: ${pts.length ? pts.map(said).join('; ') : 'No patient with fluid to tap.'}.`;
};

export interface GText { x: number; y: number; t: string; look: string; anchor: 'start' | 'middle' | 'end' }
export interface GRect { x: number; y: number; w: number; h: number; r: number; look: string }
export interface GLine { pts: number[]; look: string }
export interface GDot { cx: number; cy: number; r: number; look: string }
export interface SaagLayout { texts: GText[]; rects: GRect[]; lines: GLine[]; dots: GDot[]; H: number; plot: { L: number; T: number; pw: number; ph: number } }

/** The plane's drawing at width W and card type size f. Pure. plotH: the plot's height when the card's room asks for less than the width gives (never under 100). */
export interface SaagOpts { read?: string | null; source?: boolean; plotH?: number; whys?: boolean; oneLine?: boolean }
export function saagLayout(W: number, f: number, meas: Measure, pts: readonly Pt[], opts: SaagOpts = {}): SaagLayout {
  const { read = null, source = false, plotH = 0, whys = false, oneLine = false } = opts;
  const texts: GText[] = [], rects: GRect[] = [], lines: GLine[] = [], dots: GDot[] = [];
  const px = (look: string) => sizeOf(look, f), wt = (look: string) => TYPE[look]![0];
  const mt = (s: string, look: string) => meas(s, px(look), wt(look));
  const say = (x: number, y: number, t: string, look: string, anchor: GText['anchor'] = 'start') => texts.push({ x, y, t, look, anchor });
  const tk = px('saag.ax'), axl = px('saag.axl'), ql = px('saag.ql'), pl = px('saag.pl'), pls = px('saag.pls');
  const L = Math.ceil(mt('0.0', 'saag.ax') + f * 0.9), R = Math.ceil(f * 0.5), T = Math.ceil(axl * 1.5);
  const pw = W - L - R, ph = plotH > 0 ? Math.round(plotH) : Math.round(Math.min(Math.max(pw * 0.62, 130), 280));
  const X = (p: number) => L + (Math.min(Math.max(p, 0), TP_MAX) / TP_MAX) * pw, Y = (s: number) => T + (1 - Math.min(Math.max(s, 0), SAAG_MAX) / SAAG_MAX) * ph;
  const r = Math.max(4, Math.round(f * 0.4)), rc = Math.round(r * 1.3);
  const yc = Y(SAAG_PORTAL), xc = X(TP_HIGH);
  rects.push({ x: L, y: T, w: xc - L, h: yc - T, r: 4, look: 'saag.zone' }, { x: xc, y: T, w: L + pw - xc, h: yc - T, r: 4, look: 'saag.zone.hi' });
  lines.push({ pts: [L, yc, L + pw, yc], look: 'saag.cut' }, { pts: [xc, T, xc, T + ph], look: 'saag.cut' }, { pts: [L, T, L, T + ph, L + pw, T + ph], look: 'saag.axis' });
  say(L + f * 0.4, T + ql * 1.15, ZONE_WORDS.portal, 'saag.ql');
  say(L + f * 0.4, T + ph - ql * 0.4, ZONE_WORDS.none, 'saag.ql');
  for (const s of [0, SAAG_PORTAL, SAAG_MAX]) say(L - f * 0.4, Y(s) + tk * 0.34, String(s), 'saag.ax', 'end');
  // (the protein axis runs 0, 2.5, 5: one count of decimals for its numbers, axes.ts tickDecimals; the SAAG's own are a cut-off between its ends, left as written)
  const pTicks = [0, TP_HIGH, TP_MAX], pd = tickDecimals(pTicks);
  for (const p of pTicks) say(X(p), T + ph + tk * 1.15, axisNumber(p, pd), 'saag.ax', p === TP_MAX ? 'end' : p === 0 ? 'start' : 'middle');
  say(L, axl * 0.9, 'SAAG, g/dL', 'saag.axl');
  say(L + pw / 2, T + ph + tk * 1.15 + axl * 1.35, 'Ascitic protein, g/dL', 'saag.axl', 'middle');
  // (the reading or the why lines under the plane stand a clear line below the axis title, never touching it: Ascites Fig. 16 on paper, 17 Dec review)
  let y = T + ph + tk * 1.15 + axl * 1.35 + f * (read || whys ? 1.3 : 0.3);
  // (a cause's name is its long one, "Right heart failure", unless that takes more than 45 % of the plot's width: then its short one, "Heart failure"; src/decks/names.ts)
  const labelOf = (p: Pt) => (p.short && mt(p.name, 'saag.pl') > pw * 0.45 ? p.short : p.name);
  type Side = 'start' | 'end' | 'middle';
  const placed = pts.map((p) => ({
    p, x: X(p.tp), y: Y(p.saag), w: mt(labelOf(p), 'saag.pl'), label: labelOf(p),
    rr: p.own ? rc : r, side: 'start' as Side, ly: 0, ox: 0 }));
  // (a name may stand on two lines, split at a space: its widest line is its width)
  const widthOf = (_p: Pt, label: string) => Math.max(...label.split('\n').map((l) => mt(l, 'saag.pl')));
  const twoLines = (name: string): string | null => {
    const w = name.split(' ');
    if (w.length < 2) return null;
    let best = 1, gap = Infinity;
    for (let i = 1; i < w.length; i++) { const d = Math.abs(mt(w.slice(0, i).join(' '), 'saag.pl') - mt(w.slice(i).join(' '), 'saag.pl')); if (d < gap) { gap = d; best = i; } }
    return `${w.slice(0, best).join(' ')}\n${w.slice(best).join(' ')}`;
  };
  // (Each label takes the first place, nearest its own dot, where it stands on nothing: no other label, no dot, no zone word, inside the card. Before,
  //  labels were pushed apart from each other and from one zone word only, so a long label ran across another cause's dot: "Budd–Chiari syndrome"
  //  over the right heart failure dot, with that dot's own label pushed off it (capture, 7 Dec 2026). The candidates are its own side then the other,
  //  at its dot's height, then a step up or down at a time; failing all, the one that covers least.)
  // (a point the engine does not make is marked by its open ring alone: no second line of words about the model under its name)
  const hOf = (q: (typeof placed)[number]) => pl * 1.05 + (q.label.split('\n').length - 1) * pl * 1.1;
  // (a name's x: beside its dot, `ox` further out, or centred over or under it and kept inside the plane)
  const textX = (q: (typeof placed)[number], side: Side, ox: number) =>
    side === 'start' ? q.x + q.rr + f * 0.35 + ox : side === 'end' ? q.x - q.rr - f * 0.35 - ox : Math.min(Math.max(q.x, 2 + q.w / 2), W - 2 - q.w / 2);
  const boxOf = (q: (typeof placed)[number], side: Side, ly: number, ox = q.ox) => {
    const tx = textX(q, side, ox);
    const [x0, x1] = side === 'start' ? [tx, tx + q.w] : side === 'end' ? [tx - q.w, tx] : [tx - q.w / 2, tx + q.w / 2];
    return { x0, x1, y0: ly - pl * 0.7, y1: ly - pl * 0.7 + hOf(q) };
  };
  type Box = { x0: number; x1: number; y0: number; y1: number };
  const hit = (u: Box, v: Box) => Math.max(0, Math.min(u.x1, v.x1) - Math.max(u.x0, v.x0)) * Math.max(0, Math.min(u.y1, v.y1) - Math.max(u.y0, v.y0));
  const pad = f * 0.15, walls: Box[] = [];
  for (const [t, y] of [[ZONE_WORDS.portal, T + ql * 1.15], [ZONE_WORDS.none, T + ph - ql * 0.4]] as const) walls.push({ x0: L + f * 0.4, x1: L + f * 0.4 + mt(t, 'saag.ql'), y0: y - ql * 0.85, y1: y + ql * 0.25 });
  // (a label never stands on a cut-off line: the dotted lines at the SAAG and protein cut-offs are walls too, so "Budd–Chiari syndrome" is not struck through by the protein line)
  walls.push({ x0: xc - 1.5, x1: xc + 1.5, y0: T, y1: T + ph }, { x0: L, x1: L + pw, y0: yc - 1.5, y1: yc + 1.5 });
  // (a place with no area on a name, a dot or a wall is clear; on paper the small push outward that ranks the places is not area)
  const clearCost = (c: number) => (oneLine ? c < 0.5 : c === 0);
  const yLo = T + pl * 0.8, yHi = T + ph - pls * 0.4, step = pl * 0.55;
  placed.sort((a, b) => a.y - b.y);
  const taken: Box[] = [];
  for (const q of placed) {
    const own: 'start' | 'end' = q.x + q.rr + f * 0.35 + q.w <= W ? 'start' : 'end';
    const other: 'start' | 'end' = own === 'start' ? 'end' : 'start';
    const dotsElse = placed.filter((o) => o !== q).map((o) => ({ x0: o.x - o.rr - pad, x1: o.x + o.rr + pad, y0: o.y - o.rr - pad, y1: o.y + o.rr + pad }));
    let best: { side: Side; ly: number; cost: number; label: string; ox: number } | null = null;
    // (the cause's long name first, then its short one where the long one cannot stand clear)
    // (on paper a name is never wrapped: its long name or its short one, on one line)
    const two = oneLine ? null : twoLines(q.p.name);
    for (const label of [...new Set([q.p.name, ...(two ? [two] : []), ...(q.p.short ? [q.p.short] : [])])]) {
      q.label = label; q.w = widthOf(q.p, label);
      for (let k = 0; k <= 24 && !(best && clearCost(best.cost) && best.label === label); k++) {
        const dy = k === 0 ? 0 : (k % 2 ? -1 : 1) * Math.ceil(k / 2) * step;
        // (on paper a name that has no clear place beside its dot stands further out, and a leader says whose it is)
        const outs = oneLine ? [0, 1.5 * f, 3 * f, 5 * f, 8 * f] : [0];
        const sides: Side[] = oneLine ? [own, other, 'middle'] : [own, other];
        for (const ox of outs) for (const side of sides) {
          if (side === 'middle' && ox) continue;
          // (over or under the dot: a step off its middle by the dot's radius and a line)
          const off = side === 'middle' ? (dy >= 0 ? 1 : -1) * (q.rr + pl) : 0;
          const ly = Math.min(Math.max(q.y + dy + off, yLo), yHi), bx = boxOf(q, side, ly, ox);
          if (bx.x0 < 0 || bx.x1 > W) continue;
          const cost = [...dotsElse, ...walls, ...taken].reduce((c, o) => c + hit(bx, o), 0) + ox * 0.001 + (side === 'middle' ? 0.2 : 0);
          if (!best || cost < best.cost) best = { side, ly, cost, label, ox };
          if (clearCost(cost) && ox === 0) break;
        }
      }
      if (best && clearCost(best.cost)) break;
    }
    q.label = best ? best.label : labelOf(q.p); q.w = widthOf(q.p, q.label);
    q.ox = best ? best.ox : 0; q.side = best ? best.side : own; q.ly = best ? best.ly : Math.min(Math.max(q.y, yLo), yHi);
    taken.push(boxOf(q, q.side, q.ly));
  }
  for (const q of placed) {
    dots.push({ cx: q.x, cy: q.y, r: q.p.modeled ? q.rr : q.rr - 0.75, look: !q.p.modeled ? 'saag.ptx' : q.p.own ? 'saag.pt.cur' : 'saag.pt' });
    const tx = textX(q, q.side, q.ox);
    const ln = q.label.split('\n');
    ln.forEach((l, i) => say(tx, q.ly + pl * 0.34 + i * pl * 1.1, l, 'saag.pl', q.side));
    if (oneLine) {
      // (on paper a name that stands off its own dot, or as near another dot as its own, has a leader that ends on its dot: the eye gives a word to the nearest dot, whatever sits between)
      const b = boxOf(q, q.side, q.ly), edge = (o: { x: number; y: number; rr: number }) => Math.hypot(Math.max(b.x0 - o.x, 0, o.x - b.x1), Math.max(b.y0 - o.y, 0, o.y - b.y1)) - o.rr;
      const mine = edge(q), rest = Math.min(Infinity, ...placed.filter((o) => o !== q).map(edge));
      if (mine > f * 0.9 || rest - mine < f * 0.7) {
        // (the leader leaves the name's nearest edge point, or the middle of its near edge, whichever runs clear of every other name and dot)
        const mid = q.side === 'start' ? b.x0 : q.side === 'end' ? b.x1 : (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
        const from = [[Math.min(Math.max(q.x, b.x0), b.x1), Math.min(Math.max(q.y, b.y0), b.y1)], [mid, my], [mid, b.y0 + 1], [mid, b.y1 - 1], [(b.x0 + b.x1) / 2, q.y < my ? b.y0 : b.y1]];
        const others = placed.filter((o) => o !== q);
        const hits = (g: number[], o: (typeof placed)[number]) => {
          const ob = boxOf(o, o.side, o.ly);
          return leadHitsBox(g, [ob.x0 - 1, ob.y0 - 1, ob.x1 + 1, ob.y1 + 1]) || segDisc(g, o.x, o.y) < o.rr + 1;
        };
        const through = (g: number[]) => others.some((o) => hits(g, o));
        for (const [ex, ey] of from) {
          const dd = Math.hypot(q.x - ex!, q.y - ey!), g = [ex!, ey!, q.x - ((q.x - ex!) / dd) * (q.rr + 1), q.y - ((q.y - ey!) / dd) * (q.rr + 1)];
          if (dd > q.rr + 2 && !through(g)) { lines.push({ pts: g, look: 'saag.axis' }); break; }
        }
      }
    }
  }
  if (read) {
    const rl = wrapWords(read, W, px('saag.read'), wt('saag.read'), meas, 4), rh = px('saag.read') * 1.32;
    rl.forEach((l, i) => say(0, y + px('saag.read') * 0.9 + i * rh, l, 'saag.read'));
    y += rl.length * rh + f * 0.3;
  }
  if (whys && !read) {
    const wh = px('saag.read') * 1.32;
    for (const w of WHYS) { const ls = wrapWords(w, W, px('saag.read'), wt('saag.read'), meas, 3); ls.forEach((l, i) => say(0, y + px('saag.read') * 0.9 + i * wh, l, 'saag.read')); y += ls.length * wh + f * 0.25; }
  }
  if (source) {
    const sl = wrapWords(SOURCE, W, px('saag.src'), wt('saag.src'), meas, 2);
    sl.forEach((l, i) => say(0, y + px('saag.src') * (0.9 + i * 1.3), l, 'saag.src'));
    y += sl.length * px('saag.src') * 1.3;
  }
  return { texts, rects, lines, dots, H: Math.ceil(y + f * 0.2), plot: { L, T, pw, ph } };
}
