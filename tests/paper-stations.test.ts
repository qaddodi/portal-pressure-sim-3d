// His ruling (14 Dec 2026, the card "Should printed station pressures always be whole numbers?": "Whole numbers for stations"): in the printed notes a pressure read at one place
// (PV, sinusoids, WHVP, FHVP, IVC, RA, a vessel's label on a figure, its change above healthy) prints whole, as the charts print it; a gradient (HVPG, PPG, EUS-PPG) keeps its decimal.
// Sites 7 said "the right atrium is 3.5 mmHg" over a chart that read 3, and Fig. 1 printed 9.5, 8.3, 5.9 and 3.5 beside a chart of 10, 8, 6 and 3. The app is unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin, builtinDecks, lazyDecks } from '../src/decks/registry.ts';
import { handoutHTML } from '../src/ui/deck/handout.ts';
import { valueText, plainText, paperWhole, hasTenthsPair } from '../src/ui/text/tokens.ts';
import { stationsWhole, noZeroChange, reversedInWords, lostDots, noDash, tenthsNames, nearPair } from '../src/ui/deck/figures/svg.ts';
import type { Item } from '../src/ui/shell/figure-image.ts';

// (decimals no talk types beside mmHg, so a hit is the patient's reading printed with its decimal)
const STATIONS = { pv: 23.73, sin: 21.83, whvp: 19.63, fhvp: 8.87, ivc: 6.67, ra: 7.93 };
const fp = { ...STATIONS, hvpg: 10.76, ppg: 17.06, asc: 0, saag: 0, tp: 0 };

test('a station reads whole on paper and keeps the slide\'s decimal in the app; a gradient too since "Round gradients whole too" (tests/paper-pressures-whole.test.ts)', () => {
  assert.equal(valueText('ra', fp, false, 'paper'), '8 mmHg');
  assert.equal(valueText('ra', fp, false, 'prose'), '7.9 mmHg', 'the app is unchanged');
  assert.equal(valueText('hvpg', fp, false, 'paper'), '11 mmHg');
  assert.equal(plainText('an HVPG of about {hvpg}', fp, () => null, 'paper'), 'an HVPG of about 11 mmHg', 'a reading the words call approximate is whole on paper');
  assert.equal(plainText('an HVPG of {hvpg}', fp, () => null, 'paper'), 'an HVPG of 11 mmHg');
  assert.equal(paperWhole('+17.0 vs healthy'), '+17 vs healthy');
  assert.equal(paperWhole('−0.4'), '0', 'a change that rounds to nothing loses its sign');
});

test('every talk\'s printed notes print every station whole', async () => {
  const ids = [...new Set([...builtinDecks().map((x) => x.id), ...lazyDecks().map((x) => x.id)])];
  const bad: string[] = [];
  for (const id of ids) {
    const d = (await loadBuiltin(id))!;
    const html = handoutHTML(d, d.slides.map(() => fp));
    // (the wedged and the sinusoidal pressure a slide's line sets side by side keep a tenth each, 18 Dec: tokens.ts TENTHS_PAIR)
    const pair = d.slides.some((x) => hasTenthsPair(x.line ?? ''));
    for (const [k, v] of Object.entries(STATIONS)) {
      if (pair && (k === 'whvp' || k === 'sin')) continue;
      const at = new RegExp(`(?<![\\d.])${v.toFixed(1).replace('.', '\\.')}(?:\\s|&nbsp;|\\u00a0)mmHg`).exec(html);
      if (at) bad.push(`${id}: ${html.slice(Math.max(0, at.index - 60), at.index + 12).replace(/<[^>]+>/g, '')}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('a figure\'s pressures print whole, gradients and drops too (his card, 14 Dec), the words after a number closed up; another quantity keeps its decimal', () => {
  const t = (text: string, x: number, w: number) => ({ k: 'text' as const, text, x, y: 50, w, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const out = stationsWhole([t('Portal vein', 0, 60), t('9.5', 64, 18), t('mmHg', 86, 30)]) as { text: string; x: number }[];
  assert.deepEqual(out.map((i) => i.text), ['Portal vein', '10', 'mmHg']);
  assert.ok(out[2]!.x < 86, 'the unit closes up on the shorter number');
  // (his card, 14 Dec 2026, "Round gradients whole too": an HVPG, a PPG and a drop print whole in a figure as well)
  assert.deepEqual((stationsWhole([t('HVPG', 0, 30), t('11.6', 34, 22), t('mmHg', 60, 30)]) as { text: string }[]).map((i) => i.text), ['HVPG', '12', 'mmHg']);
  assert.deepEqual((stationsWhole([t('Sinusoids', 0, 50), t('1.8 mmHg drop', 54, 70)]) as { text: string }[]).map((i) => i.text), ['Sinusoids', '2 mmHg drop']);
  // (a name with no unit is a pressure where the figure's other names read mmHg: "Portal vein 18.2" beside whole numbers, review D2)
  assert.deepEqual((stationsWhole([t('Portal vein', 0, 60), t('18.2', 64, 22)], true) as { text: string }[]).map((i) => i.text), ['Portal vein', '18']);
  assert.deepEqual((stationsWhole([t('Portal vein', 0, 60), t('18.2', 64, 22)]) as { text: string }[]).map((i) => i.text), ['Portal vein', '18.2'], 'with no pressure on the figure it is left');
  // (another quantity keeps its decimal)
  for (const said of ['6.1 L', '0.7 L/min', '12.5 kPa', '+31.5%']) assert.equal((stationsWhole([t('X', 0, 10), t(said, 20, 40)], true)[1] as { text: string }).text, said);
  // (a turned reading, a catheter's brace: whole, about the same middle)
  const up = { ...t('HVPG 10.8 mmHg', 100, 80), rot: Math.PI / 2 }, [r] = stationsWhole([up]) as { text: string; x: number; w: number }[];
  assert.equal(r!.text, 'HVPG 11 mmHg');
  assert.ok(Math.abs(r!.x + r!.w / 2 - 140) < 1e-9, 'it turns about the same middle');
});

test('a name\'s change line that is zero as printed is left off, its name kept; a pressure of 0 stays (review item 22)', () => {
  const t = (text: string, x: number, y: number, w: number) => ({ k: 'text' as const, text, x, y, w, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const said = (items: ReturnType<typeof noZeroChange>) => (items as { text: string }[]).map((i) => i.text);
  assert.deepEqual(said(noZeroChange([t('Right hepatic vein', 0, 50, 90), t('0.0', 0, 64, 18), t('mmHg drop', 22, 64, 50)])), ['Right hepatic vein'], 'a drop of nothing');
  assert.deepEqual(said(noZeroChange(stationsWhole([t('Portal vein', 0, 50, 60), t('+0.3 mmHg above healthy', 0, 64, 110)]))), ['Portal vein'], 'a change that rounds to nothing once whole');
  assert.deepEqual(said(noZeroChange(stationsWhole([t('Portal vein', 0, 50, 60), t('0.2 mmHg drop', 0, 64, 60)]))), ['Portal vein'], 'a drop that is nothing once whole is left off');
  assert.deepEqual(said(noZeroChange([t('Portal vein', 0, 50, 60), t('0.2 mmHg drop', 0, 64, 60)])), ['Portal vein', '0.2 mmHg drop'], 'a drop with a tenth is a drop');
  assert.deepEqual(said(noZeroChange([t('Right atrium', 0, 50, 60), t('0 mmHg', 0, 64, 40)])), ['Right atrium', '0 mmHg'], 'a reading of 0 is a reading');
  // (the app's own row, prehepatic gradients Fig. 2 at 6b1eeecc4: the number larger than its unit and the name, its middle 3 units higher, all on one row)
  const big = (text: string, x: number, y: number, w: number, px: number) => ({ ...t(text, x, y, w), font: `normal 600 ${px}px Inter` });
  const row = [big('Right hepatic vein', 129.5, 393.2, 120, 13.6), big('0', 255, 390.7, 12, 20.8), t('mmHg drop', 267.7, 393.7, 60)];
  assert.deepEqual(said(noZeroChange(row)), ['Right hepatic vein'], 'a zero drop on the name\'s own row goes, the name stays');
  assert.deepEqual(said(noZeroChange([big('IVC', 179.5, 234.6, 30, 13.6), big('2', 211, 232.1, 12, 20.8), t('mmHg drop', 223, 235.1, 60)])), ['IVC', '2', 'mmHg drop'], 'a drop of 2 stays');
});

test('the reversed-flow mark prints as words in its reading\'s look, never as a lone glyph (review item 23)', () => {
  const t = (text: string, x: number, y: number, w: number, font = 'normal 600 11px Inter', fill = '#b34a1e') => ({ k: 'text' as const, text, x, y, w, font, fill, halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const out = reversedInWords([t('LGV', 0, 50, 24, 'normal 700 11px Inter', '#333'), t('0.6', 28, 50, 16), t('+499% vs healthy', 10, 64, 80), t('⟲', 92, 76, 9, 'normal 700 14px Inter')]) as { text: string; font: string }[];
  assert.equal(out[3]!.text, 'flow reversed');
  assert.equal(out[3]!.font, 'normal 600 11px Inter', 'set as the reading beside it is');
  assert.ok(!out.some((i) => i.text.includes('⟲')));
});

test('an anchor dot no printed name points from is left off; a dot with its leader or its name beside it stays (review item 6)', () => {
  const dot = (x: number, y: number) => ({ k: 'box' as const, x, y, w: 6, h: 6, r: 3, fill: '#222', bw: 0, bc: '', alpha: 1 });
  const lead = { k: 'line' as const, x1: 103, y1: 103, x2: 150, y2: 80, w: 1, color: '#222', alpha: 1 };
  const name = { k: 'text' as const, text: 'Caudate lobe', x: 40, y: 200, w: 60, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 };
  const kept = lostDots([dot(100, 100), lead, dot(30, 196), name, dot(300, 300)]);
  assert.equal(kept.filter((i) => i.k === 'box').length, 2, 'the lone dot at 300, 300 is gone');
  assert.ok(!kept.some((i) => i.k === 'box' && i.x === 300));
});

test('a label\'s reading prints whole from its raw value, rounded once: 9.46 is 9 though the screen said 9.5; a change keeps its sign; a bracket\'s gradient by its name (14 Dec 2026)', async () => {
  const { anchorAttr } = await import('../src/ui/deck/figures/svg.ts');
  const t = (text: string, x: number, w: number, lab?: { x: number; y: number; whole?: string }) => ({ k: 'text' as const, text, x, y: 50, w, font: 'normal 500 12px Inter', fill: '#333', halo: '', haloW: 0,
    spacing: 0, rot: 0, alpha: 1, ...(lab ? { lab } : {}) });
  const at = { x: 120, y: 90 };
  const said = (items: ReturnType<typeof stationsWhole>) => (items as { text: string }[]).map((i) => i.text);
  // (no mmHg on the label, none on the figure: the label's own whole number still stands, from the raw value)
  assert.deepEqual(said(stationsWhole([t('Portal vein', 0, 60, at), t('9.5', 64, 18, { ...at, whole: '9' })])), ['Portal vein', '9']);
  assert.deepEqual(said(stationsWhole([t('Right atrium', 0, 60, at), t('+7.5', 64, 18, { ...at, whole: '+7' }), t('mmHg', 90, 30, at)])), ['Right atrium', '+7', 'mmHg']);
  assert.deepEqual(said(stationsWhole([t('HVPG', 0, 30), t('10.8', 34, 22)])), ['HVPG', '11'], 'a gradient named by its bracket is a pressure');
  assert.deepEqual(said(stationsWhole([t('Splenic vein', 0, 60, at), t('0.7', 64, 18, at)])), ['Splenic vein', '0.7'], 'a reading the app gave no whole number (flow) keeps its decimal');
  assert.equal(anchorAttr([t('Portal vein', 0, 60, at)], { x: 20, y: 40 }), ' data-anchor="100 50"', 'the anchor in the figure\'s units');
  assert.equal(anchorAttr([t('STOMACH', 0, 60)], { x: 0, y: 0 }), '', 'a caption names no point');
});

test('a reading the app has none of (its dash) is left off a printed name, the name kept: the right atrium is named, never "—" (review, 14 Dec 2026)', () => {
  const t = (text: string, x: number): Item => ({ k: 'text', text, x, y: 100, w: 40, font: 'normal 600 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1 });
  const said = (items: Item[]): string => items.map((i) => (i.k === 'text' ? i.text : '')).join(' ');
  assert.equal(said(noDash([t('Right atrium', 0), t('—', 90)])), 'Right atrium', 'the dash as a text of its own');
  assert.equal(said(noDash([t('Right atrium —', 0)])), 'Right atrium', 'the dash at the end of the run');
  assert.equal(said(noDash([t('Ligated vein', 0), t('–', 90)])), 'Ligated vein');
  assert.equal(said(noDash([t('IVC', 0), t('−4', 40), t('mmHg', 80)])), 'IVC −4 mmHg', 'a minus sign is a reading');
  assert.equal(said(noDash([t('HVPG 10 — 15', 0)])), 'HVPG 10 — 15', 'a dash between two numbers stays');
});

test('a change line prints its number rounded once from the raw change, never its tenth rounded again (+2.46 prints +2, never +3 from "+2.5")', async () => {
  const { signedWhole } = await import('../src/scene/labels/controller.ts');
  assert.equal(signedWhole(2.46), '+2');
  assert.equal(signedWhole(-2.46), '−2');
  assert.equal(signedWhole(0.3), '0');
  assert.equal(signedWhole(undefined), undefined);
  const t = (text: string, y: number, whole?: string): Item => ({ k: 'text', text, x: 0, y, w: 120, font: 'normal 600 12px Inter', fill: '#333', halo: '', haloW: 0, spacing: 0, rot: 0, alpha: 1,
    ...(whole ? { lab: { x: 10, y: 10, whole } } : {}) });
  const said = (items: Item[]): string => items.map((i) => (i.k === 'text' ? i.text : '')).join(' | ');
  assert.equal(said(stationsWhole([t('Sinusoids', 100), t('12.5', 100, '12'), t('mmHg', 100), t('+2.5 mmHg above healthy', 116, signedWhole(2.46))], true)),
    'Sinusoids | 12 | mmHg | +2 mmHg above healthy');
  assert.equal(said(stationsWhole([t('Splenic vein', 100), t('−2.5 mmHg below healthy', 116, signedWhole(-2.46))], true)), 'Splenic vein | −2 mmHg below healthy');
});

// (owner, 18 Dec 2026, on the HVPG "wedge in cirrhosis" page: "those should be decimal 18.something to show that they're different")
test('the wedged and the sinusoidal pressure printed together keep a tenth each on paper, in the words and on the figure', () => {
  const line = 'so the WHVP, {whvp}, approximates the sinusoidal pressure, {sin}. The portal vein is {pv}.';
  assert.equal(plainText(line, fp, () => null, 'paper'), 'so the WHVP, 19.6 mmHg, approximates the sinusoidal pressure, 21.8 mmHg. The portal vein is 24 mmHg.');
  assert.equal(plainText('the WHVP is {whvp}', fp, () => null, 'paper'), 'the WHVP is 20 mmHg', 'alone it is whole');
  assert.equal(plainText(line, fp, () => null), 'so the WHVP, 19.6 mmHg, approximates the sinusoidal pressure, 21.8 mmHg. The portal vein is 23.7 mmHg.', 'the app is unchanged');
  const t = (text: string): Item => ({ k: 'text', text, x: 0, y: 0, w: 40, font: '500 12px Inter' }) as unknown as Item;
  const sin = [t('Sinusoids'), t('18.2')], wedge = [t('WHVP'), t('18.3'), t('mmHg')], pv = [t('Portal venule'), t('19.4')];
  assert.deepEqual([...tenthsNames([sin, wedge, pv])].sort(), [0, 1]);
  assert.deepEqual([...tenthsNames([sin, pv])], [], 'one of the pair alone is whole');
  // (the slide either side of a pair slide shows the same reading: its WHVP keeps the tenth with no Sinusoids name beside it, 18 Dec)
  assert.deepEqual([...tenthsNames([wedge, pv], true)], [0]);
  assert.deepEqual([...tenthsNames([sin, wedge, pv], true)].sort(), [0, 1], 'the pair keeps both names, whichever slide it is on');
    const slides = [{ id: 'a', line: 'x' }, { id: 'b', line: 'the WHVP {whvp} and the {sin}' }, { id: 'c', line: 'y' }, { id: 'd', line: 'z' }];
  assert.deepEqual(slides.map((x) => nearPair(slides, x.id)), [true, true, true, false]);
});
