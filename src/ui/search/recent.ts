// What Search ran last, kept on this device (docs/approved/search.md): an empty field offers it again, and ↑ brings back the last query. Plus the examples an empty field teaches with.
import { STORAGE_PREFIX } from '../../state/settings.ts';
import type { Command, Hit } from './match.ts';

const KEY = `${STORAGE_PREFIX}search.recent.v1`, LAST = `${STORAGE_PREFIX}search.last.v1`;
interface Kept { g: string; t: string; n: number | null }
const read = (): Kept[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? (v as Kept[]) : []; } catch { return []; } };

/** The last three things run, found again in today's commands (one that no longer exists is left out). */
export function recents(cmds: readonly Command[]): Hit[] {
  const out: Hit[] = [];
  for (const k of read()) { const c = cmds.find((x) => x.group === k.g && x.title === k.t); if (c && out.length < 3) out.push({ c, num: k.n }); }
  return out;
}
/** Keeps a run command at the top of the recent list, and the query that found it. */
export function remember(c: Command, n: number | null, q: string): void {
  try {
    const list = [{ g: c.group, t: c.title, n }, ...read().filter((k) => !(k.g === c.group && k.t === c.title))].slice(0, 6);
    localStorage.setItem(KEY, JSON.stringify(list));
    if (q.trim()) localStorage.setItem(LAST, q.trim());
  } catch { /* storage unavailable: kept for this visit only */ }
}
export const lastQuery = (): string => { try { return localStorage.getItem(LAST) ?? ''; } catch { return ''; } };

/** What an empty field teaches with: a query, and what Enter then does. Each one types itself into the field. */
export const TRY: readonly (readonly [string, string])[] = [
  ['tips 10', 'places a 10 mm TIPS'], ['+3 months', 'moves the clock 90 days'], ['saag', 'finds it on the slides'], ['pv', 'shows the portal vein'], ['dark', 'changes the look'],
];
