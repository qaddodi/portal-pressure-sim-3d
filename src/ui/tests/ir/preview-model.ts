// The IR TIPS "Preview stent diameter" slider's number: the engine's own answer to "this patient, settled, with the stent at this diameter" (the host's whatIfOf, ui/trials/what-if.ts).
// Nothing here works a pressure out: the label prints the PPG the engine settled to (review 16 Dec, INST-01; his go 16 Dec: read it from the engine).
import { PSG } from '../../../engine/hv-flag.ts';
import type { WhatIf } from '../../trials/trials-model.ts';

/** The patch the engine is asked for: the stent as it is, at the diameter tried (mm). */
export const previewPatch = (k: 'tips' | 'dips', params: Record<string, unknown> | undefined, d: number) => ({ [k]: { ...((params?.[k] as object | undefined) ?? {}), d } });
/** The question's name: the patient as the page holds them (the sweep key and params id), the stent and the diameter. One engine answer is kept per name. */
export const previewKey = (patient: string, k: string, d: number) => `ir-preview|${patient}|${k}|${d}`;
/** The slider's name: the engine's PPG with the stent at the tried diameter (the settled number as the engine gives it, one decimal), or the plain name while it is not yet in. */
export function previewName(tried: boolean, answer: WhatIf | null | undefined): string {
  if (!tried) return 'Preview diameter';
  const v = answer?.rx?.ppg;
  return typeof v === 'number' && Number.isFinite(v) ? `Preview ${PSG.short} ${v.toFixed(1)} mmHg` : `Preview ${PSG.short} …`;
}
