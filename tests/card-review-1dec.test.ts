// External card review, 1 Dec 2026 (#5 #8 #10 #11 #12): the face title follows the view, the Doppler chart's name follows its display, the Trend card names its plotted window apart from the
// change summary's period, every card control is 44 px on touch, the flip icon says settings (not refresh), and no card surface wears a ring. Each is pinned across every place the path runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARD_IDS, titleOf, nameOf, FLOWS_COMES_TITLE } from '../src/ui/widgets/catalogue-list.ts';
import { dopplerChartName, dopModeOf } from '../src/ui/tests/doppler/model.ts';
import { plotWindow } from '../src/ui/tests/trace/live.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

test('#5 the blood card\'s title, accessible name and menu name follow the view its back chose, gallery, pinned copy and phone head alike', () => {
  assert.equal(titleOf('flows'), 'Where the blood goes');
  assert.equal(titleOf('flows', 'goes'), 'Where the blood goes');
  assert.equal(titleOf('flows', 'comes'), FLOWS_COMES_TITLE);
  for (const id of CARD_IDS) if (id !== 'flows') assert.equal(titleOf(id, 'comes'), nameOf(id), `${id}: only the blood card has two views`);
  const ui = read('src/ui/widgets/WidgetsUi.tsx');
  assert.doesNotMatch(ui, /\bnameOf\(/, 'no card head, label or menu reads the registry name directly');
  assert.equal((ui.match(/\{title\}<\/h3>/g) ?? []).length, 2, 'the phone head and the Mac head both wear the one title');
  assert.match(ui, /aria-label=\{title\}/);
  assert.match(ui, /name: titleOf\(id,/);
});

test('#8 the Doppler chart is named for the display on screen, on the card, the slide and the notes', () => {
  assert.equal(dopplerChartName('spectrum'), 'Spectral Doppler');
  assert.equal(dopplerChartName('velocity'), 'Color Doppler');
  assert.equal(dopplerChartName('variance'), 'Variance Doppler');
  assert.equal(dopModeOf('colour'), 'velocity');
  assert.equal(dopModeOf(undefined), 'spectrum');
  for (const f of ['src/ui/tests/doppler/model.ts', 'src/ui/tests/doppler/DopplerPane.tsx', 'src/ui/tests/doppler/print.tsx']) {
    assert.doesNotMatch(noComments(read(f)).replace(/dopplerChartName = [^\n]*/, ''), /'Spectral Doppler'|"Spectral Doppler"|`Spectral Doppler/, `${f} names the chart by its display`);
  }
});

test('#10 the Trend card says the window it plots beside the plot, and its change summary names its own period', () => {
  assert.equal(plotWindow('beats'), 'Plotted: last 10 s');
  assert.equal(plotWindow('minutes'), 'Plotted: last 2 min');
  assert.match(plotWindow('days'), /^Plotted: /);
  assert.match(read('src/ui/tests/trace/OverTimePane.tsx'), /className="pt-win">\{plotWindow\(range\)\}/);
  const live = read('src/ui/tests/trace/live.ts');
  assert.match(live, /over the last 2 min/);
  assert.doesNotMatch(live, /'in 2 min'|`in \$\{/, 'the summary is "over the last ...", never a bare "in"');
});

test('#11 on touch every card surface reads --hit 44, the flip button and the words reach 44 px, and the flip says settings or back, not refresh', () => {
  const tap = noComments(read('src/ui/styles/tap-size.css'));
  const coarse = tap.slice(tap.indexOf('@media (pointer: coarse)'));
  for (const sel of ['.wg-card', '.wg-foot', '.wg-gallery', '.wg-vmenu', '.wg-back', '.pz-tool', '.pz-data']) assert.ok(coarse.includes(sel), `${sel} is lifted to 44`);
  assert.match(coarse, /--hit: 44px/);
  assert.match(coarse, /\.wg-words button[^{]*\{ min-width: 44px/);
  assert.match(coarse, /\.wg-flip \{ margin-block: -12px/, 'the flip button\'s extra height comes out of its margin, so the head keeps its line and no card grows');
  // every card control sized by --hit has the 36 px mouse floor and no fixed smaller touch size
  const flipCss = noComments(read('src/ui/widgets/flip.css')), ctl = noComments(read('src/ui/widgets/controls.css')), w = noComments(read('src/ui/widgets/widgets.css'));
  assert.match(flipCss, /\.wg-flip \{[^}]*width: var\(--hit, 36px\); height: var\(--hit, 36px\)/);
  assert.match(ctl, /\.wg-actb[^{]*\{[^}]*min-height: var\(--hit, 36px\)/);
  assert.match(w, /\.wg-act \{[^}]*min-height: var\(--hit, 36px\)/);
  const fl = read('src/ui/widgets/Flip.tsx');
  assert.doesNotMatch(fl, /M4 12a8 8 0 0 1 13\.5/, 'the refresh arrows are gone');
  assert.match(fl, /<Icon n=\{face === 'front' \? 'sliders' : 'arrow-left'\} \/>/, 'the app\'s own Settings sliders on the face, its left arrow on the back');
  assert.match(fl, /aria-label=\{face === 'front' \? 'Card settings' : 'Back to the card'\}/);
});

test('#12 no card surface wears a ring: the gallery, the phone sheet and the base card', () => {
  const w = noComments(read('src/ui/widgets/widgets.css'));
  for (const sel of ['.wg-gallery', '.wg-foot', '.wg-card']) {
    const body = w.match(new RegExp(`${sel.replace('.', '\\.')} \\{([^}]*)\\}`))![1]!;
    assert.doesNotMatch(body, /hairline|inset 0 0 0|0 0 0 \.5px/, `${sel} has no ring`);
  }
});
