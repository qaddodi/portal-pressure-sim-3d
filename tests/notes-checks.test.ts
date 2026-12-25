// The printed notes' page checks (scripts/notes-proof/checks.ts), each rule over small synthetic pages: the proof (scripts/notes-proof.mjs) runs them on every sheet of every talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharpRects, EDGE_MIN_CELLS, EDGE_SAFE_MM, HOLE_H_MM, edgeInk, HOLE_W_MM, MARGIN_TOL_MM, WORD_AIR_MM, afterLast, marginFaults, countIn, figureFaults, holes, initialFaults, inkMask, linesOf, nameInk, nearestInk, rectGap, sums } from '../scripts/notes-proof/checks.ts';
import { readFileSync, readdirSync } from 'node:fs';
import { sheetHoles } from '../src/ui/deck/notes-holes.ts';
import { gunzipSync } from 'node:zlib';
import { NOT_TEXTBOOK } from '../src/decks/say/textbook.ts';
import { figureSvg } from '../src/ui/deck/figures/svg.ts';
import { inkAttr } from '../src/ui/deck/figures/wrap.ts';

test('rule 1: a picture\'s ink is what shows on paper through its alpha, and a word is judged by its distance to the nearest ink', () => {
  // (a 4 x 1 picture: white, a faint grey, a strong red at full alpha, the same red at 3% alpha)
  const px = [255, 255, 255, 255, 250, 250, 250, 255, 200, 20, 20, 255, 200, 20, 20, 8];
  assert.deepEqual([...inkMask(px, 4, 1)], [0, 0, 1, 0]);
  // (a 20 x 20 grid with one ink cell at (10, 10): a word 3 cells to its left is within reach 4; one 6 cells away is not)
  const m = new Uint8Array(400); m[10 * 20 + 10] = 1;
  const s = sums(m, 20, 20);
  assert.equal(countIn(s, 20, 20, 0, 0, 20, 20), 1);
  assert.equal(countIn(s, 20, 20, 0, 0, 10, 20), 0);
  const near = nearestInk(m, s, 20, 20, { x0: 5, y0: 9, x1: 7.5, y1: 12 }, 4);
  assert.ok(near && Math.abs(near.d - 3) < 1e-9 && near.x === 10.5);
  assert.equal(nearestInk(m, s, 20, 20, { x0: 0, y0: 0, x1: 4, y1: 4 }, 4), null);
  assert.equal(rectGap({ x0: 0, y0: 0, x1: 1, y1: 1 }, { x0: 4, y0: 5, x1: 6, y1: 6 }), 5);
  assert.equal(WORD_AIR_MM, 4);
});

test('rule 2: a hole is a paper box of the window\'s size inside the type area; overlapping places merge; what is held is never paper', () => {
  const w = 100, h = 80, paper = new Uint8Array(w * h).fill(1);
  // (text everywhere but a 50 x 20 blank at (20, 30))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!(x >= 20 && x < 70 && y >= 30 && y < 50)) paper[y * w + x] = 0;
  const area = { x0: 0, y0: 0, x1: w, y1: h };
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 13 }), [{ x0: 20, y0: 30, x1: 70, y1: 50 }]);
  // (a window wider than the blank finds none; so does one taller)
  assert.deepEqual(holes(paper, w, h, area, { w: 51, h: 13 }), []);
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 21 }), []);
  // (the blank held (after the talk's last block) is no hole)
  assert.deepEqual(holes(paper, w, h, area, { w: 45, h: 13 }, [{ x0: 0, y0: 40, x1: w, y1: h }]), []);
  // (an L of blanks is two holes' worth of places but one hole, given as its largest rectangle, never the box round the L (which holds words))
  const l = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((y < 20 && x < 90) || (x < 46 && y < 70)) l[y * w + x] = 1;
  assert.deepEqual(holes(l, w, h, area, { w: 45, h: 13 }), [{ x0: 0, y0: 0, x1: 46, y1: 70 }]);
  // (outside the type area is never looked at)
  assert.deepEqual(holes(paper, w, h, { x0: 0, y0: 0, x1: w, y1: 35 }, { w: 45, h: 13 }), []);
  assert.ok(HOLE_W_MM === 45 && HOLE_H_MM > 13 && HOLE_H_MM < 14);
});

test('rule 2: after the talk\'s last block, the room under it and every column to its right is exempt; a short column to its left is not', () => {
  const cols = [{ x0: 0, x1: 90 }, { x0: 96, x1: 186 }];
  // (the last block ends in the right column at 120: the right column below 120 is exempt, the left column, which ends at 60, is not)
  assert.deepEqual(afterLast(cols, [{ x0: 0, y0: 0, x1: 90, y1: 60 }, { x0: 96, y0: 0, x1: 186, y1: 120 }], 250), [{ x0: 96, y0: 120, x1: 186, y1: 250 }]);
  // (it ends in the left column: the left column under it and the whole empty right column)
  assert.deepEqual(afterLast(cols, [{ x0: 0, y0: 0, x1: 90, y1: 60 }], 250), [{ x0: 0, y0: 60, x1: 90, y1: 250 }, { x0: 96, y0: -Infinity, x1: 186, y1: 250 }]);
  assert.deepEqual(afterLast(cols, [], 250), []);
});

test('rule 3: the faults the capture found are read off the figure\'s svg, one each', () => {
  const faults = ['the frame does not fade to paper (3.0% of its edge is tinted)', 'near-black areas'];
  const svg = figureSvg({ stage: { x: 0, y: 0, w: 100, h: 50 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'x', faults });
  assert.deepEqual(figureFaults(svg), ['the frame does not fade to paper (3.0% of its edge is tinted)', 'near-black areas']);
  assert.deepEqual(figureFaults(figureSvg({ stage: { x: 0, y: 0, w: 100, h: 50 }, picture: 'data:image/jpeg;base64,AA', items: [], label: 'x' })), []);
});

test('rule 4: the strong-ink cells under a name are counted from the figure\'s ink grid', () => {
  // (a 10 x 10 grid with a vertical stroke down column 4)
  const g = new Uint8Array(100);
  for (let y = 0; y < 10; y++) g[y * 10 + 4] = 1;
  const ink = inkAttr(g, 10, 10);
  assert.deepEqual(nameInk(ink, { x0: 0.3, y0: 0.2, x1: 0.6, y1: 0.4 }), { cells: 2, of: 6 });
  assert.deepEqual(nameInk(ink, { x0: 0.6, y0: 0.2, x1: 0.9, y1: 0.4 }), { cells: 0, of: 6 });
  assert.equal(nameInk(null, { x0: 0, y0: 0, x1: 1, y1: 1 }), null);
});

test('rule 5: an initial needs its three lines beside it, each starting right after the letter', () => {
  const letter = { x0: 10, y0: 20, x1: 20, y1: 33 };
  const line = (i: number, x0: number) => ({ x0, y0: 20 + i * 4.41, x1: 90, y1: 20 + i * 4.41 + 3.5 });
  assert.deepEqual(initialFaults(letter, [line(0, 21.4), line(1, 21.4), line(2, 21.4), line(3, 10)]), []);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 21.4)])[0]!, /only 2 of its 3 lines/);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 27), line(2, 21.4)]).join(' '), /line 2 beside the initial starts 7\.0 mm after/);
  assert.match(initialFaults(letter, [line(0, 21.4), line(1, 18), line(2, 21.4)]).join(' '), /line 2 beside the initial runs 2\.0 mm into the letter/);
  assert.match(initialFaults(letter, [line(4, 10)])[0]!, /no words beside the initial/);
  // (the rects of one line join; lines come back top to bottom)
  assert.deepEqual(linesOf([{ x0: 30, y0: 10, x1: 40, y1: 13 }, { x0: 0, y0: 0, x1: 20, y1: 3 }, { x0: 10, y0: 10.2, x1: 25, y1: 13.1 }]),
    [{ x0: 0, y0: 0, x1: 20, y1: 3 }, { x0: 10, y0: 10, x1: 40, y1: 13.1 }]);
});

test('rule 6: no text box (a word, or a figure\'s own label) crosses the sheet\'s safe margin; the running head and foot are held to the sides only', () => {
  const safe = { x0: 15, y0: 15, x1: 200, y1: 262 };
  const box = (x0: number, y0: number, x1: number, y1: number, extra: object = {}) => ({ t: 'w', r: { x0, y0, x1, y1 }, foot: false, fig: false, ...extra });
  // inside, and a hair out (a display title's optical hang) are clean
  assert.deepEqual(marginFaults([box(15, 20, 60, 24), box(15 - MARGIN_TOL_MM, 20, 60, 24), box(100, 20, 200.4, 24)], safe), []);
  // a caption bled with its figure (circulation p2: "Fig. 3" at 6 mm), a label past the right margin, a word in the foot margin
  const f = marginFaults([box(6, 141, 12, 145), box(180, 151, 205, 155, { fig: true }), box(20, 260, 60, 265)], safe);
  assert.equal(f.length, 3);
  assert.match(f[0]!.out, /left margin/); assert.match(f[1]!.out, /right margin/); assert.equal(f[1]!.fig, true); assert.match(f[2]!.out, /foot margin/);
  // the running head and foot stand in the top and foot margins by design: sides only
  assert.deepEqual(marginFaults([box(15, 5, 80, 9, { foot: true }), box(15, 268, 80, 272, { foot: true })], safe), []);
  assert.equal(marginFaults([box(5, 5, 80, 9, { foot: true })], safe).length, 1);
});

test('rule 7: a text whose first face is not one the notes carry (and not a generic) is a fallback', async () => {
  const { fontFaults } = await import('../scripts/notes-proof/checks.ts');
  const carried = new Set(['inter', 'source serif 4']);
  const t = (family: string) => ({ t: 'word', family });
  assert.deepEqual(fontFaults([t('Inter, system-ui, sans-serif'), t('"Source Serif 4", serif'), t('system-ui')], carried), []);
  const f = fontFaults([t('"Times New Roman", serif'), t('"Times New Roman", serif'), t('Georgia')], carried);
  assert.deepEqual(f.map((x) => [x.family, x.n]), [['Times New Roman', 2], ['Georgia', 1]]);
});

test('rule 8: a label that passes its picture\'s edge is cut (the drawing is clipped to its box); one inside is not', async () => {
  const { clippedLabels } = await import('../scripts/notes-proof/checks.ts');
  const box = { x0: 124, y0: 40, x1: 175, y1: 90 };
  const t = (x0: number, x1: number) => ({ t: 'LPV 19 mmHg +10 mmHg vs healthy flow reversed', r: { x0, y0: 60, x1, y1: 63 } });
  assert.deepEqual(clippedLabels([t(126, 170), t(124, 175)], box), []);
  const f = clippedLabels([t(125, 180)], box);
  assert.equal(f.length, 1); assert.equal(f[0]!.by, 5);
});

test('rule 9: the marks of a printed text: spaces, commas, units, doubled words and brackets are right, and ordinary prose is not flagged', async () => {
  const { textFaults } = await import('../scripts/notes-proof/checks.ts');
  const kinds = (t: string) => textFaults(t).map((f) => f.kind);
  assert.deepEqual(kinds('The HVPG is 11 mmHg (above the 10 mmHg cut-off), e.g., in SOS; see Fig. 2 and vs. the rest. A 5.5 L tap, 3 mm wide: fine.'), []);
  assert.deepEqual(kinds('The  HVPG'), ['doubled space']);
  assert.deepEqual(kinds('flow , then'), ['space before a mark']);
  assert.deepEqual(kinds('flow,then'), ['mark run into a letter']);
  assert.deepEqual(kinds('flow,, then'), ['doubled mark']);
  assert.deepEqual(kinds('a pressure of 11mmHg'), ['number run into its unit']);
  assert.deepEqual(kinds('11 mm Hg'), ['unit spelt another way']);
  assert.deepEqual(kinds('the the flow'), ['word said twice']);
  assert.deepEqual(kinds('flow (open'), ['unbalanced bracket']);
  assert.deepEqual(kinds('He said “no'), ['unbalanced quotation']);
  assert.deepEqual(kinds('It rose. the flow fell'), ['lower-case after a full stop']);
});

test('rules 10 to 12: overlapping texts, a word cut by its box, and a lone short last line are found; clear ones are not', async () => {
  const { overlappingTexts, cutWords, widowLine } = await import('../scripts/notes-proof/checks.ts');
  const b = (id: number, x0: number, y0: number, x1: number, y1: number) => ({ t: `t${id}`, id, r: { x0, y0, x1, y1 } });
  assert.deepEqual(overlappingTexts([b(1, 10, 10, 30, 13), b(2, 31, 10, 50, 13), b(3, 10, 14, 30, 17)]), []);
  assert.equal(overlappingTexts([b(1, 10, 10, 30, 13), b(2, 20, 10, 40, 13)]).length, 1);
  assert.deepEqual(overlappingTexts([b(1, 10, 10, 30, 13), b(1, 20, 10, 40, 13)]), [], 'one element\'s own boxes never overlap');
  const clip = { x0: 0, y0: 0, x1: 50, y1: 50 };
  assert.equal(cutWords([{ t: 'rever', r: { x0: 40, y0: 10, x1: 55, y1: 13 }, clip }]).length, 1);
  assert.deepEqual(cutWords([{ t: 'ok', r: { x0: 40, y0: 10, x1: 50.2, y1: 13 }, clip }, { t: 'free', r: { x0: 400, y0: 1, x1: 500, y1: 2 }, clip: null }]), []);
  assert.equal(widowLine([['a', 'b'], ['c', 'd'], ['it']]), true);
  assert.equal(widowLine([['a', 'b'], ['it']]), false, 'two lines are not judged');
  assert.equal(widowLine([['a'], ['b'], ['hepatic']]), false);
  assert.equal(widowLine([['a'], ['b'], ['c', 'd']]), false);
});

test('rule 13: a head is set on the type scale and never ends its last line on one word', async () => {
  const { HEAD_FLOOR_PT, headFaults } = await import('../scripts/notes-proof/checks.ts');
  const { TYPE } = await import('../src/ui/deck/notes-type.ts');
  const at = { x0: 0, y0: 0, x1: 10, y1: 4 };
  const fact = (kind: string, pt: number, lines = 1, lastWords = 3) => ({ kind, text: 'x', pt, lines, lastWords, at });
  // (the floors are the scale's own steps: micro for a section line, note for a question, label for a kicker, key for a key line)
  assert.equal(HEAD_FLOOR_PT.from, parseFloat(TYPE.micro));
  assert.equal(HEAD_FLOOR_PT.q, parseFloat(TYPE.note));
  assert.equal(HEAD_FLOOR_PT.kick, parseFloat(TYPE.label));
  assert.equal(HEAD_FLOOR_PT.key, parseFloat(TYPE.key));
  assert.deepEqual(headFaults(fact('from', 6.4)), []);
  assert.deepEqual(headFaults(fact('from', 5.6)), ["set at 5.6 pt, under the scale's 6.4 pt for a from"]);
  assert.equal(headFaults(fact('q', 7.6)).length, 1);
  assert.deepEqual(headFaults(fact('q', 8.6)), []);
  assert.deepEqual(headFaults(fact('q', 12.7)), []);
  // (a head of two lines or more whose last line is a word alone is a fault; one line of one word is not)
  assert.deepEqual(headFaults({ ...fact('q', 9.8, 2, 1), lastWord: 'misses?' }), ['its last line is one word (2 lines)']);
  assert.deepEqual(headFaults({ ...fact('h2', 19, 2, 1), lastWord: 'decompensation' }), [], 'a long word alone is a balanced break');
  assert.deepEqual(headFaults(fact('h2', 19, 1, 1)), []);
  assert.deepEqual(headFaults(fact('h2', 19, 3, 2)), []);
});

test('rule 14: no drawing or label prints in the outer 5 mm of the paper (a home printer prints nothing there)', () => {
  // a figure 40 mm wide at 2 cells a mm, standing 10 mm in from the paper's left edge: ink in its first 4 mm is 14 mm from the edge, clean
  const w = 80, h = 20, mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < 8; x++) mask[y * w + x] = 1;
  assert.equal(edgeInk(mask, w, h, { x0: 10, y0: 0, x1: 50, y1: 10 }, 2, 215.9), null);
  // the same figure 1 mm from the edge: its ink stands in the dead band (the paper edge at 0, the band to 5 mm), and the report names where
  const hit = edgeInk(mask, w, h, { x0: 1, y0: 20, x1: 41, y1: 30 }, 2, 215.9);
  assert.ok(hit && hit.cells >= EDGE_MIN_CELLS && hit.at.x0 < EDGE_SAFE_MM && hit.at.y0 >= 20);
  // at the right edge too, and a stray cell alone is not a fault
  assert.ok(edgeInk(mask, w, h, { x0: 215.9 - 6, y0: 0, x1: 215.9 + 34, y1: 10 }, 2, 215.9));
  const one = new Uint8Array(w * h); one[0] = 1;
  assert.equal(edgeInk(one, w, h, { x0: 0, y0: 0, x1: 40, y1: 10 }, 2, 215.9), null);
});

test('rule 15 and the figures\' own words: no captured figure holds a sharp box or an app word (review 19 Dec, J-5, J-6)', () => {
  assert.deepEqual(sharpRects('<rect x="0" y="0" width="40" height="12" fill="red"/><rect width="40" height="1" fill="red"/><rect width="40" height="12" rx="3"/>'), ['40 x 12']);
  const dir = new URL('./fixtures/notes-captures/', import.meta.url);
  const figs = JSON.parse(gunzipSync(readFileSync(new URL('talks-15dec.json.gz', dir))).toString('utf8')) as Record<string, string>;
  for (const f of readdirSync(dir)) if (f.endsWith('.svg')) figs[f] = readFileSync(new URL(f, dir), 'utf8');
  const sharp: string[] = [], words: string[] = [];
  for (const [id, svg] of Object.entries(figs)) {
    for (const b of sharpRects(svg)) sharp.push(`${id}: ${b}`);
    for (const m of svg.matchAll(/<text\b[^>]*>([^<]*)/g)) { const hit = NOT_TEXTBOOK.map((re) => re.exec(m[1]!)?.[0]).find(Boolean); if (hit) words.push(`${id}: "${hit}" in ${m[1]!.slice(0, 60)}`); }
  }
  assert.ok(Object.keys(figs).length > 600, 'the captures are read');
  assert.deepEqual(sharp, [], 'a printed figure rounds every box: a rect with no rx is a rule line (under 2.5 units thick)');
  assert.deepEqual(words, [], 'a printed figure names no app thing: give the layer its textbook name');
});

test('rule 2: the page maker reads a one-pixel ruled line as ink, wherever on the page it falls, as the proof does', () => {
  const box = (top: number, height: number): object => ({ left: 0, top, right: 816, bottom: top + height, width: 816, height });
  const style = { borderTopWidth: '1px', borderTopStyle: 'solid', borderBottomWidth: '0px', borderBottomStyle: 'none', paddingLeft: '0', paddingTop: '0', paddingRight: '0', paddingBottom: '0' };
  const was = globalThis.getComputedStyle;
  globalThis.getComputedStyle = () => Object.assign(Object.create(null), style);
  try {
    for (const y of [500, 500.3, 501, 501.7, 502.4]) {
      const rule = { tagName: 'DIV', getAttribute: () => '', childNodes: [], getBoundingClientRect: () => box(y, 40) };
      const sheet: HTMLElement = Object.assign(Object.create(null), { children: [rule], getBoundingClientRect: () => box(0, 1054) });
      const found = sheetHoles(sheet, 13.2, false) ?? [], at = (y * 25.4) / 96;
      assert.ok(found.length === 2 && found.every((r) => r.y1 <= at + 0.5 || r.y0 >= at - 0.5), `the rule at ${y} px parts the blank: ${JSON.stringify(found)}`);
    }
  } finally { globalThis.getComputedStyle = was; }
});
