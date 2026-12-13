// A procedure graph's line ends on the state the procedure leaves the patient in. That state is worked out on the second engine from the press that starts the procedure, and the snapshot's walk reaches the
// change in a fraction of the time a person takes: the line was handed the slide's own (before) state when the change came first, and ended on it (Encephalopathy 8: the words 16.8, the graph's 10.6).
// The feeder asks for the state at each frame, so one that arrives later is taken, and the snapshot waits for it before it hurries the graph's seconds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string): string => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the graph feeder asks for its end state at each frame, and the procedure link hands it the state after as it stands then', () => {
  const data = read('src/ui/charts/evgraph/data.ts'), link = read('src/ui/deck/procs-link.ts');
  assert.match(data, /typeof settled === 'function' \? settled\(\) : settled/, 'the feeder reads a function at each frame');
  assert.match(link, /startEvRun\(k, spec, \(\) => \(after\.key === k \? after\.fp : null\) \?\? fp/, 'the link hands the run a function, not the state as it stood at the change');
});

test('the snapshot waits for the state after the procedure before it hurries the graph\'s seconds', () => {
  const host = read('src/debug/snapshot/host-proc.ts');
  const wait = host.indexOf('useAfter.getState().key === k'), speed = host.indexOf('speed: RUN_OUT_SPEED');
  assert.ok(wait > 0 && speed > wait, 'the wait for the state after comes before the engine is run at speed');
});
