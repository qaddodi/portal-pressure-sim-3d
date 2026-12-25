// The figure legend a person pastes under the figure in the manuscript (Copy legend). Pure.
import { PSG, hvpgNotMeasurable, stentedBy, stentedMetrics } from '../../engine/hv-flag.ts';
import type { Labels, Panels } from './options.ts';

/** The gradients printed under a panel: no HVPG beside a stent (hv-flag.ts) or through a blocked vein. `noHvpg`: the healthy panel beside a stented patient. */
export function gradients(metrics: unknown, ppg: number, params: unknown, noHvpg = false): string {
  const m = (metrics ?? {}) as Record<string, unknown>;
  if (stentedBy(params) || stentedMetrics(m)) return `${PSG.short} ${ppg.toFixed(1)} mmHg`;
  const portal = `PPG ${ppg.toFixed(1)} mmHg`;
  if (noHvpg) return portal;
  return `${hvpgNotMeasurable(m) ? 'HVPG not measurable' : `HVPG ${Number(m.hvpg ?? 0).toFixed(1)} mmHg`}    ${portal}`;
}

const EXPANDED: Record<string, string> = {
  HVPG: 'hepatic venous pressure gradient', PPG: 'portal pressure gradient', RHV: 'right hepatic vein', PV: 'portal vein', PSG: 'portosystemic gradient',
  IVC: 'inferior vena cava', LGV: 'left gastric vein', IMV: 'inferior mesenteric vein', TIPS: 'transjugular intrahepatic portosystemic shunt',
};
/** A patient's name inside a sentence: its first letter down unless the word is an abbreviation. */
const within = (s: string): string => (/^[A-Z][a-z]/.test(s) && !/^(Budd)/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);

export function legendText(o: { panels: Panels; labels: Labels; patient: string | null; used: readonly string[] }): string {
  const who = o.patient === null ? 'a model patient' : o.patient === 'Healthy' ? 'a healthy adult' : `a model patient with ${within(o.patient)}`;
  const what = o.panels === 'healthy' ? `The portal venous system in a healthy adult (A) and in ${who} (B).` : `The portal venous system in ${who}.`;
  const out = [what, o.labels === 'pressures' ? 'Pressures are in mmHg; vessel color shows pressure.' : 'Vessel color shows pressure.',
    'Values and anatomy come from a mathematical model of the human circulation fitted to published studies, not from a patient.'];
  const words = o.used.join(' ');
  const abbr = Object.entries(EXPANDED).filter(([k]) => new RegExp(`\\b${k}\\b`).test(words)).map(([k, v]) => `${k}, ${v}`);
  if (abbr.length) out.push(`${abbr.join('; ')}.`);
  return out.join(' ');
}
