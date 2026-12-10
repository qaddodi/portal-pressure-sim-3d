// The lymph's protein on the Fluid balance card (Mohammad, 10 Dec 2026, option 3 of the mocks, in lymph-protein-mocks-10dec/: the share of the plasma's protein the liver lymph carries, written in the
// sinusoid drawing's lower band between the sigma and the net, no new height; docs/approved/fluid-balance-card.md). It is the engine's own prot.lymphProt (engine.js starling), from a live frame or a slide's fingerprint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fluidOf, type Forces } from '../src/ui/charts/fluid/model.ts';
import { fluidFrame, fluidLabel } from '../src/ui/charts/fluid/frame.ts';
import { settledKey } from '../src/ui/charts/fluid/data.ts';
import { measure } from '../src/ui/charts/measure.ts';
import type { TextShape } from '../src/ui/charts/scene.ts';
import { ctxOf, eachLook } from './charts-helpers.ts';

const FP = { hepLymph: 3.2, splLymph: 1.6, lymphCap: 4, lymphOver: 0.8, lymphBack: 0.3, lymphNet: 0.5 };
const F: Forces = { out: 9.4, pull: 6.1, pc: 14.4, pi: 5, sigma: 0.4, pic: 23.75, pii: 8.5, sin: 18.4, cv: 7.8 };
const words = (fr: ReturnType<typeof fluidFrame>) => fr.shapes.filter((s): s is TextShape => s.k === 'text');

test('the share comes from a live frame or a slide\'s fingerprint, as the engine gives it, and is null where it has none', () => {
  assert.equal(fluidOf({ ...FP, lymphProt: 0.91 })!.prot, 0.91, 'a fingerprint');
  assert.equal(fluidOf({ ascites: { hepLymph: 3, splLymph: 1, lymphCap: 3, ratePerDay: -144, lymphProt: 0.45 } })!.prot, 0.45, 'a live frame');
  assert.equal(fluidOf(FP)!.prot, null, 'an older fingerprint');
  assert.equal(fluidOf({ ...FP, lymphProt: NaN })!.prot, null);
  assert.equal(fluidOf({ ...FP, lymphProt: 7 })!.prot, null, 'not a share');
});

test('the card writes it between the sigma and the net, at every width and every look, the same size with and without it, and the words step down as the room narrows', () => {
  eachLook((look) => {
    for (const W of [260, 280, 300, 326, 364, 440, 520, 640]) for (const device of ['phone-portrait', 'desktop'] as const) for (const prot of [0.45, 0.58, 0.81, 0.91, 1]) {
      const c = ctxOf(look, W, device), on = fluidFrame(fluidOf({ ...FP, lymphProt: prot }), F, c, { window: true, forces: true }), none = fluidFrame(fluidOf(FP), F, c, { window: true, forces: true });
      const tag = `${look} ${W} ${device} ${prot}`, pct = `${Math.round(prot * 100)}%`;
      assert.equal(on.h, none.h, `${tag}: no new height`);
      const fig = words(on).find((s) => s.s === pct);
      assert.ok(fig, `${tag}: ${pct} is on the card`);
      assert.equal(words(none).find((s) => /^\d+%$/.test(s.s))?.s, undefined, `${tag}: and nowhere without it`);
      assert.equal(words(none).filter((s) => s.s === '—' || s.s === '–').length > 0, true, `${tag}: a dash holds its place`);
      // (the room: right of the sigma's figure, left of the net word's own box; every word is one baseline, so the boxes are their x spans)
      const span = (s: TextShape) => { const w = measure(s.s, s.size, s.weight ?? 500); return s.anchor === 'middle' ? [s.x - w / 2, s.x + w / 2] : s.anchor === 'end' ? [s.x - w, s.x] : [s.x, s.x + w]; };
      const band = words(on).filter((s) => Math.abs(s.y - fig!.y) < 0.5), mine = band.filter((s) => s === fig || s.s === 'Lymph protein ' || s.s === 'Protein ');
      const others = band.filter((s) => !mine.includes(s));
      assert.ok(others.length >= 3 && others.some((s) => s.s.startsWith('Net')), `${tag}: the sigma and the net stand in the band (${others.map((s) => s.s).join(' | ')})`);
      const x0 = Math.min(...mine.map((s) => span(s)[0]!)), x1 = Math.max(...mine.map((s) => span(s)[1]!));
      for (const o of others) { const [a, b] = span(o); assert.ok(x1 <= a + 0.5 || x0 >= b - 0.5, `${tag}: "${o.s}" (${a.toFixed(0)}-${b.toFixed(0)}) clear of the protein (${x0.toFixed(0)}-${x1.toFixed(0)})`); }
      assert.ok(x0 >= 0 && x1 <= on.w, `${tag}: inside the card`);
    }
  });
  const label = (W: number) => words(fluidFrame(fluidOf({ ...FP, lymphProt: 0.58 }), F, ctxOf('dark', W, 'phone-portrait'), { window: true, forces: true })).some((s) => s.s === 'Lymph protein ');
  assert.equal(label(326), true, 'named in full on a phone');
});

test('the key and the sentence follow it, and the flow picture and a card without forces are as they were', () => {
  const a = fluidOf({ ...FP, lymphProt: 0.58 })!, b = fluidOf({ ...FP, lymphProt: 0.59 })!;
  assert.notEqual(settledKey(a, F, null), settledKey(b, F, null), 'a printed percent is a change');
  assert.match(fluidFrame(a, F, ctxOf('dark', 326), { window: true, forces: true }).label, /The lymph carries 58 % of the plasma's protein\./);
  assert.doesNotMatch(fluidFrame(a, null, ctxOf('dark', 326), { window: true }).label, /protein/);
  assert.doesNotMatch(fluidLabel(a, {}), /protein/);
  assert.equal(words(fluidFrame(a, null, ctxOf('dark', 326), {})).some((s) => /%$/.test(s.s)), false, 'the flow picture has no drawing');
});
