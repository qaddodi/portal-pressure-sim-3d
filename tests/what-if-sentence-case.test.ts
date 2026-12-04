// Capture 94f3447 (4 Dec 2026, TIPS Doppler 8): the slider read "What if Stent stenosis". Every what-if name of every talk reads in sentence case after "What if"; an acronym stays as it is.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { midSentence } from '../src/ui/cards/what-if-name.ts';
import { SOURCE_IDS, loadSource } from '../src/decks/source.ts';
import { controlsOf } from '../src/decks/controls.ts';
import type { CopiedSlide } from '../src/decks/hp/types.ts';

test('a what-if name reads in sentence case after "What if", acronyms kept', async () => {
  assert.equal(midSentence('Stent stenosis'), 'stent stenosis');
  assert.equal(midSentence('TIPS width'), 'TIPS width');
  assert.equal(midSentence('HVPG'), 'HVPG');
  let n = 0;
  for (const id of SOURCE_IDS) {
    const d = (await loadSource(id)) as unknown as { slides: CopiedSlide[] };
    for (const s of d.slides) {
      const w = controlsOf(s)?.whatIf as { label?: string } | undefined;
      if (!w?.label) continue;
      n++;
      const shown = `What if ${midSentence(w.label)}`;
      assert.ok(!/^What if [A-Z][a-z]/.test(shown), `${id}/${s.id}: "${shown}"`);
    }
  }
  assert.ok(n > 0, 'no what-if found');
});
