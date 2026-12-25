import { existsSync, readFileSync } from 'node:fs';
import { createCore } from '../../src/engine/hales/host/worker-core.js';
import { handRest } from '../../src/engine/rest.ts';

// In-thread app tests must use the worker's healthy start and preset bank or a long rebuild consumes the client's stall timer.
// The bank and the slower fallback are compared by baked-patients.test.ts.
handRest();
const url = new URL('../../public/patients/baked.json', import.meta.url);
const pairs: [string, unknown][] = existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : [];

export function createAppCore(post: (msg: unknown) => void) {
  return createCore(post, { baked: new Map(structuredClone(pairs)) });
}
