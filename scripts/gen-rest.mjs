#!/usr/bin/env node
// Writes src/engine/rest-baked.json: the healthy patient's 40 s bedside rest of the pinned engine, as plain data (hales-engine bedside-rest.js `bedsideRestData`: the snapshot, the mean pressures and
// flows, the vitals means and the healthy reading `healthyProfile` answers). The simulation worker is handed it at its start (src/engine/rest.ts), so no worker, and no second engine, runs the 40 s
// again (2,000 steps, 1.5 to 2 s a start: review 16 Dec, PERF-05). Fed by the engine pin: `npm run repin` makes it again, and tests/rest-baked.test.ts fails while it is not the live run's.
import { writeFileSync } from 'node:fs';
import { bedsideRestData } from '../src/engine/hales/portal/bedside-rest.js';
import { stampDerived } from './pin-derived.mjs';

if (import.meta.url === `file://${process.argv[1]}`) {
  const text = JSON.stringify(bedsideRestData());
  writeFileSync(new URL('../src/engine/rest-baked.json', import.meta.url), `${text}\n`);
  stampDerived('healthy-rest');
  console.log(`healthy rest: ${(text.length / 1024).toFixed(1)} kB`);
  process.exit(0);
}
