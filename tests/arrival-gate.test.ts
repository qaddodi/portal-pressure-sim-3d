// The gate that lets a slide's cards in (cards/arrival-gate.ts), the words for what holds them, and the re-measure after fonts (cards/font-recheck.ts). Node only.
// 13 Dec 2026: iPhone captures of build 05980cbe had cards come in 5 to 8 s after the start cover went, with nothing in the log between; the gate now says which wait it was.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrivalGate, measureWhy, heldText, type GateIn } from '../src/ui/cards/arrival-gate.ts';
import { onFontsLoaded } from '../src/ui/cards/font-recheck.ts';
import { beginArrival, markMounted, markReady, noteGate, gateNow, arrivalLines, resetArrivalTiming } from '../src/ui/cards/arrival-timing.ts';

// the rule as the card layer wrote it before it moved here (CardLayer `go`, 12 Dec)
const before = (g: { fonts: boolean; growing: boolean; numbers: boolean; gaveUp: boolean; measured: boolean; late: boolean; paneWaits: boolean; panesIn: boolean; paneLate: boolean; placed: boolean }): boolean =>
  g.fonts && !g.growing && (g.numbers || g.gaveUp) && (g.measured || (g.late && !g.paneWaits)) && (g.panesIn || g.paneLate) && (g.placed || g.late);

const NAMES = ['fonts', 'growing', 'numbers', 'gaveUp', 'measured', 'late', 'paneWaits', 'panesIn', 'paneLate', 'placed'] as const;

test('the gate is the rule the layer had: every one of the 1024 combinations of its inputs lets the cards in or holds them exactly as before', () => {
  for (let m = 0; m < 1 << NAMES.length; m++) {
    const b = Object.fromEntries(NAMES.map((n, i) => [n, !!(m & (1 << i))])) as Record<(typeof NAMES)[number], boolean>;
    const g: GateIn = { fonts: b.fonts, growing: b.growing ? 'ladder' : '', numbers: b.numbers, numbersGaveUp: b.gaveUp, measured: b.measured, measuredWhy: b.measured ? [] : ['words card not measured'], late: b.late, paneWaits: b.paneWaits, panesIn: b.panesIn, paneLate: b.paneLate, placed: b.placed };
    const out = arrivalGate(g);
    assert.equal(out.open, before(b), JSON.stringify(b));
    assert.equal(out.open, out.held.length === 0, 'open means nothing is held');
    if (!out.open) assert.deepEqual(out.net, [], 'a held slide names no give-up');
  }
});

test('a held slide says what holds it, in words', () => {
  const g: GateIn = { fonts: true, growing: '', numbers: true, numbersGaveUp: false, measured: false, measuredWhy: ['words card measured while a font was loading'], late: false, paneWaits: false, panesIn: true, paneLate: false, placed: true };
  const out = arrivalGate(g);
  assert.equal(out.open, false);
  assert.deepEqual(out.held, ['measure (words card measured while a font was loading)']);
  assert.equal(heldText(out.held), 'measure (words card measured while a font was loading)');
  assert.equal(heldText([]), 'nothing');
  assert.deepEqual(arrivalGate({ ...g, fonts: false, growing: 'pages', numbers: false }).held.map((x) => x.split(' ')[0]), ['fonts', 'sizes', 'numbers', 'measure']);
});

test('a give-up that lets the cards in is named, so a slow arrival says whether it was ready or timed out', () => {
  const g: GateIn = { fonts: true, growing: '', numbers: true, numbersGaveUp: false, measured: false, measuredWhy: ['data card has 1 chart or pane not drawn'], late: true, paneWaits: false, panesIn: true, paneLate: false, placed: true };
  const out = arrivalGate(g);
  assert.equal(out.open, true);
  assert.deepEqual(out.net, ['measure (data card has 1 chart or pane not drawn)']);
  // the numbers' own give-up, and the pane's, are named too; a pane still on its way keeps the slide's give-up from letting the card in
  assert.deepEqual(arrivalGate({ ...g, measured: true, measuredWhy: [], numbers: false, numbersGaveUp: true }).net.length, 1);
  assert.equal(arrivalGate({ ...g, paneWaits: true, panesIn: false }).open, false);
  assert.deepEqual(arrivalGate({ ...g, paneWaits: false, panesIn: false, paneLate: true }).net.includes('instrument pane code'), true);
  // ready on its own: no give-up named
  assert.deepEqual(arrivalGate({ ...g, measured: true, measuredWhy: [], late: true }).net, []);
});

test('measureWhy gives the first reason a card is not measured, in the order the layer judges', () => {
  const ok = { slot: 'words', h: 120, sigOk: true, open: 0, fontsOk: true as boolean | undefined, settleLeft: 0, docked: false };
  assert.equal(measureWhy(ok), '');
  assert.equal(measureWhy({ ...ok, fontsOk: undefined }), '');
  assert.equal(measureWhy({ ...ok, h: 0 }), 'words card not measured');
  assert.equal(measureWhy({ ...ok, sigOk: false }), 'words card measured at an older step');
  assert.equal(measureWhy({ ...ok, slot: 'data', open: 2 }), 'data card has 2 chart or pane not drawn');
  assert.equal(measureWhy({ ...ok, fontsOk: false }), 'words card measured while a font was loading');
  assert.equal(measureWhy({ ...ok, settleLeft: 40 }), 'words card height still moving');
  // a data card put away is not measured, and not waited for
  assert.equal(measureWhy({ ...ok, slot: 'data', h: 0, docked: true }), '');
  assert.equal(measureWhy({ ...ok, h: 0, docked: true }), 'words card not measured');
});

test('onFontsLoaded: a card is measured again each time a batch of fonts arrives, however late the batch began, and stops when the card goes', () => {
  const fonts = new EventTarget();
  let again = 0;
  const off = onFontsLoaded(fonts as never, () => { again++; });
  fonts.dispatchEvent(new Event('loadingdone'));
  assert.equal(again, 1, 'a face that began to load after the card mounted (the 8 s stall: the old check ran once, at mount, and only if fonts were loading then)');
  fonts.dispatchEvent(new Event('loadingdone'));
  assert.equal(again, 2, 'and the next batch too');
  off();
  fonts.dispatchEvent(new Event('loadingdone'));
  assert.equal(again, 2, 'a card that left hears nothing');
  assert.doesNotThrow(() => onFontsLoaded(undefined, () => undefined)(), 'no fonts API: nothing to do');
  assert.doesNotThrow(() => onFontsLoaded({}, () => undefined)(), 'a set that cannot be listened to: nothing to do');
});

test('onFontsArrive: a label layer measures again once the loading fonts are in AND on every later batch, and not after it goes (19 Dec review C-1)', async () => {
  const { onFontsArrive } = await import('../src/shared/fonts-arrive.ts');
  const fonts = Object.assign(new EventTarget(), { ready: Promise.resolve() });
  let again = 0;
  const off = onFontsArrive(() => { again++; }, fonts as never);
  await fonts.ready;
  assert.equal(again, 1, 'the fonts loading at mount');
  fonts.dispatchEvent(new Event('loadingdone'));
  assert.equal(again, 2, 'a face that began to load later (the old layers listened only to `ready`, so their words stayed measured in the stand-in)');
  off();
  fonts.dispatchEvent(new Event('loadingdone'));
  assert.equal(again, 2);
  const early = onFontsArrive(() => { again++; }, fonts as never);
  early();
  await fonts.ready;
  assert.equal(again, 2, 'a layer that left before `ready` is not called');
  assert.doesNotThrow(() => onFontsArrive(() => undefined, undefined)());
});

test('the log: the gate that held the cards and the give-up that let them in are kept per slide change and printed in the ?perf lines', () => {
  resetArrivalTiming();
  assert.equal(gateNow(), null);
  beginArrival('words:a', false, 1000);
  noteGate('words:a', 'measure (words card measured while a font was loading)', '', 1100);
  assert.equal(gateNow()?.held, 'measure (words card measured while a font was loading)');
  markMounted('words:a', 1200);
  noteGate('words:a', 'nothing', 'measure (words card measured while a font was loading)', 9000);
  markReady('words:a', 9050);
  const lines = arrivalLines();
  assert.match(lines[1]!, /let in 8050, last held by measure \(words card measured while a font was loading\), let in by a give-up past measure/);
  // a slide that was ready on its own prints neither
  beginArrival('words:b', false, 10000);
  noteGate('words:b', 'nothing', '', 10100);
  markReady('words:b', 10150);
  assert.doesNotMatch(arrivalLines()[2]!, /held by|give-up/);
  resetArrivalTiming();
});
