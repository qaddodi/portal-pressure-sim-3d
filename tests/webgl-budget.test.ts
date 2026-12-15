// The app's WebGL context budget. A browser keeps about 16 live contexts (a phone fewer) and silently drops the oldest when more are made: whatever it drew goes blank while
// the DOM around it stays (the ?charts gallery lost the shapes of its first charts that way, 19 Nov 2026). So the app makes TWO contexts, ever: the scene's (one R3F <Canvas>)
// and the charts' shared one (src/ui/charts/gl.ts). Anything else that draws on the GPU (a lobule or sinusoid view, a test card's picture, the monitor, the scope) goes through
// the scene or through the charts' drawer; it never asks for a context of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx|js|jsx|mjs)$/.test(n) ? [p] : [];
});
const strip = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const files = walk('src').filter((f) => !f.startsWith(join('src', 'engine', 'hales')) && !f.startsWith(join('src', 'engine', 'host')));
const CHARTS_GL = join('src', 'ui', 'charts', 'gl.ts');
const PROBE = join('src', 'boot', 'webgl.ts');   // the no-WebGL2 check: one throwaway context, lost at once
const PLATE_WORKER = join('src', 'scene', 'lobule', 'plate-worker.ts');   // the lobule's marks plate painted off the page: a 2D OffscreenCanvas in a worker, no GL context
const DETAIL_WORKER = join('src', 'scene', 'lobule', 'strand-detail-worker.ts');   // the strand detail window painted off the page: a 2D OffscreenCanvas in a worker, no GL context
const ENCODE_WORKER = join('src', 'ui', 'capture', 'picture-encode-worker.ts');   // a picture (Settings > Capture screen, the audit capture) encoded off the page: a 2D OffscreenCanvas in a worker, no GL context
const FIELD_WORKER = join('src', 'scene', 'lobule', 'field-worker.ts');   // the neighbours' field tile painted off the page: a 2D OffscreenCanvas in a worker, no GL context

test('only the charts\' drawer asks a canvas for a WebGL context, or makes an OffscreenCanvas', () => {
  const bad: string[] = [];
  for (const f of files) {
    if (f === FIELD_WORKER) { assert.ok(!/getContext\(\s*['"`](webgl|experimental)/.test(readFileSync(f, 'utf8')), 'the field worker\'s canvas is 2D only'); continue; }
    if (f === ENCODE_WORKER) { assert.ok(!/getContext\(\s*['"`](webgl|experimental)/.test(readFileSync(f, 'utf8')), 'the encoder worker\'s canvas is 2D only'); continue; }
    if (f === DETAIL_WORKER) { assert.ok(!/getContext\(\s*['"`](webgl|experimental)/.test(readFileSync(f, 'utf8')), 'the detail worker\'s canvas is 2D only'); continue; }
    if (f === CHARTS_GL || f === PROBE) continue;
    if (f === PLATE_WORKER) { assert.ok(!/getContext\(\s*['"`](webgl|experimental)/.test(readFileSync(f, 'utf8')), 'the plate worker\'s canvas is 2D only'); continue; }
    const t = strip(readFileSync(f, 'utf8'));
    if (/getContext\(\s*['"`](webgl2?|experimental-webgl)['"`]/.test(t) || /new\s+(THREE\.)?WebGL(2)?Renderer\b/.test(t) || /new\s+OffscreenCanvas\b/.test(t)) bad.push(f);
  }
  assert.deepEqual(bad, [], 'draw through the scene (R3F) or the charts\' shared drawer (src/ui/charts/gl.ts); a context of your own is the bug that blanked the first charts of a page');
});

test('the scene has exactly one R3F <Canvas>, and the charts\' drawer makes one shared context (plus a fallback only where a browser cannot)', () => {
  const canvases: string[] = [];
  for (const f of files.filter((p) => p.endsWith('.tsx'))) {
    const n = (strip(readFileSync(f, 'utf8')).match(/<Canvas\b/g) ?? []).length;
    for (let i = 0; i < n; i++) canvases.push(f);
  }
  assert.equal(canvases.length, 1, `R3F canvases: ${canvases.join(', ')}`);
  const gl = strip(readFileSync(CHARTS_GL, 'utf8'));
  assert.equal((gl.match(/new OffscreenCanvas\(/g) ?? []).length, 1, 'one shared OffscreenCanvas');
  assert.equal((gl.match(/new Drawer\(/g) ?? []).length, 2, 'the shared drawer and the per-canvas fallback, nothing else');
});

const TWO_D_ONLY = new Set([join('src', 'scene', 'labels', 'measure.ts'), join('src', 'ui', 'capture', 'capture-dom.ts'), join('src', 'ui', 'capture', 'capture.ts'), join('src', 'ui', 'debug', 'audit', 'capture-all.ts'), join('src', 'ui', 'debug', 'audit', 'capture-settle.ts'), join('src', 'ui', 'debug', 'audit', 'capture-shot.ts'), join('src', 'ui', 'debug', 'promo', 'outer.ts'),
  // (the static capture's page canvas: the figure and the cards laid into one 2D picture per shot, pooled by size)
  join('src', 'debug', 'snapshot', 'static', 'framebuffer.ts'),
  // (the AI exports' preview maker: one 2D canvas a captured picture, after the run, on the debug page only; review-image.ts)
  join('src', 'ui', 'debug', 'audit', 'review-image.ts'),
  // (Print notes' figures: one 2D canvas a figure, made when Print notes asks, to crop the figure's picture to its room on the stage's ground for a JPEG, then let go; no GL context; figures/in-app.ts)
  join('src', 'ui', 'deck', 'figures', 'in-app.ts'),
  // (the notes' pair check: one small 2D canvas per timeline pair to read two pictures' colours, once each, while the notes are made; figures/pair-alike.ts)
  join('src', 'ui', 'deck', 'figures', 'pair-alike.ts'),
  // (?audit Notes pages: one 2D canvas a printed sheet, drawn from the laid-out page and written as a JPEG, on a tap (the debug page, and Print notes' PDF in its own tab), then let go; no GL context; notes-paint.ts, notes-sheets.ts)
  join('src', 'ui', 'deck', 'notes-paint.ts'), join('src', 'ui', 'deck', 'notes-sheets.ts'),
  // (Print notes' PDF drawing a figure as what it is: a small 2D canvas to read its wrap mask's alpha, and one to shrink a picture far sharper than its printed box, per figure, then let go; notes-svg-pdf.ts)
  join('src', 'ui', 'deck', 'notes-svg-pdf.ts')]);

test('a chart, a card or a deck never makes a chart canvas by hand: it goes through ChartPainter', () => {
  const bad: string[] = [];
  for (const f of files) {
    if (f === join('src', 'ui', 'charts', 'painter.ts') || f === join('src', 'scene', 'labels', 'LabelLayer.tsx') || f === PROBE) continue;
    // (the lobule's plate: the 2D painter's 2D canvas, sent as a texture of the scene's own context; it makes no GL context of its own)
    // (the organs' art, the same: 2D's gut art painted into a 2D canvas once per look and sent as a texture; organ-art.ts)
    if (f === join('src', 'scene', 'organs', 'organ-art.ts')) { assert.ok(!/getContext\(\s*['"`]webgl/.test(readFileSync(f, 'utf8')), 'the art\'s canvas is 2D only'); continue; }
    if (f === join('src', 'scene', 'lobule', 'plate.ts')) { assert.ok(!/getContext\(\s*['"`]webgl/.test(readFileSync(f, 'utf8')), 'the plate\'s canvas is 2D only'); continue; }
    // (the look board's pixel reader: a 2D canvas to read a picture's bytes, on the debug page only)
    if (f === join('src', 'debug', 'look-pixels.ts')) { assert.ok(!/getContext\(\s*['"`]webgl/.test(readFileSync(f, 'utf8')), 'the look board\'s canvases are 2D only'); continue; }
    // (Copy / Save figure: one 2D canvas made on a click to lay the labels over the canvas's picture, never per frame, no GL context; shell/figure-image-dom.ts)
    if (f === join('src', 'ui', 'shell', 'figure-image-dom.ts') || f === join('src', 'scene', 'figure-shot.ts')) { assert.ok(!/getContext\(\s*['"`]webgl/.test(readFileSync(f, 'utf8')), 'the figure picture\'s canvas is 2D only'); continue; }
    // (2D canvases that make no GL context, each for a click or a measurement and never per frame: the label measurer's text-measuring canvas; the promotion page's picture composer (debug page only); Copy / Save slide, the figure picture and the capture sweep's canvases that lay a page's pieces into one picture)
    if (TWO_D_ONLY.has(f)) { assert.ok(!/getContext\(\s*['"`]webgl/.test(readFileSync(f, 'utf8')), `${f}: its canvases are 2D only`); continue; }
    const t = strip(readFileSync(f, 'utf8'));
    if (/createElement\(\s*['"`]canvas['"`]\s*\)/.test(t)) bad.push(f);
  }
  assert.deepEqual(bad, [], 'a canvas for a picture comes from ChartPainter (one shared GPU context); LabelLayer\'s is a text-measuring 2D canvas');
});
