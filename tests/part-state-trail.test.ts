// A later part of a split slide drops the lapse, so its own step has no trail; its time-lapse chart reads the part it stands on (src/ui/talk/part-state.ts). Carvedilol 6
// (`ascites-2`) printed "Working this out for the patient on screen" for good, and his 12 Dec captures of it each waited out their cap and failed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { partState } from '../src/ui/talk/part-state.ts';
import { chartsFile } from '../src/ui/charts/baked/store.ts';
import { ensureChartsBaked } from './baked-decks.ts';

ensureChartsBaked();

test('a later part reads the trail of the part it stands on; a slide with its own trail, or none to stand on, is left alone', () => {
  const ids = ['first', 'ascites', 'ascites-2', 'mapbleed'];
  const shown = [{ trail: null }, { trail: [1, 2, 3], start: 'S' }, { trail: undefined, before: 'B' }, { trail: undefined }];
  const two = partState('carvedilol', ids, 2, shown);
  assert.deepEqual(two?.trail, [1, 2, 3]);
  assert.equal(two?.start, 'S');
  assert.equal(two?.before, 'B', 'its own fields stay');
  assert.equal(partState('carvedilol', ids, 1, shown), shown[1]);
  assert.equal(partState('carvedilol', ids, 3, shown), shown[3], 'not a part: nothing borrowed');
});

const SEEN_MIN = 30;
test('the walk would name a later part whose base has no trail either', () => {
  assert.equal(partState('carvedilol', ['ascites', 'ascites-2'], 1, [{ trail: undefined }, { trail: undefined }])?.trail, undefined, 'nothing to borrow: the walk below reports it');
});

test('every time-lapse chart of every talk has a trail to draw from the baked states', async () => {
  const { ALL_TALKS } = await import('./core-walk.ts');
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const { copiedSlideOf } = await import('../src/scene/labels/deck-link.ts');
  // (the file name is the app's own: the walk used to match it by a pattern of its own that stopped fitting when the name gained a second hash, found no file for any talk and skipped them all: red, 14 Dec; a talk with no file is named now, never skipped)
  const bad: string[] = [], noFile: string[] = [];
  let seen = 0;
  for (const id of ALL_TALKS as readonly string[]) {
    const d = await loadBuiltin(id);
    const file = new URL(`../public/${chartsFile(id)}`, import.meta.url);
    if (!d) { noFile.push(`${id}: no talk`); continue; }
    if (!existsSync(file)) { noFile.push(`${id}: ${chartsFile(id)}`); continue; }
    const states = (JSON.parse(readFileSync(file, 'utf8')) as { states: ({ trail?: unknown } | null)[] }).states;
    const ids = d.slides.map((s) => s.id);
    d.slides.forEach((s, i) => {
      if ((copiedSlideOf(id, s) as { tool?: { kind?: string } } | undefined)?.tool?.kind !== 'flowtime') return;
      seen++;
      if (!partState(id, ids, i, states.map((x) => x ?? undefined))?.trail) bad.push(`${id}/${s.id}`);
    });
  }
  assert.deepEqual(noFile, [], 'talks whose baked chart data the walk could not read');
  assert.ok(seen >= SEEN_MIN, `the walk found ${seen} time-lapse charts (44 on 16 Dec)`);
  assert.deepEqual(bad, []);
});
