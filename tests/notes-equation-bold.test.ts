// An equation is one weight wherever it is set (Mohammad, 16 Dec 2026, on the Starling equation above Ascites Fig. 1: "equation should be bold"). STIX Two Math, the maths face, ships one weight; set at 400
// beside the figure's 600-weight labels the equation read as faint. The rule is one number (EQ_WEIGHT, type-faces.ts) read by every place that sets an equation: the chart's equation and force
// symbols (fluid/wall.ts), the notes' printed equations (handout.ts .eq), and the PDF's painter, which lays a stroke of EQ_STROKE_EM in the letter's own colour round the maths face's letters at that weight.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ctxOf } from './charts-helpers.ts';
import { wallBlock } from '../src/ui/charts/fluid/wall.ts';
import type { Shape } from '../src/ui/charts/scene.ts';
import { EQ_STROKE_EM, EQ_WEIGHT } from '../src/ui/type-faces.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { PdfFile } from '../src/ui/deck/pdf-file.ts';
import { PdfFonts, type FontData, type FontFiles } from '../src/ui/deck/pdf-fonts.ts';
import { PdfDraw } from '../src/ui/deck/pdf-draw.ts';

test('every word the chart sets in the maths face is at the equation weight, in both looks: the equation and the four force symbols', () => {
  for (const look of ['light', 'dark'] as const) {
    const out: Shape[] = [];
    wallBlock(out, null, ctxOf(look, 330), 330, 1, 0);
    const math = out.filter((s) => s.k === 'text' && s.font === 'math');
    assert.ok(math.length >= 8, `${look}: the equation's terms are drawn in the maths face`);
    for (const s of math) assert.equal((s as { weight?: number }).weight, EQ_WEIGHT, `${look}: "${(s as { s: string }).s}" is at the equation weight`);
  }
});

test('the notes\' printed equation is set at the equation weight', async () => {
  const html = handoutHTML((await loadBuiltin('varices'))!, [], 'https://x.test/app/');
  assert.match(html, new RegExp(`\\.eq \\{ font: ${EQ_WEIGHT} 15px/1\\.4 'STIX Two Math'`));
});

const dir = 'public/fonts/pdf/';
const files: FontFiles = { data: async (id) => JSON.parse(readFileSync(`${dir}${id}.json`, 'utf8')) as FontData, file: async (id) => new Uint8Array(readFileSync(`${dir}${id}.ttf`)) };
async function content(font: string): Promise<string> {
  const pdf = new PdfFile(), fonts = new PdfFonts(files, pdf);
  await fonts.prepare([PdfFonts.key(font, '', '')]);
  const d = new PdfDraw(fonts, { left: 0, top: 0, width: 400, height: 200 }, () => null);
  d.font = font; d.fillStyle = 'rgb(27, 26, 24)'; d.fillText('P = Q', 20, 40);
  return d.content();
}
test('the PDF lays the equation\'s letters out filled and outlined in their own colour (render mode 2), the width of EQ_STROKE_EM; the same letters at 400, and any other face, are plain', async () => {
  const heavy = await content(`${EQ_WEIGHT} 20px "STIX Two Math", "Cambria Math", serif`);
  assert.match(heavy, new RegExp(`BT /F\\d+ 20 Tf [\\d.]+ w 1 j [\\d. ]+ RG 2 Tr`));
  assert.equal(await content('400 20px "STIX Two Math", serif').then((c) => /Tr/.test(c)), false, 'the regular weight is plain');
  assert.equal(await content('700 20px Inter').then((c) => /Tr/.test(c)), false, 'a bold label in Inter is a real bold, not a stroke');
});
