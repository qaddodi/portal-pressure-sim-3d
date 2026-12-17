// The engine's `sequence` (charts/baked/make.ts nodeEngine) is a pure run of the engine files for its steps and base, so each call is kept on disk by them (disk-memo.ts, keyed on the engine host's imports alone).
// What the test does with the answer (the words, the pressing logic, every assertion) still runs each time.
import { createHash } from 'node:crypto';
import { encode, memoAsync } from './disk-memo.ts';

type Seq = (steps: never, base?: never) => Promise<never[]>;
export function memoSeq<S extends (steps: any, base?: any) => Promise<any>>(seq: S): S {
  return ((steps: unknown, base?: unknown) => {
    const salt = createHash('sha256').update(encode([steps, base ?? null])).digest('hex');
    return memoAsync(`seq-${salt.slice(0, 24)}`, ['src/engine/hales/host/worker-core.js'], () => seq(steps, base), salt);
  }) as S;
}
export type { Seq };
