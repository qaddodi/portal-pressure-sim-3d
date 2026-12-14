// Slider slides in the Lecture notes print several figures along the slider (owner, 14 Dec 2026): which slides, at which values, and in what words. Over every built-in talk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builtinDecks, lazyDecks, loadBuiltin } from '../src/decks/registry.ts';
import type { Deck } from '../src/decks/schema.ts';
import { blocksOf } from '../src/ui/deck/notes-model.ts';
import { figureAsks, showsFigure } from '../src/ui/deck/figures/blocks.ts';
import { FIG_MAX, LABEL_MAX, figKey } from '../src/ui/deck/figures/group.ts';
import { figureStops, keyReading, labelForm, labelOf, settingOf, sliderOf, valueWords } from '../src/ui/deck/figures/slider-stops.ts';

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
        const g = settingOf(s, x, { [keyReading(s) ?? 'x']: 99.9 })!, l = labelOf(g, labelForm(s));
        assert.ok(l.length > 0 && l.length <= LABEL_MAX, `${at}: label "${l}" is ${l.length} characters`);
        assert.ok(!/\b(slider|drag|tap|press|model|simulat\w*)\b/i.test(l), `${at}: "${l}" names the app`);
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

test('a slider slide is asked for as a group under the one key scheme: <block>, <block>#2 ... in rising order, 3 to FIG_MAX panels, each with its value', async () => {
  let groups = 0;
  for (const d of await all()) {
    const asks = figureAsks(d), keys = new Set<string>();
    for (const a of asks) { assert.ok(!keys.has(a.block), `${d.id}/${a.block}: a key is asked once`); keys.add(a.block); }
    for (const b of blocksOf(d)) {
      const id = b.parts[0]!.id, last = b.parts.at(-1)!, w = sliderOf(last);
      const mine = asks.filter((a) => a.at.k === 'slider' && a.slide === last.id);
      if (!w || !showsFigure(last)) { assert.equal(mine.length, 0, `${d.id}/${id}: no slider, no slider figures`); continue; }
      groups++;
      const xs = figureStops(w);
      assert.deepEqual(mine.map((a) => a.block), xs.map((_, i) => figKey(id, i + 1)), `${d.id}/${id}: one figure a value, the key scheme`);
      assert.deepEqual(mine.map((a) => (a.at as { x: number }).x), xs, `${d.id}/${id}: values rising`);
      assert.ok(mine.length >= 3 && mine.length <= FIG_MAX, `${d.id}/${id}: ${mine.length} panels`);
      assert.ok(mine.every((a) => (a.at as { of: number }).of === xs.length && !a.button), `${d.id}/${id}: the group's size, and no button group over it`);
    }
  }
  assert.ok(groups >= 15, `${groups} slider groups`);
});

test('Budd–Chiari 1: the thrombus slider lives days at each value, so the ascites at "None" is none and not the 5.0 L of the occluded patient', async () => {
  const d = (await loadBuiltin('budd-chiari'))!, s = d.slides.find((x) => x.id === 'bcs')!, w = sliderOf(s)!;
  assert.equal(w.days, 30, 'the slider carries the days its readings need');
  const { createCore } = await import('../src/engine/hales/host/worker-core.js');
  const out: { type: string; reqId?: number; fp?: Record<string, number> }[] = [];
  const core = createCore((m: (typeof out)[number]) => out.push(m));
  await core.handle({ type: 'init' });
  await core.handle({ type: 'run', running: false });
  const run = async (reqId: number, steps: unknown[], base?: unknown): Promise<{ fp: Record<string, number>; base: unknown }> => {
    await core.handle({ type: 'sequence', steps, base, reqId });
    return out.find((m) => m.type === 'seqStep' && m.reqId === reqId) as never;
  };
  const own = await run(1, [{ preset: 'budd-chiari' }]);
  const none = (days: number): unknown[] => [{ params: { thrombus: { RHV_IVC: 0, MHV_IVC: 1, LHV_IVC: 1 } }, ...(days ? { days } : {}) }];
  assert.ok(own.fp.asc! > 4000, 'the occluded patient has litres');
  assert.ok((await run(2, none(0), own.base)).fp.asc! > 4000, 'read at once, the old litres stay: the stale reading the notes printed');
  assert.ok((await run(3, none(w.days!), own.base)).fp.asc! < 100, 'after the days, none');
  core.dispose();
});
