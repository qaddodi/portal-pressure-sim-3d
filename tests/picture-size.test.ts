// One picture size rule (unified cards plan step 2, owner 1 Dec 2026): every host's picture keeps today's size to the pixel, and every host reads the one rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pictureSize, slidePlot, widgetPlot } from '../src/ui/layout/card-size.ts';
import { scopeSide } from '../src/ui/layout/card-size.ts';
import { columnRect, footPlace, pinsHere } from '../src/ui/widgets/place.ts';
import { deviceClass } from '../src/ui/layout/device.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const safe = { top: 0, right: 0, bottom: 0, left: 0 };
const SIZES = [[2560, 1440], [1728, 1117], [1512, 982], [1440, 900], [1280, 720], [1366, 1024], [1180, 820], [820, 1180], [430, 932], [390, 844], [375, 667]] as const;

test('every slide, pinned, gallery and sheet picture keeps the size its own line gave it before', () => {
  for (const [w, h] of SIZES) {
    const vp = { w, h, safe }, device = deviceClass(w, h);
    // the slide's instrument card (ToolCardBody Instrument, before: `Math.round(Math.min(220, Math.max(150, w * 0.32)))`, the scope `scopeSide(w, vh)`)
    assert.equal(pictureSize('slide', vp, 0).plot, Math.round(Math.min(220, Math.max(150, w * 0.32))), `${w}x${h} slide`);
    assert.equal(slidePlot(w, h, true), scopeSide(w, h), `${w}x${h} scope`);
    // the widget cards (WidgetsUi, before: `Math.min(260, col.w - 32)` and `Math.min(260, p.w - 32)`; instruments.tsx `Math.round(Math.min(200, Math.max(150, square)))`)
    const cardW = pinsHere(device) ? columnRect(vp, device).w : footPlace(vp, h > w).w;
    for (const host of ['pinned', 'gallery', 'sheet'] as const) {
      const s = pictureSize(host, vp, cardW);
      assert.equal(s.square, Math.min(260, cardW - 32), `${w}x${h} ${host} square`);
      assert.equal(s.plot, Math.round(Math.min(200, Math.max(150, Math.min(260, cardW - 32)))), `${w}x${h} ${host} plot`);
      assert.equal(widgetPlot(s.square), s.plot);
    }
  }
});

test('every host reads the one rule: no picture size is written anywhere else', () => {
  const body = readFileSync(`${ROOT}src/ui/talk/ToolCardBody.tsx`, 'utf8');
  assert.match(body, /const asked = slidePlot\(w, vh\);/);
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.match(ui, /const square = pictureSize\('pinned', vp, col\.w\)\.square;/);
  // (the phone's sheet at its width: over the dock, or the left column's on a phone held sideways, foot-swipe.ts sidePlace)
  assert.match(ui, /const w = side \? sp\.w : p\.w;\n  const square = pictureSize\('sheet', vp, w\)\.square;/);
  assert.match(readFileSync(`${ROOT}src/ui/widgets/instruments.tsx`, 'utf8'), /const plot = widgetPlot\(square\)/);
  for (const f of ['src/ui/talk/ToolCardBody.tsx', 'src/ui/widgets/WidgetsUi.tsx', 'src/ui/widgets/instruments.tsx']) {
    assert.doesNotMatch(readFileSync(`${ROOT}${f}`, 'utf8'), /Math\.min\((200|220|260), /, `${f}: a picture size of its own`);
  }
});

test('the Endoscopy widget card and the slide card size the disc by the one rule, each at its own card width (rec 42; owner, 1 Dec: a card fixed here is fixed in slides too)', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/widgets/instruments.tsx', import.meta.url), 'utf8');
  assert.match(src, /scope = scopeFit\(vp\.w, vp\.h, cardW \?\? undefined, cardW == null \? undefined : WIDGET_CARD_PAD\)\.side/);
  assert.match(src, /<EndoPane narrow plot=\{scope\} square=\{scope\} card/);
  assert.match(readFileSync(new URL('../src/ui/talk/ToolCardBody.tsx', import.meta.url), 'utf8'), /kind === 'scope' \? slidePlot\(w, vh, true\)/);
});

test('the scope card\'s words stand beside the disc where the slide card has the room; a phone keeps them above (owner, 1 Dec: "Words beside the picture"; slide cards unchanged)', async () => {
  const { scopeBeside, scopeSide, scopeFit, SCOPE_WORD_W, SCOPE_WORD_GAP, SCOPE_CARD_PAD } = await import('../src/ui/layout/card-size.ts');
  const { slideCardW } = await import('../src/ui/layout/slide-scale.ts');
  const want: [number, number, boolean][] = [[1440, 900, true], [1920, 1080, true], [820, 1180, true], [390, 844, false], [430, 932, false], [375, 667, false], [844, 390, false], [1280, 800, false], [1728, 1117, true]];
  for (const [w, h, b] of want) {
    assert.equal(scopeBeside(w, h), b, `${w}x${h}`);
    assert.deepEqual(scopeFit(w, h), { side: scopeSide(w, h), beside: b }, `${w}x${h}: the slide's disc is the screen's`);
    const spare = slideCardW({ w, h }) - 2 * SCOPE_CARD_PAD - scopeSide(w, h);
    if (scopeBeside(w, h)) assert.ok(spare / 2 - SCOPE_WORD_GAP >= SCOPE_WORD_W, `${w}x${h}: each word has its column (${spare})`);
  }
  const { readFileSync } = await import('node:fs');
  const pane = readFileSync(new URL('../src/ui/tests/endo/EndoPane.tsx', import.meta.url), 'utf8');
  assert.match(pane, /const beside = useUi\(\(s\) => scopeFit\(s\.vp\.w, s\.vp\.h, cardW \?\? undefined, cardW == null \? SCOPE_CARD_PAD : WIDGET_CARD_PAD\)\.beside\);/, 'the slide card and the widget read one answer');
  assert.match(pane, /\{beside \? null : <div className="endo-fhead">\{left\}\{right\}<\/div>\}/);
});
