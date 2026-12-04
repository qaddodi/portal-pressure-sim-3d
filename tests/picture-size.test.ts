// One picture size rule (unified cards plan step 2, owner 1 Dec 2026): a slide's instrument picture keeps its size, and the card reads the one rule. (The widget cards' hosts went with the
// widget cards, 2 Dec.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { slidePlot, scopeSide, chartH } from '../src/ui/layout/card-size.ts';

const ROOT = new URL('..', import.meta.url).pathname;
const SIZES = [[402, 874], [440, 956], [744, 1133], [1032, 1376], [2560, 1440], [1728, 1117], [1512, 982], [1440, 900], [1280, 720], [1366, 1024], [1180, 820], [820, 1180], [430, 932], [390, 844], [375, 667]] as const;

test('a slide\'s instrument picture is the one table\'s, chartH, from the screen\'s height, on every size; the scope keeps its own', () => {
  for (const [w, h] of SIZES) {
    // the slide's instrument card (ToolCardBody Instrument; before 4 Dec 2026: `Math.round(Math.min(220, Math.max(150, w * 0.32)))`), the scope `scopeSide(w, vh)`
    assert.equal(slidePlot(w, h), chartH(w, h), `${w}x${h} slide: the one table from the screen's height (his pick, 4 Dec 2026, bug hunt S4)`);
    assert.equal(slidePlot(w, h, true), scopeSide(w, h), `${w}x${h} scope`);
  }
});

test('the card reads the one rule: no picture size is written anywhere else', () => {
  const body = readFileSync(`${ROOT}src/ui/talk/ToolCardBody.tsx`, 'utf8');
  assert.match(body, /const asked = slidePlot\(w, vh\);/);
  assert.doesNotMatch(body, /Math\.min\((200|220|260), /, 'a picture size of its own');
  assert.match(body, /kind === 'scope' \? slidePlot\(w, vh, true\)/);
});

test('the scope card\'s words stand beside the disc where the slide card has the room; a phone keeps them above (owner, 1 Dec: "Words beside the picture")', async () => {
  const { scopeBeside, scopeSide, scopeFit, SCOPE_WORD_W, SCOPE_WORD_GAP, SCOPE_CARD_PAD } = await import('../src/ui/layout/card-size.ts');
  const { slideCardW } = await import('../src/ui/layout/slide-scale.ts');
  const want: [number, number, boolean][] = [[1440, 900, true], [1920, 1080, true], [820, 1180, true], [390, 844, false], [430, 932, false], [375, 667, false], [844, 390, false], [1280, 800, false], [1728, 1117, true]];
  for (const [w, h, b] of want) {
    assert.equal(scopeBeside(w, h), b, `${w}x${h}`);
    assert.deepEqual(scopeFit(w, h), { side: scopeSide(w, h), beside: b }, `${w}x${h}: the slide's disc is the screen's`);
    const spare = slideCardW({ w, h }) - 2 * SCOPE_CARD_PAD - scopeSide(w, h);
    if (scopeBeside(w, h)) assert.ok(spare / 2 - SCOPE_WORD_GAP >= SCOPE_WORD_W, `${w}x${h}: each word has its column (${spare})`);
  }
  const pane = readFileSync(new URL('../src/ui/tests/endo/EndoPane.tsx', import.meta.url), 'utf8');
  assert.match(pane, /const beside = useUi\(\(s\) => scopeFit\(s\.vp\.w, s\.vp\.h\)\.beside\);/);
  assert.match(pane, /\{beside \? null : <div className="endo-fhead">\{left\}\{right\}<\/div>\}/);
});
