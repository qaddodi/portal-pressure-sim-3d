// Mohammad, 4 Dec 2026 (iPhone, Tests > Ascites at Full): "When this test card goes from semi to full on phone the top section should scale up to fill as much as possible".
// Root cause: the panes' pictures were sized for Half and nothing took the room Full adds. Ascites' belly was held at its width want (45.5 % of the instrument less 14 px: 148 px on an
// iPhone 18 Pro) beside the dial and the pane stood at its own height, so Full left an empty band under Drain; IR's monitor kept its 9 : 4 shape. Fix (pane-need.ts fillsRoom): on an upright
// phone's sheet at Full the pane carries data-fill, Ascites' screen takes the free height and the belly and dial grow in it, the pair centred (abdomen.css), and IR's monitor grows taller
// (ir.css). Along the circuit, the Doppler and the scope already flex into Full; FibroScan's map already stands at the full width.
// 5 Dec 2026, the same ask on a Mac ("the test card for ascites on Mac the top portion should expand like it is on full test card on phone; there is room"): the gate named one place, an upright
// phone at Full, for a rule about free room. Root cause fixed in `fillsRoom`: a card's height is the content's only at Half, so a sheet at Full on any device and every side card fill; Half, Peek and a
// pane in two columns do not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitPlace, fillsRoom, stepAt, abBellyWant, abFullBelly, abdomenView, AB_FILL, AROUND, NEEDS } from '../src/ui/tests/pane-need.ts';
import { parseCss } from './css-parse.ts';
import { HEAD_H } from '../src/ui/tests/place.ts';
import { deviceClass, type Viewport } from '../src/ui/layout/device.ts';

const vp = (w: number, h: number, top: number, bottom: number): Viewport => ({ w, h, safe: { top, right: 0, bottom, left: 0 } });
const PHONES: Record<string, Viewport> = { 'iPhone 18 Pro': vp(402, 874, 62, 34), 'iPhone 18 Pro Max': vp(440, 956, 62, 34) };
const OTHERS: Record<string, Viewport> = {
  'iPad mini': vp(744, 1133, 24, 20), 'iPad Air': vp(820, 1180, 24, 20), 'iPad Pro 13': vp(1032, 1376, 24, 20), 'Mac 1440x900': vp(1440, 900, 0, 0),
  'iPhone 18 Pro sideways': { w: 874, h: 402, safe: { top: 0, right: 62, bottom: 21, left: 62 } },
};
const src = (p: string) => readFileSync(new URL(`../src/ui/${p}`, import.meta.url), 'utf8');

test('fill is on wherever the card is taller than the pane\'s own height: a sheet at Full on any device and every side card; off at Half, at Peek and in two columns', () => {
  const all: Record<string, Viewport> = { ...PHONES, ...OTHERS };
  for (const [name, v] of Object.entries(all)) {
    const d = deviceClass(v.w, v.h);
    for (const pane of Object.keys(NEEDS) as (keyof typeof NEEDS)[]) {
      const at = (sheetSize: number) => fitPlace(v, d, { sheetSize } as never, pane, 'liver').place.kind;
      // (a sheet's height is the content's only at Half; Peek shows no body. A side card's height is the room the screen gives it, whatever its stop)
      assert.equal(fillsRoom(at(1), 1), true, `${name} ${pane} at Full`);
      assert.equal(fillsRoom('sheet', 0), false, `${name} ${pane} at Half`);
      assert.equal(fillsRoom('sheet', 2), false, `${name} ${pane} peeking`);
      if (at(0) === 'side') assert.equal(fillsRoom('side', 0), true, `${name} ${pane} side card`);
    }
  }
  // (the Mac: the card beside the figure is a side card, so it fills at every stop; the report this pins: Ascites on a Mac left an empty band under Drain)
  const mac = OTHERS['Mac 1440x900']!;
  assert.equal(fitPlace(mac, deviceClass(mac.w, mac.h), { sheetSize: 0 } as never, 'abdomen', 'liver').place.kind, 'side');
  assert.equal(fillsRoom('side', 0), true);
});

test('every pane that takes the fill reads it from the one place: TestsLayer hands fillsRoom to the pane, and a pane in two columns ignores it', () => {
  const layer = src('tests/TestsLayer.tsx'), ab = src('tests/abdomen/AbdomenPane.tsx'), ir = src('tests/ir/IrPane.tsx');
  assert.ok(layer.includes('fillsRoom(place.kind, sheetSize)'));
  assert.ok(ab.includes("data-fill={fill && !side ? '' : undefined}"));
  assert.ok(ir.includes("data-fill={p.fill && !p.side ? '' : undefined}"));
});

test('Ascites at Full on both phones: the belly grows past its Half size, the dial and belly fit the width centred, and no band is left under the rows unless the width holds the belly', () => {
  for (const [name, v] of Object.entries(PHONES)) {
    const d = deviceClass(v.w, v.h);
    const half = fitPlace(v, d, { sheetSize: 0 } as never, 'abdomen', 'liver'), full = fitPlace(v, d, { sheetSize: 1 } as never, 'abdomen', 'liver');
    const i = { w: v.w, h: v.h, organ: 'liver' as const };
    const s = stepAt('abdomen', i, half.place.stops![0], HEAD_H), at = { ...i, note: !s.noteAside, tight: s.tight };
    // (the screen's content height: the pane's body less everything round the belly; abdomenView counts the screen's padding)
    const screen = (h: number) => h - HEAD_H - abdomenView(at, 0);
    const halfBelly = Math.max(96, Math.min(abBellyWant(v.w), screen(half.place.rect.h), 340));
    const inst = v.w - 16 - 2 * 14, belly = abFullBelly(inst, screen(full.place.rect.h), halfBelly);
    const pair = belly * (1 + 76 / 128) + AB_FILL.gap;
    assert.ok(belly >= halfBelly + 20, `${name}: belly ${belly.toFixed(0)} at Full, ${halfBelly.toFixed(0)} at Half`);
    assert.ok(pair + 2 * AB_FILL.side <= inst + 0.5, `${name}: the dial and belly (${pair.toFixed(0)}) fit the instrument (${inst})`);
    const band = screen(full.place.rect.h) - belly, byWidth = Math.abs(pair + 2 * AB_FILL.side - inst) < 0.5;
    assert.ok(band < 0.5 || byWidth, `${name}: ${band.toFixed(0)} px left over and the belly is not at the width's bound`);
    // (the screen, not an empty band, takes what the width leaves over)
    assert.ok(full.place.rect.h - HEAD_H - abdomenView(at, belly) <= Math.max(0, band) + 0.5);
  }
});

test('Ascites on a Mac\'s side card: the belly grows past its Half size, the pair fits the card\'s width, and it never passes 340 px', () => {
  const v = OTHERS['Mac 1440x900']!, d = deviceClass(v.w, v.h), p = fitPlace(v, d, { sheetSize: 0 } as never, 'abdomen', 'liver');
  const cw = p.place.rect.w, inst = cw - 2 * 20;
  const half = Math.max(96, Math.min(abBellyWant(cw), 340)), belly = abFullBelly(inst, 400, half);
  assert.ok(belly > half + 20, `the belly grows on a Mac's card: ${belly.toFixed(0)} against ${half.toFixed(0)} at Half`);
  assert.ok(belly * (1 + 76 / 128) + AB_FILL.gap + 2 * AB_FILL.side <= inst + 0.5, `the dial and belly fit the instrument (${inst.toFixed(0)})`);
  assert.ok(belly <= AB_FILL.max);
});

test('the panes\' own sheets grow the top instrument under data-fill, and only there', () => {
  const rules = [...parseCss('abdomen.css', src('tests/abdomen/abdomen.css')), ...parseCss('ir.css', src('tests/ir/ir.css'))];
  const decl = (sel: string, prop: string) => rules.find((r) => r.sel === sel)?.decls.find((d) => d.prop === prop)?.value;
  assert.equal(decl('.ab[data-fill]', 'flex'), '1 0 auto');
  assert.equal(decl('.ab[data-fill] > .ab-screen', 'flex'), '1 0 auto');
  assert.equal(decl('.ab[data-fill] > .ab-screen', 'container'), 'ab-screen / size');
  // (the belly: never under its floor or Half's size (the screen's least is Half's belly), the screen's height, or the width the centred dial and belly leave)
  const belly = decl('.ab[data-fill] .ab-gauge', '--ab-belly') ?? '';
  for (const part of ['96px', '100cqh', '128 / 204', 'var(--ab-max)']) assert.ok(belly.includes(part), `--ab-belly reads ${part}: ${belly}`);
  // (the cap with room is 340 whatever the card's width, never the 250 a wide card's Half step has)
  assert.equal(decl('.ab[data-fill] .ab-gauge', '--ab-max'), `${AB_FILL.max}px`);
  assert.equal(decl('.ab[data-fill] .ab-gauge', 'margin-left'), 'calc(var(--ab-dw) + var(--sp-1) * 1.5)');
  assert.equal(decl('.ir-pane[data-fill] .ir-screen', 'flex-grow'), '1');
  // (nothing else in either sheet reads data-fill: the rest of each pane is as it was)
  assert.deepEqual(rules.filter((r) => r.sel.includes('data-fill')).map((r) => r.sel).sort(),
    ['.ab[data-fill]', '.ab[data-fill] .ab-gauge', '.ab[data-fill] > .ab-screen', '.ir-pane[data-fill] .ir-screen']);
  assert.equal(AROUND.pad, 22);
});
