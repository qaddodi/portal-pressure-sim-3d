// The engine's public face for the rest of the app. Import from here (the running engine) or from ./model (its pure tables and rules), never from ./hales.
export { bootEngine, engine, sendEngine, holdTraces, tracesHolders, onForeignPatient, START_PRESET } from './boot.ts';
export { useEngine, latest, live, holdFrame, shownParams, viewingHeld, patient, onFrame, perShownFrame, useShownKey, tenthOf } from './store.ts';
export type { HealthyRef } from './store.ts';
export { figureMetricsOf } from './figure-frame.ts';
export type { ShownFrame } from './figure-frame.ts';
export { indexOf, hasVessel, EDGE_IDS, EDGE_COUNT, fillVesselData } from './vessel-data.ts';
export { VesselData } from './vessel-texture.ts';
export type { EngineFrame, Metrics, ToWorker, FromWorker } from './hales/host/protocol.d.ts';
