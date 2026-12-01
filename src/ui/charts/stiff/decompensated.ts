// Whether a patient has already decompensated (review rec 72): the preset's own fact, or the model's ascites at grade 2 or more (the Ascites path reads the same grade).
import { PRESETS } from '../../../engine/hales/portal/scenario.js';

export const ASCITES_DECOMP_GRADE = 2;
export function decompensatedOf(presetId: string | null | undefined, ascitesGrade: number | null | undefined): boolean {
  const preset = (PRESETS as { id: string; facts?: { decompensated?: boolean } }[]).find((x) => x.id === presetId);
  return !!preset?.facts?.decompensated || (Number.isFinite(ascitesGrade) && ascitesGrade! >= ASCITES_DECOMP_GRADE);
}
