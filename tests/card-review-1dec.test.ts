// External card review, 1 Dec 2026 (#8 #11): the Doppler chart's name follows its display, every card
// control is 44 px on touch, and the flip icon says settings (not refresh). (#5, the blood card's title, and #12, the ring on the gallery's surfaces, went with the widget cards, 2 Dec; #10, the Trend card's plotted window, went with the Over time pane, which the Chart replaced.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dopplerChartName, dopModeOf } from '../src/ui/tests/doppler/model.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const noComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '');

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

test('#11 on touch every card surface reads --hit 44, the flip button and the words reach 44 px, and the flip says settings or back, not refresh', () => {
  const tap = noComments(read('src/ui/styles/tap-size.css'));
  const coarse = tap.slice(tap.indexOf('@media (pointer: coarse)'));
  // (since W4, 2 Dec: --hit is one number in tokens.css, 44 on touch for every control that reads it; no surface sets it for itself)
  const tokens = noComments(read('src/ui/styles/tokens.css'));
  assert.match(tokens, /@media \(pointer: coarse\) \{ :root \{ --hit: 44px; \} \}/, 'touch reads 44 everywhere');
  assert.doesNotMatch(coarse, /--hit:/, 'no surface lifts --hit for itself');
  assert.match(coarse, /\.wg-words button[^{]*\{ min-width: 44px/);
  assert.match(coarse, /\.wg-flip \{ margin-block: -12px/, 'the flip button\'s extra height comes out of its margin, so the head keeps its line and no card grows');
  // every card control sized by --hit has the 36 px mouse floor and no fixed smaller touch size
  const flipCss = noComments(read('src/ui/cards/back/flip.css'));
  assert.match(flipCss, /\.wg-flip \{[^}]*width: var\(--hit, 36px\); height: var\(--hit, 36px\)/);
  const fl = read('src/ui/cards/back/Flip.tsx');
  assert.doesNotMatch(fl, /M4 12a8 8 0 0 1 13\.5/, 'the refresh arrows are gone');
  assert.match(fl, /<Icon n=\{face === 'front' \? 'sliders' : 'chev-left'\} \/>/, 'the app\'s own Settings sliders on the face, its back chevron on the back (every back is chev-left, docs/approved/icons.md 6-7)');
  assert.match(fl, /aria-label=\{face === 'front' \? 'Card settings' : 'Back to the card'\}/);
});
