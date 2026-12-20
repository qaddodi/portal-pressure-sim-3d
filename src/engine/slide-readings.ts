// The host sends each slide's snapshot together with a reduced fingerprint. Supply the instrument
// fields omitted by older pins from that same snapshot, before the worker posts it or a bake packs it.
// This reader never advances the model or changes the host's patient.
import { Engine } from './hales/portal/engine.js';
import { computeMetrics } from './hales/portal/metrics.js';
import { carryEus } from './hv-flag.ts';
import { scopeRecord } from '../shared/scope-record.ts';

type State = { fp?: Record<string, unknown>; snap?: unknown };
type Step = State & { type?: string; before?: State; start?: State };

export function slideReadings() {
  let reader: Engine | undefined;
  const complete = (s?: State) => {
    if (!s?.fp || !s.snap) return;
    const fp = s.fp;
    if (fp.scope && typeof fp.eusValid === 'boolean') return;
    const e = reader ??= new Engine();
    e.restore(s.snap);
    const metrics = computeMetrics(e);
    carryEus(fp, metrics);
    const scope = scopeRecord(metrics, e);
    if (scope) fp.scope ??= scope;
  };
  return (msg: unknown) => {
    const step = msg as Step;
    if (step.type !== 'seqStep') return;
    complete(step);
    complete(step.before);
    complete(step.start);
  };
}
