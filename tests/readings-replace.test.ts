// Sites 9 (capture 127c8584): "Normal heart" printed "the HVPG is Not measurable" beside a healthy PPG of 4.1. The readings store merged each slide's numbers into the last slide's, so the blocked-vein flag
// of Budd-Chiari (the slide before) stayed and every HVPG word on the next slide read "Not measurable". The readings are one state's numbers: a set replaces, on every deck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { useUi } from '../src/ui/ui-store.ts';
import { plainText } from '../src/ui/text/tokens.ts';

test('a reading set replaces the last: no key of the slide before stays', () => {
  useUi.setState({ readings: {} });
  useUi.getState().setReadings({ hvpg: 0.4, ppg: 21.5, hvBlocked: 1, tipsFlow: 1.2, 'hvpg@clot': 3 });
  useUi.getState().setReadings({ hvpg: 2.3, ppg: 4.1 });
  assert.deepEqual(useUi.getState().readings, { hvpg: 2.3, ppg: 4.1 });
  // (and the words of the next slide print its HVPG, not "Not measurable" or "Use the PSG")
  const r = useUi.getState().readings;
  assert.equal(plainText('HVPG {hvpg}, PPG {ppg}', r), 'HVPG 2.3 mmHg, PPG 4.1 mmHg');
});

test('a set with the same keys and values changes nothing (no new object for a frame that moves no number)', () => {
  useUi.setState({ readings: {} });
  useUi.getState().setReadings({ hvpg: 2.3 });
  const a = useUi.getState().readings;
  useUi.getState().setReadings({ hvpg: 2.3 });
  assert.equal(useUi.getState().readings, a);
  useUi.getState().setReadings({ hvpg: 2.3, hvBlocked: 0 });
  assert.notEqual(useUi.getState().readings, a, 'a key that arrives is a change');
});

test('every caller of setReadings hands a whole set (the replace needs it)', () => {
  const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.(ts|tsx)$/.test(e.name) ? [`${d}/${e.name}`] : []));
  const root = fileURLToPath(new URL('../src', import.meta.url));
  const callers = walk(root).filter((f) => !f.endsWith('ui/ui-store.ts') && /\.setReadings\(/.test(readFileSync(f, 'utf8'))).map((f) => f.slice(root.length + 1)).sort();
  assert.deepEqual(callers, ['decks/hp/link.ts', 'ui/DeckUi.tsx'], 'a new caller must hand a whole state, and be named here');
});
