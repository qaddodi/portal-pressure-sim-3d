// The fluid balance card's top half (Mohammad's pick, 9 Dec 2026: round 4, variation 4 "Named with values", docs/approved/fluid-balance-card.md): the Starling equation in symbols,
// centred; the net filtration in a line under it; then the sinusoid drawn along its length, the lumen in the pressure colours from the sinusoid to the central vein, its fenestrated
// endothelium (open pores in pairs, sieve plates, fewer as the wall capillarizes, a basement membrane showing under it), the space of Disse and the hepatocyte plate. Four arrows of
// one length cross the wall, each named with its symbol and its value (Pc and σπi out, Pi and σπc in), and a heavier Net arrow; σ and Net are named in the plate. Every word and
// arrow on the drawing wears the figure labels' dark halo (label-halo), so it stands off the pressure colours. Pure: shapes into `out`, returns the height used.
import type { ChartCtx } from '../Chart.tsx';
import type { Rgba } from '../colour.ts';
import type { Shape } from '../scene.ts';
import { slabR } from '../slab.ts';
import { measure } from '../measure.ts';
import { measureMath, MI } from '../math-metrics.ts';
import { EQ_WEIGHT } from '../../type-faces.ts';
import { paperSize } from '../paper-ink.ts';
import { pressureColour } from '../profile/pressure-colour.ts';
import { NOT_SHOWN } from '../fmt.ts';
import { starlingShown, type Forces } from './model.ts';

const a = (c: Rgba, k: number): Rgba => [c[0], c[1], c[2], c[3] * k];
const f1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
/** the arrows' places across the strip, as shares of its width: Pc, Pi, σπc, σπi, then Net */
export const ARROW_AT = [0.08, 0.3, 0.52, 0.74, 0.9] as const;
/** the halo under a drawn word or arrow, px (the figure labels': 3 × LABEL_K 1.5) */
export const HALO_W = 4.5;

/** The colours the top half draws in, per look (the dark look's are the mock's: albumin amber, the endothelium's lilac for σ, the lymph's light green for Net; a light look takes the
 *  deeper ink of each, so the words keep their contrast on a light card). */
export function wallInks(c: ChartCtx) {
  const pal = c.pal, tk = (...names: string[]) => { for (const n of names) if (pal.has(n)) return pal.tok(n); return pal.tok('text'); };
  const dark = pal.dark;
  return {
    text: pal.tok('text'), text2: pal.tok('text-2'), text3: pal.tok('text-3'),
    halo: tk('label-halo', 'surface'),
    alb: dark ? tk('albumin') : tk('sv-gl-albumin-edge', 'albumin'),
    sigma: dark ? tk('sv-gl-endo-sheet', 'sv-gl-endothelium') : tk('sv-gl-endo-edge', 'sv-gl-endothelium'),
    net: dark ? tk('sv-gl-lymph-hi', 'ok-ink') : tk('ok-ink'),
    endo: dark ? tk('sv-gl-endo-sheet', 'sv-gl-endothelium') : tk('sv-gl-endothelium', 'sv-gl-endo-sheet'),
    base: tk('sv-gl-basement'), disse: tk('sv-disse'), hep: tk('sv-hepatocyte', 'pz-hepatocyte'),
  };
}

interface Tok { s: string; sub?: string; col?: Rgba; key?: string }

/** The top half from y (px), W wide, u px to the mock's px (the card's text size over 13). F null: the equation and the wall with no arrows, every number a dash, the same height. */
export function wallBlock(out: Shape[], F: Forces | null, c: ChartCtx, W: number, u: number, y0: number, prot: number | null = null): number {
  const K = wallInks(c), S = F ? starlingShown(F) : null;
  const halo = { color: K.halo, w: HALO_W };
  const text = (x: number, y: number, s: string, size: number, weight: number, color: Rgba, anchor: 'start' | 'middle' | 'end' = 'start', o: { halo?: boolean; font?: 'math' } = {}) =>
    // (an equation's letters are one weight wherever they are set: math-metrics.ts EQ_WEIGHT)
    out.push({ k: 'text', x, y, s, size, weight: o.font === 'math' ? EQ_WEIGHT : weight, color, anchor, baseline: 'alphabetic', ...(o.font ? { font: o.font } : {}), ...(o.halo ? { halo } : {}) });

  // ── the equation, in symbols, centred (equation-centred.md); each term set on its own, centred on its measured width, so nothing strips the spaces round an operator ──
  const eqSize = paperSize(22 * u, c.paper), subK = 0.68, subSize = Math.max(12, eqSize * subK), subDy = eqSize * 0.22;
  const op = (s: string): Tok => ({ s: ` ${s} ` });
  const toks: Tok[] = [
    { s: '(' }, { s: MI.P, sub: MI.c }, op('−'), { s: MI.P, sub: MI.i }, { s: ')' }, op('−'),
    { s: MI.sigma, col: K.sigma }, { s: ' (' }, { s: MI.pi, sub: MI.c, col: K.alb }, op('−'), { s: MI.pi, sub: MI.i, col: K.alb }, { s: ')' },
  ];
  const ws = toks.map((t) => measureMath(t.s, eqSize) + (t.sub ? measureMath(t.sub, subSize) + eqSize * 0.02 : 0));
  const eqW = ws.reduce((p, q) => p + q, 0), eqBase = y0 + 21 * u;
  let x = W / 2 - eqW / 2;
  toks.forEach((t, j) => {
    const col = t.col ?? K.text, main = measureMath(t.s, eqSize), trimmed = t.s.replace(/ /g, '');
    if (t.sub) {
      text(x, eqBase, trimmed, eqSize, 400, col, 'start', { font: 'math' });
      text(x + main + eqSize * 0.02, eqBase + subDy, t.sub, subSize, 400, col, 'start', { font: 'math' });
    } else text(x + ws[j]! / 2, eqBase, trimmed, eqSize, 400, col, 'middle', { font: 'math' });
    x += ws[j]!;
  });

  // ── the net filtration, one line, centred: "Net filtration 5.8 mmHg out" ──
  const nBase = y0 + 52 * u, sm = 13 * u, big = paperSize(17 * u, c.paper);
  const netWord = S ? f1(Math.abs(S.net)) : NOT_SHOWN, dirWord = S && S.net < 0 ? ' mmHg in' : ' mmHg out';
  const w1 = measure('Net filtration', sm, 500) + 0.3 * sm, w2 = measure(netWord, big, 600), w3 = measure(dirWord, sm, 500), nx = W / 2 - (w1 + w2 + w3) / 2;
  text(nx, nBase, 'Net filtration', sm, 500, K.text3);
  text(nx + w1, nBase, netWord, big, 600, K.net);
  text(nx + w1 + w2, nBase, dirWord, sm, 500, K.text3);

  // ── the lumen's two ends ──
  const eBase = y0 + 80 * u, es = 12 * u;
  const end = (xe: number, name: string, v: number | null | undefined, anchor: 'start' | 'end') => {
    const val = v == null ? NOT_SHOWN : f1(v), wn = measure(name, es, 500) + 0.28 * es, wv = measure(val, es, 600);
    const x0 = anchor === 'start' ? xe : xe - wn - wv;
    text(x0, eBase, name, es, 500, K.text3);
    text(x0 + wn, eBase, val, es, 600, K.text);
  };
  end(0, 'Sinusoid', F?.sin, 'start');
  end(W, 'Central vein', F?.cv, 'end');

  // ── the sinusoid ──
  const vy = y0 + 87 * u, vh = 46 * u, wall = vy + vh, disseH = 11 * u, hepH = 26 * u;
  const shut = F ? Math.min(1, Math.max(0, (F.sigma - 0.1) / 0.5)) : 0;
  // (the lumen and the two tissue bands reach the picture's sides: one rounded clip over them, no square-cornered slab in the figure (slab.ts))
  out.push({ k: 'clip', x: 0, y: vy, w: W, h: vh + disseH + hepH, r: slabR(W, vh + disseH + hepH) });
  out.push({ k: 'rect', x: 0, y: wall, w: W, h: disseH, fill: a(K.disse, 0.14) });
  out.push({ k: 'rect', x: 0, y: wall + disseH, w: W, h: hepH, fill: a(K.hep, 0.2) });
  const cells = Math.max(3, Math.round(W / (34 * u)));
  for (let i = 1; i < cells; i++) out.push({ k: 'line', x1: (i * W) / cells, y1: wall + disseH + 2 * u, x2: (i * W) / cells, y2: wall + disseH + hepH - 2 * u, pen: { color: a(K.text, 0.08), w: 1 } });
  // the lumen: the pressure colours from the sinusoid's to the central vein's (a strip of columns blended on the GPU, as the ladder's vessels are)
  const p0 = F?.sin ?? F?.pc ?? 10, p1 = F?.cv ?? p0, N = 24, xs: number[] = [], ys: number[] = [], cs: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, col = pressureColour(c.look, p0 + (p1 - p0) * t);
    xs.push(t * W); ys.push(vy, wall); cs.push(...col, ...col);
  }
  out.push({ k: 'grid', rows: 2, xs, ys, cs });
  out.push({ k: 'line', x1: 0, y1: vy + 1, x2: W, y2: vy + 1, pen: { color: K.endo, w: 2 } });
  out.push({ k: 'unclip' });
  // the endothelium, a band across the wall; under it the basement membrane, as dense as the wall is capillarized
  out.push({ k: 'rect', x: 0, y: wall - 3 * u, w: W, h: 6 * u, fill: K.endo });
  if (shut > 0.02) out.push({ k: 'rect', x: 0, y: wall + 4 * u, w: W, h: 2 * u, fill: a(K.base, Math.min(0.85, shut)) });
  // the sieve plates: pairs of open pores through the endothelium, fewer as the wall capillarizes (nine pairs in a healthy liver, one at full capillarization), kept off the arrows
  const xsA = ARROW_AT.map((f) => f * W), plates = Math.max(1, Math.round(9 * (1 - shut)));
  for (let k = 0; k < plates; k++) {
    let cx = ((k + 0.5) / plates) * W;
    for (const ax of xsA) if (Math.abs(cx - ax) < 15 * u) cx = ax + (cx < ax ? -15 : 15) * u;
    for (const dx of [-4, 4]) out.push({ k: 'rect', x: cx + (dx - 2) * u, y: wall - 3 * u, w: 4 * u, h: 6 * u, fill: K.halo });
  }

  // ── the arrows: one length, a shaft and a notched head, each on the dark halo; dir +1 out of the lumen (down), −1 in ──
  const arrow = (x0: number, dir: 1 | -1, col: Rgba, o: { len?: number; w?: number; hw?: number; hl?: number } = {}) => {
    const len = (o.len ?? 40) * u, sw = (o.w ?? 2.6) * u, hw = (o.hw ?? 6.5) * u, hl = (o.hl ?? 9) * u;
    const y1 = wall - (dir * len) / 2, y2 = wall + (dir * len) / 2, yn = y2 - dir * hl * 0.55;
    const head = [x0, y2, x0 - hw, y2 - dir * hl, x0, yn, x0 + hw, y2 - dir * hl];
    out.push({ k: 'line', x1: x0, y1, x2: x0, y2: yn, pen: { color: K.halo, w: sw + 4, cap: 'round' } });
    out.push({ k: 'path', pts: head, closed: true, fill: K.halo, pen: { color: K.halo, w: 4, join: 'round' } });
    out.push({ k: 'line', x1: x0, y1, x2: x0, y2: yn + dir, pen: { color: col, w: sw, cap: 'round' } });
    out.push({ k: 'path', pts: head, closed: true, fill: col, pen: { color: col, w: 1, join: 'round' } });
  };
  const symSize = Math.max(16 * u, 12 / subK), symSub = Math.max(12, symSize * subK);
  const sym = (x0: number, yb: number, main: string, sub: string, col: Rgba) => {
    text(x0, yb, main, symSize, 400, col, 'start', { font: 'math', halo: true });
    text(x0 + measureMath(main, symSize) + symSize * 0.02, yb + symSize * 0.22, sub, symSub, 400, col, 'start', { font: 'math', halo: true });
  };
  const forces: [1 | -1, Rgba, string, string, number | null][] = [
    [1, K.text, MI.P, MI.c, S?.pc ?? null], [-1, K.text, MI.P, MI.i, S?.pi ?? null],
    [-1, K.alb, MI.sigma + MI.pi, MI.c, S?.spc ?? null], [1, K.alb, MI.sigma + MI.pi, MI.i, S?.spi ?? null],
  ];
  if (F) {
    forces.forEach(([dir, col, m, sub, v], j) => {
      const ax = xsA[j]!;
      arrow(ax, dir, col);
      sym(ax + 10 * u, vy + 18 * u, m, sub, col);
      text(ax + 10 * u, vy + 35 * u, v == null ? NOT_SHOWN : f1(v), 13 * u, 600, K.text, 'start', { halo: true });
    });
    arrow(xsA[4]!, S!.net < 0 ? -1 : 1, K.net, { w: 3.4, hw: 7.5, hl: 10 });
  }
  // σ and Net, named in the plate
  const lb = wall + 33 * u, ls = 13 * u;
  const netS = `Net ${S ? f1(Math.abs(S.net)) : NOT_SHOWN}`;
  text(Math.min(xsA[4]!, W - measure(netS, ls, 600) / 2 - 2), lb, netS, ls, 600, K.net, 'middle', { halo: true });
  const sw0 = measure('σ ', 12 * u, 500);
  text(6 * u, lb, 'σ ', 12 * u, 500, K.text3, 'start', { halo: true });
  text(6 * u + sw0, lb, S ? f1(S.sigma) : NOT_SHOWN, 12 * u, 600, K.sigma, 'start', { halo: true });
  // the lymph's protein, in the same band between them (Mohammad, 10 Dec 2026, option 3: docs/approved/fluid-balance-card.md): the share of the plasma's that the lymph carries, the sieve's own answer
  // (σ 0.1 lets nearly all of it through: 91 %; σ 0.5, a capillarized wall, holds back half). Centred in the room the two leave; the words step down
  // (Lymph protein, Protein, the figure alone) as it narrows.
  const pv = prot == null ? NOT_SHOWN : `${Math.round(prot * 100)}%`, ps = 12 * u;
  const room0 = 6 * u + sw0 + measure(S ? f1(S.sigma) : NOT_SHOWN, ps, 600) + 10 * u;
  const netW = measure(netS, ls, 600), room1 = Math.min(xsA[4]!, W - netW / 2 - 2) - netW / 2 - 10 * u;
  for (const word of ['Lymph protein ', 'Protein ', '']) {
    const w0 = measure(word, ps, 500), wv = measure(pv, ps, 600), tot = w0 + wv;
    if (tot > room1 - room0 && word !== '') continue;
    const x0 = Math.max(room0, (room0 + room1) / 2 - tot / 2);
    if (word) text(x0, lb, word, ps, 500, K.text3, 'start', { halo: true });
    text(x0 + w0, lb, pv, ps, 600, K.text, 'start', { halo: true });
    break;
  }
  return wall + disseH + hepH - y0;
}

/** The top half's sentence for a screen reader. */
export function wallLabel(F: Forces | null): string {
  if (!F) return '';
  const S = starlingShown(F);
  const at = (v: number | null) => (v == null ? 'not shown' : f1(v));
  return `Starling forces across the sinusoid wall, mmHg: Pc ${f1(S.pc)} minus Pi ${f1(S.pi)}, minus sigma ${f1(S.sigma)} times the oncotic gradient `
    + `(sigma pi c ${f1(S.spc)}, sigma pi i ${f1(S.spi)}): net filtration ${f1(Math.abs(S.net))} ${S.net < 0 ? 'inward' : 'outward'}. `
    + `Sinusoid ${at(F.sin)}, central vein ${at(F.cv)}.`;
}
