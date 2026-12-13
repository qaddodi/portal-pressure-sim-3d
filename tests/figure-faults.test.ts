// The figure faults of the audit and the captures (src/ui/debug/audit/figure-faults.ts). The 13 Dec review of e97a66f2 found, in pictures the audit passed with 0 findings: names piled on names in the sinusoid
// (Ascites 2, First tap 3), a probe cut by the screen's edge (Pre-hepatic 8, MASLD 5 and 7), a stent still drawn under "No stent" (TIPS complete 2) and the lymph flow said two ways on one slide (Ascites 2:
// 5,060 and 3,760 mL/day). Each is pinned with plain boxes and words; the page's reader runs on a small stand-in page (no browser), and a slide's state file with faults becomes a failing check in the zip.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  judgeOverlap, judgeEdges, judgeClaims, judgeNumbers, judgeFigure, mentionsOf, sameNumber, figureChecks, faultText, FIGURE_CHECK_NAMES, OVERLAP_PX, MAX_FAULTS,
  type FigLabel, type Mention, type SceneClaim,
} from '../src/ui/debug/audit/figure-faults.ts';
import { probeBody, readDevices, readLabels, readPicture, readPlaces } from '../src/ui/debug/audit/figure-read.ts';
import { stentClaim } from '../src/ui/debug/audit/figure-scene.ts';
import { cardChecks } from '../src/ui/debug/stress/report.ts';
import { slideShots } from '../src/ui/debug/audit/capture-unified.ts';
import { recOf, flagsOf } from '../src/ui/debug/audit/review-model.ts';
import type { Box } from '../src/ui/debug/audit/judge.ts';

const label = (text: string, box: Box, alpha = 1): FigLabel => ({ text, boxes: [box], alpha });

// ── 1. names on names ──
test('Ascites 2: PROTEIN stands on "Lymph 3,760 mL/day" and "Protein 58%" on "8.2 / 19.1": each pair is a fault; names side by side are not', () => {
  const faults = judgeOverlap([
    label('PROTEIN', [100, 300, 160, 312]), label('Lymph 3,760 mL/day', [110, 303, 240, 315]),
    label('Protein 58%', [200, 400, 270, 412]), label('8.2 / 19.1', [210, 402, 260, 414]),
    label('Portal venule', [20, 500, 100, 512]), label('Hepatic venule', [104, 500, 190, 512]),
  ]);
  assert.deepEqual(faults.map((f) => [f.check, f.what, f.by]), [['overlap', 'PROTEIN', 'Lymph 3,760 mL/day'], ['overlap', 'Protein 58%', '8.2 / 19.1']]);
  assert.match(faultText(faults[0]!), /^the name "PROTEIN" stands on the name "Lymph 3,760 mL\/day" by \d+ px \(\d+% of it\)$/);
});

test('names that only touch, a name that is leaving or arriving, and the same two words twice: no fault, no fault, one fault', () => {
  assert.equal(judgeOverlap([label('A', [0, 0, 50, 12]), label('B', [0, 12 - (OVERLAP_PX - 1), 50, 24])]).length, 0, 'touching lines are not a pile');
  assert.equal(judgeOverlap([label('A', [0, 0, 50, 12]), label('B', [0, 0, 50, 12], 0.3)]).length, 0, 'under half opaque: crossing over');
  const twice = judgeOverlap([label('A', [0, 0, 50, 12]), label('B', [10, 2, 60, 14]), label('B', [10, 4, 60, 16])]);
  assert.equal(twice.length, 2, 'A with each B, the two B lines are one pair of words each');
  assert.equal(judgeOverlap([label('A', [0, 0, 50, 12]), label('A', [0, 0, 50, 12])]).length, 1, 'a name drawn twice on itself is found');
  const many = Array.from({ length: 40 }, (_, i) => label(`n${i}`, [0, 0, 50, 12]));
  assert.equal(judgeOverlap(many).length, MAX_FAULTS, 'the list is capped');
});

test('a small corner of a long name under another is rounding, not a pile; a name of two lines is judged by its lines', () => {
  assert.equal(judgeOverlap([label('long name here', [0, 0, 400, 12]), label('x', [396, 4, 420, 16])]).length, 0);
  const two: FigLabel = { text: 'PV 21.0 +11.5', boxes: [[10, 100, 60, 112], [10, 112, 60, 124]], alpha: 1 };
  assert.equal(judgeOverlap([two, label('Splenic', [20, 114, 55, 124])]).length, 1);
});

// ── 2. names and devices cut or covered ──
const screen = { vw: 402, vh: 874, safe: [47, 0, 34, 0] as const, obstacles: [] as never[], labels: [] as FigLabel[], devices: [] };

test('a name past the screen edge or in the safe band is cut; one parked wholly off screen is not; the probe body held to the same screen', () => {
  const f = judgeEdges({ ...screen, labels: [label('Gastroesophageal junction', [330, 300, 430, 312]), label('Spleen', [10, 850, 60, 862]), label('Parked', [500, 300, 560, 312]), label('Fine', [100, 300, 160, 312])] });
  assert.deepEqual(f.map((x) => [x.what, x.by]), [['Gastroesophageal junction', 'the screen edge'], ['Spleen', 'the safe area']]);
  const probe = probeBody(20, 300, 45);
  assert.ok(probe[0] < -20, `a tip 20 px in with its body turned 45 degrees runs ${Math.round(-probe[0])} px past the left edge`);
  const p = judgeEdges({ ...screen, devices: [{ name: 'the FibroScan probe', box: probe }] });
  assert.deepEqual(p.map((x) => [x.what, x.by]), [['the FibroScan probe', 'the screen edge']]);
  assert.equal(judgeEdges({ ...screen, devices: [{ name: 'the FibroScan probe', box: probeBody(300, 400, 45) }] }).length, 0, 'a probe well inside');
});

test('a name under a bar, the footer or a card is covered; under 30% of it is not', () => {
  const obstacles = [{ id: 'footer credit', kind: 'footer' as const, box: [0, 840, 402, 874] as Box }, { id: 'treat', kind: 'card' as const, card: 'treat', box: [0, 500, 402, 700] as Box }];
  const f = judgeEdges({ ...screen, safe: [0, 0, 0, 0] as const, obstacles, labels: [label('Portal vein', [20, 845, 100, 857]), label('Splenic vein', [20, 560, 100, 572]), label('Edge', [20, 830, 100, 842])] });
  assert.deepEqual(f.map((x) => [x.what, x.by]), [['Portal vein', 'the footer credit'], ['Splenic vein', 'the card treat']]);
  assert.equal(f.length, 2, '"Edge" has 2 px of its 12 under the footer, a corner');
});

// ── 3. the figure against the slide ──
test('TIPS complete 2, "No stent": a stent drawn while the slide\'s patient has none is a fault, with both sides said; a stent easing, a ghost, and one both agree on are no claim or no fault', () => {
  const drawn = stentClaim('TIPS', { amount: 1, goal: 1, ghost: false }, { on: false }, 2);
  assert.ok(drawn);
  const f = judgeClaims([drawn!]);
  assert.equal(f.length, 1);
  assert.equal(faultText(f[0]!), "the TIPS stent is drawn, but the slide's patient has no TIPS");
  assert.equal(stentClaim('TIPS', { amount: 0.6, goal: 1, ghost: false }, { on: false }, 2), null, 'easing in: not settled');
  assert.equal(stentClaim('TIPS', { amount: 1, goal: 1, ghost: true }, { on: false }, 2), null, 'a ghost asks a question, it is no stent');
  assert.equal(judgeClaims([stentClaim('TIPS', { amount: 1, goal: 1, ghost: false }, { on: true }, 8)!]).length, 0, 'an 8 mm stent the patient has');
  assert.equal(judgeClaims([stentClaim('TIPS', { amount: 0, goal: 0, ghost: false }, { on: false }, 0.05)!]).length, 0, 'no stent, none drawn');
  const shut = judgeClaims([stentClaim('DIPS', { amount: 1, goal: 1, ghost: false }, { on: true }, 1.5)!]);
  assert.match(faultText(shut[0]!), /^the DIPS stent is drawn, but the shunt is shut \(1\.5 mm, a stent is open from 3 mm\)$/);
});

// ── 4. one number, one value ──
const say = (place: string, text: string): Mention[] => mentionsOf(place, text);

test('Ascites 2: the card says lymph formed 5,060 mL/day and the sinusoid\'s name says 3,760: found, naming both places', () => {
  const faults = judgeNumbers([...say('card fluid', 'Lymph formed 5,060 mL/day. Albumin 2.8 g/dL'), ...say('a name on the figure', 'Lymph 3,760 mL/day')]);
  assert.equal(faults.length, 1);
  assert.equal(faults[0]!.check, 'number');
  assert.equal(faults[0]!.what, 'lymph / lymph formed (mL/day)');
  assert.equal(faults[0]!.by, '3,760 mL/day in a name on the figure, 5,060 mL/day in card fluid');
});

test('the bare name agrees with one of the longer names that begin with it: no fault; the same name with one value everywhere: no fault', () => {
  assert.equal(judgeNumbers([...say('card fluid', 'Lymph formed 5,060 mL/day, lymph returned 3,760 mL/day'), ...say('label', 'Lymph 3,760 mL/day')]).length, 0);
  assert.equal(judgeNumbers([...say('card a', 'The PPG is 14.3 mmHg'), ...say('card b', 'PPG 14.3 mmHg'), ...say('label', 'PPG 14 mmHg')]).length, 0, '14 and 14.3 agree at the fewer decimals');
  assert.equal(judgeNumbers([...say('card a', 'The PPG is 14.3 mmHg'), ...say('label', 'PPG 16.6 mmHg')]).length, 1);
  assert.equal(judgeNumbers([...say('card a', 'Protein 58%'), ...say('label', 'Protein 45%')]).length, 1, 'a percent is a quantity too');
});

test('limits, changes, ranges and comparisons are not readings: HVPG ≥10, PV 21.0 +11.5, from 14 to 9 mmHg, 5 vs 10', () => {
  assert.deepEqual(say('c', 'Keep carvedilol: HVPG ≥10 mmHg off the drug'), []);
  assert.deepEqual(say('c', 'PV 21.0 mmHg, +11.5 mmHg vs healthy').map((m) => m.shown), ['21.0 mmHg'], 'the signed change is left out');
  assert.deepEqual(say('c', 'The PPG fell from 14 to 9 mmHg'), [], 'both ends of a move');
  assert.deepEqual(say('c', 'HVPG 5 vs 10 mmHg'), []);
  assert.deepEqual(say('c', 'Slow portal vein flow, especially <15 cm/s, raises the risk'), []);
  assert.deepEqual(say('c', 'above 5 mmHg is portal hypertension'), []);
  assert.equal(judgeNumbers([...say('a', 'HVPG ≥10 mmHg'), ...say('b', 'HVPG 5 mmHg')]).length, 0);
  assert.deepEqual(say('c', 'The 45 minutes it takes'), [], 'a unit glued to the next word is not a unit');
});

test('Treatment 16 and Carvedilol 6 (13 Dec audit, false alarms): "12 mmHg or less" is a limit; a chart prints a curve\'s start and end of one name; a unit letter names nothing', () => {
  assert.deepEqual(say('card teach', 'Both are a response (a fall of 10% or more or an HVPG of 12 mmHg or less).'), [], 'a bound said after the number');
  assert.equal(judgeNumbers([...say('card teach', 'an HVPG of 12 mmHg or less'), ...say('card ladder', 'HVPG 5 mmHg')]).length, 0);
  const chart = say('card ladder', 'Ascites L mm Varix 3.2 mm 0.0 L 6.5 mm 3.1 L');
  assert.equal(judgeNumbers(chart).length, 0, 'start and end of one series in the chart card');
  assert.equal(chart.every((m) => m.subject !== 'l'), true, 'the unit letter before the number is not its name');
  assert.equal(judgeNumbers([...say('card ladder', 'Varix 3.2 mm'), ...say('card ladder', 'Varix 6.5 mm')]).length, 0);
  assert.equal(judgeNumbers([...say('card teach', 'Varix 3.2 mm'), ...say('card ladder', 'Varix 6.5 6.5 mm')]).length, 1, 'another card still disagrees with a tile');
  assert.equal(judgeNumbers([...say('card teach', 'Varix 3.2 mm'), ...say('card ladder', 'Varix 6.5 mm')]).length, 0, 'a chart number that is no tile is a line or an axis value');
  assert.equal(judgeNumbers([...say('card fluid', 'Lymph 5,060 mL/day'), ...say('card fluid', 'Lymph 3,760 mL/day')]).length, 1, 'two values in one ordinary card still count');
  assert.deepEqual(say('c', 'In the model velocity falls <15 cm/s only at an HVPG of about 15.5 mmHg.'), [], 'the point where it changes (Doppler 12, 13 Dec audit)');
  assert.equal(judgeNumbers([...say('card teach', 'CSPH at an HVPG of 11.2 mmHg, yet the velocity is still 25 cm/s. It falls only at an HVPG of about 15.5 mmHg.')]).length, 0);
  assert.equal(judgeNumbers([...say('card teach', 'with the IVC web the HVPG 1.0 mmHg'), ...say('card ladder', 'HVPG 1.0 1.0 mmHg HVPG 10 mmHg')]).length, 0, 'the chart prints the reading and a cut-off line: the card agrees with one');
  assert.equal(judgeNumbers([...say('card teach', 'the HVPG 4.0 mmHg'), ...say('card ladder', 'HVPG 1.0 1.0 mmHg HVPG 10 mmHg')]).length, 1, 'but a value the chart does not print still disagrees');
});

test('a tile that prints its value twice names it once (Portal pressure as a circuit 2, 13 Dec audit)', () => {
  const ladder = 'PPG by portal vein flow Portal flow 1.1 1.1 L/min PPG 4.1 4.1 mmHg 0 2 4 6 PPG mmHg 0.6 0.8 1 1.2 1.4 Portal vein flow, L/min PPG 5 mmHg PPG 5 mmHg';
  assert.equal(judgeNumbers([...say('name on the figure', 'PPG 4.1 mmHg'), ...say('card ladder', ladder)]).length, 0);
  assert.equal(judgeNumbers([...say('name on the figure', 'PPG 7.7 mmHg'), ...say('card ladder', ladder)]).length, 1, 'a value the chart does not print still disagrees');
});

test('cut-off lines are no readings (Portal pressure as a circuit 8, 13 Dec audit)', () => {
  const ladder = 'PSG 7.6 7.6 mmHg Shunted flow 88 88 % PPG mmHg Shunted share of the blood, % PPG 5 mmHg PPG 5 mmHg PPG 10 mmHg PPG 10 mmHg';
  const teach = 'the gradient falls from a PPG of 17.5 mmHg without a stent to a portosystemic gradient (PSG) of 7.6 mmHg.';
  assert.equal(judgeNumbers([...say('card teach', teach), ...say('card ladder', ladder)]).length, 0);
  assert.equal(judgeNumbers([...say('card teach', 'the PSG is 9.9 mmHg'), ...say('card ladder', ladder)]).length, 1, 'a tile the words do not match still counts');
});

test('what a mention is called: the words before the number, fillers and tenses left out, units normalised, thousands read', () => {
  const [m] = say('c', 'Without the stent the PPG is 16.6 mmHg and ...');
  assert.deepEqual([m!.subject, m!.unit, m!.value, m!.decimals], ['stent ppg', 'mmHg', 16.6, 1]);
  assert.equal(say('c', 'Lymph formed 5,060 mL/day')[0]!.value, 5060);
  assert.equal(say('c', 'Lymph 3,760 mL/day')[0]!.subject, 'lymph');
  assert.equal(sameNumber({ value: 14, decimals: 0 }, { value: 14.3, decimals: 1 }), true);
  assert.equal(sameNumber({ value: 5060, decimals: 0 }, { value: 3760, decimals: 0 }), false);
});

// ── the checks, the zip, the review ──
test('the four checks: a picture with no faults passes all four; each fault fails only its own; no `faults` (an older build) gives none', () => {
  const clean = figureChecks([]);
  assert.deepEqual(clean.map((c) => c.name), [...FIGURE_CHECK_NAMES]);
  assert.deepEqual(clean.map((c) => c.ok), [true, true, true, true]);
  const faults = judgeFigure({ ...screen, labels: [label('PROTEIN', [100, 300, 160, 312]), label('Lymph 3,760 mL/day', [110, 303, 240, 315])], devices: [], claims: [stentClaim('TIPS', { amount: 1, goal: 1, ghost: false }, { on: false }, 2)!],
    obstacles: [], places: [{ place: 'card fluid', text: 'Lymph formed 5,060 mL/day' }, { place: 'a name on the figure', text: 'Lymph 3,760 mL/day' }] });
  const checks = figureChecks(faults);
  assert.deepEqual(checks.map((c) => c.ok), [false, true, false, false]);
  assert.match(checks[0]!.detail!, /"PROTEIN" stands on the name "Lymph 3,760 mL\/day"/);
  assert.equal(figureChecks(undefined).length, 0);
  const card = { card: 'a', box: 100, content: 100, past: 0 };
  assert.equal(cardChecks([card], []).length, 3, 'no faults recorded: the card checks alone');
  assert.equal(cardChecks([card], [], faults).length, 7);
});

test('the capture\'s zip: a slide whose state file carries a stent fault gets a failing layout check that names it; an older state file gets none of the four', async () => {
  const enc = new TextEncoder();
  const faults = judgeClaims([stentClaim('TIPS', { amount: 1, goal: 1, ghost: false }, { on: false }, 2)!]);
  const files: Record<string, unknown> = {
    'mac/40-tips-complete/02-01-a.json': { deck: 'tips-complete', deckTitle: 'TIPS complete', stop: 2, title: 'No stent', cards: [], hits: [], faults }, 'mac/40-tips-complete/02-01-a.jpg': 1,
    'mac/40-tips-complete/03-01-b.json': { deck: 'tips-complete', deckTitle: 'TIPS complete', stop: 3, title: 'Old', cards: [], hits: [] }, 'mac/40-tips-complete/03-01-b.jpg': 1,
  };
  const { shots } = await slideShots(Object.keys(files), async (n) => (typeof files[n] === 'object' ? enc.encode(JSON.stringify(files[n])) : null), () => 'Mac');
  const bad = shots[0]!.checks.filter((c) => !c.ok);
  assert.deepEqual(bad.map((c) => c.name), ['the figure shows what the slide says']);
  assert.match(bad[0]!.detail!, /the TIPS stent is drawn, but the slide's patient has no TIPS/);
  assert.equal(shots[1]!.checks.filter((c) => FIGURE_CHECK_NAMES.includes(c.name as never)).length, 0);
});

test('AI Review: a picture with figure faults is flagged `figure-fault` and its layout hash moves', () => {
  const base = { deck: 'ascites', deckTitle: 'Ascites', stop: 2, beat: 1, beats: 1, title: 'Where', cards: [], hits: [] };
  const a = recOf('mac/14-ascites/02-01-x.json', base as never)!, b = recOf('mac/14-ascites/02-01-x.json', { ...base, faults: [{ check: 'overlap', what: 'PROTEIN', by: 'Lymph', px: 8, share: 0.6 }] } as never)!;
  assert.deepEqual(flagsOf(a, false, false), []);
  assert.deepEqual(flagsOf(b, false, false), ['figure-fault']);
  assert.notEqual(a.layoutHash, b.layoutHash);
});

// ── the page's side, on a stand-in page ──
interface Fake { nodeType: 1; nodeName: string; nodeValue: null; childNodes: unknown[]; classList: { contains(c: string): boolean }; hasAttribute(n: string): boolean; style: { opacity: string }; children: unknown[]; parent?: unknown;
  closest(sel: string): unknown; box?: Box; cls: string }
const el = (cls: string, kids: unknown[] = [], o: { opacity?: string; box?: Box } = {}): Fake => {
  const e: Fake = { nodeType: 1, nodeName: 'DIV', nodeValue: null, childNodes: kids, classList: { contains: (c) => cls.split(' ').includes(c) }, hasAttribute: () => false, style: { opacity: o.opacity ?? '' }, children: kids.filter((k) => (k as Fake).nodeType === 1),
    closest(sel) { for (let p: Fake | undefined = this; p; p = p.parent as Fake | undefined) if (sel.split(', ').some((s) => s.replace('.', '') === p!.cls.split(' ')[0] || (s.startsWith('.') && p!.cls.split(' ').includes(s.slice(1))))) return p; return null; },
    ...(o.box ? { box: o.box } : {}), cls };
  for (const k of kids) (k as Fake).parent = e;
  return e;
};
const text = (s: string, box: Box) => ({ nodeType: 3, nodeValue: s, parentElement: null, box });
const standIn = (labels: Fake[], cards: { id: string; words: string }[]) => {
  let at: { box: Box } | null = null;
  const doc = {
    documentElement: { tagName: 'HTML' },
    querySelectorAll: (sel: string) => (sel.includes('.lb-layer') ? labels : sel.includes('.dk-card[data-card]') ? cards.map((c) => ({ nodeType: 1, nodeName: 'DIV', nodeValue: null, childNodes: [{ nodeType: 3, nodeValue: c.words }], classList: { contains: () => false }, hasAttribute: () => false, getAttribute: () => c.id })) : []),
    createRange: () => ({ selectNodeContents: (n: { box: Box }) => { at = n; }, getClientRects: () => (at ? [{ left: at.box[0], top: at.box[1], right: at.box[2], bottom: at.box[3] }] : []) }),
    createTreeWalker: (root: Fake) => { const list: unknown[] = []; const go = (n: Fake): void => { for (const k of n.childNodes as Fake[]) (k.nodeType === 1 ? go(k) : list.push(k)); }; go(root); let i = 0; return { nextNode: () => list[i++] ?? null }; },
  } as unknown as Document;
  const styleOf = () => ({ display: 'block', visibility: 'visible', opacity: '1', getPropertyValue: () => '' }) as unknown as CSSStyleDeclaration;
  return { doc, styleOf, win: { innerWidth: 402, innerHeight: 874 } as unknown as Window };
};
const layer = (kids: Fake[]): Fake => el('lb-layer', kids);

test('the reader: names in the label layers are read with their words, lines and opacity; a name with no box or none opacity is left out', () => {
  const a = el('lb', [{ ...el('lb-name', [text('PROTEIN', [100, 300, 160, 312])]) }], { opacity: '1' });
  const b = el('cl tg', [el('cl-k', [text('Lymph', [110, 303, 150, 315])], { opacity: '0.8' }), el('cl-n', [text('3,760', [152, 303, 190, 315])], { opacity: '0.8' }), el('cl-u', [text('mL/day', [192, 303, 240, 315])], { opacity: '0.8' })]);
  const gone = el('lb', [el('lb-name', [text('Hidden', [0, 0, 40, 12])])], { opacity: '0' });
  layer([a, b, gone]);
  const p = standIn([a, b, gone], []);
  const labels = readLabels(p.doc, p.styleOf);
  assert.deepEqual(labels.map((l) => [l.text, l.alpha]), [['PROTEIN', 1], ['Lymph 3,760 mL/day', 0.8]]);
  assert.equal(labels[1]!.boxes.length, 3);
  assert.equal(judgeOverlap(labels).length, 1, 'the two names stand on one another');
});

test('the reader on a page: readPicture gives the hits and the faults of one read; the places are the cards and the names', () => {
  const a = el('lb', [el('lb-name', [text('Lymph 3,760 mL/day', [100, 300, 220, 312])])], { opacity: '1' });
  layer([a]);
  const p = standIn([a], [{ id: 'fluid', words: 'Lymph formed 5,060 mL/day' }]);
  const labels = readLabels(p.doc, p.styleOf);
  assert.deepEqual(readPlaces(p.doc, labels).map((x) => x.place), ['card fluid', 'a name on the figure']);
  const claims: SceneClaim[] = [stentClaim('TIPS', { amount: 1, goal: 1, ghost: false }, { on: false }, 2)!];
  const r = readPicture(p.doc, p.win, () => claims, p.styleOf);
  assert.deepEqual(r.hits, []);
  assert.deepEqual(r.faults.map((f) => f.check), ['scene', 'number']);
  assert.equal(readPicture(p.doc, p.win, undefined, p.styleOf).faults.length, 1, 'without the scene only the number is found');
});

test('the probe: placed and shown it has a body on the screen; hidden, or under half shown, it has none', () => {
  const scan = { on: true, alpha: 1, x: 40, y: 300, turn: 45, k: 5, tx: 38, ty: 296, shown: 1 };
  assert.deepEqual(readDevices(scan).map((d) => d.name), ['the FibroScan probe']);
  assert.equal(readDevices({ ...scan, on: false }).length, 0);
  assert.equal(readDevices({ ...scan, shown: 0.2 }).length, 0);
});

test('one quantity at two times is not said two ways (13 Dec review: Hb 9.3 now, Hb 7.8 after equilibration)', () => {
  const tiles = 'Hb 9.3 g/dL Hb after equilibration 7.8 g/dL';
  assert.equal(judgeNumbers(say('card tiles', tiles)).length, 0, 'the bare name against the name that only says when');
  assert.equal(judgeNumbers([...say('card tiles', 'Hemoglobin 9.3 g/dL Hemoglobin to come 7.8 g/dL')]).length, 0, '"to come" says when');
  assert.equal(judgeNumbers([...say('card a', 'HVPG 16.6 mmHg'), ...say('card b', 'Baseline HVPG 13.2 mmHg')]).length, 0, 'baseline is another time');
  assert.equal(judgeNumbers([...say('card a', 'PV 21.0 mmHg'), ...say('card b', 'PV once settled 18.0 mmHg')]).length, 0);
  // what stays held: a longer name that says WHAT, not when, and two values of one name at one time
  assert.equal(judgeNumbers(say('card fluid', 'Lymph 3,760 mL/day Lymph formed 5,060 mL/day')).length, 1, 'Lymph and Lymph formed are one quantity');
  assert.equal(judgeNumbers(say('card tiles', 'Hb after equilibration 7.8 g/dL Hb after equilibration 8.4 g/dL')).length, 1, 'one time, two values');
  assert.equal(judgeNumbers([...say('card a', 'Hb 9.3 g/dL'), ...say('card b', 'Hb 7.8 g/dL')]).length, 1, 'the same name still disagrees');
});
