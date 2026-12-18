// A printed name never sits on a vessel stroke (owner, 17 Dec 2026, review of the 12 core talks, "labels on vessels"; the notes proof's rule 4: 3 or more cells of the figure's strong-ink grid under
// its letters). names-dom.ts clearNames, once no two names meet, slides a name that is on a stroke to the nearest spot within INK_LINES of its lines that covers fewer, its leader redrawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnAll, FAR_INK_LINES, LEAVE_LINES, layNames, PRINT_STAY, STROKE_CELLS } from '../src/ui/deck/figures/names-dom.ts';
import { parseInkAttr } from '../src/ui/deck/figures/wrap.ts';
import { E, parse } from './helpers-svg-dom.ts';

const W = 160, H = 155;
/** A figure 818 x 792 whose strong-ink grid is one vertical stripe (columns 78 to 81, a vessel), with one name standing on the stripe, its point on the stripe too. */
function figure(cols: number[] = [78, 79, 80, 81], anchor = '414 307'): string {
  const bits = new Uint8Array(Math.ceil((W * H) / 8));
  for (let y = 0; y < H; y++) for (const x of cols) { const i = y * W + x; bits[i >> 3]! |= 1 << (i & 7); }
  const ink = `${W},${H},${Buffer.from(bits).toString('base64')}`;
  const text = (halo: boolean): string => `<text x="372" y="312" font-size="13" font-weight="600" fill="${halo ? 'rgba(255,255,255,0.9)' : '#222'}"${halo ? ' stroke="#fff" stroke-width="3"' : ''}>Hepatic vein 7</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 818 792" width="818" height="792" data-ink="${ink}"><image href="x" x="0" y="0" width="818" height="792"/>`
    + `<g data-name="370 299 104 17 13" data-anchor="${anchor}">${text(true)}${text(false)}</g></svg>`;
}
const cells = (svg: E): number => {
  const g = svg.children.find((k) => k.getAttribute('data-name') != null)!, [x, y, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as number[];
  const grid = parseInkAttr(svg.getAttribute('data-ink'))!;
  let n = 0;
  for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) {
    const cx = ((i + 0.5) * 818) / grid.w, cy = ((j + 0.5) * 792) / grid.h;
    if (cx >= x! && cx <= x! + w! && cy >= y! && cy <= y! + h! && grid.grid[j * grid.w + i]) n++;
  }
  return n;
};
function laid(mm: number, cols?: number[], anchor?: string): E {
  const svg = parse(figure(cols, anchor)), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  columnAll(root as unknown as Element, PRINT_STAY);
  layNames(svg as unknown as Element, mm, undefined, undefined, '', PRINT_STAY);
  return svg;
}

test('the fixture name stands on the stripe as the app set it', () => {
  const svg = parse(figure());
  assert.ok(cells(svg) >= STROKE_CELLS, `${cells(svg)} cells`);
});

test('a name on a vessel stroke is slid off it, keeps a leader to its point, and stays on the figure', () => {
  for (const mm of [80, 110]) {
    const svg = laid(mm);
    assert.ok(cells(svg) < STROKE_CELLS, `at ${mm} mm: ${cells(svg)} cells under the name`);
    const g = svg.children.find((k) => k.getAttribute('data-name') != null)!;
    assert.ok(svg.children.some((k) => k.tagName === 'line' && k.getAttribute('data-for') != null) || g.getAttribute('data-anchor') != null, 'the name still points at its vessel');
  }
});

test('a name whose calm place lies further than INK_LINES (a band of ink 12 cells wide, its point further down the band) is still slid off it, within FAR_INK_LINES of where the app set it, its leader kept (17 Dec 2026, non-core notes review: names left on vessels and tissue)', () => {
  const band = Array.from({ length: 12 }, (_, k) => 74 + k);
  for (const mm of [80, 110]) {
    const svg = laid(mm, band, '414 640'), g = svg.children.find((k) => k.getAttribute('data-name') != null)!;
    assert.ok(cells(svg) < STROKE_CELLS, `at ${mm} mm: ${cells(svg)} cells under the name`);
    const [x, y, w, h] = g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number], f = Number(g.getAttribute('data-name')!.split(' ')[4]);
    const moved = Math.hypot(x + w / 2 - (370 + 52), y + h / 2 - (299 + 8.5)) / (1.25 * f);
    assert.ok(moved <= FAR_INK_LINES + 0.05, `at ${mm} mm: moved ${moved.toFixed(1)} lines`);
    assert.ok(svg.children.some((k) => k.tagName === 'line' && k.getAttribute('data-for') != null) || g.getAttribute('data-anchor') != null, 'the name still points at its vessel');
  }
});

/** An organ's caption ("RIGHT ATRIUM", one text each for halo and ink, letter-spaced capitals) with a vertical stripe of ink, `cols` wide, through its middle. */
function captionFigure(cols: number[]): string {
  const bits = new Uint8Array(Math.ceil((W * H) / 8));
  for (let y = 0; y < H; y++) for (const x of cols) { const i = y * W + x; bits[i >> 3]! |= 1 << (i & 7); }
  const ink = `${W},${H},${Buffer.from(bits).toString('base64')}`;
  const text = (halo: boolean): string => `<text x="370" y="312" dominant-baseline="central" font-weight="600" font-size="12" fill="${halo ? 'rgba(0,0,0,0)' : '#222'}"${halo ? ' stroke="#fff" stroke-width="4.5"' : ''} letter-spacing="0.7">RIGHT ATRIUM</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 818 792" width="818" height="792" data-ink="${ink}"><image href="x" x="0" y="0" width="818" height="792"/>`
    + `<g data-name="370 304.5 95.3 15 12" data-anchor="417 312">${text(true)}${text(false)}</g></svg>`;
}

test('an organ caption stays on its organ, one line, where the app set it, even across a rod (owner, 17 Dec 2026: organ names read better on their organ than moved off with a leader)', () => {
  const rod = Array.from({ length: 12 }, (_, k) => 76 + k);
  const svg = parse(captionFigure(rod)), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
  pic.className = 'fig-pic'; pic.append(svg); root.append(pic);
  columnAll(root as unknown as Element, PRINT_STAY);
  layNames(svg as unknown as Element, 100, undefined, undefined, '', PRINT_STAY);
  const g = svg.children.find((k) => k.getAttribute('data-name') != null)!, [, y] = g.getAttribute('data-name')!.split(' ').map(Number) as number[];
  assert.ok(Math.abs(y! - 304.5) < 30 && g.children.length === 2 && !svg.children.some((k) => k.tagName === 'line' && k.getAttribute('data-for') != null), 'one line, same height, no leader');
});

test('a name that stands on the structure it names, on a vessel as broad as 12 or 60 cells, is slid off it to the nearest bare paper within LEAVE_LINES, its leader kept (owner, 18 Dec 2026, final review item 7: names on vessels in printed figures; the 17 Dec "stays on its structure" rule gave way: a name over a stroke is the fault)', () => {
  for (const cols of [12, 60]) {
    const band = Array.from({ length: cols }, (_, k) => (cols === 12 ? 74 : 50) + k);
    for (const mm of [80, 110]) {
      const svg = laid(mm, band), g = svg.children.find((k) => k.getAttribute('data-name') != null)!;
      assert.ok(cells(svg) < STROKE_CELLS, `${cols} cells wide, ${mm} mm: ${cells(svg)} cells under the name`);
      const [x, y, w, h, f] = g.getAttribute('data-name')!.split(' ').map(Number) as [number, number, number, number, number];
      assert.ok(Math.hypot(x + w / 2 - 422, y + h / 2 - 307.5) / (1.25 * f) <= LEAVE_LINES + 0.05, `${cols} cells wide, ${mm} mm: moved too far`);
      assert.ok(svg.children.some((k) => k.tagName === 'line' && k.getAttribute('data-for') != null) || g.getAttribute('data-anchor') != null, 'the name still points at its vessel');
    }
  }
});
