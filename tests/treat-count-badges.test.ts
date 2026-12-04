// Bug hunt 4 Dec, S-4 / W8a: the Treat card's head said "2 running" over tab badges that added to 1 (both balloons up): two definitions of "running". Now one balloon tube is one treatment,
// and the head is the sum of the tabs' badges; treatCount (the same number for anything else that asks) agrees with it for every order, alone and all together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS, defaultParams, DRUGS } from '../src/engine/hales/portal/scenario.js';
import { treatCount } from '../src/ui/action/changes.ts';
import { TABS, ranOn } from '../src/ui/treat/orders.ts';

const badges = (p: never): number => TABS.reduce((s, [id]) => s + ranOn(id, p), 0);
const base = () => (PRESETS as { id: string; apply(p: unknown): unknown }[]).find((x) => x.id === 'csph')!.apply(defaultParams()) as Record<string, any>;
const ORDERS: [string, (p: Record<string, any>) => void][] = [
  ...Object.keys(DRUGS as object).map((k): [string, (p: Record<string, any>) => void] => [`drug ${k}`, (p) => { p.drugs[k] = true; }]),
  ['anticoagulation', (p) => { p.anticoag = true; }], ['diuretics', (p) => { p.diuretics = true; }],
  ['TIPS', (p) => { p.tips.on = true; }], ['DIPS', (p) => { p.dips.on = true; }],
  ['gastric balloon', (p) => { p.balloonGas = true; }], ['both balloons, one tube', (p) => { p.balloonGas = true; p.balloonEso = true; }],
  ['esophageal balloon alone', (p) => { p.balloonEso = true; }],
  ['portocaval', (p) => { p.portocaval = true; }], ['portocaval side to side', (p) => { p.portocaval = true; p.portocavalSide = true; }],
  ['distal splenorenal', (p) => { p.dsrs = true; }], ['mesocaval', (p) => { p.mesocaval = true; }], ['meso-Rex', (p) => { p.rex = true; }],
  ['partial splenic embolization', (p) => { p.splenicRx = 1; }], ['splenectomy', (p) => { p.splenicRx = 2; }],
];

test('S-4: the head\'s count is the sum of the tabs\' badges for every order alone, and for all of them at once; one balloon tube counts once', () => {
  for (const [name, set] of ORDERS) {
    const p = base(); set(p);
    assert.equal(treatCount(p as never), badges(p as never), name);
  }
  const all = base(); for (const [, set] of ORDERS) set(all);
  assert.equal(treatCount(all as never), badges(all as never), 'all at once');
  const tube = base(); tube.balloonGas = true; tube.balloonEso = true;
  assert.equal(treatCount(tube as never), 1, 'both balloons are one tube, one treatment');
});
