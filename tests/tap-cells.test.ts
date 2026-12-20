// Review item P1/P2 (Mohammad, 20 Nov): every phone control has a tap cell of at least 44 px, and no two cells overlap. The look stays (30 px view capsule, 32 px talk pill); only the touch moves.
// Root cause: a button's tap box was made 44 px by reaching over its neighbours (a negative margin), so the boxes overlapped and the later one in the page took the shared strip; the view pill's cells left a 2 px dead gap.
// The CSS is the truth: these tests read its numbers and lay the cells out as a phone would (no browser).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PILL_W_PHONE } from '../src/ui/layout/plan.ts';
import { readFileSync } from 'node:fs';

const deck = readFileSync('src/ui/deck-ui.css', 'utf8');
const chrome = readFileSync('src/ui/shell/tap-cells.css', 'utf8');
const dockCss = readFileSync('src/ui/styles/app-10-thumb-dock.css', 'utf8');
const presCss = readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8');
const px = (s: string) => Number(/^(-?[\d.]+)px$/.exec(s.trim())?.[1]);

test('the view pill: the original segment reaches 7 px past its 30 px capsule above and below (44 px), ours also take half the 2 px gap each side, so cells meet and never overlap', () => {
  assert.match(dockCss, /\.nb-views :is\(#viewSeg, #stainSeg\) button \{[^}]*height: 30px/);
  assert.match(dockCss, /\.nb-views :is\(#viewSeg, #stainSeg\) \{[^}]*gap: 2px/);
  const two = /\.nb-views :is\(#viewSeg, #stainSeg\) button::after \{ content: ""; position: absolute; inset: (-?\d+)px 0; \}/.exec(dockCss);
  assert.ok(two, 'the original tap reach is there');
  const ours = /\.nb-views :is\(#viewSeg, #stainSeg\) button::after \{ inset: (-?\d+)px (-?\d+)px; \}/.exec(chrome);
  assert.ok(ours, 'our override is in tap-cells.css (imported by the shell after the original sheets)');
  const [v, h] = [Number(ours![1]), Number(ours![2])];
  assert.equal(30 - 2 * v, 44, 'a segment\'s cell is 44 px tall');
  assert.equal(v, Number(two![1]), 'the reach above and below is the original\'s');
  assert.equal(-h, 1, 'half the 2 px gap each side: the neighbour cell starts where this one ends');
  assert.equal(2 + 2 * h, 0, 'two neighbours\' cells meet exactly, they do not cross');
});

// The talk pill, option B (Mohammad, 3 Dec: even cells): lay out Back, the count, Next, the gear, Exit the way flex does and take each button's cell from its ::after.
const val = (src: string, re: RegExp) => { const m = re.exec(src); assert.ok(m, String(re)); return m!; };
/** A phone's five even cells at the cell width `cell` px (key-dock.ts phoneCell, written by PresenterBar as --cell): each button's 44 px box reaches (44 - cell) / 2 over its neighbours, its tap cell is its slot,
 *  and the two ends' cells reach out past the pill's edge by twice that, so Back and Exit stay 44 px wide. */
function phoneCells(cell: number) {
  const ox = (44 - cell) / 2, widths = [cell, cell, cell, cell, cell];
  const starts: number[] = []; let x = 0; for (const w of widths) { starts.push(x); x += w; }
  const out = widths.map((w, i) => ({ l: starts[i]! - (i === 0 ? ox * 2 : 0), r: starts[i]! + w + (i === 4 ? ox * 2 : 0) }));
  return { out, ox, pillW: x };
}

test('the phone talk pill (stack): five even cells of 40 px, none over another, Back and Exit 44 wide, every cell 44 tall, 202 px with the border (option B)', () => {
  assert.ok(deck.includes('[data-layout="phone"] .dk-bar.phone { --tap-ox: calc((44px - var(--cell, 40px)) / 2); }'));
  assert.ok(deck.includes('.dk-bar.phone > button.pzb-n { min-width: 44px; width: 44px; margin-inline: calc(-1 * var(--tap-ox));'));
  for (const cell of [30, 32, 35, 36, 38, 40]) {
    const { out, ox, pillW } = phoneCells(cell);
    assert.equal(ox, (44 - cell) / 2);
    for (let i = 1; i < out.length; i++) assert.ok(out[i]!.l >= out[i - 1]!.r - 1e-9, `${cell}: cell ${i} starts at or after cell ${i - 1} ends`);
    assert.equal(out[0]!.r - out[0]!.l, cell + 2 * ox); assert.equal(out[4]!.r - out[4]!.l, cell + 2 * ox);
    assert.equal(pillW, 5 * cell);
  }
  // the layout constant is the real width (the pill's 1 px border each side too), within 1 px at the widest cell
  const w = PILL_W_PHONE;
  assert.ok(Math.abs(w - (phoneCells(40).pillW + 2)) <= 1, `PILL_W_PHONE ${w} is the CSS sum ${phoneCells(40).pillW + 2}`);
});
test('the ends\' icons clear the pill\'s rounded end: a 14 px icon in a 30 px cell (the narrowest, 320 pt), the 16 px half circle is 1.6 px in at the icon\'s top row', () => {
  const R = 16, icon = 14, slot = 30, rowFromCentre = icon / 2;
  const curveIn = R - Math.sqrt(R ** 2 - rowFromCentre ** 2), iconFromEnd = (slot - icon) / 2;
  assert.ok(curveIn < iconFromEnd - 3, `${curveIn.toFixed(2)} px of curve, ${iconFromEnd} px of room`);
  assert.ok(deck.includes('.dk-bar.phone .ib :is(svg, .ic) { width: var(--icon, 20px); height: var(--icon, 20px); }'));
  // (his iPhones, 4 Dec K-20: a 20 px icon in the 38 px cell of the 402 pt phone clears the same curve)
  const big = 20, cell = 38, curve20 = R - Math.sqrt(R ** 2 - (big / 2) ** 2);
  assert.ok(curve20 < (cell - big) / 2 - 3, `${curve20.toFixed(2)} px of curve, ${(cell - big) / 2} px of room`);
});
test('a wide screen\'s pill and an upright iPad\'s: five cells that take a fifth each (54 px of the 272), the tap cell is the whole cell, nothing reaches over a neighbour', () => {
  assert.ok(deck.includes('.deck-ui .dk-bar.pzb-pill > :is(.ib, button.pzb-n, .dk-settings), .deck-ui[data-layout="tablet-tall"] .dk-bar.phone > :is(.ib, button.pzb-n, .dk-settings) { flex: 1 1 0; width: auto; min-width: 0; margin-inline: 0; }'));
  assert.ok(deck.includes('.deck-ui .dk-bar.pzb-pill, .deck-ui[data-layout="tablet-tall"] .dk-bar.phone { --tap-ox: 0px; }'));
  const plan = readFileSync('src/ui/layout/plan.ts', 'utf8');
  assert.equal(Number(val(plan, /PILL_W = (\d+)/)[1]), 272);
  assert.equal((272 - 2) / 5, 54);
});

test('the cells are real in the CSS: the button boxes take no touch, each ::after is its cell, the ends reach out, the count fills its box', () => {
  const T = '\\.deck-ui:is\\(\\[data-layout="phone"\\], \\[data-layout="tablet-tall"\\]\\) \\.dk-bar\\.phone';
  assert.match(deck, new RegExp(`${T} > :is\\(\\.ib, button\\.pzb-n\\),\\s*${T} \\.dk-settings > \\.ib \\{ pointer-events: none; \\}`));
  assert.match(deck, new RegExp(`> :is\\(\\.ib, button\\.pzb-n\\)::after,\\s*${T} \\.dk-settings > \\.ib::after \\{[^}]*top: calc\\(-1 \\* var\\(--tap-bw, 0px\\)\\); bottom: calc\\(-1 \\* var\\(--tap-bw, 0px\\)\\); left: calc\\(var\\(--tap-ox\\) - var\\(--tap-bw, 0px\\)\\); right: calc\\(var\\(--tap-ox\\) - var\\(--tap-bw, 0px\\)\\); pointer-events: auto;`));
  assert.ok(deck.includes('[data-layout="tablet-tall"] .dk-bar.phone > button.pzb-n::after { left: calc(-1 * var(--tap-bw, 0px)); right: calc(-1 * var(--tap-bw, 0px)); }'));
  assert.match(deck, new RegExp(`${T} > \\.ib:first-child::after \\{ left: calc\\(-1 \\* var\\(--tap-ox\\) - var\\(--tap-bw, 0px\\)\\); \\}`));
  assert.match(deck, new RegExp(`${T} > \\.ib:last-child::after \\{ right: calc\\(-1 \\* var\\(--tap-ox\\) - var\\(--tap-bw, 0px\\)\\); \\}`));
  assert.match(deck, /\.dk-bar\.phone > button\.pzb-n \{[^}]*min-height: 44px; margin-block: 0/, 'the count is 44 tall');
});
test('the press tint is ::before, so the cells\' ::after is free and nothing else paints on it', () => {
  assert.match(readFileSync('src/ui/styles/app-01-chrome.css', 'utf8'), /\.ib, [^)]*button\.pzb-n\)::before/);
  for (const f of ['app-01-chrome', 'app-02-controls', 'app-05-presenter-cards', 'app-06-plate', 'app-08-cards']) {
    for (const m of readFileSync(`src/ui/styles/${f}.css`, 'utf8').matchAll(/([^{}]*)(?:\.ib|pzb-n)([^{},]*)::after/g)) if (/pz-bar|pzb|dk-bar/.test(m[0])) assert.fail(`the lifted sheet paints ${m[0].slice(0, 80)} on a tap-cell button`);   // lint-ok long-line: one test line
  }
});
test('the shell loads the view pill\'s cells after the original sheets', () => {
  const shell = readFileSync('src/ui/shell/Shell.tsx', 'utf8');
  assert.ok(shell.indexOf("import './chrome-3d.css'") >= 0 && shell.indexOf("import './tap-cells.css'") > shell.indexOf("import './chrome-3d.css'"));
  const main = readFileSync('src/main.tsx', 'utf8'); assert.ok(main.indexOf('./ui/styles/index.css') < main.indexOf('./App.tsx'));
});

test('no card changes height: the pill is out of flow, only its width moved (the phone pill is 202 px, option B)', () => {
  assert.match(deck, /\.dk-bar \{ position: absolute;/, 'the pill takes no room in a card');
  assert.match(deck, /\.dk-bar\.phone \.ib \{ width: 44px; height: 44px; margin: 0 /, 'the pill is 44 tall, no vertical reach');
  const plan = readFileSync('src/ui/layout/plan.ts', 'utf8');
  assert.match(plan, /BAR_H_PHONE = 44/);
  assert.doesNotMatch(plan.replace(/^.*PILL_W.*$/gm, ''), /PILL_W_PHONE/, 'the pill\'s width never enters a card height');
});

// The measured cell (11 Dec review). An offset on an absolutely placed ::after is taken from its parent's PADDING box, so the 4 px clear border the bar's buttons wear (app-05 `--tap-bw`)
// cut 4 px off every side: Back and End 36 x 36, the count and Next 24 x 36 on a phone. The test reads each rule's offsets out of the sheets, puts the border back, and measures the cell from the border box.
const offsets = (css: string, selector: string): Record<string, string> => {
  const at = css.indexOf(selector); assert.ok(at >= 0, `no rule ${selector}`);
  const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at));
  return Object.fromEntries([...body.matchAll(/(?:^|;|\s)(top|bottom|left|right): ([^;]+);/g)].map((m) => [m[1]!, m[2]!]));
};
const cssPx = (expr: string, ox: number, bw: number): number => {
  const e = expr.replace(/var\(--tap-bw, 0px\)/g, String(bw)).replace(/var\(--tap-ox\)/g, String(ox)).replace(/calc/g, '').replace(/px/g, '');
  assert.ok(/^[-\d.+*() ]+$/.test(e), `cannot read ${expr}`);
  return Function(`return (${e})`)() as number;
};
test('each bar button\'s tap cell is its drawn slot and 44 tall, border or none: the border box edge to the cell edge is the slot\'s reach, never 4 px short', () => {
  const css = readFileSync('src/ui/deck-ui.css', 'utf8');
  const bordered = readFileSync('src/ui/styles/app-05-presenter-cards.css', 'utf8');
  assert.ok(bordered.includes('.pz.stack .pz-bar > :is(.ib, button.pzb-n) { --tap-bw: 4px; border: 4px solid transparent;'), 'the width the cells put back is the border the buttons wear');
  const T = '.deck-ui:is([data-layout="phone"], [data-layout="tablet-tall"]) .dk-bar.phone';
  const mid = offsets(css, `${T} > :is(.ib, button.pzb-n)::after,`), first = offsets(css, `${T} > .ib:first-child::after`), last = offsets(css, `${T} > .ib:last-child::after`);
  for (const bw of [0, 4]) for (const ox of [0, 2, 3, 3.5, 6]) {
    // (a cell edge measured from the button's border box: the border width plus the offset from the padding box)
    assert.equal(bw + cssPx(mid.top!, ox, bw), 0, `top, border ${bw}`);
    assert.equal(bw + cssPx(mid.bottom!, ox, bw), 0, `bottom, border ${bw}`);
    assert.equal(bw + cssPx(mid.left!, ox, bw), ox, `left, border ${bw}, reach ${ox}`);
    assert.equal(bw + cssPx(mid.right!, ox, bw), ox, `right, border ${bw}, reach ${ox}`);
    assert.equal(bw + cssPx(first.left!, ox, bw), -ox + 0, `Back reaches out ${ox} past its box, border ${bw}`);
    assert.equal(bw + cssPx(last.right!, ox, bw), -ox + 0, `End reaches out ${ox} past its box, border ${bw}`);
  }
  // the upright iPad's count and Next: the whole box (reach 0)
  const tab = offsets(css, '.deck-ui[data-layout="tablet-tall"] .dk-bar.phone > button.pzb-n::after');
  for (const bw of [0, 4]) { assert.equal(bw + cssPx(tab.left!, 0, bw), 0); assert.equal(bw + cssPx(tab.right!, 0, bw), 0); }
  // the sideways phone's buttons have no border (no `stack` on its root), so its own rules stay as they were
  assert.ok(css.includes('[data-layout="phone-side"] .dk-bar.phone .dk-settings > .ib::after { content: ""; position: absolute; top: 0; bottom: 0; left: var(--tap-ox)'));
});
