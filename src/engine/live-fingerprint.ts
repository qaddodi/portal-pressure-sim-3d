// A live or comparison frame has both the engine's pressures and its independent sampling verdict.
// Keep both in one record when the presenter and event graphs convert it to the slide format.
import { fingerprintOf } from './hales/portal/fingerprint.js';
import type { EngineFrame } from './hales/host/protocol.d.ts';
import { carryEus } from './hv-flag.ts';

type Frame = Pick<EngineFrame, 'metrics' | 'P' | 'Pf' | 'Q' | 'Qf' | 'D'>;
export function liveFingerprint(f: Frame, params: unknown): Record<string, unknown> {
  const fp = fingerprintOf(f.metrics, { P: f.Pf || f.P, Q: f.Qf || f.Q, D: f.D, params });
  return carryEus(fp, f.metrics);
}
