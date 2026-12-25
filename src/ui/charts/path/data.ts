// What the path card reads from the 3D engine: the model's liver stiffness, platelets, spleen stiffness and HVPG as the tiles print them
import { tenthGap } from '../../text/line.ts';
// (path-data.js patientFor), over the slide's own facts. Pure; the card calls them.
import type { DeviceClass } from '../../layout/device.ts';
import type { Fingerprint } from '../fmt.ts';
import { patientOf } from './model.ts';

/** The readings the path algorithms take from the model (tile keys, engine units), from an engine frame's metrics (the same fields the engine's fingerprintOf reads). Null where the frame has none. */
export function pathFingerprint(m: { lsm?: number | null; ssm?: number | null; spleen?: { platelets?: number | null } | null; hvpg?: number | null; whvp?: number | null; fhvp?: number | null } | null | undefined): Fingerprint | null {
  if (!m) return null;
  const hvpg = m.hvpg ?? (Number.isFinite(m.whvp) && Number.isFinite(m.fhvp) ? tenthGap(m.whvp!, m.fhvp!) : null);
  return { lsm: m.lsm ?? null, plt: m.spleen?.platelets ?? null, ssm: m.ssm ?? null, hvpg };
}

/** The patient a slide's tool names (tool.patient) with the model's readings over it.
 *  `onDrug`: the shown state has the patient taking carvedilol. The stopping chart's HVPG is the one measured OFF carvedilol (Baveno VIII 7.16): an HVPG read on the drug is not that
 *  reading, so on the drug the chart says "not measured" whatever the slide's own fact (Recompensation 8 lit "HVPG >=10 off carvedilol" over the on-drug 9.0, before Off was pressed). */
export const pathPatient = (of: string, patient: Record<string, unknown> | null | undefined, fp?: Fingerprint | null, onDrug = false) =>
  patientOf(of, onDrug && of === 'stopcarv' && patient ? { ...patient, hv: 'none' } : patient, fp);

// (readings no slide types: a patient that changes under them takes its numbers from the model)
const PROBE: Fingerprint = { lsm: -1, plt: -1, ssm: -1, hvpg: -1, sbp: -1, map: -1 };
/** Whether this slide's path reads the model: until the slide's readings are in, such a card has no patient to show (never the algorithm's built-in one). */
export const readsModel = (of: string, patient: Record<string, unknown> | null | undefined, onDrug = false) =>
  JSON.stringify(pathPatient(of, patient, PROBE, onDrug)) !== JSON.stringify(pathPatient(of, patient, null, onDrug));

/** Whether this device draws the small map whatever the room (a phone held upright). An iPad held upright and a phone held sideways take the width rule like a Mac:
 *  the whole chart where the card is wide enough for its leaves (owner, 30 Nov 2026, V1 of the path-card variations: docs/approved/path-card.md). */
export const phoneLayout = (d: DeviceClass) => d === 'phone-portrait';
