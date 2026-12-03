// External card review, 1 Dec 2026, defects #1, #7 and #9, each checked at its shared root rather than on the one card the reviewer saw.
// #1: the slide rule that hides a 2D tool's own controls inside `.pz-tool` (a slide drives the tool) must never reach a card's own back (the widget cards, where it hid Eat a meal, are gone, 2 Dec).
// #7: a chart whose numbers were still being worked out drew an empty box and counted as drawn, so a cold card showed its title and foot round a blank plot.
// #9: the scope card's two words read a bare "None".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pendingFrame, waitingFrame, WAIT_WORDS } from '../src/ui/charts/fit.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { cornerWords } from '../src/ui/tests/endo/readings.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SLIDE = read('src/ui/styles/app-05-presenter-cards.css');

// the selectors of the rule that hides the tool's controls in a slide's box
const hideRule = (): string[] => {
  const m = SLIDE.match(/(\.pz-tool select:not[\s\S]*?)\{ display: none; \}/)!;
  return m[1]!.split(/,\s*\n/).map((s) => s.trim()).filter(Boolean);
};

test('#1: the slide box hide rule never reaches a card\'s settings back, and adds no weight', () => {
  const sels = hideRule();
  // (three since the instruments own their look: the Doppler's .dop-btns and Ascites' .ab-ctl left this host rule for their own sheets, 3 Dec 2026)
  assert.ok(sels.length >= 3, `the rule's selectors: ${sels.join(' | ')}`);
  for (const s of sels) assert.ok(s.endsWith(':not(:where(.wg-back *))'), `${s}: exempts the card's own back through :where`);
});

test('#7: a chart waiting for its numbers says so, at the size it will fill, and is marked pending', () => {
  const c = { pal: paletteOf('light'), type: { sm: 13 } };
  const f = pendingFrame('t|review7', 320, 180, 'A chart', c);
  assert.equal(f.pending, true);
  assert.equal(f.h, 180, 'the box the chart will fill');
  const note = f.shapes.find((s) => s.k === 'text');
  assert.ok(note && note.k === 'text' && note.s === WAIT_WORDS, 'one line of words');
  assert.equal(note.k === 'text' && note.anchor, 'middle');
  assert.ok(note.k === 'text' && note.size >= 12, 'never under 12 px');
  assert.match(f.label, /Working this out/, 'a screen reader hears it too');
  // without a context it is the empty box it always was (a trace's empty talk is not a wait)
  assert.equal(pendingFrame('t|review7b', 320, 180).pending, undefined);
  // a chart with axes and no sweep yet keeps its axes and adds the line
  const axes = { w: 300, h: 200, label: 'Curve', shapes: [{ k: 'line' as const, x1: 0, y1: 0, x2: 1, y2: 1, pen: { color: [0, 0, 0, 1] as [number, number, number, number], w: 1 } }] };
  const w = waitingFrame(axes as never, c);
  assert.equal(w.shapes.length, 2); assert.equal(w.pending, true);
});

test('#7: every chart that waits for numbers draws the waiting frame, and Chart marks it', () => {
  const uses: [string, RegExp][] = [
    ['src/ui/charts/flowtime/FlowTimeCard.tsx', /pendingFrame\([^;]*, c\)/],
    ['src/ui/charts/profile/ProfileCard.tsx', /pendingFrame\([^;]*, c\)/],
    ['src/ui/charts/flows/FlowsCard.tsx', /pendingFrame\([^;]*, c\)/],
    ['src/ui/charts/curve/CurveCard.tsx', /work \? o\.frame : waitingFrame\(o\.frame, c\)/],
    ['src/ui/charts/curve/CurveCard.tsx', /ser \? o\.frame : waitingFrame\(o\.frame, c\)/],
    ['src/ui/charts/menu/MenuCard.tsx', /work \? o\.frame : waitingFrame\(o\.frame, c\)/],
  ];
  for (const [f, re] of uses) assert.match(read(f), re, `${f} draws the waiting frame`);
  const chart = read('src/ui/charts/Chart.tsx');
  assert.match(chart, /toggleAttribute\('data-chart-waiting', !!frame\.pending\)/);
  assert.match(chart, /if \(!frame\.pending\) hostEl\.dispatchEvent\(new CustomEvent\('pz-chart-built'/, 'the card looks again when the numbers come');
});

test('#9: the scope card words say what is absent', () => {
  assert.deepEqual(cornerWords({ present: false, grade: 'None', redOn: false }), ['No varices', 'No red wale marks']);
  assert.deepEqual(cornerWords({ present: true, grade: 'None', redOn: false }), ['Banded', 'No red wale marks']);
  assert.deepEqual(cornerWords({ present: true, grade: 'Large', redOn: true }), ['Large', 'Red wale']);
  assert.deepEqual(cornerWords({ present: true, grade: 'Small', redOn: false }), ['Small', 'No red wale marks']);
  assert.deepEqual(cornerWords({ present: false, grade: '—', redOn: false }), ['—', '—']);
  assert.match(read('src/ui/tests/endo/EndoPane.tsx'), /const \[gradeWord, redWord\] = cornerWords\(rd\);/);
});
