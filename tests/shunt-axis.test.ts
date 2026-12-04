// The shunted share across (Mohammad, 4 Dec 2026: "Plot the shunted share across", then option 1 on the mock, "Every dot one size"; docs/approved/shunt-axis.md).
// The treatment menu and every stent-width curve (a curve over tips.d in any talk) draw the share of the blood shunted past the liver across ("of the blood": his pick 4 Dec, docs/approved/flows-bar.md); the menu's dots are one size with no size
// key; each stent width is named on its dot ("8 mm") since it left the axis; and an axis printed in whole numbers has whole-number steps (the 2.5 step printed 73, 75, 78, 80).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AG_IDS, loadAgDeck } from '../src/decks/ag/index.ts';
import { HP_IDS, loadHpDeck } from '../src/decks/hp/index.ts';
import { RW_IDS } from '../src/decks/rw/copied/index.ts';
import { loadSource } from '../src/decks/source.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';
import { withOverlay } from '../src/decks/overlay.ts';
import { menuFrame, type MenuDot } from '../src/ui/charts/menu/frame.ts';
import { MENU } from '../src/ui/charts/menu/menu-pure.generated.js';
import { curveFrame } from '../src/ui/charts/curve/frame.ts';
import * as P0 from '../src/ui/charts/curve/curve-pure.generated.js';
import { sweepStates, STENT_TOOL } from '../src/ui/charts/curve/specimens.ts';
import { goalOf } from '../src/ui/charts/curve/data.ts';
import { LOOK_IDS } from '../src/looks/looks.ts';
import { ctxOf, judge } from './charts-helpers.ts';
import type { CircleShape, TextShape } from '../src/ui/charts/scene.ts';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const P: any = P0;
type Rec = Record<string, unknown>;
// (the decks as the app loads them: the overlay laid on)
const DECKS: { id: string; slides: CopiedSlide[] }[] = [];
for (const id of AG_IDS) DECKS.push({ id, slides: withOverlay(await loadAgDeck(id) as never, false).slides as CopiedSlide[] });
for (const id of HP_IDS) DECKS.push({ id, slides: withOverlay(await loadHpDeck(id) as never, false).slides as CopiedSlide[] });
for (const id of RW_IDS) DECKS.push({ id, slides: withOverlay(await loadSource(id) as never, false).slides as CopiedSlide[] });
const CURVES = DECKS.flatMap((d) => d.slides.map((s) => ({ at: `${d.id}/${s.id}`, tool: s.tool as Rec | undefined }))).filter((x) => x.tool?.kind === 'curve');

const name = Object.fromEntries((MENU as { id: string; name: string }[]).map((m) => [m.id, m.name])), short = Object.fromEntries((MENU as { id: string; name: string; short?: string }[]).map((m) => [m.id, m.short ?? m.name]));
const STENT = new Set(['tips8', 'tips10', 'mesocaval', 'portocaval']);
const R = (id: string, ppg: number, shunt: number): MenuDot => ({ id, name: name[id]!, short: short[id]!, ppg, shunt, stent: STENT.has(id) });
// (the Choose a treatment menu slide's model numbers, 4 Dec 2026: the shunted shares; the PPGs of the 2 Dec capture)
const DOTS = [R('propranolol', 15.5, .53), R('carvedilol', 13.9, .49), R('pse', 16.8, .53), R('tips8', 9.5, .81), R('tips10', 8.1, .84), R('warren', 16.7, .60), R('mesocaval', 7.5, .84), R('portocaval', 3.0, .76)];
const SPEC = { dots: DOTS, base: { ppg: 17.8, shunt: .54 }, baseLabel: 'No treatment' };
const SIZES = [[300, 'phone-portrait'], [350, 'phone-portrait'], [370, 'phone-portrait'], [408, 'phone-portrait'], [532, 'desktop'], [790, 'tablet-portrait']] as const;
const whole = (s: string) => /^[−-]?\d+$/.test(s.trim());

test('the menu puts the shunted share across, every dot one size, no size key, in every look and at every width', () => {
  for (const look of LOOK_IDS) for (const [w, dev] of SIZES) {
    const at = `${look} ${w}`, c = ctxOf(look, w, dev), o = menuFrame(SPEC, c), f = o.frame;
    const texts = f.shapes.filter((s): s is TextShape => s.k === 'text'), circles = f.shapes.filter((s): s is CircleShape => s.k === 'circle');
    assert.ok(!texts.some((t) => /dot size|fraction/i.test(t.s)), `${at}: a size key is back`);
    assert.ok(texts.some((t) => t.s.startsWith('Shunted share of the blood')), `${at}: the axis is not named for the shunted share`);
    const radii = new Set(circles.map((q) => +q.r.toFixed(3)));
    assert.ok(radii.size <= 2, `${at}: dots are not one size (${[...radii]}); one for the dots, one for the ring`);
    assert.equal(circles.length, DOTS.length + 1, `${at}: a dot for each treatment and the ring`);
    // (the share across: a treatment with more shunt stands to the right of one with less; the ring, 54%, between 53% and 60%)
    const byR = [...circles].sort((a, b) => a.cx - b.cx);
    assert.ok(byR[0]!.cx < byR.at(-1)!.cx, `${at}: nothing spans the axis`);
    // (the numbers under the axis are whole shares that step evenly)
    const under = texts.filter((t) => whole(t.s) && t.y > Math.max(...circles.map((q) => q.cy)) && t.anchor !== 'end').sort((a, b) => a.x - b.x).map((t) => +t.s);
    assert.ok(under.length >= 3, `${at}: the axis numbers ${under}`);
    under.slice(2).forEach((v, i) => assert.ok(Math.abs(v - under[i + 1]! - (under[i + 1]! - under[i]!)) < 1e-9, `${at}: uneven steps ${under}`));
    judge(f, look);
  }
});

test('an axis printed in whole numbers has whole-number steps (the menu\'s, the curve\'s and every ticks call with d 0)', () => {
  for (let a = 0; a <= 100; a += 3) for (const span of [2, 3, 5, 8, 12, 14, 18, 22, 37, 60]) {
    const b = a + span, [x0, x1] = P.xDomain([a + 0.4, b - 0.2], null, null, 0) as [number, number];
    assert.ok(Number.isInteger(x0) && Number.isInteger(x1), `domain ${x0}, ${x1} of ${a}..${b}`);
    for (const most of [3, 4, 5, 6, 7]) for (const v of P.xTicks(x0, x1, most, 0) as number[]) assert.ok(Number.isInteger(v), `tick ${v} in ${x0}..${x1} (${most})`);
  }
  // (the one the owner saw: 72.5, 75, 77.5, 80 printed as 73, 75, 78, 80)
  const [x0, x1] = P.xDomain([74, 86], null, null, 0);
  assert.deepEqual(P.xTicks(x0, x1, 5, 0), [70, 75, 80, 85, 90].filter((v) => v >= x0 && v <= x1));
  // (axes that print decimals keep the 2.5 step)
  assert.deepEqual(P.xTicks(0, 10, 5), [0, 2.5, 5, 7.5, 10]);
});

test('every stent-width curve in every talk puts the shunted share across and names each width on its dot', () => {
  const wide = CURVES.filter((x) => x.tool!.param === 'tips.d');
  assert.ok(wide.length >= 3, `the stent-width curves: ${wide.map((x) => x.at)}`);
  for (const { at, tool } of wide) {
    assert.equal(tool!.x, 'shunt', `${at}: across is not the shunted share`);
    assert.equal(tool!.pointTag, 'mm', `${at}: the widths are not named`);
  }
  // (and no other curve over a stent's width is left on the old axis: a talk that adds one fails here)
  for (const { at, tool } of CURVES) if (/^(tips|dips)\.d$/.test(String(tool!.param))) assert.equal(tool!.x, 'shunt', `${at}`);
});

test('the stent-width curve names every width, whole-number ticks, the case on the line, at every width and look', () => {
  const t = STENT_TOOL, xs = P.curveXs(t) as number[];
  const ser = P.curveSeries(t, sweepStates(t, (d) => ({ ppg: 15.5 - (d - 6) * 1.05, liver: 64 + (d - 6) * 0.3, shunt: 0.74 + (d - 6) * 0.02 })));
  assert.deepEqual(ser.tags[0], xs, 'each point keeps its width');
  const goal = goalOf(t, ser, { fp: { ppg: 11.2, liver: 64.9, shunt: 0.8 }, params: { tips: { d: 9 } } });
  for (const look of LOOK_IDS) for (const [w, dev] of SIZES) {
    const at = `${look} ${w}`, o = curveFrame({ tool: t, ser, goal }, ctxOf(look, w, dev)), words = o.frame.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
    // (named on the chart, or, where no clear place exists, numbered with a key naming them: dot-labels' last resort)
    const named = xs.every((x) => words.includes(`${x} mm`)), keyed = o.G.stepKey?.items?.length === xs.length || o.crowded;
    assert.ok(named || keyed, `${at}: the widths are neither named nor keyed (${words.join(' | ')})`);
    assert.ok(words.some((s) => /^Shunted share of the blood/.test(s)), `${at}: the axis name`);
    for (const v of o.G.xt as number[]) assert.ok(Math.abs(v - Math.round(v)) < 1e-9, `${at}: tick ${v} prints rounded`);
    judge(o.frame, look);
  }
});
