// The healthy patient's 40 s bedside rest, baked (scripts/gen-rest.mjs, made from the pinned engine by `npm run repin`) and handed to the engine host before it starts, so the simulation worker
// restores it instead of running 2,000 steps of a healthy model (1.5 to 2 s at every page start, twice with the second engine: review 16 Dec, PERF-05). The host's own start is unchanged without it
// (node tests, a tool with no baked file): it runs the 40 s as before. tests/rest-baked.test.ts holds that the baked rest is the live run's, to the last digit.
import { useBakedRest } from './hales/portal/bedside-rest.js';
import rest from './rest-baked.json' with { type: 'json' };

/** Hands the baked rest to the host. Call once, before `createCore`. */
export function handRest(): void { useBakedRest(rest); }
