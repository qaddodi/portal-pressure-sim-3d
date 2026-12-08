// The vessel cross-section sits under the Thrombus slider of every vessel card that has one (Mohammad, 8 Dec 2026: "add it under thrombus"). One drawing (the slide instrument's LumenCard), the same
// stenosis and thrombus the sliders write, a chunk of its own the card waits for, and a height reserved from the first frame so the card never changes size.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EDGES } from '../src/engine/hales/portal/topology.js';
import { cardFor, type Card } from '../src/ui/action/cards.ts';
import { blockOf, blocksThatMoveSliders, hasSlider, layoutOf } from '../src/ui/action/card-order.ts';
import { snapOf } from '../src/ui/action/snap.ts';
import { loadLumenFigure, lumenFigureView, resetLumenFigure } from '../src/ui/action/panels.ts';
import type { Env } from '../src/ui/action/read.ts';

const rd = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const cards: Card[] = (EDGES as { id: string }[]).map((e) => cardFor({ type: 'edge', id: e.id } as never)).filter((c): c is Card => !!c);
const withClot = cards.filter((c) => c.verbs.some((v) => v.type === 'slider' && v.id === 'clot'));

test('every vessel card with a Thrombus slider has the cross-section right after it, in the controls, once', () => {
  assert.ok(withClot.length >= 15, 'veins and hepatic arteries');
  for (const c of withClot) {
    const at = c.verbs.findIndex((v) => v.type === 'slider' && v.id === 'clot');
    assert.equal(c.verbs.filter((v) => v.type === 'figure').length, 1, c.key);
    assert.equal(c.verbs[at + 1]!.type, 'figure', `${c.key}: directly under the thrombus slider`);
    assert.equal(blockOf(c.verbs[at + 1]!), 'ctl', c.key);
    for (const bottom of [false, true]) assert.deepEqual(blocksThatMoveSliders(c, bottom), [], `${c.key}: nothing that changes height moves the sliders`);
  }
  for (const c of cards) if (!withClot.includes(c)) assert.ok(!c.verbs.some((v) => v.type === 'figure'), `${c.key}: no figure without a clot slider`);
  assert.ok(withClot.every(hasSlider));
});

test('the figure is always drawn (never showIf), so the card has the same height at 0% thrombus as at 100%, and it follows the sliders', () => {
  const c = cardFor({ type: 'edge', id: 'PV_TRUNK' } as never)!;
  const fig = c.verbs.findIndex((v) => v.type === 'figure');
  assert.ok(fig >= 0 && !c.verbs[fig]!.showIf);
  const env = (st: number, th: number) => ({ f: { P: new Float32Array(64), Pf: new Float32Array(64), Q: new Float32Array(64), Qf: new Float32Array(64), D: new Float32Array(64), metrics: {} }, p: { stenosis: { PV_TRUNK: st }, thrombus: { PV_TRUNK: th } }, ref: null }) as unknown as Env;
  const shown = (e: Env) => layoutOf(c, c.verbs.map((v, i) => snapOf(c, e).verbs[i]!), false).find((p) => p.block === 'ctl')!.verbs.includes(fig);
  assert.ok(shown(env(0, 0)) && shown(env(0.3, 1)));
  const t = (e: Env) => snapOf(c, e).verbs[fig]!.text;
  assert.equal(t(env(0, 0)), '0|0');
  assert.notEqual(t(env(0, 0.4)), t(env(0, 0.41)), 'a hundredth of thrombus redraws the card');
});

test('one drawing, a chunk of its own the card waits for, height reserved by CSS', async () => {
  assert.match(rd('src/ui/action/LumenFigure.tsx'), /<LumenCard params=\{currentParams\(\)\} vessel=\{vessel\}/);
  assert.match(rd('src/ui/action/panels.ts'), /import\('\.\/LumenFigure\.tsx'\)/);
  assert.doesNotMatch(rd('src/ui/action/ActionCard.tsx'), /from '\.\/LumenFigure/);
  assert.match(rd('src/ui/action/ActionCard.tsx'), /!figIn && cardAll\.verbs\.some\(\(v\) => v\.type === 'figure'\)/);
  assert.match(rd('src/boot/warm.ts'), /module:lumen-figure/);
  assert.doesNotMatch(rd('src/boot/warm.ts'), /^import[^\n]*action\/panels/m, 'the ladder reads the chunk in dynamically: panels.ts stays out of the boot entry');
  const css = rd('src/ui/action/action.css');
  assert.match(css, /\.ac-fig-in \{ height: clamp\(100px, 62cqw, 176px\); \}/, 'pictureSize(w) = 62% of the width, 100 to 176');
  resetLumenFigure();
  let reads = 0;
  await Promise.all([loadLumenFigure(() => { reads++; return Promise.resolve({ LumenFigure: () => null }); }), loadLumenFigure(() => { reads++; return Promise.resolve({ LumenFigure: () => null }); })]);
  assert.deepEqual([reads, !!lumenFigureView()], [1, true]);
  resetLumenFigure();
});
