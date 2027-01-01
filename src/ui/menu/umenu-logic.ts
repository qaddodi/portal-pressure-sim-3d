// The main menu's search and its words (menu.js:fold, matches, filter, GROUP_WHERE). Plain functions, so a node test reaches them.
import { NOT_MEASURABLE, PSG, hvpgBesideStent, psgRate } from '../../engine/hv-flag.ts';
import * as cuts from '../../engine/hales/portal/pressure-cuts.js';
import { spanRate } from '../charts/profile/layout.generated.js';
import { fmt } from '../tests/kit/num.js';
import { expand, nearWord, norm } from '../search/words.ts';

/** menu.js GROUP_WHERE: the words beside a patient group's name. */
export const GROUP_WHERE: Record<string, string> = {
  Yours: 'Made from your readings', Normal: 'No added resistance', 'Prehepatic': 'Before the liver', Presinusoidal: 'In the portal tracts',
  Sinusoidal: 'In the sinusoids', Postsinusoidal: 'At the central veins', 'Posthepatic': 'Hepatic veins and IVC', Cardiac: 'The right heart',
  Transplant: 'A new liver in the recipient’s circulation',
};

/** menu.js fold: lower case, no accents, letters and digits only, so "Prehepatic" and "prehepatic" match each other. */
export const fold = (s: string | null | undefined): string => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '');
const matches = (hay: string, words: string[]) => words.every((w) => hay.includes(w));
export const wordsOf = (query: string): string[] => query.trim().split(/\s+/).map(fold).filter(Boolean);

export interface Findable { find: string; more: string }
/** Names and titles first; only when none match does the search reach into the summaries (menu.js filter). */
export function filterRows<T extends Findable>(rows: T[], query: string): Set<T> {
  const words = wordsOf(query);
  if (!words.length) return new Set(rows);
  const deep = !rows.some((r) => matches(r.find, words));
  const got = rows.filter((r) => matches(r.find + (deep ? ' ' + r.more : ''), words));
  if (got.length) return new Set(got);
  // (nothing as typed: an abbreviation spelled out, then a forgiven typo, by Search's own rule: search/words.ts)
  const x = expand(query.trim().split(/\s+/).map(norm).flatMap((w) => w.split(' ')).filter(Boolean))?.map(fold);
  if (x) { const byName = rows.filter((r) => matches(r.find, x)); if (byName.length) return new Set(byName); }
  return new Set(rows.filter((r) => words.every((w) => r.find.includes(w) || nearIn(w, r.find))));
}
/** A typo of `w` somewhere in a folded name (one edit, two from seven letters, words of four letters or more). */
const nearIn = (w: string, hay: string): boolean => {
  if (w.length < 4) return false;
  for (let i = 0; i + w.length - 1 <= hay.length; i++) for (const n of [w.length - 1, w.length, w.length + 1]) if (nearWord(w, hay.slice(i, i + n))) return true;
  return false;
};

/** menu.js stepping with the arrow keys over the visible rows: the next index, or -1 for "back to the search field". */
export const stepRow = (i: number, dir: 1 | -1, n: number): number => (dir === -1 && i === 0 ? -1 : Math.max(0, Math.min(n - 1, i + dir)));

// ── The patient preview's chips (menu.js patientPreview) ──
/** What a settled snapshot of a patient holds (snapshots.js). */
/** fp.hvpgValid and hvpgReason: the engine's verdict on the patient's HVPG (false: no catheter can take it), as the pinned engine gives it for the preset (tests/hvpg-engine-validity.test.ts). */
export interface Snap { P: number[]; hvpg: number; pv: number; pvFlow: number; ascites: number; fp?: { ppg?: number | null; hvpgValid?: boolean; hvpgReason?: string | null } }
export interface Chip { cls: string; title: string; word: string; value: string }

/** menu.js shownOf: a value as it prints, as a number, so the colour answers the figure on the chip. */
export const shownOf = (v: number, d = 1): number => (Number.isFinite(v) ? +v.toFixed(d) + 0 : v);
type Cuts = { sevOfCuts(c: unknown, v: number): 'ok' | 'caution' | 'danger'; HVPG_CUTS: unknown; PPG_CUTS: unknown };
/** menu.js sev: the standing cut-offs (HVPG amber 5, red 10, from the engine's one table) as the chip classes ok, low, high. */
const sev = (c: unknown, v: number): 'ok' | 'low' | 'high' => ({ ok: 'ok', caution: 'low', danger: 'high' } as const)[(cuts as Cuts).sevOfCuts(c, v)];
type SpanRate = (key: string, name: string, v: number, hvpg: number | null) => 'ok' | 'mid' | 'hi';
const CHIP_OF_RATE = { ok: 'ok', mid: 'low', hi: 'high' } as const;
const one = (v: number) => fmt(v, 1) as string;   // (one decimal, as the tiles and the bar print the same gradients: "17.2", never "17")

/** The chips under a patient's curve: HVPG, PPG (when the snapshot has one), PV, and Hepatofugal when the portal flow runs away from the liver. */
export function chipsOf(s: Snap, hvBlocked = false): Chip[] {
  // (a patient whose hepatic vein is blocked has no HVPG to take: the chip says so, in no band; engine/hv-flag.ts)
  const title = 'Hepatic venous pressure gradient';
  const hv: Chip = hvBlocked ? { cls: 'hp-chip', title, word: 'HVPG ', value: NOT_MEASURABLE.toLowerCase() }
    : { cls: 'hp-chip ' + sev((cuts as Cuts).HVPG_CUTS, shownOf(s.hvpg)), title, word: 'HVPG ', value: one(s.hvpg) };
  // (a patient with a stent in has no HVPG chip: the gradient across the stent leads, the PSG, high when it is not under its target of 12: hv-flag.ts, F-17)
  const stent = hvpgBesideStent(s.fp as Readonly<Record<string, unknown>> | undefined);
  const out: Chip[] = stent ? [] : [hv];
  const ppg = s.fp?.ppg;
  if (stent && ppg != null) out.push({ cls: 'hp-chip ' + CHIP_OF_RATE[psgRate(ppg)], title: PSG.name, word: `${PSG.short} `, value: one(ppg) });
  // (the PPG is rated as the pressure chart rates its bracket, spanRate: amber over 5, red from 10 on its own number
  // (4 Dec, "PPG should be red here cuz it's high"; its 12 is the post-TIPS target only, ruling Q11 A), and red beside an HVPG chip in CSPH,
  // so the two chips agree (Mohammad, 3 Dec 2026, 8:44 PM, pick 1, docs/approved/tests-pressure-chart.md))
  else if (ppg != null) out.push({
    cls: 'hp-chip ' + CHIP_OF_RATE[(spanRate as SpanRate)('ppg', 'PPG', shownOf(ppg), hvBlocked ? null : shownOf(s.hvpg))],
    title: 'Portal pressure gradient (portal vein − IVC)', word: 'PPG ', value: one(ppg) });
  out.push({ cls: 'hp-chip', title: 'Portal vein pressure', word: 'PV ', value: fmt(s.pv, 1) as string });
  if (s.pvFlow < -0.05) out.push({ cls: 'hp-chip rev', title: 'Portal flow is reversed, away from the liver', word: 'Hepatofugal', value: '' });
  return out;
}

// ── The three lists: Present, Patients and Histories ──
export const MENU_TABS = ['present', 'patients', 'histories'] as const;
export type MenuTabId = (typeof MENU_TABS)[number];
/** The tab a step to the left or right lands on, going round (the arrow keys on a tab or a row). */
export const stepTab = (tab: MenuTabId, dir: 1 | -1): MenuTabId => MENU_TABS[(MENU_TABS.indexOf(tab) + dir + MENU_TABS.length) % MENU_TABS.length]!;

const NONE_HERE: Record<MenuTabId, string> = { present: 'No presentation matches.', patients: 'No patient matches.', histories: 'No history matches.' };
const MATCH_WORD: Record<MenuTabId, [string, string]> = { present: ['presentation matches', 'presentations match'], patients: ['patient matches', 'patients match'], histories: ['history matches', 'histories match'] };
/** The "nothing here" note for three lists: which other list has the most matches (the first of them when equal) and how many (menu.js filter). */
export function emptyNoteOf(tab: MenuTabId, counts: Record<MenuTabId, number>, query: string): { show: boolean; text: string; other: string; otherTab: MenuTabId | null } {
  let best: MenuTabId | null = null;
  for (const t of MENU_TABS) if (t !== tab && counts[t] > 0 && (best == null || counts[t] > counts[best])) best = t;
  const n = best ? counts[best] : 0;
  return { show: !!wordsOf(query).length && counts[tab] === 0, text: NONE_HERE[tab], other: best ? `${n} ${MATCH_WORD[best][n === 1 ? 0 : 1]}` : '', otherTab: best };
}

/** A talk left part way, in its row's one column (Mohammad's pick 1, 4 Dec 2026: "5 of 11" alone was vague): the slide it stopped on, in words. `at` is the 0-based stop. */
export const startedWord = (at: number, n: number): string => `Slide ${at + 1} of ${n}`;
