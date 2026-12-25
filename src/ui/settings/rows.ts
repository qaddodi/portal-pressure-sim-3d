// Settings: every row of the sheet (Settings › the one-shot rows, Appearance, Display, Model, Diagnostics, Reset), in its order, with its words from
// strings.generated.ts. The sheet renders from this table and the parity claims are derived from it, so a row is claimed only while the sheet shows it.
import { UI } from '../strings.generated.ts';

export interface Row { section: string | null; label: string; kind: string; hint?: string }
const all = UI.settings as readonly Row[];
export function settingsRow(section: string | null, label: string): Row {
  const r = all.find((x) => x.section === section && x.label === label);
  if (!r) throw new Error(`Settings has no row "${section ?? 'Top'}/${label}"`);
  return r;
}

/** The sheet's three tabs (Mohammad, 25 Dec, mock C): each section stands in one, so no tab is long. */
export const TABS = [{ id: 'look', label: 'Look' }, { id: 'figure', label: 'Figure' }, { id: 'tools', label: 'Tools' }] as const;
export type TabId = (typeof TABS)[number]['id'];

/** Settings › Text size (settings.ts textSize): the words on a talk's teaching cards. */
export const TEXT_SIZE_ROW = { label: 'Text size', hint: 'The words on a talk\u2019s teaching cards, about a fifth bigger when Large', names: { normal: 'Normal', large: 'Large' } } as const;

/** The sheet, tab by tab and section by section. `phone`: only on the bottom bar's Settings (withSearch); `talk: false`: not while presenting. */
export interface Section { tab: TabId; title: string | null; rows: { row: Row; phone?: boolean; talk?: boolean }[] }
export const SECTIONS: readonly Section[] = [
  { tab: 'look', title: 'Appearance', rows: ['Light', 'Soft', 'Dark', 'Navy', 'Black', 'System'].map((l) => ({ row: settingsRow('Appearance', l) })) },
  { tab: 'look', title: null, rows: [{ row: settingsRow(null, 'Enter full screen') }, { row: settingsRow(null, 'Help') }] },
  { tab: 'figure', title: 'Figure', rows: [
    { row: settingsRow('Display', 'Blur effect') }, { row: settingsRow('Display', 'Figure detail') },
    { row: settingsRow('Display', 'Figure detail: Less') }, { row: settingsRow('Display', 'Figure detail: More') },
    { row: settingsRow('Display', 'Sharp while moving') },
  ] },
  { tab: 'figure', title: 'Model', rows: [{ row: settingsRow('Model', 'Advanced physiology'), talk: false }] },
  { tab: 'tools', title: 'Capture', rows: [{ row: settingsRow(null, 'Copy feedback report') }] },
  { tab: 'tools', title: 'Keyboard', rows: [{ row: settingsRow('Display', 'Keyboard shortcuts') }] },
  { tab: 'tools', title: 'Diagnostics', rows: [{ row: settingsRow('Diagnostics', 'Show frame rate') }, { row: settingsRow('Diagnostics', 'Show frame breakdown') }] },
  { tab: 'tools', title: null, rows: [{ row: settingsRow(null, 'Reset everything…'), talk: false }] },
];
