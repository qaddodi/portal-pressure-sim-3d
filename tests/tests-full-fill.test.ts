// Mohammad, 4 Dec 2026 (iPhone, Tests > Ascites at Full): "When this test card goes from semi to full on phone the top section should scale up to fill as much as possible".
// Root cause: the panes' pictures were sized for Half and nothing took the room Full adds. Ascites' belly was held at its width want (45.5 % of the instrument less 14 px: 148 px on an
// iPhone 18 Pro) beside the dial and the pane stood at its own height, so Full left an empty band under Drain; IR's monitor kept its 9 : 4 shape. Fix (pane-need.ts fillsFull): on an upright
// phone's sheet at Full the pane carries data-fill, Ascites' screen takes the free height and the belly and dial grow in it, the pair centred (abdomen.css), and IR's monitor grows taller
// (ir.css). Along the circuit, the Doppler and the scope already flex into Full; FibroScan's map already stands at the full width. Half, an iPad's sheet and the side cards are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitPlace, fillsFull, stepAt, abBellyWant, abFullBelly, abdomenBody, AB_FILL, AROUND, NEEDS } from '../src/ui/tests/pane-need.ts';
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

test('fill is on at Full on an upright phone only: Half, an iPad, a Mac and a phone on its side are as they were', () => {
  for (const v of Object.values(PHONES)) {
    const d = deviceClass(v.w, v.h);
    for (const pane of Object.keys(NEEDS) as (keyof typeof NEEDS)[]) {
      const kind = fitPlace(v, d, { sheetSize: 1 } as never, pane, 'liver').place.kind;
      assert.equal(fillsFull(kind, d, 1), true, `${pane} at Full`);
      assert.equal(fillsFull(kind, d, 0), false, `${pane} at Half`);
      assert.equal(fillsFull(kind, d, 2), false, `${pane} peeking`);
    }
  }
  for (const [name, v] of Object.entries(OTHERS)) {
    const d = deviceClass(v.w, v.h), kind = fitPlace(v, d, { sheetSize: 1 } as never, 'abdomen', 'liver').place.kind;
    assert.equal(fillsFull(kind, d, 1), false, name);
  }
});

test('Ascites at Full on both phones: the belly grows past its Half size, the dial and belly fit the width centred, and no band is left under the rows unless the width holds the belly', () => {
  for (const [name, v] of Object.entries(PHONES)) {
    const d = deviceClass(v.w, v.h);
    const half = fitPlace(v, d, { sheetSize: 0 } as never, 'abdomen', 'liver'), full = fitPlace(v, d, { sheetSize: 1 } as never, 'abdomen', 'liver');
    const i = { w: v.w, h: v.h, organ: 'liver' as const };
    const s = stepAt('abdomen', i, half.place.stops![0], HEAD_H), at = { ...i, note: !s.noteAside, tight: s.tight };
    // (the screen's content height: the pane's body less everything round the belly; abdomenBody counts the screen's padding)
    const screen = (h: number) => h - HEAD_H - abdomenBody(at, 0);
    const halfBelly = Math.max(96, Math.min(abBellyWant(v.w), screen(half.place.rect.h), 340));
    const belly = abFullBelly(v.w, screen(full.place.rect.h), halfBelly);
    const inst = v.w - 16 - 2 * 14, pair = belly * (1 + 76 / 128) + AB_FILL.gap;
    assert.ok(belly >= halfBelly + 20, `${name}: belly ${belly.toFixed(0)} at Full, ${halfBelly.toFixed(0)} at Half`);
    assert.ok(pair + 2 * AB_FILL.side <= inst + 0.5, `${name}: the dial and belly (${pair.toFixed(0)}) fit the instrument (${inst})`);
    const band = screen(full.place.rect.h) - belly, byWidth = Math.abs(pair + 2 * AB_FILL.side - inst) < 0.5;
    assert.ok(band < 0.5 || byWidth, `${name}: ${band.toFixed(0)} px left over and the belly is not at the width's bound`);
    // (the screen, not an empty band, takes what the width leaves over)
    assert.ok(full.place.rect.h - HEAD_H - abdomenBody(at, belly) <= Math.max(0, band) + 0.5);
  }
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
  assert.equal(decl('.ab[data-fill] .ab-gauge', 'margin-left'), 'calc(var(--ab-dw) + var(--sp-1) * 1.5)');
  assert.equal(decl('.ir-pane[data-fill] .ir-screen', 'flex-grow'), '1');
  // (nothing else in either sheet reads data-fill: the rest of each pane is as it was)
  assert.deepEqual(rules.filter((r) => r.sel.includes('data-fill')).map((r) => r.sel).sort(),
    ['.ab[data-fill]', '.ab[data-fill] .ab-gauge', '.ab[data-fill] > .ab-screen', '.ir-pane[data-fill] .ir-screen']);
  assert.equal(AROUND.pad, 22);
});
