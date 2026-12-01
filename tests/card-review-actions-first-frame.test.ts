// External card review, 1 Dec 2026, defects #1, #7 and #9, each checked at its shared root rather than on the one card the reviewer saw.
// #1: the slide rule that hides a 2D tool's own controls inside `.pz-tool` (a slide drives the tool) hid After a meal's Eat a meal at 0 x 0, because a widget card's picture stands in the same box.
// #7: a chart whose numbers were still being worked out drew an empty box and counted as drawn, so a cold card showed its title and foot round a blank plot.
// #9: Endoscopy's Band sat at the start of its foot line (its only visible item), and the scope card's two words read a bare "None".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { pendingFrame, waitingFrame, WAIT_WORDS } from '../src/ui/charts/fit.ts';
import { paletteOf } from '../src/ui/charts/palette.ts';
import { WAITING_CHARTS } from '../src/ui/cards/card-want.ts';
import { cornerWords } from '../src/ui/tests/endo/readings.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const SLIDE = read('src/ui/styles/app-05-presenter-cards.css');

// the selectors of the rule that hides the tool's controls in a slide's box
const hideRule = (): string[] => {
  const m = SLIDE.match(/(\.pz-tool select:not[\s\S]*?)\{ display: none; \}/)!;
  return m[1]!.split(/,\s*\n/).map((s) => s.trim()).filter(Boolean);
};

test('#1: the slide box hide rule never reaches a card action, its foot line or its settings back, and adds no weight', () => {
  const sels = hideRule();
  assert.ok(sels.length >= 7, `the rule's selectors: ${sels.join(' | ')}`);
  for (const s of sels) assert.ok(s.endsWith(':not(:where(.wg-actb, .wg-actline *, .wg-back *))'), `${s}: exempts the card's own controls through :where`);
});

test('#1: no widget card control wears a class the slide box hides, unless it is a card action (every card, not only After a meal)', () => {
  const hidden = new Set(hideRule().map((s) => s.replace(/^\.pz-tool /, '').replace(/:not\(.*$/, '').replace(/^\./, '')));
  const files = readdirSync(new URL('../src/ui/widgets/', import.meta.url)).filter((n) => n.endsWith('.tsx'));
  for (const f of files) {
    const src = read(`src/ui/widgets/${f}`);
    for (const m of src.matchAll(/className="([^"]+)"/g)) {
      const toks = m[1]!.split(/\s+/);
      const bad = toks.filter((t) => hidden.has(t));
      if (bad.length) assert.ok(toks.includes('wg-actb'), `${f}: "${m[1]}" wears ${bad.join(', ')}, which a slide's box hides`);
    }
    assert.doesNotMatch(src, /<select\b/, `${f}: a <select> in a card is hidden in its box`);
  }
  // the two the reviewer named: Eat a meal / Back to fasting and Watch a procedure are card actions in the foot line
  for (const f of ['meal.tsx', 'around.tsx']) {
    const src = read(`src/ui/widgets/${f}`);
    assert.match(src, /className="wg-actline"[\s\S]{0,400}className="wg-actb"/, `${f}: its action is a card action in the foot line`);
  }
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

test('#7: every chart that waits for numbers draws the waiting frame, Chart marks it, and a card waits for it except the phone card on screen', () => {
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
  assert.equal(WAITING_CHARTS, '[data-chart-waiting]');
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.match(ui, /mayShow\(openCharts\(el\) \+ \(eager \? 0 : waitingCharts\(el\)\), out\)/);
  assert.match(ui, /at === 'cur' \? \{ eager: true \}/, 'the phone card on screen shows its waiting line rather than a blank slot');
  assert.match(read('src/ui/widgets/catalogue.tsx'), /return <p className="wg-waitline" data-chart-waiting="">\{WAIT_WORDS\}<\/p>/, 'no card stands as its head alone before the first model frame');
});

test('#9: Band stands at the foot line end on the card, as every card action does', () => {
  const ctl = read('src/ui/widgets/controls.css');
  assert.match(ctl, /\.wg-card \.pz-tool\[data-kind="scope"\] \.endo-ffoot > \.endo-band \{ margin-left: auto; \}/);
  // the cause: the card's data box hides the position words that used to push Band to the end
  assert.match(read('src/ui/styles/app-09-tests.css'), /\.pz-data\.has-tool\) \.pz-tool:is\(\[data-kind="scope"\], \[data-kind="wall"\]\) \.endo-pos \{ display: none; \}/);
});

test('#9: the scope card words say what is absent', () => {
  assert.deepEqual(cornerWords({ present: false, grade: 'None', redOn: false }), ['No varices', 'No red signs']);
  assert.deepEqual(cornerWords({ present: true, grade: 'None', redOn: false }), ['Banded', 'No red signs']);
  assert.deepEqual(cornerWords({ present: true, grade: 'Large', redOn: true }), ['Large', 'Red wale']);
  assert.deepEqual(cornerWords({ present: true, grade: 'Small', redOn: false }), ['Small', 'No red signs']);
  assert.deepEqual(cornerWords({ present: false, grade: '—', redOn: false }), ['—', '—']);
  assert.match(read('src/ui/tests/endo/EndoPane.tsx'), /const \[gradeWord, redWord\] = cornerWords\(rd\);/);
});
