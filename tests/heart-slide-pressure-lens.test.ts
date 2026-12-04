// Mohammad's pick, 4 Dec 2026 (capture 94f3447, TIPS candidacy 9): the figure's labels on the Congestion lens printed the right atrium at 16.7 (mmHg above healthy) while the words and the
// chart said 20.2. The heart slide, and every part it was cut into, shows the Pressure lens, so the labels print the pressures the words print.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadBuiltin } from '../src/decks/registry.ts';

test('TIPS candidacy: the heart slide and its parts show the pressures themselves', async () => {
  const d = (await loadBuiltin('tips-candidacy'))!;
  const parts = d.slides.filter((s) => s.id === 'heart' || /^heart-\d+$/.test(s.id));
  assert.ok(parts.length >= 1);
  // (the lens a slide opens on sits in its 3D plan, laid on when the deck loads)
  for (const s of parts) { const j = JSON.stringify(s); assert.ok(j.includes('"lens":"pressure"') && !j.includes('"lens":"heat"'), s.id); }
});
