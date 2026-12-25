// One endoscopy exam from a settled engine state. Keep the engine's grade (a drug may hold it)
// and the air table, banding and bleeding that produced the picture. No references to the worker's scratch buffers.
export interface ScopeVarix {
  d: number; ptm: number; w: number; ratio: number; ratioMean?: number; air?: number[];
  grade: { label: string }; present: boolean; redWale: boolean;
}
interface Metrics { varix?: ScopeVarix; bleeding?: { rate?: number }; vitals?: { hr?: number }; hr?: number }
interface Source {
  bands?: number; bleed?: { active?: boolean; site?: string | null; total?: number };
  params?: { balloonGas?: boolean; balloonEso?: boolean };
}
export function scopeRecord(metrics: Metrics, eng: Source) {
  const v = metrics.varix;
  if (!v?.grade || !Number.isFinite(v.d)) return null;
  return {
    varix: {
      d: v.d, ptm: v.ptm, w: v.w, ratio: v.ratio, ratioMean: v.ratioMean, air: v.air?.slice(),
      grade: { label: v.grade.label }, present: v.present, redWale: v.redWale,
    },
    bands: eng.bands ?? 0,
    bleed: { active: !!eng.bleed?.active, site: eng.bleed?.site, total: eng.bleed?.total ?? 0 },
    params: { balloonGas: !!eng.params?.balloonGas, balloonEso: !!eng.params?.balloonEso },
    rate: metrics.bleeding?.rate, hr: metrics.vitals?.hr ?? metrics.hr,
  };
}
export type ScopeRecord = NonNullable<ReturnType<typeof scopeRecord>>;
