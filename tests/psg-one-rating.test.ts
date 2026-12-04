// UI review 4 Dec 2026, I-01, I-02, I-03, I-22 (one PSG rating and one set of PSG words). Beside a stent the portal gradient is the PSG, rated on the post-TIPS target only:
// green under 12 and red from 12 (Mohammad's ruling Q11, 3 Dec 2026), never amber, the same on every surface; its rating word is "At target" or "Above target" and its target
// is said one way, "post-TIPS target <12". Each surface is walked at 11.9, 12.0 and 13.4. The chart picker's spark for a PSG-named row breaks at the stent. Node only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PSG, psgSev, psgRate, psgWord, psgAtTarget } from '../src/engine/hv-flag.ts';
import { psgSev as engineSev } from '../src/engine/hales/portal/pressure-cuts.js';
import { heroOf } from '../src/ui/bigtime/hero.ts';
import { beatHero } from '../src/ui/tests/slide/beat-hero.ts';
import { irFigures } from '../src/ui/tests/ir/measure-view.ts';
import { figuresOf } from '../src/ui/trials/trials-model.ts';
import { spanRate, spanTail } from '../src/ui/charts/profile/model.ts';
import { chipsOf } from '../src/ui/menu/umenu-logic.ts';
import { stateOf } from '../src/ui/histories/state-words.ts';
import { caption } from '../src/ui/a11y/caption.ts';
import { tipsFacts } from '../src/ui/bigtime/facts.ts';
import { hiddenOf } from '../src/ui/tests/hidden.ts';
import { tipsFigureFrame, newKeep } from '../src/ui/tests/ir/tips-figure.ts';
import { stentState } from '../src/ui/charts/stent/model.ts';
import { sparkPieces } from '../src/ui/bigtime/measures.ts';
import { ctxOf } from './charts-helpers.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';

const CASES = [[11.9, 'ok'], [12.0, 'danger'], [13.4, 'danger']] as const;
/** Every surface's own rating name, as the one rating: green or red, never amber. */
const RED = new Set(['danger', 'hi', 'high']), GREEN = new Set(['ok']);
const one = (got: string | undefined, want: 'ok' | 'danger', at: string) =>
  assert.ok((want === 'ok' ? GREEN : RED).has(String(got)), `${at}: rated "${got}", the PSG's one rating is ${want === 'ok' ? 'green' : 'red'}`);
const WORD = { ok: 'At target', danger: 'Above target' } as const;
const STENTED = hiddenOf({ params: { tips: { on: true } } });
const side = { texts: { fhvp: '', whvp: '', hvpg: '' }, shown: { fhvp: false, whvp: false, hvpg: false }, nm: { fhvp: false, whvp: false, hvpg: false }, sev: { fhvp: '', whvp: '', hvpg: '' } };

test('the one rating is the engine\'s, and its words are one set', () => {
  for (const [v, want] of CASES) {
    assert.equal(psgSev(v), want); assert.equal(engineSev(v), want);
    assert.equal(psgRate(v), want === 'ok' ? 'ok' : 'hi');
    assert.equal(psgAtTarget(v), want === 'ok');
    assert.equal(psgWord(v), WORD[want]);
  }
  assert.equal(PSG.tail, 'post-TIPS target <12');
  // (a bracket shows gradients only, 4 Dec 10:14 AM: no target after the number, on any bracket)
  assert.equal(spanTail(PSG.short), '');
  assert.equal(spanTail('PPG'), '');
});

test('every surface rates the PSG green under 12 and red from 12, and says it with the one set of words', () => {
  for (const [v, want] of CASES) {
    const at = (s: string) => `${s} at ${v}`;
    // the chart header and the beat card's header
    const h = heroOf(9, STENTED, null, v, null);
    one(h.sev, want, at('chart header')); assert.equal(h.word, WORD[want], at('chart header word'));
    const b = beatHero(9, v, STENTED, null).hero;
    one(b.sev, want, at('beat card header')); assert.equal(b.word, WORD[want], at('beat card header word'));
    // the IR pane's Measure view
    const ir = irFigures(side as never, true, v).flat();
    const psg = ir.find((f) => f.k === 'psg')!, tgt = ir.find((f) => f.k === 'target')!;
    one(psg.sev, want, at('IR')); assert.equal(psg.word, WORD[want], at('IR word'));
    assert.equal(`${tgt.name} ${tgt.v}`.toLowerCase(), PSG.tail.toLowerCase(), at('IR target row'));
    // Trials
    const tr = figuresOf({ hvpg: null, ppg: v, blocked: false, stented: true, varix: '', ascites: '' }, null)[0][0]!;
    one(tr.sev, want, at('Trials')); assert.equal(tr.word, WORD[want], at('Trials word'));
    // the pressure chart's bracket and the IR TIPS figure's (both spanRate)
    one(spanRate('ppg', PSG.short, v), want, at('pressure chart bracket'));
    // the patient menu's chip
    const chip = chipsOf({ P: [], hvpg: 9, pv: 14, pvFlow: 1, ascites: 0, fp: { ppg: v, tipsFlow: 1 } } as never).find((c) => c.word === `${PSG.short} `)!;
    one(chip.cls.split(' ').pop(), want, at('menu chip'));
    // a History row
    const seg = stateOf({ day: 1, hvpg: 9, ppg: v, pv: 14, ascitesL: 0, shunt: 0, stentCm: 8, clot: null, meds: [], tipsMm: 8 } as never, ['ppg'])[0]!;
    if (want === 'ok') assert.equal(seg.tone, undefined, at('History row'));
    // (a History row says "high", the word its approved sheet gives a gradient over 12: docs/approved/histories.md)
    else { one(seg.tone, want, at('History row')); assert.ok(seg.text.endsWith('· high'), at(`History row words "${seg.text}"`)); }
    // the screen-reader caption
    const c = caption({ metrics: { pv: 14, hvpg: 8, ppg: v, tips: { flow: 1 }, vitals: {} } } as never, { scenario: false });
    assert.ok(c.includes(`(${WORD[want].toLowerCase()}, ${PSG.tail})`), at(`caption "${c}"`));
  }
});

test('the target is said one way wherever a surface says it: "What happened", the IR TIPS figure\'s bracket', () => {
  const ser = { pv: { x: [0, 20], y: [20, 12] }, ivc: { x: [0, 20], y: [3, 3] }, hvpg: { x: [0, 20], y: [17, 9] } } as never;
  const row = tipsFacts({ tips: { on: true, d: 8 } }, 5, 20, ser).find(([k]) => k === PSG.name)!;
  assert.ok(row[1].endsWith(`, ${PSG.tail}`), row[1]);
  const base = { ppg: 8.5, ivc: 3.7, tipsFlow: 1.4, tipsDp: 7.4, tipsG0: 126, tipsG1: 188, tipsG2: 150, tipsTract: 1.1, tipsWall: 0.9, tipsEnds: 1, tipsJet: 2.6, tipsLumen: 8, tipsVel: 301, tipsD: 8 };
  for (const [v] of CASES) {
    for (const w of [300, 402, 440, 640]) {
      const f = tipsFigureFrame(stentState({ ...base, ppg: v } as never, 'TIPS', null), ctxOf('light', w), { lens: 'pressure', labels: true, chart: true, keep: newKeep() });
      const texts = f.shapes.filter((s): s is TextShape => s.k === 'text').map((s) => s.s);
      assert.ok(!texts.includes('PPG '), `${w} at ${v}: the stented figure names no PPG bracket`);
      const i = texts.indexOf('PSG ');
      assert.ok(i >= 0 && texts[i + 1] === v.toFixed(1), `${w} at ${v}: the bracket reads "PSG ${texts[i + 1]}"`);
    }
  }
});

test('a PSG-named row\'s spark has no segment across the stent, and the HVPG\'s ends there, as the chart\'s lanes do', () => {
  assert.deepEqual(sparkPieces('ppg', 0, 30, 12.5), [[0, 12.5], [12.5, 30]]);
  assert.deepEqual(sparkPieces('hvpg', 0, 30, 12.5), [[0, 12.5]]);
  assert.deepEqual(sparkPieces('asc', 0, 30, 12.5), [[0, 30]]);
  assert.deepEqual(sparkPieces('ppg', 0, 30, null), [[0, 30]]);
  assert.deepEqual(sparkPieces('hvpg', 5, 30, 2), []);
  for (const [a, b] of sparkPieces('ppg', 0, 30, 12.5)) assert.ok(!(a < 12.5 && b > 12.5), `the piece ${a}..${b} crosses the stent`);
});
