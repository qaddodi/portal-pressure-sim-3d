// Pressure card: Along the circuit alone (owner, 2 Dec: the stay over time is the Chart's, so the card has no switch and no second view). Before that it showed one view at a time on every card
// size, never the profile and the trace stacked (their readouts collided, 21 Nov 2026). The general rule: no Tests pane is named for a time view, and the card's tabs are one pane each.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PANE_ORDER, TABS } from '../src/ui/tests/panes.ts';

test('the Pressure tab is Along the circuit alone: no switch, no stacked mode, no second view, no Over time pane', () => {
  const layer = readFileSync('src/ui/tests/TestsLayer.tsx', 'utf8');
  const pane = readFileSync('src/ui/tests/profile/ProfilePane.tsx', 'utf8');
  assert.ok(!/roomy/.test(layer), 'no stacked "roomy" mode');
  assert.ok(!pane.includes('pressure-switch'), 'the Pressure pane draws no switch');
  assert.ok(layer.includes('profile: (p) => <LazyBoundary height={p.plot}><ProfilePane {...p} /></LazyBoundary>'), 'the tab is the profile pane itself');
  assert.deepEqual([...TABS], [...PANE_ORDER], 'every pane is a tab of its own');
  for (const gone of ['OverTimePane.tsx', 'PressureTab.tsx', 'store.ts', 'live.ts', 'model.ts', 'trace.css']) assert.ok(!existsSync(`src/ui/tests/trace/${gone}`), `src/ui/tests/trace/${gone} is gone`);
});
