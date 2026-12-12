// The slide pointer's tracer and guard (src/debug/snapshot/pos-trace.ts): every write is logged, the host's own tagged writes pass, a stale one while the request holds a slide is undone in the same tick.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { useUi } from '../src/ui/ui-store.ts';
import { tracePos, guardPos, tagged, staleWrites } from '../src/debug/snapshot/pos-trace.ts';
import type { Req } from '../src/debug/snapshot/coordinator.ts';

test('a stale write while a request holds a slide is undone and logged; own writes pass', () => {
  const lines: string[] = [];
  tracePos((m) => lines.push(m));
  const stops = Array.from({ length: 6 }, (_, i) => (i === 0 ? { kind: 'title' } : { kind: 'slide', beats: 1, slide: { id: `s${i}` } })) as never;
  useUi.setState({ stops });
  tagged('direct apply', () => useUi.setState({ pos: { stop: 4, beat: 0 } }));
  let live = true;
  const r: Req = { revision: 7, live: () => live, onEnd: () => {} };
  guardPos(r);
  useUi.getState().setStops(stops, 2);
  assert.equal(useUi.getState().pos.stop, 4, 'the stale write was put back');
  assert.equal(staleWrites(), 1);
  tagged('walk go', () => useUi.setState({ pos: { stop: 5, beat: 0 } }));
  assert.equal(useUi.getState().pos.stop, 5, 'a tagged write of the host passes');
  live = false;
  useUi.setState({ pos: { stop: 1, beat: 0 } });
  assert.equal(useUi.getState().pos.stop, 1, 'a finished request guards nothing');
  const log = lines.join('\n');
  assert.match(log, /by direct apply/);
  assert.match(log, /STALE, put back to 4\.0/);
  assert.match(log, /request 7/);
});
