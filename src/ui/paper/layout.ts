// The paper figure's page, in millimeters: panels, label columns that never overlap, leaders that do not cross, the key and the scale. Pure (tests/paper-figure.test.ts).
import type { Labels } from './options.ts';

/** Elsevier's artwork widths (single and double column). */
export const WIDTH_MM = { one: 90, two: 190 } as const;
export const DPI = 600;
export const PX_PER_MM = DPI / 25.4;
/** 7 pt, the journals' usual lettering size, as a height in mm. */
export const PT7 = (7 / 72) * 25.4;
export const LINE_MM = PT7 * 1.18;
/** The room between two panels, between a column and the figure, and between two labels. */
const PANEL_GAP = 4, COL_GAP = 1.5, ROW_GAP = 0.6;
/** The tallest a figure is drawn, mm (a journal page's text is about 240 mm high). */
export const MAX_FIG_H = 190;

export interface Anchor {
  key: string; text: string;
  /** where on the figure, as a share of its crop (0..1) */
  x: number; y: number;
  area?: boolean;
}
export interface PanelIn { letter?: string; under?: string; anchors: readonly Anchor[] }
export interface LayoutIn {
  widthMm: number;
  /** the crop's width over its height */
  aspect: number;
  panels: readonly PanelIn[];
  labels: Labels;
  /** the pressure scale under the figure */
  scale: boolean;
  /** a run of words' width in mm at 7 pt */
  measure(text: string): number;
}
export interface Words { x: number; y: number; text: string; align: 'left' | 'right' | 'center'; bold?: boolean }
export interface Leader { x1: number; y1: number; x2: number; y2: number; key: string; panel: number }
export interface Page {
  w: number; h: number;
  figures: { x: number; y: number; w: number; h: number }[];
  words: Words[];
  leaders: Leader[];
  dots: { x: number; y: number }[];
  scale: { x: number; y: number; w: number; h: number } | null;
}

/** `text` on lines no wider than `max` (a single word longer than that stands on a line of its own). */
export function wrap(text: string, max: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const w of text.split(' ')) {
    const last = out[out.length - 1];
    if (last !== undefined && measure(`${last} ${w}`) <= max) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out;
}

interface Item { a: Anchor; lines: string[]; h: number; ax: number; ay: number; y: number }

/** Each label's middle as near its anchor's height as the column allows, none over another, all inside `top`..`bottom`. The order given is kept. */
export function stack<T extends { h: number; ay: number; y: number }>(items: T[], top: number, bottom: number): void {
  let edge = top;
  for (const it of items) { it.y = Math.max(it.ay, edge + it.h / 2); edge = it.y + it.h / 2 + ROW_GAP; }
  edge = bottom;
  for (let i = items.length - 1; i >= 0; i--) { const it = items[i]!; it.y = Math.min(it.y, edge - it.h / 2); edge = it.y - it.h / 2 - ROW_GAP; }
}

const side = (p: number, q: number, r: number, s: number, t: number, u: number): number => Math.sign((r - p) * (u - q) - (s - q) * (t - p));
/** Whether two straight leaders cross. */
export const crosses = (a: Omit<Leader, 'key' | 'panel'>, b: Omit<Leader, 'key' | 'panel'>): boolean =>
  side(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1) * side(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2) < 0 && side(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1) * side(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2) < 0;

/** The number each named thing wears, top of the figure to the bottom, the same in every panel. */
export function numbering(panels: readonly PanelIn[]): { key: string; text: string; n: number }[] {
  const seen = new Map<string, Anchor>();
  for (const p of panels) for (const a of p.anchors) if (!seen.has(a.key)) seen.set(a.key, a);
  return [...seen.values()].sort((a, b) => a.y - b.y || a.x - b.x).map((a, i) => ({ key: a.key, text: a.text, n: i + 1 }));
}

export function layout(o: LayoutIn): Page {
  const n = o.panels.length, across = n > 1 && o.widthMm >= WIDTH_MM.two;
  const pw = across ? (o.widthMm - PANEL_GAP * (n - 1)) / n : o.widthMm;
  const key = o.labels === 'numbers' ? numbering(o.panels) : [];
  const shown = (a: Anchor): string => (o.labels === 'numbers' ? String(key.find((k) => k.key === a.key)!.n) : a.text);
  const texts = o.panels.flatMap((p) => p.anchors.map(shown));
  const widest = texts.length ? Math.max(...texts.map(o.measure)) : 0;
  // (the label column: as wide as its longest word needs, at most a share of the panel, wrapping past that)
  const word = Math.max(0, ...texts.flatMap((t) => t.split(' ')).map(o.measure));
  const share = o.labels === 'numbers' ? 0.12 : pw < 100 ? 0.21 : 0.17;
  const col = o.labels === 'none' || !texts.length ? 0 : Math.max(word, Math.min(widest, pw * share)) + 0.5;
  const pad = col ? col + COL_GAP : 0;
  let fw = pw - 2 * pad, fh = fw / o.aspect;
  if (fh > MAX_FIG_H) { fh = MAX_FIG_H; fw = fh * o.aspect; }
  const inset = (pw - fw) / 2;
  const page: Page = { w: o.widthMm, h: 0, figures: [], words: [], leaders: [], dots: [], scale: null };
  let top = 0, rowBottom = 0;
  o.panels.forEach((p, pi) => {
    const px = across ? pi * (pw + PANEL_GAP) : 0, py = across ? 0 : top;
    const head = p.letter ? LINE_MM + 1 : 0;
    const fx = px + inset, fy = py + head;
    page.figures.push({ x: fx, y: fy, w: fw, h: fh });
    if (p.letter) page.words.push({ x: px, y: py + LINE_MM / 2, text: p.letter, align: 'left', bold: true });
    if (col) {
      const items: Item[] = p.anchors.map((a) => {
        const lines = wrap(shown(a), col, o.measure);
        return { a, lines, h: lines.length * LINE_MM, ax: fx + a.x * fw, ay: fy + a.y * fh, y: 0 };
      });
      const sides = [items.filter((i) => i.a.x < 0.5), items.filter((i) => i.a.x >= 0.5)];
      // (a column with more words than the figure is high gives its most central ones to the other)
      const tall = (l: Item[]): number => l.reduce((s, i) => s + i.h + ROW_GAP, 0);
      for (const [from, to] of [[0, 1], [1, 0]] as const) {
        while (tall(sides[from]!) > fh && sides[from]!.length > 1 && tall(sides[to]!) + LINE_MM < tall(sides[from]!)) {
          const m = [...sides[from]!].sort((a, b) => Math.abs(a.a.x - 0.5) - Math.abs(b.a.x - 0.5))[0]!;
          sides[from]!.splice(sides[from]!.indexOf(m), 1); sides[to]!.push(m);
        }
      }
      sides.forEach((list, s) => {
        const inner = s === 0 ? fx - COL_GAP : fx + fw + COL_GAP;
        const leader = (i: Item): Leader => ({ x1: inner + (s === 0 ? 0.6 : -0.6), y1: i.y, x2: i.ax, y2: i.ay, key: i.a.key, panel: pi });
        list.sort((a, b) => a.ay - b.ay || a.ax - b.ax);
        stack(list, fy, fy + fh);
        // (two leaders that cross trade places: each swap shortens the pair, so it ends)
        for (let pass = 0, again = true; again && pass < 40; pass++) {
          again = false;
          for (let i = 0; i < list.length && !again; i++) for (let j = i + 1; j < list.length && !again; j++) {
            if (crosses(leader(list[i]!), leader(list[j]!))) { [list[i], list[j]] = [list[j]!, list[i]!]; stack(list, fy, fy + fh); again = true; }
          }
        }
        for (const i of list) {
          i.lines.forEach((t, k) => page.words.push({ x: inner, y: i.y - i.h / 2 + LINE_MM * (k + 0.5), text: t, align: s === 0 ? 'right' : 'left' }));
          page.leaders.push(leader(i));
          if (i.a.area) page.dots.push({ x: i.ax, y: i.ay });
        }
      });
    }
    let bottom = fy + fh;
    if (p.under) {
      // (two gradients wider than their panel stand one under the other)
      const lines = o.measure(p.under) > pw ? p.under.split(/ {2,}/) : [p.under];
      lines.forEach((text, k) => page.words.push({ x: px + pw / 2, y: bottom + 1 + LINE_MM * (k + 0.5), text, align: 'center' }));
      bottom += 1 + LINE_MM * lines.length;
    }
    rowBottom = Math.max(rowBottom, bottom);
    top = bottom + PANEL_GAP;
  });
  let h = rowBottom;
  if (o.scale) {
    const w = Math.min(60, o.widthMm * 0.6);
    page.scale = { x: (o.widthMm - w) / 2, y: h + 2, w, h: 2 };
    h += 2 + 2 + 2 * LINE_MM + 0.6;
  }
  if (key.length) {
    // (the key under the figure, in as many columns as hold its widest line)
    const lines = key.map((k) => `${k.n}  ${k.text}`), need = Math.max(...lines.map(o.measure)) + 3;
    const cols = Math.max(1, Math.min(4, Math.floor(o.widthMm / need))), rows = Math.ceil(lines.length / cols);
    lines.forEach((t, i) => page.words.push({ x: Math.floor(i / rows) * (o.widthMm / cols), y: h + 2.5 + LINE_MM * ((i % rows) + 0.5), text: t, align: 'left' }));
    h += 2.5 + LINE_MM * rows;
  }
  page.h = h + 0.5;
  return page;
}
