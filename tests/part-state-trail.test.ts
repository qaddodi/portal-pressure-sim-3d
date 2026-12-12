// A later part of a split slide drops the lapse, so its own step has no trail; its time-lapse chart reads the part it stands on (src/ui/talk/part-state.ts). Carvedilol 6
// (`ascites-2`) printed "Working this out for the patient on screen" for good, and his 12 Dec captures of it each waited out their cap and failed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { partState } from '../src/ui/talk/part-state.ts';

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

test('every time-lapse chart of every talk has a trail to draw from the baked states', async () => {
  const { ALL_TALKS } = await import('./core-walk.ts');
  const { loadBuiltin } = await import('../src/decks/registry.ts');
  const { copiedSlideOf } = await import('../src/scene/labels/deck-link.ts');
  const dir = new URL('../public/baked/', import.meta.url);
  const files = readdirSync(dir).filter((f) => f.startsWith('charts-'));
  const bad: string[] = [];
  let seen = 0;
  for (const id of ALL_TALKS as readonly string[]) {
    const d = await loadBuiltin(id);
    const f = files.find((x) => x.replace(/^charts-[0-9a-f]+-/, '') === `${id}.json`);
    if (!d || !f) continue;
    const states = (JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { states: ({ trail?: unknown } | null)[] }).states;
    const ids = d.slides.map((s) => s.id);
    d.slides.forEach((s, i) => {
      if ((copiedSlideOf(id, s) as { tool?: { kind?: string } } | undefined)?.tool?.kind !== 'flowtime') return;
      seen++;
      if (!partState(id, ids, i, states.map((x) => x ?? undefined))?.trail) bad.push(`${id}/${s.id}`);
    });
  }
  assert.ok(seen > 0, 'the walk found the time-lapse charts');
  assert.deepEqual(bad, []);
});
