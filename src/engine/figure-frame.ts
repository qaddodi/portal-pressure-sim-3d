// A frame as the page sees it while the engine eases from one patient to another (the host's `morphing`): the readable `metrics` hold the last settled patient's, the live ones are `figureMetrics`.
import type { EngineFrame } from './hales/host/protocol.d.ts';

/** `EngineFrame` as the store hands it out. Only a mid-morph frame carries `figureMetrics`; every other frame's live metrics are its `metrics`. */
export type ShownFrame = EngineFrame & { figureMetrics?: EngineFrame['metrics'] };

/** The metrics the FIGURE draws from: the live blend while a morph is under way, else the frame's own. A number a person reads is `frame.metrics` and never this (lint rule `scene-reads-held-metrics`). */
export function figureMetricsOf<M>(f: { metrics?: M; figureMetrics?: M } | null | undefined): M | undefined {
  return f ? (f.figureMetrics ?? f.metrics) : undefined;
}

/** The frame the page shows: while the host eases to another patient the blend between two states is not a state of the network, so its metrics (an HVPG, a flow, an ascites rate) are held at the last
 *  settled frame's and the live ones go under `figureMetrics`. `calm` is the newest frame that was not mid-morph (null before one); a jump (a new patient, a restore) clears the hold. */
export function holdMorph(f: EngineFrame, calm: EngineFrame['metrics'] | null): { shown: ShownFrame; calm: EngineFrame['metrics'] | null } {
  if (!f.morphing || f.jump) return { shown: f, calm: f.metrics };
  return { shown: calm ? { ...f, metrics: calm, figureMetrics: f.metrics } : f, calm };
}
