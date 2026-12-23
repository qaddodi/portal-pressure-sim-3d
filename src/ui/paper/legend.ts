// The figure legend a person pastes under the figure in the manuscript (Copy legend). Pure.
import type { Labels, Panels } from './options.ts';

const EXPANDED: Record<string, string> = {
  HVPG: 'hepatic venous pressure gradient', PPG: 'portal pressure gradient', RHV: 'right hepatic vein', PV: 'portal vein',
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
