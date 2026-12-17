// A figure's words are drawn into the PDF at the size the browser laid them out at (Mohammad, 16 Dec 2026, on his Safari PDFs: "the labels in the PDFs suddenly look bad").
// Safari's computed style for the type of a figure's or chart's word is 11 to 22 % larger than the size it set the letters at; each letter is drawn where the browser put it (getExtentOfChar),
// so every name's and chart word's letters sat at their right places and came out too big for them: tracking gone, letters touching, word spaces dropped ("portalcirculation").
// notes-svg-pdf.ts layoutScale reads the size back from the height of the letter's box; PdfDraw.sizeScale draws it at that size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIZE_SLACK, layoutScale } from '../src/ui/deck/notes-svg-pdf.ts';
import { PdfFile } from '../src/ui/deck/pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from '../src/ui/deck/pdf-fonts.ts';
import { PdfDraw } from '../src/ui/deck/pdf-draw.ts';

test('a letter whose box is the font\'s own height (within a browser\'s rounding) keeps the style\'s size; one laid out at another size is drawn at that size', () => {
  assert.equal(layoutScale(12.1, 12.1), 1);
  assert.equal(layoutScale(12 * (1 + SIZE_SLACK * 0.9), 12), 1, 'rounding of ascent and descent is not a size');
  assert.equal(layoutScale(12 * (1 - SIZE_SLACK * 0.9), 12), 1);
  assert.equal(layoutScale(14.2, 12.1), 1.17, 'a name Safari reported 17 % too large (carvedilol, figure 3)');
  assert.equal(layoutScale(11.2, 12.1), 1, 'down to the slack');
  assert.equal(layoutScale(9.7, 12.1), 0.8, 'a style reported larger than the laid-out letter');
  for (const bad of [0, -1, NaN, Infinity]) assert.equal(layoutScale(bad, 12), 1, `no box (${bad}) is no scale`);
  assert.equal(layoutScale(12, 0), 1);
});

const dir = 'public/fonts/pdf/';
const files: FontFiles = { data: async (id) => JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData, file: async (id) => new Uint8Array(readFileSync(`${dir}${id}.ttf`)) };
const FONT = (px: number): string => `600 ${px}px Inter`;
/** The letters of `words` at `x0 + pitch * i` (a figure's name: tracked, the browser's own places), one letter a call as notes-svg-pdf.ts draws them, set at `px` times `scale`. */
async function written(words: string, pitch: number, px: number, scale: number, spacing = 0): Promise<string> {
  const pdf = new PdfFile(), fonts = new PdfFonts(files, pdf);
  await fonts.prepare([PdfFonts.key(FONT(px), '', '')]);
  const d = new PdfDraw(fonts, { left: 0, top: 0, width: 600, height: 200 }, () => null);
  d.font = FONT(px); d.fillStyle = 'rgb(27, 26, 24)'; d.sizeScale = scale; d.spacing = spacing;
  [...words].forEach((ch, i) => { if (ch !== ' ') d.fillText(ch, 20 + pitch * i, 40); });
  return d.content();
}

test('letters set where the browser put them, at the size it laid them out at, are written as that size\'s letters: the same text object whatever size the style reported', async () => {
  const layout = 23.61, reported = layout * 1.173;
  const truth = await written('ESOPHAGUS', 16.4, layout, 1);
  const fixed = await written('ESOPHAGUS', 16.4, reported, layout / reported);
  assert.equal(fixed, truth, 'a size the style reported 17 % too large, drawn at the laid-out size, is the file the right size writes');
  assert.match(truth, /\/F\d+ 23\.61 Tf/);
  const raw = await written('ESOPHAGUS', 16.4, reported, 1);
  assert.notEqual(raw, truth, 'without the scale the letters are written 17 % too large for their places (the tracking is lost)');
});

test('the gap between two words is written as a space at the laid-out size, and lost at an oversize that eats it', async () => {
  const layout = 12, reported = layout * 1.2;
  const place = async (px: number, scale: number): Promise<string> => {
    const pdf = new PdfFile(), fonts = new PdfFonts(files, pdf);
    await fonts.prepare([PdfFonts.key(FONT(px), '', ''), PdfFonts.key(FONT(layout), '', '')]);
    const d = new PdfDraw(fonts, { left: 0, top: 0, width: 600, height: 200 }, () => null);
    // (the browser's places for "AB CD": each letter after the last one's advance at the laid-out size, and a word gap of .22 em, a little over the .12 em a space is told by)
    d.font = FONT(layout);
    const adv = (ch: string): number => d.measureText(ch).width, gap = layout * 0.22;
    const xs = [20]; xs.push(xs[0]! + adv('A')); xs.push(xs[1]! + adv('B') + gap); xs.push(xs[2]! + adv('C'));
    d.font = FONT(px); d.fillStyle = 'rgb(27, 26, 24)'; d.sizeScale = scale;
    ['A', 'B', 'C', 'D'].forEach((ch, i) => d.fillText(ch, xs[i]!, 40));
    return d.content();
  };
  const glyphs = (c: string): number => [...c.matchAll(/<([0-9A-F]{4})>/g)].length;
  const right = await place(layout, 1), fixed = await place(reported, layout / reported), raw = await place(reported, 1);
  assert.equal(fixed, right, 'the same letters whatever size the style reported');
  assert.equal(glyphs(right), 5, 'A B, a space, C D');
  assert.ok(glyphs(raw) < 5, 'at the oversize the gap is under the width of a space: the two words run together in the file');
});
