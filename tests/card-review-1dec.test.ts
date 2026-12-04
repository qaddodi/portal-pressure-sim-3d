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

