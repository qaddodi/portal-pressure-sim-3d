// A talk is resumed on the slide it was left on, by the slide's id (review 16 Dec TALK-01): slides are split per screen, so the same talk counts other stops on an iPhone than on a Mac,
// and the number alone would open the wrong slide (or, as before, forget the place) once the count differs. A record made before the id was kept keeps the old rule.
import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
const { noteResume, resumeFor } = await import('../src/ui/deck/resume.ts');
const { stopOfSlide } = await import('../src/ui/deck/slide-at.ts');
const { STORAGE_PREFIX } = await import('../src/state/settings.ts');

test('a talk left on a slide opens on that slide when its count has changed', () => {
  noteResume('albumin', 7, 20, 'path-2');
  const r = resumeFor('albumin', 22);
  assert.ok(r, 'the place is kept although the count changed');
  assert.equal(r.slide, 'path-2');
  assert.ok(r.at > 0 && r.at < 21, `${r.at} is a stop inside the talk`);
  // (the screen that does not cut the slide opens its slide)
  const stops = [{ kind: 'title' }, { kind: 'slide', slide: { id: 'tap' } }, { kind: 'slide', slide: { id: 'path' } }] as never;
  assert.equal(stopOfSlide(stops, r.slide), 2);
});

test('a record from before the slide id keeps the old rule', () => {
  store.set(`${STORAGE_PREFIX}resume`, JSON.stringify({ old: { at: 5, n: 12, w: 1 } }));
  assert.deepEqual(resumeFor('old', 12), { at: 5, n: 12, slide: null });
  assert.equal(resumeFor('old', 13), null);
});

test('the first and last stop forget the place', () => {
  noteResume('kidney', 4, 10, 'tap');
  noteResume('kidney', 9, 10, 'end');
  assert.equal(resumeFor('kidney', 10), null);
});
