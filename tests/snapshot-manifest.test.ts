// The snapshot sets (src/debug/snapshot/manifest.ts): what the first deliverable takes, and that every target in it passes the same check the page runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SMOKE, SLIDES, SETS, setOf, DESKTOP } from '../scripts/snapshot-manifest.ts';
import { checkAll, registeredPresets, MOVING_TOOLS, type DeckIndex } from '../src/debug/snapshot/targets.ts';
import { isSlide, type SlideTarget } from '../src/debug/snapshot/types.ts';
import { loadBuiltin } from '../src/decks/registry.ts';
import { stopsOf } from '../src/ui/deck/presenter-machine.ts';

/** The talks the sets name, loaded as the app plays them, as the runner loads them before a browser starts. */
async function deckIndex(): Promise<DeckIndex> {
  const out: DeckIndex = {};
  for (const id of new Set(SETS.flatMap((s) => s.entries.map((e) => e.target)).filter(isSlide).map((t) => t.deck))) {
    const d = await loadBuiltin(id);
    assert.ok(d, `the talk ${id} loads`);
    out[id] = stopsOf(d!).flatMap((st) => (st.kind === 'slide' ? [{ id: st.slide.id, beats: st.beats }] : []));
  }
  return out;
}

test('smoke is Anatomy, Pressure, Circuit, then Anatomy again, which must match the first', () => {
  assert.deepEqual(SMOKE.entries.map((e) => e.target.id), ['anatomy', 'pressure', 'circuit', 'anatomy-again']);
  assert.deepEqual(SMOKE.entries.map((e) => e.sameAs), [undefined, undefined, undefined, 'anatomy']);
});

test('every entry passes the target check against the real presets and talks, ids are unique and sameAs names an earlier one', async () => {
  const decks = await deckIndex();
  for (const s of SETS) {
    const targets = s.entries.map((e) => e.target);
    assert.equal(checkAll(targets, registeredPresets(), decks).length, targets.length, s.id);
    const ids = targets.map((t) => t.id);
    assert.equal(new Set(ids).size, ids.length, s.id);
    s.entries.forEach((e, i) => { if (e.sameAs) assert.ok(ids.indexOf(e.sameAs) >= 0 && ids.indexOf(e.sameAs) < i, `${e.target.id} repeats ${e.sameAs}`); });
  }
});

test('the slides set: a held-back answer is really on the slide, and the moving slide is the one asked to be refused', async () => {
  const slides = SLIDES.entries.filter((e) => isSlide(e.target));
  assert.equal(slides.length, SLIDES.entries.length);
  for (const e of slides) {
    const t = e.target as SlideTarget;
    const d = await loadBuiltin(t.deck), s = d!.slides.find((x) => x.id === t.slide)!;
    const words = JSON.stringify(s).toLowerCase();
    // every held-back phrase is a phrase the slide itself prints (a typo would make the check pass for nothing)
    for (const h of t.hides) assert.ok(words.includes(h.toLowerCase()), `${t.id}: "${h}" is on ${t.deck}/${t.slide}`);
    const moving = !!(s.tool?.kind && MOVING_TOOLS.includes(s.tool.kind)) || !!s.lapse?.plays;
    // (a moving instrument or a played time-lapse is refused as such; a figure part that never rests, a pulsing ring, is only found on the page and says `perpetual-motion`)
    if (moving) assert.equal(e.expect, 'unsupported-moving', `${t.id}: a moving slide expects its refusal`);
    else if (e.expect) assert.equal(e.expect, 'perpetual-motion', `${t.id}`);
  }
  assert.ok(SLIDES.entries.some((e) => (e.target as SlideTarget).hides.length > 0), 'a hidden answer is in the set');
});

test('a again-target asks for exactly what its first asked for', () => {
  const [a, , , again] = SMOKE.entries.map((e) => e.target);
  assert.deepEqual({ ...again, id: '' }, { ...a, id: '' });
});

test('setOf finds a set by name', () => {
  assert.equal(setOf('smoke'), SMOKE);
  assert.equal(setOf('nope'), undefined);
  assert.ok(SETS.includes(SMOKE));
});

test('the timing screen is 1200 x 820 at pixel ratio 1', () => {
  assert.equal(DESKTOP.id, 'desktop');
  assert.deepEqual([DESKTOP.w, DESKTOP.h, DESKTOP.dpr], [1200, 820, 1]);
  assert.equal(DESKTOP.touch, false);
});
