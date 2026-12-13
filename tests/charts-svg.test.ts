// A chart's frame written as SVG for paper (src/ui/charts/svg.ts; the speaker notes print each slide's own chart, owner 1 Dec 2026). Every chart kind's gallery specimens are written
// and read back: every word of the frame is in the picture once (twice with its halo), every clip is closed, no colour runs out of range, a unit's leading space is kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { PAPER_COL_MM, PAPER_TEXT_PT, frameSvg, journalFrame, samePicture, idPrefix, svgColour } from '../src/ui/charts/svg.ts';
import { PAPERS, MARGINS, GAP } from '../src/ui/deck/notes-pages.ts';
import type { Frame, TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf } from './charts-helpers.ts';

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const count = (s: string, sub: string) => s.split(sub).length - 1;

test('every specimen of every chart kind is written whole: its words, its shapes, its clips closed', () => {
  let n = 0;
  for (const k of CHARTS) for (const sp of k.specimens ?? []) {
    const f = sp.build(ctxOf('light', 330));
    const svg = frameSvg(f, 'x');
    n++;
    assert.match(svg, new RegExp(`^<svg [^>]*viewBox="0 0 ${Math.round(f.w * 100) / 100} `), `${k.kind}/${sp.id}: the frame's own box`);
    assert.equal(count(svg, '<g clip-path='), count(svg, '</g>'), `${k.kind}/${sp.id}: every clip is closed`);
    for (const t of f.shapes.filter((s): s is TextShape => s.k === 'text')) {
      const w = esc(t.upper ? t.s.toUpperCase() : t.s);
      assert.ok(svg.includes(`>${w}</text>`), `${k.kind}/${sp.id}: "${t.s}" is in the picture`);
    }
    const drawn = f.shapes.filter((s) => s.k !== 'text' && s.k !== 'clip' && s.k !== 'unclip').length;
    assert.ok(drawn === 0 || /<(rect|line|path|circle)\b/.test(svg), `${k.kind}/${sp.id}: its shapes are drawn`);
    for (const m of svg.matchAll(/rgba\((\d+),(\d+),(\d+),([\d.]+)\)/g)) {
      assert.ok([1, 2, 3].every((i) => +m[i]! >= 0 && +m[i]! <= 255) && +m[4]! >= 0 && +m[4]! <= 1, `${k.kind}/${sp.id}: ${m[0]}`);
    }
  }
  assert.ok(n >= 60, `the specimens are all written (${n})`);
});

test('a word keeps its spaces (a unit set apart from its name, " mmHg", read "Portal pressuremmHg" when SVG collapsed them), and its halo lies under it', () => {
  const word = (s: string, extra: Partial<TextShape> = {}): TextShape => ({ k: 'text', x: 10, y: 20, s, size: 13, color: [0, 0, 0, 1], ...extra });
  const f: Frame = { w: 100, h: 40, label: 'x', shapes: [word(' mmHg'), word('8.0', { halo: { color: [1, 1, 1, 1], w: 4 } })] };
  const svg = frameSvg(f);
  assert.match(svg, /xml:space="preserve" style="white-space:pre"[^>]*> mmHg<\/text>/);
  const halo = svg.indexOf('stroke-width="4"'), letters = svg.lastIndexOf('>8.0</text>');
  assert.ok(halo > 0 && halo < letters, 'the halo copy comes first, under the letters');
  assert.equal(svgColour([1, 0.5, 0, 2]), 'rgba(255,128,0,1)', 'a channel out of range is held to it');
});

test('two slides\' pictures on one page never share a clip or a gradient name, and a cut slide\'s repeated card is known as the same picture', () => {
  const f: Frame = { w: 50, h: 50, label: 'x', shapes: [{ k: 'clip', x: 0, y: 0, w: 10, h: 10 }, { k: 'rect', x: 0, y: 0, w: 5, h: 5, fill: [0, 0, 0, 1] }, { k: 'unclip' }] };
  const a = frameSvg(f, `p${idPrefix(3)}R1`), b = frameSvg(f, `p${idPrefix(4)}R1`);
  assert.notEqual(a.match(/id="([^"]+)"/)![1], b.match(/id="([^"]+)"/)![1]);
  assert.equal(samePicture(a), samePicture(b));
});

test('on paper a chart is set as a journal figure: square corners, its words 6.1 and 6.5 pt at the column (critique rec 5), never above, every word in its place', () => {
  const ink = [0, 0, 0, 1];
  const pt = (330 / ((PAPER_COL_MM * 96) / 25.4)) * (96 / 72);
  const f = { w: 330, h: 100, label: 'x', shapes: [
    { k: 'clip', x: 0, y: 0, w: 330, h: 90, r: 10 }, { k: 'rect', x: 10, y: 10, w: 100, h: 20, r: 6, fill: [1, 0, 0, 1] }, { k: 'unclip' },
    { k: 'text', x: 50, y: 40, s: 'PRE', size: 13.6, color: ink, halo: { color: [1, 1, 1, 1], w: 4 } },
    { k: 'text', x: 60, y: 50, s: 'tick', size: 10, color: ink }, { k: 'text', x: 70, y: 60, s: 'small', size: 9.5, color: ink },
    { k: 'text', x: 75, y: 65, s: 'tiny', size: 6, color: ink },
  ] } as unknown as Frame;
  const j = journalFrame(f) as unknown as { shapes: Record<string, unknown>[] };
  assert.equal(j.shapes[0]!.r, 0); assert.equal(j.shapes[1]!.r, 0);
  const [big, mid, small, tiny] = j.shapes.filter((s) => s.k === 'text') as { size: number; x: number; y: number; halo?: { w: number } }[];
  assert.ok(Math.abs(big!.size - PAPER_TEXT_PT.large * pt) < 1e-9 && Math.abs(big!.halo!.w - (4 * big!.size) / 13.6) < 1e-9, 'a large word set to 6.5 pt, its halo with it');
  assert.ok(Math.abs(mid!.size - PAPER_TEXT_PT.large * pt) < 1e-9, 'the larger half at 6.5 pt');
  assert.ok(Math.abs(small!.size - PAPER_TEXT_PT.small * pt) < 1e-9, 'the smaller half at 6.1 pt');
  assert.equal(tiny!.size, 6, 'a word already smaller keeps its size');
  assert.deepEqual([big!.x, big!.y, mid!.x, small!.y], [50, 40, 60, 60], 'each in its place');
  assert.doesNotMatch(frameSvg(journalFrame(f)), /rx=/, 'no rounded corner on paper');
  // (the column the words are sized for is the narrowest the notes print: A4's)
  assert.ok(Math.abs(PAPER_COL_MM - (PAPERS.a4.w - 2 * MARGINS[1] - GAP) / 2) <= 2, `${PAPER_COL_MM} mm against A4's column`);
});

test('a chart that names its parts prints as a journal figure: no zone tints but dashed dividers and spaced-capital names, thin grey grid, thin axis, one blue 1.2 pt line, no fill', () => {
  const ink = [0, 0, 0, 1];
  const pt = (330 / ((PAPER_COL_MM * 96) / 25.4)) * (96 / 72);
  const f = { w: 330, h: 100, label: 'x', shapes: [
    { k: 'rect', x: 0, y: 0, w: 100, h: 90, fill: [0.9, 0.9, 1, 1], key: 'zone' }, { k: 'rect', x: 100, y: 0, w: 130, h: 90, fill: [1, 0.9, 0.9, 1], key: 'zone' },
    { k: 'rect', x: 230, y: 0, w: 100, h: 90, fill: [0.9, 1, 0.9, 1], key: 'zone' },
    { k: 'text', x: 50, y: 8, s: 'Pre', size: 10, color: ink, key: 'zone-name' },
    { k: 'line', x1: 0, y1: 40, x2: 330, y2: 40, pen: { color: ink, w: 1 }, key: 'grid' }, { k: 'line', x1: 0, y1: 80, x2: 330, y2: 80, pen: { color: ink, w: 1 }, key: 'axis' },
    { k: 'band', top: [0, 50, 330, 30], bottom: [0, 80, 330, 80], fill: [1, 0, 0, 0.2], key: 'data-fill' },
    { k: 'path', pts: [0, 50, 330, 30], pen: { color: [1, 0, 0, 1], w: 4 }, key: 'data' },
    { k: 'text', x: 30, y: 45, s: '14', size: 13, color: ink, key: 'reading' },
  ] } as unknown as Frame;
  const j = journalFrame(f).shapes as unknown as Record<string, any>[];
  assert.equal(j.filter((s) => s.key === 'zone').length, 0, 'no zone tint');
  assert.equal(j.filter((s) => s.k === 'band').length, 0, 'no fill under the line');
  const dividers = j.filter((s) => s.k === 'line' && s.pen.dash && !s.key);
  assert.deepEqual(dividers.map((d) => d.x1), [100, 230], 'a dashed divider at each inner edge of the zones');
  const name = j.find((s) => s.key === 'zone-name')!;
  assert.ok(name.upper && name.ls >= 0.06 && Math.abs(name.size - PAPER_TEXT_PT.small * pt) < 1e-9, 'the zone named in spaced capitals, 6.1 pt');
  assert.ok(Math.abs(j.find((s) => s.key === 'grid')!.pen.w - 0.3 * pt) < 1e-9 && Math.abs(j.find((s) => s.key === 'axis')!.pen.w - 0.4 * pt) < 1e-9, 'grid 0.3 pt, axis 0.4 pt');
  const line = j.find((s) => s.key === 'data')!;
  assert.ok(Math.abs(line.pen.w - 1.2 * pt) < 1e-9 && line.pen.color[2] > line.pen.color[0], 'the data line 1.2 pt in one blue');
  assert.equal(j.find((s) => s.key === 'reading')!.weight, 600);
});
