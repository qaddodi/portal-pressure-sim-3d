// A button that names a treatment the patient cannot have prints a label that says so in the notes (decks/note-labels.ts; notes critic round 8, 14 Dec 2026), the button keeps its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';
import { buttonStates } from '../src/ui/deck/figures/states.ts';

test('the TIPS button of the occluded patient prints "TIPS: no hepatic vein" under its figure and says TIPS on the app', async () => {
  for (const [deck, id] of [['budd-chiari', 'shunt'], ['tips-complete', 'dips']] as const) {
    const s = (await loadBuiltin(deck))!.slides.find((x) => x.id === id)!;
    const states = buttonStates(s)!;
    assert.deepEqual(states.map((b) => b.label), ['TIPS: no hepatic vein', 'DIPS'], `${deck}/${id}`);
    assert.deepEqual(s.controls!.compare!.opts.map((o) => o.label), ['TIPS', 'DIPS'], `${deck}/${id}: the button keeps its label`);
  }
});
