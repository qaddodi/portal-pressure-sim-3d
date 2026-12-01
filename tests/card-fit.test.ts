// One answer to "how wide is this card" (Fable card review 2, recs 42 and 43, 1 Dec 2026). A widget card is at most 440 px wide (widgets/place.ts widgetCardW); everything inside it
// (its type, its square and plot, the scope's disc and whether its words stand beside it) is worked out from that width, never from the slide card's or the screen's. Slide cards are
// unchanged. And the pinned column never scrolls: the cards that do not fit wait off it, and the Edit line says so (rec 43, his pick 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { typeFor, checkTypeScale } from '../src/ui/layout/device.ts';
import { cardTokens, cardVars, slideCardW, slideVars } from '../src/ui/layout/slide-scale.ts';
import { scopeFit, scopeSide, widgetSquare, widgetPlot, SCOPE_CARD_PAD, SCOPE_WORD_W, SCOPE_WORD_GAP, WIDGET_CARD_PAD, SCOPE_LEAST } from '../src/ui/layout/card-size.ts';
import { widgetCardW, WIDGET_MAX_W, pinsThatFit, waitingWords, COL_GAP, COL_PAD } from '../src/ui/widgets/place.ts';

// twelve screens: Macs from 1280 to a 2560 monitor, iPad both ways, phones upright and on their side
const SCREENS = [[1280, 800], [1440, 900], [1512, 982], [1728, 1117], [1920, 1080], [2560, 1440], [1366, 1024], [1180, 820], [820, 1180], [430, 932], [390, 844], [844, 390]] as const;
const WORDS = 2 * (SCOPE_WORD_W + SCOPE_WORD_GAP);
const ROOT = new URL('..', import.meta.url).pathname;

test('a slide card is unchanged: its type, its variables and its scope are the screen\'s', () => {
  for (const [w, h] of SCREENS) {
    const sw = slideCardW({ w, h });
    assert.deepEqual(typeFor(w, h, sw), typeFor(w, h), `${w}x${h} type`);
    assert.deepEqual(cardVars(w, h, sw), slideVars(w, h), `${w}x${h} vars`);
    const f = scopeFit(w, h, sw);
    assert.equal(f.side, scopeSide(w, h), `${w}x${h} disc`);
    assert.equal(f.beside, sw - 2 * SCOPE_CARD_PAD - scopeSide(w, h) >= WORDS, `${w}x${h} beside`);
  }
});

test('every widget card: nothing inside is wider than the card, and its type is a card of its own width\'s', () => {
  for (const [w, h] of SCREENS) {
    const cw = widgetCardW({ w, h }), inner = cw - 2 * WIDGET_CARD_PAD, at = `${w}x${h} (${cw} px card)`;
    assert.ok(cw <= WIDGET_MAX_W, at);
    // the square and the plot (the abdomen, the instrument panes)
    assert.ok(widgetSquare(cw) <= cw - 32 && widgetPlot(widgetSquare(cw)) <= cw - 32, `${at}: square`);
    // the scope: the disc and, beside it, the two word columns, all inside the card
    const f = scopeFit(w, h, cw, WIDGET_CARD_PAD);
    assert.ok(f.side <= inner, `${at}: disc ${f.side} in ${inner}`);
    if (f.beside) assert.ok(f.side >= SCOPE_LEAST, `${at}: a disc beside its words is never under ${SCOPE_LEAST}`);
    if (f.beside) assert.ok(inner - f.side >= WORDS, `${at}: the words have ${inner - f.side} beside a ${f.side} px disc, they need ${WORDS}`);
    // the type: the floors hold, never larger than the slide card's on this screen
    const t = typeFor(w, h, cw), s = typeFor(w, h);
    assert.deepEqual(checkTypeScale(w, h, t), [], at);
    for (const k of ['body', 'data', 'bigNumber', 'slideTitle', 'kicker'] as const) assert.ok(t[k] <= s[k] + 1e-9, `${at}: ${k} ${t[k]} over the slide's ${s[k]}`);
  }
});

test('a 440 px card carries one type on every Mac it is held at 440 (it no longer grows with the monitor: 2560 gave data 24.5 px, 1440 18.2)', () => {
  const macs = SCREENS.filter(([w, h]) => w > h && widgetCardW({ w, h }) === WIDGET_MAX_W && slideCardW({ w, h }) > WIDGET_MAX_W + 20);
  assert.ok(macs.length >= 5);
  const first = typeFor(macs[0][0], macs[0][1], WIDGET_MAX_W);
  for (const [w, h] of macs) assert.deepEqual(typeFor(w, h, WIDGET_MAX_W), first, `${w}x${h}`);
  assert.ok(first.data < 17 && first.data >= 12, `data ${first.data}`);
  // and the scope keeps the words beside, at one disc, on each of them (scope-card.md "Words beside the picture")
  for (const [w, h] of macs) assert.deepEqual(scopeFit(w, h, WIDGET_MAX_W, WIDGET_CARD_PAD), { side: WIDGET_MAX_W - 2 * WIDGET_CARD_PAD - WORDS, beside: true }, `${w}x${h}`);
});

test('the widget hosts read the card\'s own width: the card, the tiles, the scope', () => {
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.match(ui, /cardW = useUi\(\(s\) => widgetCardW\(s\.vp\)\)/);
  assert.match(ui, /\.\.\.cardVars\(w, h, cardW\)/);
  assert.match(ui, /<CardWidth\.Provider value=\{cardW\}>/);
  assert.doesNotMatch(ui, /slideVars\(/);
  const tiles = readFileSync(`${ROOT}src/ui/widgets/ReadingsUi.tsx`, 'utf8');
  assert.match(tiles, /style=\{\{ \.\.\.cardVars\(w, h, cardW\), \.\.\.cardTokens\(w, h, cardW\) \}\}/);
  assert.doesNotMatch(tiles, /slideVars\(/);
  assert.doesNotMatch(readFileSync(`${ROOT}src/ui/widgets/instruments.tsx`, 'utf8'), /pictureSize\('slide'/);
});

test('pinned cards that do not fit wait off the column (rec 43, pick 1): the first that fit stand, in order', () => {
  // a 900 px Mac's column (about 800 px) with one row of readings (140) and the Edit line (36)
  const rows = [140, 36], max = 800;
  assert.equal(pinsThatFit(rows, [300, 300], max), 1, 'the second card waits');
  assert.equal(pinsThatFit(rows, [200, 200], max), 2);
  assert.equal(pinsThatFit([], [], max), 0);
  // exactly full stands; a pixel more waits
  const exact = max - COL_PAD - 36 - COL_GAP;
  assert.equal(pinsThatFit([36], [exact], max), 1);
  assert.equal(pinsThatFit([36], [exact + 1], max), 0);
  // order is kept: a short card under a tall one that does not fit waits too (a card never jumps ahead)
  assert.equal(pinsThatFit(rows, [600, 100], max), 0);
  assert.equal(waitingWords(1), '1 more pinned card, no room on this screen');
  assert.equal(waitingWords(2), '2 more pinned cards, no room on this screen');
  assert.equal(waitingWords(0), '');
});

test('the column never scrolls and never cuts: waiting cards stand off its flow, the Edit line tells them', () => {
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8');
  const col = css.match(/\n\.wg-col \{([^}]*)\}/)?.[1] ?? '';
  assert.match(col, /overflow-y: hidden/);
  assert.doesNotMatch(col, /overflow-y: auto/);
  assert.match(css, /\.wg-col > \.wg-card\.off \{[^}]*position: absolute;[^}]*visibility: hidden;/);
  const ui = readFileSync(`${ROOT}src/ui/widgets/WidgetsUi.tsx`, 'utf8');
  assert.match(ui, /pinsThatFit\(rows\.map/);
  assert.match(ui, /const off = !leaving && !lifted && pinned\.indexOf\(id\) >= stand;/);
  assert.match(ui, /className="wg-wait".*\{waitingWords\(waiting \|\| saidWaiting\.current\)\}/);
  // the glide leaves a waiting card alone (it has no place in the column to glide from)
  assert.match(readFileSync(`${ROOT}src/ui/widgets/column-glide.ts`, 'utf8'), /!h\.classList\.contains\('off'\)/);
});

test('a Readings tile\'s number is sized from its card\'s width: one size on every Mac, a phone unchanged', () => {
  const css = readFileSync(`${ROOT}src/ui/styles/tokens.css`, 'utf8');
  // the tokens mirrored here are tokens.css's own (a change there must change cardTokens too)
  for (const line of ['--t-lab: clamp(12px, calc(12px + (100vmin - 390px) * .00392), 14px)', '--t-title: clamp(28px, calc(28px + (100vmin - 390px) * .03137), 44px)',
    '--t-big: clamp(20px, calc(20px + (100vmin - 390px) * .02353), 32px)']) assert.ok(css.includes(line), line);
  const title = (w: number, h: number) => parseFloat(String((cardTokens(w, h, widgetCardW({ w, h })) as Record<string, string>)['--t-title']));
  const macs = SCREENS.filter(([w, h]) => w > h && w >= 1280);
  for (const [w, h] of macs) assert.ok(Math.abs(title(w, h) - title(1440, 900)) <= 0.3, `${w}x${h}: ${title(w, h)} against ${title(1440, 900)}`);
  assert.ok(title(1440, 900) >= 29 && title(1440, 900) <= 32, `Mac tile number ${title(1440, 900)} (the mock's was about 32 in a wider card)`);
  // a phone: its card is a stacked slide card, so the screen's own tokens
  assert.equal(title(390, 844), 28);
  assert.equal(title(430, 932), Math.round((28 + 40 * 0.03137) * 100) / 100);
});

test('every row of the pinned column spans it, the pinned readings\' row included (owner\'s Mac, 1 Dec 5:40 PM: three tiles squeezed into 220 px, labels broken, the HVPG number cut)', () => {
  const css = readFileSync(`${ROOT}src/ui/widgets/widgets.css`, 'utf8');
  const col = css.match(/\n\.wg-col \{([^}]*)\}/)?.[1] ?? '';
  // the column lays its rows from the start (align-items: flex-start), so a row without a width of its own would shrink to its content
  assert.match(col, /align-items: flex-start/);
  assert.match(css, /\n\.wg-col > \* \{[^}]*width: 100%;/);
  // the foot under the last row is the one place.ts counts with
  assert.match(col, /padding: 8px 24px 8px;/);
  assert.equal(COL_PAD, 16);
});

test('the room the column counts is the room on screen: a 2560 x 1440 Mac with two rows of readings, two chart cards and the Edit line has room for a third card up to its free height', () => {
  // the column's height (columnRect 1258 + the 8 px lift room above) and the rows as the owner's screen drew them, at full width: readings 282, two cards 298, the Edit line 36
  const max = 1258 + 8, rows = [282, 36], two = [298, 298];
  const free = max - COL_PAD - rows.reduce((a, b) => a + b, 0) - two.reduce((a, b) => a + b, 0) - COL_GAP * 3 - COL_GAP;
  assert.equal(pinsThatFit(rows, [...two, free], max), 3, `a third card ${free} px tall stands`);
  assert.equal(pinsThatFit(rows, [...two, free + 1], max), 2, 'a pixel taller waits');
});
