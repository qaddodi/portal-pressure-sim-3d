// The questions this tab has already answered. A talk opened at a question (a reload, a link, a resume) asks it again until then (his card, 25 Dec 2026).
import { asksFirst } from '../../decks/schema.ts';
import { STORAGE_PREFIX } from '../../state/settings.ts';
import type { Pos, Stop } from './presenter-machine.ts';

export const ANSWERED_KEY = `${STORAGE_PREFIX}answered`;
// (also held in memory, so a tab whose storage is blocked still knows until it reloads)
const held = new Set<string>();

const stored = (): string[] => {
  try { const v: unknown = JSON.parse(sessionStorage.getItem(ANSWERED_KEY) || '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; }
};
const askedAt = (deck: string, stops: readonly Stop[], stop: number): string | null => {
  const s = stops[stop];
  return s?.kind === 'slide' && asksFirst(s.slide) ? `${deck}/${s.slide.id}` : null;
};

/** The talk stands at `pos`: past a question's card, its answer has been shown. */
export function noteAnswered(deck: string, stops: readonly Stop[], pos: Pos): void {
  const id = pos.beat > 0 ? askedAt(deck, stops, pos.stop) : null;
  if (!id || held.has(id)) return;
  held.add(id);
  try { sessionStorage.setItem(ANSWERED_KEY, JSON.stringify([...new Set([...stored(), id])])); } catch { /* storage full or blocked: kept in memory only */ }
}

/** Where a talk opened from outside the walk stands: a question not yet answered opens on its card, not on its answer. */
export function openingAt(deck: string, stops: readonly Stop[], pos: Pos): Pos {
  const id = pos.beat === 1 ? askedAt(deck, stops, pos.stop) : null;
  return id && !held.has(id) && !stored().includes(id) ? { stop: pos.stop, beat: 0 } : pos;
}

/** For a test: a new tab. */
export const forgetAnswered = (): void => { held.clear(); try { sessionStorage.removeItem(ANSWERED_KEY); } catch { /* none */ } };
