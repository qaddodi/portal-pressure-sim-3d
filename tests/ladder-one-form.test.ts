// Sites 11, the six ladders (Mohammad, iPhone, 6 Dec: "slide 11 takes forever to load"). Each case has two forms, a phone's one-line strip and a wide screen's profile chart, and
// both were mounted with the stylesheet hiding one: a phone built six profile charts it never showed, a wide screen seven strips. The grid now mounts only the form shown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ladderForms, STRIP_ROOTS } from '../src/ui/charts/ladder/model.ts';
import { slideClasses } from '../src/ui/layout/slide-scale.ts';

test('a ladders grid mounts one form of each case: the strip under a phone root, the profile chart elsewhere and on paper', () => {
  assert.deepEqual(ladderForms(true, false), { cell: false, strip: true, names: 1 });
  assert.deepEqual(ladderForms(false, false), { cell: true, strip: false, names: 0 });
  assert.deepEqual(ladderForms(true, true), { cell: true, strip: false, names: 0 }, 'the notes print each case\'s profile chart once');
  assert.deepEqual(ladderForms(null, false), { cell: false, strip: false, names: 0 }, 'nothing is mounted until the grid knows where it stands');
});

test('the roots that take the strip are the ones the stylesheet shows it under, and a phone\'s card layer is one of them', () => {
  const css = readFileSync('src/ui/styles/app-04-presenter.css', 'utf8');
  const roots = STRIP_ROOTS.split(',').map((s) => s.trim());
  assert.ok(css.includes(`:is(${roots.join(', ')}) .pz-cell > .pz-cc { display: none; }`), 'the profile chart is hidden under the same roots');
  assert.ok(css.includes(`:is(${roots.join(', ')}) .pz-cell > .pz-pstrip { display: block;`), 'the strip is shown under the same roots');
  const has = (cls: string, root: string) => root.split('.').filter(Boolean).every((c) => cls.split(' ').includes(c));
  assert.ok(roots.some((r) => has(slideClasses(390, 844), r)), 'an iPhone takes the strip');
  assert.ok(!roots.some((r) => has(slideClasses(1440, 900), r)), 'a Mac takes the profile chart');
});
