// Slider slides in the Lecture notes print several figures along the slider (owner, 14 Dec 2026): which slides, at which values, and in what words. Over every built-in talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { blocksOf } from '../src/ui/deck/notes-model.ts';
import { showsFigure } from '../src/ui/deck/figures/blocks.ts';
import { LABEL_MAX } from '../src/ui/deck/figures/group.ts';
import { figureStops, keyReading, labelOf, settingOf, sliderOf, valueWords } from '../src/ui/deck/figures/slider-stops.ts';

const IDS = [...new Set([...builtinDecks().map((d) => d.id), ...lazyDecks().map((d) => d.id)])];
const all = async (): Promise<Deck[]> => Promise.all(IDS.map(async (id) => (await loadBuiltin(id))!));

test('every slider that moves the model gives 3 to 5 evenly spaced values, both ends in, on the slider\'s own step', async () => {
  let n = 0;
  for (const d of await all()) {
    for (const s of d.slides) {
      const w = sliderOf(s);
      if (!w) continue;
      n++;
      const st = figureStops(w), at = `${d.id}/${s.id}`;
      assert.ok(st.length >= 3 && st.length <= 5, `${at}: ${st.length} figures`);
      assert.equal(st[0], w.min, `${at}: the low end`);
      assert.equal(st.at(-1), w.max, `${at}: the high end`);
      st.forEach((x, k) => {
        // (evenly spaced to the slider's step: a range that does not divide gives the nearest step to each even point)
        const ideal = w.min + ((w.max - w.min) * k) / (st.length - 1);
        assert.ok(Math.abs(x - ideal) <= w.step / 2 + 1e-9, `${at}: ${JSON.stringify(st)} evenly spaced`);
        assert.ok(Math.abs((x - w.min) / w.step - Math.round((x - w.min) / w.step)) < 1e-6, `${at}: ${x} on the step ${w.step}`);
      });
    }
  }
  assert.ok(n >= 15, `${n} slider slides`);
});

test('an instrument\'s own slider (the endoscope\'s air) moves no figure and prints no series', async () => {
  const d = (await loadBuiltin('endoscopy'))!;
  const air = d.slides.find((s) => s.controls?.whatIf?.tool)!;
  assert.ok(air, 'the endoscopy air slider');
  assert.equal(sliderOf(air), null);
});

test('a slider slide ends its notes block and shows the figure, so the series is the block\'s picture', async () => {
  for (const d of await all()) {
    for (const b of blocksOf(d)) {
      b.parts.forEach((s, k) => {
        if (!sliderOf(s)) return;
        assert.equal(k, b.parts.length - 1, `${d.id}/${s.id}: the slider is on the block's last card`);
        assert.ok(showsFigure(s), `${d.id}/${s.id}: shows the figure`);
      });
    }
  }
});

test('each value reads differently, each label fits its room, and no label names the app', async () => {
  for (const d of await all()) {
    for (const s of d.slides) {
      const w = sliderOf(s);
      if (!w) continue;
      const st = figureStops(w), words = st.map((x) => valueWords(w, x)), at = `${d.id}/${s.id}`;
      assert.equal(new Set(words).size, words.length, `${at}: ${words.join(' | ')} all differ`);
      for (const x of st) {
        const g = settingOf(s, x, null)!, l = labelOf(g);
        assert.ok(l.length > 0 && l.length <= LABEL_MAX, `${at}: label "${l}" is ${l.length} characters`);
        assert.ok(!/slider|drag|tap|press|model|simulat/i.test(l), `${at}: "${l}" names the app`);
      }
    }
  }
});

test('the key reading is the slide\'s own first tile that the tile table knows', async () => {
  const d = (await loadBuiltin('circuit'))!, s = d.slides.find((x) => x.id === 'tips')!;
  assert.equal(keyReading(s), 'ppg');
  const g = settingOf(s, 8, { ppg: 11.2 })!;
  assert.equal(g.name, 'Stent width');
  assert.equal(g.value, '8 mm');
  assert.ok(g.reading && /\d/.test(g.reading.value), 'the reading printed with its number');
  assert.equal(settingOf(s, 8, null)!.reading, undefined, 'no reading before the state is in');
});
