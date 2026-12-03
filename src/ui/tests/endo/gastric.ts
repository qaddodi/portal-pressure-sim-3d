// The retroflexed view of the stomach (Tests › Endoscopy, "Stomach · retroflexed"; owner, 2 Dec 2026, mocks in the project's mocks/gastric-endoscopy): the scope turned back on itself
// in the stomach looks up at the cardia, its own shaft coming down through it, the fundus to the left and the lesser curve below. Pure: what the view shows for a frame, and where.
//
//   gastricType   the Sarin type the model's varices make: IGV1 when the fundal varix stands alone, GOV2 when the esophageal varices are there with it. Read from what the model HAS (its two
//                 varices), never from a preset's flag, so a splenic vein thrombosis (fundal varices, no esophageal ones) reads IGV1 as it does in the clinic.
//   siteOf        which of the two views the scope opens on: where the patient bleeds; else the gastric view when the only varix is the fundal one; else the esophagus.
//   gastricReadings   the readings column for the gastric view (type, grade, diameter, wall, stigmata), and the Glue (cyanoacrylate) button's rule.
// Where each type's varices lie on the picture is gastric-layout.ts.
import { fmt } from '../copied/num.copied.js';
import { ENDO_WORDS as W } from '../copied/endo-words.copied.js';
import { metricsOf } from '../frame.ts';
import { ENDO } from '../../../scene/procedures/copied/proc-anim.js';
import type { SarinType } from './gastric-layout.ts';
import { varixGlued } from '../../../scene/procedures/copied/procedure-names.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/** The two places the scope looks: down the esophagus, or turned back in the stomach (the figure's scope stands there too: scene/devices/probes/state.ts). */
export type { ScopeSite } from '../../../scene/devices/probes/state.ts';
import type { ScopeSite } from '../../../scene/devices/probes/state.ts';

/** The words of the gastric view (beside ENDO_WORDS, which are the esophagus's). */
export const GASTRIC_WORDS = {
  /** the Endoscopy tab's one switch: the two places the scope looks, and nothing else (owner, 2 Dec: the tab is the scope's views only) */
  choices: [['eso', 'Esophagus'], ['gas', 'Stomach']] as const satisfies readonly (readonly [ScopeSite, string])[],
  position: 'Retroflexed in the stomach · cardia and fundus',
  viewAria: 'Retroflexed endoscopic view of the gastric cardia and fundus',
  type: 'Type',
  typeTip: 'Sarin classification. GOV2: esophageal varices extending into the fundus. IGV1: isolated fundal varices, with no esophageal varices.',
  none: 'None',
  glued: 'Glued',
  /** closed, with no glue in it (BRTO) */
  obliterated: 'Obliterated',
  noGlue: 'No fundal varices to glue',
  glueLabel: 'Glue (cyanoacrylate)',
  types: { GOV2: 'GOV2', IGV1: 'IGV1' } as Record<SarinType, string>,
  /** the card's round picture while the figure's scope is on its way (EndoWait.tsx) */
  waiting: 'Positioning the scope',
  glueSaid: 'Cyanoacrylate injected into the fundal varix: it is obliterated.',
} as const;

/** A varix as the model reads it (metrics.varix, metrics.gastricVarix). */
interface Vx { present?: boolean; closed?: boolean; d?: number; w?: number; redWale?: boolean; grade?: { label: string } }

/** The fundal varix is there: open, or closed by glue or BRTO (a glued one is still on the wall, hard and white-capped; one closed by BRTO has collapsed). */
export const gastricShown = (gx: Vx | null | undefined): boolean => !!gx && (!!gx.present || !!gx.closed);

/** The Sarin type of what the model has (null: no gastric varix to type). */
export function gastricType(m: { varix?: Vx; gastricVarix?: Vx } | null | undefined): SarinType | null {
  if (!m || !gastricShown(m.gastricVarix)) return null;
  return m.varix?.present ? 'GOV2' : 'IGV1';
}

/** Where the patient bleeds from (null: not bleeding). */
const bleedSite = (f: Any): 'VAR' | 'GV' | null => {
  const b = metricsOf(f)?.bleeding ?? (f?.bleed?.active ? f.bleed : null);
  return b?.site === 'GV' ? 'GV' : b?.site === 'VAR' ? 'VAR' : null;
};

/** The view the scope opens on for a frame: the bleeding varix's; else the stomach when the fundal varix is the only one; else the esophagus. */
export function siteOf(f: Any): ScopeSite {
  const s = bleedSite(f);
  if (s) return s === 'GV' ? 'gas' : 'eso';
  const m = metricsOf(f);
  return gastricShown(m?.gastricVarix) && !m?.varix?.present ? 'gas' : 'eso';
}

/** What the model's own choice depends on: when it changes (a new patient, a bleed starting or stopping), a tap that overrode it is forgotten. */
export const siteKey = (f: Any, preset: string | null | undefined): string => `${preset ?? ''}|${bleedSite(f) ?? ''}`;

/** The site shown: a tap made under this same key, else the model's. */
export function siteShown(f: Any, preset: string | null | undefined, tap: { site: ScopeSite; key: string | null } | null): ScopeSite {
  return tap && (tap.key === null || tap.key === siteKey(f, preset)) ? tap.site : siteOf(f);
}

/** Why the Glue button is off (empty: it is on). The procedure's own rule (proc-anim.js ENDO.eusglue.can), so the scope and the figure's play refuse alike. */
export function glueWhy(f: Any): string {
  const m = metricsOf(f), gx = m?.gastricVarix as Vx | undefined;
  if (!gastricShown(gx)) return GASTRIC_WORDS.noGlue;
  return (ENDO.eusglue.can(f?.params ?? {}, m) as string) || '';
}

/** The readings column of the gastric view (one place: the pane renders it and the test reads it). */
export function gastricReadings(f: Any) {
  const m = metricsOf(f), gx = m?.gastricVarix as Vx | undefined;
  if (!gx) return null;
  const type = gastricType(m as Any), shown = gastricShown(gx), closed = !!gx.closed, glued = closed && varixGlued(f?.params);
  const grade: string = glued ? GASTRIC_WORDS.glued : closed ? GASTRIC_WORDS.obliterated : shown ? gx.grade?.label ?? '—' : 'None';
  const red = shown && !closed && gx.redWale;
  const sizeWords = `${grade.toLowerCase()}, ${fmt(gx.d ?? 0, 1)} mm${red ? ', red wale marks' : ''}`;
  return {
    present: shown, closed, glued, type: type ? GASTRIC_WORDS.types[type] : GASTRIC_WORDS.none, typeOn: !!type,
    grade, sev: closed ? 'ok' : grade === 'Small' ? 'caution' : grade === 'None' ? 'ok' : 'danger',
    diam: shown && !closed ? `${fmt(gx.d ?? 0, 1)} mm` : '—', wall: shown && !closed ? `${fmt(gx.w ?? 0, 1)} mm` : '—',
    red: red ? W.red.word : W.red.none, redOn: !!red,
    label: `${GASTRIC_WORDS.viewAria}: ${shown ? `${type ?? ''} fundal varix, ${glued ? 'glued' : closed ? 'obliterated' : sizeWords}` : 'no fundal varices'}.`,
  };
}
