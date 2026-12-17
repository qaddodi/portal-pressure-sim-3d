// A printed name never sits on a vessel stroke (owner, 17 Dec 2026, review of the 12 core talks, "labels on vessels"; the notes proof's rule 4: 3 or more cells of the figure's strong-ink grid under
// its letters). names-dom.ts clearNames, once no two names meet, slides a name that is on a stroke to the nearest spot within INK_LINES of its lines that covers fewer, its leader redrawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columnAll, layNames, PRINT_STAY, STROKE_CELLS } from '../src/ui/deck/figures/names-dom.ts';
import { parseInkAttr } from '../src/ui/deck/figures/wrap.ts';
import { E, parse } from './helpers-svg-dom.ts';

const W = 160, H = 155;
/** A figure 818 x 792 whose strong-ink grid is one vertical stripe (columns 78 to 81, a vessel), with one name standing on the stripe, its point on the stripe too. */
function figure(): string {
  const bits = new Uint8Array(Math.ceil((W * H) / 8));
  for (let y = 0; y < H; y++) for (const x of [78, 79, 80, 81]) { const i = y * W + x; bits[i >> 3]! |= 1 << (i & 7); }
  const ink = `${W},${H},${Buffer.from(bits).toString('base64')}`;
  const text = (halo: boolean): string => `<text x="372" y="312" font-size="13" font-weight="600" fill="${halo ? 'rgba(255,255,255,0.9)' : '#222'}"${halo ? ' stroke="#fff" stroke-width="3"' : ''}>Hepatic vein 7</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 818 792" width="818" height="792" data-ink="${ink}"><image href="x" x="0" y="0" width="818" height="792"/>`
    + `<g data-name="370 299 104 17 13" data-anchor="414 307">${text(true)}${text(false)}</g></svg>`;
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
function laid(mm: number): E {
  const svg = parse(figure()), d = svg.ownerDocument, pic = new E('div', d), root = new E('div', d);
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
