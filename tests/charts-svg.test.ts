// A chart's frame written as SVG for paper (src/ui/charts/svg.ts; the speaker notes print each slide's own chart, owner 1 Dec 2026). Every chart kind's gallery specimens are written
// and read back: every word of the frame is in the picture once (twice with its halo), every clip is closed, no colour runs out of range, a unit's leading space is kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARTS } from '../src/ui/charts/registry.ts';
import { frameSvg, samePicture, idPrefix, svgColour } from '../src/ui/charts/svg.ts';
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
    assert.equal(count(svg, '<g '), count(svg, '</g>'), `${k.kind}/${sp.id}: every clip is closed`);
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

test('on paper a chart is the card\'s own drawing: its rounded corners and every word at the card\'s size in its place (owner 13 Dec evening: "It like even looks better in the app")', () => {
  const ink = [0, 0, 0, 1];
  const f = { w: 330, h: 100, label: 'x', shapes: [
    { k: 'clip', x: 0, y: 0, w: 330, h: 90, r: 10 }, { k: 'rect', x: 10, y: 10, w: 100, h: 20, r: 6, fill: [1, 0, 0, 1] }, { k: 'unclip' },
    { k: 'band', top: [0, 50, 330, 30], bottom: [0, 80, 330, 80], fill: [1, 0, 0, 0.2] }, { k: 'path', pts: [0, 50, 330, 30], pen: { color: [1, 0, 0, 1], w: 4 } },
    { k: 'text', x: 50, y: 40, s: 'P', size: 13.6, color: ink, italic: true }, { k: 'text', x: 58, y: 44, s: 'c', size: 9.5, color: ink, italic: true },
  ] } as unknown as Frame;
  const svg = frameSvg(f, 'p1', 'Portal vein thrombosis');
  assert.match(svg, /<clipPath id="p1c0"><rect [^>]*rx="10"/, 'the panel keeps its rounded corners');
  assert.match(svg, /<rect x="10" y="10" width="100" height="20" rx="6"/, 'and the bar its own');
  // (an equation's letter and its subscript keep the card's sizes and places: a word made smaller where it stood pulled them apart)
  assert.match(svg, /<text x="50" y="40"[^>]*font-size="13.6"[^>]*>P<\/text>/);
  assert.match(svg, /<text x="58" y="44"[^>]*font-size="9.5"[^>]*>c<\/text>/);
  assert.match(svg, /^<svg [^>]*data-name="Portal vein thrombosis"/, 'the case it is of, for the notes to print over it');
  assert.doesNotMatch(frameSvg(f), /data-name/, 'none where the card names none');
});

test('on paper no filled box or band of a chart has a square corner (owner 13 Dec: rounded or faded, never sharp)', () => {
  let boxes = 0, bands = 0;
  for (const k of CHARTS) for (const sp of k.specimens ?? []) {
    const svg = frameSvg(sp.build(ctxOf('light', 330)), 'x').replace(/<clipPath\b[\s\S]*?<\/clipPath>/g, '');
    for (const m of svg.matchAll(/<rect\b([^>]*)\/>/g)) {
      const w = Number(/width="([\d.]+)"/.exec(m[1]!)?.[1]), h = Number(/height="([\d.]+)"/.exec(m[1]!)?.[1]);
      if (Math.min(w, h) < 4 || /data-square/.test(m[1]!)) continue;
      boxes++;
      assert.match(m[1]!, /rx="[\d.]+"/, `${k.kind}/${sp.id}: a ${w} x ${h} box with square corners`);
    }
    bands += (svg.match(/<g [^>]*clip-path=/g) ?? []).length;
  }
  assert.ok(boxes > 20 && bands > 0, 'the specimens draw boxes and clipped bands');
});

test('a line\'s fill on paper is one group at the fill alpha, its spans opaque and overlapping, so no light seam runs between two (owner 18 Dec: white lines in the pressure chart fill)', () => {
  const span = (x0: number, x1: number, c: number) => ({ k: 'band', top: [x0, 50, x1, 48], bottom: [x0, 80, x1, 80], fill: [c, 0, 0, 0.16] });
  const f = { w: 330, h: 100, label: 'x', shapes: [span(0, 100, 1), span(100, 200, 0.8), span(200, 330, 0.6)] } as unknown as Frame;
  const svg = frameSvg(f, 'q');
  assert.equal((svg.match(/<g opacity="0.16"/g) ?? []).length, 1, 'one group for the run');
  const paths = [...svg.matchAll(/<path d="([^"]*)" fill="rgba\(\d+,0,0,1\)"\/>/g)];
  assert.equal(paths.length, 3, 'each span opaque inside the group');
  assert.match(paths[0]![1]!, /L100\.6 48/, 'a span reaches into the next');
  assert.doesNotMatch(paths[2]![1]!, /330\.6/, 'the last stops at the run\'s end');
});

test('the Prehepatic, Intrahepatic and Posthepatic backgrounds are plain rectangles on paper, in the profile and in the ladders (owner 18 Dec: "just normal rectangles")', () => {
  let squares = 0;
  for (const k of CHARTS.filter((c) => c.kind === 'profile' || c.kind === 'ladder')) for (const sp of k.specimens ?? []) {
    const svg = frameSvg(sp.build(ctxOf('light', 330)), 'z');
    for (const m of svg.matchAll(/<rect\b([^>]*data-square="1"[^>]*)\/>/g)) { squares++; assert.doesNotMatch(m[1]!, /rx=/, `${k.kind}/${sp.id}: a zone tint with a rounded corner`); }
    if (k.kind === 'profile') assert.doesNotMatch(svg, /<clipPath id="zb\d+"><rect [^>]*rx=/, `${k.kind}/${sp.id}: the fill under the line has a rounded corner`);
    if (k.kind === 'profile') assert.doesNotMatch(svg, /<clipPath id="zc0"><rect [^>]*rx=/, `${k.kind}/${sp.id}: the zones are not cut to a rounded plot`);
  }
  assert.ok(squares >= 3, 'the specimens draw the three zones');
});
